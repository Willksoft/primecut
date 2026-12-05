/**
 * Importar un Lottie en la aplicación: desde Medios, al arrastrarlo o al elegirlo. La conversión
 * vive en el modelo (model/lottie.ts) y la comparte el agente. Todo entra en un solo paso de
 * deshacer. Los .lottie (zip) se abren sin dependencias.
 */
import { COMPOUND } from './model/compound.ts'
import { importLottie, lottieImageName, looksLikeLottie, type LottieImport } from './model/lottie.ts'
import type { LottieImage as ImportedImage } from './model/lottie-import.ts'
import { newClip, type Clip } from './model/timeline.ts'
import { crc32, dataStart, readDirectory, safeName } from './model/zip.ts'
import type { Item } from './model/connected.ts'
import { generated } from './additions'
import { commit, ensureCanvas, get, makeRoom, notify, player, projectCanvas } from './store'

const MAX_JSON = 32_000_000
const MAX_ZIP = 64_000_000

const bytesOf = (base64: string): Uint8Array => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))

/** El JSON de un Lottie dentro de un .lottie (zip); solo lee el primer `.json`. */
async function unzip(bytes: Uint8Array): Promise<unknown> {
  const entries = readDirectory(bytes.subarray(Math.max(0, bytes.length - 70000)), (offset, length) => bytes.subarray(offset, offset + length), bytes.length)
  const wanted = entries.find((entry) => /\.json$/i.test(entry.name) && !entry.name.endsWith('/'))
  if (!wanted || !safeName(wanted.name)) throw new Error('El .lottie no trae ningún archivo .json que se pueda leer.')
  const start = dataStart(wanted, bytes.subarray(wanted.offset, wanted.offset + 30))
  const stored = bytes.subarray(start, start + wanted.stored)
  let data: Uint8Array
  if (wanted.method === 0) data = stored
  else if (wanted.method === 8) {
    const stream = new Blob([stored as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    data = new Uint8Array(await new Response(stream).arrayBuffer())
  } else throw new Error(`El .lottie usa una compresión (${wanted.method}) que no se admite.`)
  if (data.length > MAX_ZIP) throw new Error('El .lottie es demasiado grande; no se abre.')
  if (crc32(data) !== wanted.crc) throw new Error('El .lottie está dañado (no coincide su CRC).')
  return JSON.parse(new TextDecoder().decode(data).replace(/^\uFEFF/, ''))
}

/** El contenido del archivo, ya como objeto. No ejecuta nada y rechaza lo que no es Lottie. */
export async function readLottieFile(file: File): Promise<unknown> {
  if (file.size > MAX_ZIP) throw new Error(`«${file.name}» es demasiado grande para un Lottie (máximo 64 MB).`)
  if (/\.lottie$/i.test(file.name)) return unzip(new Uint8Array(await file.arrayBuffer()))
  const text = await file.text()
  if (text.length > MAX_JSON) throw new Error(`«${file.name}» es demasiado grande para un Lottie (máximo 32 MB).`)
  let value: unknown
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error(`«${file.name}» no es un JSON válido.`)
  }
  if (!looksLikeLottie(value)) throw new Error(`«${file.name}» es un JSON, pero no es un Lottie (no tiene versión, fotogramas ni capas).`)
  return value
}

/** Una imagen incrustada, en PNG (las fotos del proyecto se guardan siempre así). */
async function pngBytes(image: ImportedImage): Promise<Uint8Array> {
  const raw = bytesOf(image.base64)
  if (image.mime === 'image/png') return raw
  const body = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer
  const bitmap = await createImageBitmap(new Blob([body], { type: image.mime }))
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
}

/** Cambia las imágenes incrustadas por las fotos que ya conoce el proyecto. */
function replaceImages(items: Item[], ids: Map<string, string>): Item[] {
  return items.map((item) => {
    const photo = item.title?.shape?.photo
    const title = photo && ids.has(photo) ? { ...item.title!, shape: { ...item.title!.shape!, photo: ids.get(photo) } } : item.title
    return { ...item, ...(title ? { title } : {}), ...(item.inner ? { inner: { ...item.inner, items: replaceImages(item.inner.items, ids) } } : {}) }
  })
}

/** Pistas libres por encima de lo que ya hay en ese tramo. */
function baseLane(from: number, to: number): number {
  const busy = get().items.filter((item) => item.lane > 0 && item.at < to - 0.001 && item.at + (item.to - item.from) > from + 0.001).map((item) => item.lane)
  return Math.max(0, ...busy) + 1
}

/** Coloca las capas en el timeline, dejando sitio; si no caben, en un compuesto editable. */
function placed(items: Item[], at: number): { items: Item[]; grouped: boolean } {
  const duration = Math.max(0.1, ...items.map((item) => item.at + (item.to - item.from)))
  const base = baseLane(at, at + duration)
  const lanes = items.map((item) => base + item.lane - 1)
  if (Math.max(...lanes) <= 64) return { items: items.map((item, i) => ({ ...item, at: at + item.at, lane: lanes[i] })), grouped: false }
  const inner = items.map((item) => ({ ...item }))
  const compound: Item = { ...newClip(COMPOUND, 3600), from: 0, to: duration, muted: true, at, lane: Math.min(64, base), inner: { clips: [] as Clip[], items: inner } }
  return { items: [compound], grouped: true }
}

/** Importa un archivo de Lottie como capas editables, en el cursor y en un solo paso de deshacer. */
export async function insertLottieFile(file: File, at = player.time): Promise<void> {
  let result: LottieImport
  try {
    const json = await readLottieFile(file)
    const canvas = projectCanvas(get())
    result = importLottie(json, { aspect: canvas.width / canvas.height })
    if (!result.items.length) throw new Error('El Lottie no traía ninguna capa que se pudiera convertir.')
  } catch (error) {
    notify((error as Error).message, { kind: 'error' })
    return
  }
  const ids = new Map<string, string>()
  for (const [i, image] of result.images.entries()) {
    try {
      const bytes = await pngBytes(image)
      const id = await generated(lottieImageName(image, i), '.png', () => bytes)
      if (id) ids.set(image.id, id)
    } catch {
      notify(`No se pudo guardar la imagen «${image.name}» del Lottie.`, { kind: 'error', key: 'lottie-image' })
    }
  }
  const items = replaceImages(result.items, ids)
  ensureCanvas()
  const previous = get().items
  const spot = placed(items, Math.max(0, at))
  const selected = spot.items.map((item) => item.id)
  if (!commit(get().clips, { items: [...previous, ...spot.items], selection: selected, time: Math.max(0, at) })) return
  await makeRoom(previous)
  const lay = result.items.length === 1 ? '1 capa' : `${result.items.length} capas`
  notify(`Lottie importado: ${lay}${spot.grouped ? ' en un compuesto editable' : ''}.`, { kind: 'success' })
  if (result.warnings.length) notify(`Avisos del Lottie: ${result.warnings.slice(0, 4).join(' ')}`, { kind: 'info', key: 'lottie-warnings' })
}

/** Elegir un .json o .lottie del equipo. */
export function pickLottie(at = player.time): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,.lottie,application/json'
  input.multiple = true
  input.onchange = () => {
    const files = [...(input.files ?? [])]
    input.value = ''
    void (async () => {
      for (const file of files) await insertLottieFile(file, at)
    })()
  }
  input.click()
}
