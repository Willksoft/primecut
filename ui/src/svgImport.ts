/**
 * Importar SVG en la aplicación: desde el panel de medios, al arrastrarlo o al pegarlo.
 * Pregunta si se quiere como capas editables o como imagen y todo el cambio entra en un solo
 * paso de deshacer. La conversión en sí vive en el modelo (model/svg-import.ts) y la comparte el agente.
 */
import { generated } from './additions'
import { tidyMask } from './model/mask'
import { importSvg, placeSvgLayers, type SvgImage, type SvgLayer } from './model/svg-import'
import { length, newClip } from './model/timeline'
import { TITLE, type Title } from './model/title'
import { appendMedia, askMore, commit, ensureCanvas, get, notify, player, projectCanvas } from './store'

export interface InsertSvg {
  at?: number
  seconds?: number
  x?: number
  y?: number
  scale?: number
  group?: boolean
  /** Preguntar «como capas editables» o «como imagen». */
  ask?: boolean
}

let counter = 0

const bytesOf = (base64: string): Uint8Array => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))

const base64Of = (text: string): string => {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

/** La imagen incrustada, pasada a PNG: en el proyecto las fotos se guardan siempre así. */
async function pngOf(image: SvgImage): Promise<Uint8Array> {
  const raw = bytesOf(image.base64)
  const body = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer
  const bitmap = await createImageBitmap(new Blob([body], { type: image.mime }))
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
}

export const isSvgFile = (file: File): boolean => /\.svg$/i.test(file.name) || file.type === 'image/svg+xml'

/** El SVG que hay en el portapapeles, en texto o dentro del HTML que copia Figma. */
export function svgFromClipboard(text: string, html: string): string | undefined {
  const cut = (source: string): string | undefined => {
    const from = source.search(/<svg[\s>]/i)
    const to = source.lastIndexOf('</svg>')
    return from >= 0 && to > from ? source.slice(from, to + 6) : undefined
  }
  return cut(text) ?? cut(html)
}

/** Un SVG recién convertido, como imagen PNG en el timeline. */
async function insertAsImage(source: string): Promise<void> {
  const convert = (window as unknown as { __svgToPng?: (base64: string) => Promise<string> }).__svgToPng
  if (!convert) throw new Error('Esta ventana no sabe dibujar SVG.')
  const png = await convert(base64Of(source))
  const id = await generated(`svg-${Date.now()}-${++counter}`, '.png', () => bytesOf(png))
  if (!id) throw new Error('No se pudo crear la imagen del SVG.')
  appendMedia(id)
}

/** Las pistas de imagen libres en ese tramo, de abajo arriba. */
function freeLanes(at: number, seconds: number): number[] {
  const busy = new Set(get().items.filter((item) => item.lane > 0 && item.at < at + seconds - 0.001 && item.at + length(item) > at + 0.001).map((item) => item.lane))
  return Array.from({ length: 64 }, (_, i) => i + 1).filter((lane) => !busy.has(lane))
}

export async function insertSvg(source: string, how: InsertSvg = {}): Promise<void> {
  const at = Math.max(0, how.at ?? player.time)
  const seconds = Math.max(0.1, how.seconds ?? 5)
  const canvas = projectCanvas(get())
  let result: ReturnType<typeof importSvg>
  try {
    result = importSvg(source, { aspect: canvas.width / canvas.height })
  } catch (error) {
    notify((error as Error).message, { kind: 'error' })
    return
  }
  if (!result.layers.length) {
    notify(result.warnings[0] ?? 'El SVG no tenía nada que se pudiera convertir.', { kind: 'error' })
    return
  }
  if (how.ask) {
    const answer = await askMore({
      title: 'Importar SVG',
      text: `«${source.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || 'SVG'}» trae ${result.layers.length} ${result.layers.length === 1 ? 'capa' : 'capas'}. ¿Cómo lo quieres?`,
      action: 'Como capas editables',
      other: 'Como imagen',
    })
    if (answer === false) return
    if (answer === 'other') {
      try {
        await insertAsImage(source)
      } catch (error) {
        notify(`No se pudo poner como imagen: ${(error as Error).message}`, { kind: 'error' })
      }
      return
    }
  }

  // Las imágenes incrustadas se guardan como fotos de la biblioteca; sin eso, la capa va con su color.
  const warnings = [...result.warnings]
  const layers: SvgLayer[] = []
  for (const layer of result.layers) {
    if (!layer.image) {
      layers.push(layer)
      continue
    }
    let bytes: Uint8Array
    try {
      bytes = await pngOf(layer.image)
    } catch {
      // Si el navegador no puede decodificarla, se guardan los bytes tal cual.
      bytes = bytesOf(layer.image.base64)
    }
    try {
      const id = await generated(`svg-${Date.now()}-${++counter}`, '.png', () => bytes)
      if (!id) {
        warnings.push(`No se pudo guardar la imagen «${layer.name}»; se deja su recuadro.`)
        layers.push(layer)
        continue
      }
      layers.push({ ...layer, image: undefined, title: { ...layer.title, shape: { ...layer.title.shape!, photo: id } } })
    } catch (error) {
      warnings.push(`No se pudo guardar la imagen «${layer.name}»: ${(error as Error).message}`)
      layers.push(layer)
    }
  }

  ensureCanvas()
  const { clips } = get()
  const lanes = freeLanes(at, seconds)
  if (!lanes.length) {
    notify(`No queda ninguna pista libre entre ${at.toFixed(1)} y ${(at + seconds).toFixed(1)} s.`, { kind: 'error' })
    return
  }
  const placed = placeSvgLayers(
    layers,
    { at, seconds, x: how.x, y: how.y, scale: how.scale, group: how.group, lanes },
    (title: Title, name: string, meta: SvgLayer) => {
      const mask = tidyMask(meta.mask)
      return {
        ...newClip(TITLE, seconds),
        from: 0,
        to: seconds,
        muted: true,
        at,
        lane: 1,
        name,
        title,
        ...(meta.opacity !== undefined && meta.opacity < 1 ? { opacity: meta.opacity } : {}),
        ...(mask ? { mask } : {}),
      }
    },
  )
  warnings.push(...placed.warnings)
  const items = [...get().items, ...placed.items]
  const selection = placed.items.map((item) => item.id)
  if (!commit(clips, { items, selection, time: player.time })) return
  const groups = placed.groups ? ` en ${placed.groups} ${placed.groups === 1 ? 'compuesto' : 'compuestos'}` : ''
  notify(`SVG importado: ${layers.length} ${layers.length === 1 ? 'capa editable' : 'capas editables'}${groups}.${warnings.length ? ` ${warnings.length} ${warnings.length === 1 ? 'aviso' : 'avisos'}: ${warnings.slice(0, 2).join(' ')}` : ''}`)
}

/** Lee un archivo .svg y lo importa. */
export async function insertSvgFile(file: File, how: InsertSvg = {}): Promise<void> {
  insertSvg(await file.text(), how).catch((error: Error) => notify(error.message, { kind: 'error' }))
}

/** Abre el diálogo del sistema para elegir un SVG (no pasa por la biblioteca de medios). */
export function pickSvg(at = player.time): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.svg,image/svg+xml'
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) void insertSvgFile(file, { at, ask: true })
  }
  input.click()
}
