/**
 * primecut_lottie: importar y exportar Lottie (.json o .lottie). La conversión es la misma que usa
 * la aplicación (ui/src/model/lottie.ts), así que lo que hace un agente se puede retocar luego.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { COMPOUND } from '../ui/src/model/compound.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { exportLottie, type LottieImage, type LottieMedia } from '../ui/src/model/lottie-export.ts'
import { importLottie, looksLikeLottie, type LottieImport } from '../ui/src/model/lottie-import.ts'
import { newClip, length } from '../ui/src/model/timeline.ts'
import { readZip } from '../ui/src/model/zip.ts'
import * as core from './core.ts'
import { edit, fail, number, optNum, optStr, project, string, type Tool } from './toolkit.ts'

const PICTURES = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }

/** Ancho y alto de una imagen sin dibujarla. */
function imageSize(bytes: Buffer): { width: number; height: number } | undefined {
  if (bytes.length >= 24 && bytes.toString('ascii', 1, 4) === 'PNG') return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
  if (bytes.length >= 10 && bytes.toString('ascii', 0, 3) === 'GIF') return { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) }
  if (bytes.length >= 30 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') {
    const kind = bytes.toString('ascii', 12, 16)
    if (kind === 'VP8X') return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) }
    if (kind === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) {
        at++
        continue
      }
      const marker = bytes[at + 1]
      const size = bytes.readUInt16BE(at + 2)
      if (marker >= 0xc0 && marker <= 0xc3) return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) }
      at += Math.max(2, size)
    }
  }
  return undefined
}

function mediaFor(): LottieMedia {
  const cache = new Map<string, LottieImage | undefined>()
  return {
    size: (id) => {
      const ext = extname(id).toLowerCase()
      if (!PICTURES.has(ext) || !existsSync(id)) return undefined
      return imageSize(readFileSync(id))
    },
    image: (id) => {
      if (cache.has(id)) return cache.get(id)
      const ext = extname(id).toLowerCase()
      const size = PICTURES.has(ext) && existsSync(id) ? imageSize(readFileSync(id)) : undefined
      const made = size ? { data: readFileSync(id).toString('base64'), mime: MIME[ext] ?? 'image/png', width: size.width, height: size.height } : undefined
      cache.set(id, made)
      return made
    },
  }
}

function readJson(path: string): unknown {
  const full = core.file(path)
  const bytes = readFileSync(full)
  if (bytes.length > 64_000_000) fail('El Lottie es demasiado grande (máximo 64 MB).')
  if (extname(full).toLowerCase() === '.lottie') {
    const files = readZip(new Uint8Array(bytes), (raw) => new Uint8Array(inflateRawSync(raw)))
    const found = files.find((entry) => entry.name.toLowerCase().endsWith('.json'))
    if (!found) fail('El .lottie no trae ningún archivo .json dentro.')
    try {
      return JSON.parse(new TextDecoder().decode((found ?? fail("El .lottie no trae ningún archivo .json dentro.")).data).replace(/^\uFEFF/, ''))
    } catch {
      fail('El .json de dentro del .lottie no se pudo leer.')
    }
  }
  try {
    return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
  } catch {
    fail(`«${basename(full)}» no es un JSON válido.`)
  }
}

function saveImage(projectFile: string, image: { base64: string; mime: string; name: string }): string {
  const extension = image.mime === 'image/jpeg' ? '.jpg' : image.mime === 'image/gif' ? '.gif' : image.mime === 'image/webp' ? '.webp' : '.png'
  const folder = join(dirname(projectFile), 'Recursos')
  mkdirSync(folder, { recursive: true })
  const hash = createHash('sha1').update(image.base64).digest('hex').slice(0, 10)
  const path = join(folder, `lottie-${hash}${extension}`)
  if (!existsSync(path)) writeFileSync(path, Buffer.from(image.base64, 'base64'))
  return path
}

function replaceImages(items: Item[], ids: Map<string, string>): Item[] {
  return items.map((item) => {
    const photo = item.title?.shape?.photo
    const title = photo && ids.has(photo) ? { ...item.title!, shape: { ...item.title!.shape!, photo: ids.get(photo) } } : item.title
    return { ...item, ...(title ? { title } : {}), ...(item.inner ? { inner: { ...item.inner, items: replaceImages(item.inner.items, ids) } } : {}) }
  })
}

const endOf = (item: Item) => item.at + length(item)

function addImported(s: core.Session, result: LottieImport, at: number): { capas: number; compuesto: boolean; imagenes: number } {
  const ids = new Map<string, string>()
  for (const image of result.images) ids.set(image.id, saveImage(s.file, { base64: image.base64, mime: image.mime, name: image.name }))
  const items = replaceImages(result.items, ids)
  for (const path of ids.values()) if (!s.media.includes(path)) s.media.push(path)
  const duration = Math.max(0.1, ...items.map((item) => item.at + (item.to - item.from)))
  const busy = s.items.filter((item) => item.lane > 0 && item.at < at + duration - 0.001 && endOf(item) > at + 0.001).map((item) => item.lane)
  const base = Math.max(0, ...busy) + 1
  if (items.length > 60 || base + items.length - 1 > 64) {
    const inner = items.map((item) => ({ ...item }))
    const compound: Item = { ...newClip(COMPOUND, 3600), from: 0, to: duration, muted: true, at, lane: Math.min(64, base), inner: { clips: [], items: inner } }
    s.items.push(compound)
  } else {
    for (const item of items) s.items.push({ ...item, at: at + item.at, lane: base + item.lane - 1 })
  }
  core.fitTo(s, at + duration)
  return { capas: items.length, compuesto: items.length > 60 || base + items.length - 1 > 64, imagenes: ids.size }
}

export const TOOLS_LOTTIE: Tool[] = [
  {
    name: 'primecut_lottie',
    description:
      'Importa o exporta Lottie (.json; .lottie si es un zip normal). EXPORTAR: escribe el proyecto o las capas elegidas como animación Lottie, con formas (rectángulo, elipse, polígonos, estrellas, trazados), relleno, degradado, trazo, textos, imágenes incrustadas, posición, escala, giro, opacidad y anclaje con sus claves y curvas (muelles y rebotes se muestrean), precomposiciones y máscaras sencillas. Antes de guardar devuelve «noViaja» con lo que Lottie no puede llevar (video, efectos, cristal, piezas por código, transiciones…): nada se pierde en silencio. No es un video. IMPORTAR: lee un Lottie como capas editables; lo no soportado sale en «avisos».',
    properties: {
      orden: { type: 'string', enum: ['importar', 'exportar'] },
      proyecto: project,
      archivo: string('Ruta del .json (o .lottie) que se lee al importar, o dónde se escribe al exportar'),
      en: number('Segundo del timeline donde entran las capas importadas (0)'),
      fps: number('Fotogramas por segundo del Lottie exportado (30)'),
      capas: { type: 'array', items: { anyOf: [{ type: 'number' }, { type: 'string' }] }, description: 'Exportar solo estas capas (números o nombres, como en primecut_ver)' },
      nombre: string('Nombre del Lottie (por defecto, el del proyecto)'),
    },
    required: ['orden', 'proyecto'],
    run: (a) => {
      const order = optStr(a.orden, 'orden')
      if (order === 'exportar') {
        const s = core.load(String(a.proyecto))
        const names = Array.isArray(a.capas) ? a.capas.filter((entry): entry is string | number => typeof entry === 'string' || typeof entry === 'number') : []
        let only: Set<number> | undefined
        if (names.length) {
          const ordered = core.ordered(s)
          only = new Set(
            names.map((name) => {
              const key = String(name)
              const found = ordered.find((item, index) => String(index + 1) === key.trim() || item.name === key || item.title?.text === key)
              return (found ?? fail(`No hay capa «${key}» en el proyecto.`)).id
            }),
          )
        }
        const [width, height] = core.SIZES[s.format] ?? core.SIZES['16:9']
        const result = exportLottie({
          clips: s.clips,
          items: s.items,
          canvas: { width, height },
          fps: optNum(a.fps, 'fps') ?? 30,
          name: optStr(a.nombre, 'nombre') ?? s.name,
          only,
          media: mediaFor(),
        })
        if (!result.layers) fail(result.problems[0] ?? 'No hay nada que se pueda escribir como Lottie.')
        const path = (() => {
          const given = optStr(a.archivo, 'archivo')
          if (given) return extname(given).toLowerCase() === '.json' ? resolve(given) : resolve(`${given}.json`)
          return join(dirname(s.file), `${basename(s.file, '.primecut')}.json`)
        })()
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, JSON.stringify(result.json))
        return {
          archivo: path,
          capas: result.layers,
          formas: result.shapes,
          textos: result.texts,
          imagenes: result.images,
          compuestos: result.precomps,
          segundos: Math.round(((result.json.op - result.json.ip) / result.json.fr) * 100) / 100,
          fps: result.json.fr,
          ...(result.problems.length ? { noViaja: result.problems.slice(0, 20), cuantosNoViajan: result.problems.length } : {}),
        }
      }
      if (order === 'importar') {
        const path = optStr(a.archivo, 'archivo') ?? fail('Di «archivo»: la ruta del .json o .lottie.')
        const json = readJson(path)
        if (!looksLikeLottie(json)) fail('Ese JSON no es un Lottie: no tiene versión, fotogramas ni capas.')
        const at = Math.max(0, optNum(a.en, 'en') ?? 0)
        return edit(String(a.proyecto), (s) => {
          const [width, height] = core.SIZES[s.format] ?? core.SIZES['16:9']
          const result = importLottie(json, { aspect: width / height })
          if (!result.items.length) fail(result.warnings[0] ?? 'El Lottie no traía ninguna capa que se pudiera convertir.')
          const added = addImported(s, result, at)
          return {
            ...added,
            segundos: Math.round(result.duration * 100) / 100,
            fps: result.fps,
            ...(result.warnings.length ? { avisos: result.warnings.slice(0, 20) } : {}),
          }
        })
      }
      return fail('«orden» es «importar» o «exportar».')
    },
  },
]

