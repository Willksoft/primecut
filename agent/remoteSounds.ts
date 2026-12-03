/**
 * Sonidos bajo demanda: un catálogo JSON (`sonidos-remotos.json`) dice qué sonidos remotos hay y
 * cada uno se descarga solo cuando se pide, a la carpeta normal de la biblioteca de sonidos.
 *
 * El catálogo y la descarga son datos de fuera: todo se valida antes de usarlo.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statfsSync, statSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'
import * as core from './core.ts'
import { isLocal } from './fetch.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

const AUDIO = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.opus'])
const MAX_BYTES = 52_428_800
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

/** Una entrada válida del catálogo. `id` es su `file`, como lo usa la aplicación. */
export interface RemoteSound {
  id: string
  file: string
  group: string
  name: string
  bytes: number
  sha256: string
}

export interface RemoteCategory {
  group: string
  faltan: number
  bytes: number
}

export interface RemoteList {
  sonidos: { id: string; group: string; name: string; bytes: number }[]
  categorias: RemoteCategory[]
  error: string | null
}

export interface RemoteDownload {
  rutas: string[]
  fallidos: { id: string; error: string }[]
}

/** Lo que se copió (o se saltó) al importar una carpeta de sonidos. */
export interface SoundFolderResult {
  added: number
  skipped: number
  failed: number
  categories: number
}

type Catalog = { base: string; sounds: RemoteSound[]; error: string | null }

/** Dónde está el catálogo: la variable de entorno o la carpeta de sonidos del usuario. */
export function catalogPath(): string {
  return process.env.PRIMECUT_REMOTE_SOUNDS ?? join(core.soundFolder(), 'sonidos-remotos.json')
}

/** Un nombre de archivo que Windows acepta, sin rutas ni nombres reservados. */
function validName(value: unknown): string | null {
  if (typeof value !== 'string' || !value || value.length > 120) return null
  if (value === '.' || value === '..') return null
  if (/[\\/:*?"<>|]/.test(value)) return null
  if (/[. ]$/.test(value)) return null
  if ([...value].some((char) => {
    const code = char.codePointAt(0) ?? 0
    return code < 0x20 || code === 0x7f
  })) return null
  const stem = value.split('.')[0].trim()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) return null
  return value
}

/** `base` tiene que ser una carpeta https (o http en localhost/127.0.0.1), sin consulta ni ancla. */
function validBase(value: unknown): { base: string } | { error: string } {
  if (typeof value !== 'string' || !value.trim()) return { error: 'falta o no es texto' }
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return { error: 'no es una dirección' }
  }
  if (url.username || url.password) return { error: 'lleva usuario o contraseña' }
  if (url.search || url.hash) return { error: 'lleva consulta o ancla' }
  if (url.protocol === 'http:') {
    if (!LOCAL_HOSTS.has(url.hostname.toLowerCase())) return { error: 'solo se permite http en localhost o 127.0.0.1' }
  } else if (url.protocol !== 'https:') {
    return { error: 'tiene que empezar por https://' }
  }
  if (!url.pathname.endsWith('/')) url.pathname = `${url.pathname}/`
  return { base: url.href }
}

/** `file`: ruta relativa con «/», sin segmentos vacíos, «.» o «..», ni «\» o «:». */
function validFile(value: unknown, base: string): string | null {
  if (typeof value !== 'string' || !value) return null
  if (value.includes('\\') || value.includes(':') || value.startsWith('/')) return null
  if ([...value].some((char) => {
    const code = char.codePointAt(0) ?? 0
    return code < 0x20 || code === 0x7f
  })) return null
  const segments = value.split('/')
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) return null
  if (!AUDIO.has(extname(value).toLowerCase())) return null
  let url: URL
  const baseUrl = new URL(base)
  try {
    url = new URL(segments.map((segment) => encodeURIComponent(segment)).join('/'), base)
  } catch {
    return null
  }
  if (url.origin !== baseUrl.origin || !url.href.startsWith(baseUrl.href)) return null
  return value
}

function validSound(value: unknown, base: string): RemoteSound | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const entry = value as Record<string, unknown>
  const group = validName(entry.group)
  const name = validName(entry.name)
  const file = validFile(entry.file, base)
  const bytes = entry.bytes
  const sha256 = entry.sha256
  if (group === null || name === null || file === null) return null
  if (typeof bytes !== 'number' || !Number.isInteger(bytes) || bytes <= 0 || bytes > MAX_BYTES) return null
  if (typeof sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sha256)) return null
  return { id: file, file, group, name, bytes, sha256 }
}

/** Lee y valida el catálogo. Sin catálogo no hay error: la lista sale vacía. */
function readCatalog(): Catalog {
  const path = catalogPath()
  if (!existsSync(path)) return { base: '', sounds: [], error: null }
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
  } catch (e) {
    return { base: '', sounds: [], error: `No se pudo leer el catálogo de sonidos remotos (${path}): ${(e as Error).message}.` }
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { base: '', sounds: [], error: `El catálogo de sonidos remotos (${path}) no tiene el formato esperado.` }
  }
  const data = raw as Record<string, unknown>
  if (data.version !== 1) {
    return { base: '', sounds: [], error: `El catálogo de sonidos remotos (${path}) es de una versión que no entiendo (se espera 1).` }
  }
  const parsedBase = validBase(data.base)
  if ('error' in parsedBase) {
    return { base: '', sounds: [], error: `El catálogo de sonidos remotos (${path}) tiene una base no válida: ${parsedBase.error}.` }
  }
  if (!Array.isArray(data.sounds)) {
    return { base: '', sounds: [], error: `El catálogo de sonidos remotos (${path}) no trae una lista de sonidos.` }
  }
  const sounds: RemoteSound[] = []
  const seen = new Set<string>()
  for (const entry of data.sounds) {
    const sound = validSound(entry, parsedBase.base)
    // Una entrada mala se ignora; las demás del catálogo siguen valiendo.
    if (sound && !seen.has(sound.id)) {
      seen.add(sound.id)
      sounds.push(sound)
    }
  }
  return { base: parsedBase.base, sounds, error: null }
}

/** La ruta del sonido ya descargado, con cualquier extensión de audio. */
function downloaded(group: string, name: string): string | undefined {
  const folder = join(core.soundFolder(), group)
  if (!existsSync(folder)) return undefined
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    const ext = extname(entry.name).toLowerCase()
    if (!AUDIO.has(ext)) continue
    if (entry.name.slice(0, entry.name.length - ext.length) === name) return join(folder, entry.name)
  }
  return undefined
}

const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function categoriesOf(sounds: RemoteSound[]): RemoteCategory[] {
  const byGroup = new Map<string, RemoteCategory>()
  for (const sound of sounds) {
    const category = byGroup.get(sound.group) ?? { group: sound.group, faltan: 0, bytes: 0 }
    category.faltan += 1
    category.bytes += sound.bytes
    byGroup.set(sound.group, category)
  }
  return [...byGroup.values()].sort((a, b) => a.group.localeCompare(b.group, 'es'))
}

/** Los sonidos que faltan por descargar, con búsqueda, categoría y límite. */
export function listRemote(options: { buscar?: string; categoria?: string; limite?: number } = {}): RemoteList {
  const catalog = readCatalog()
  if (catalog.error) return { sonidos: [], categorias: [], error: catalog.error }
  const available = catalog.sounds.filter((sound) => !downloaded(sound.group, sound.name))
  const search = options.buscar ? plain(options.buscar).trim() : ''
  const category = options.categoria ? plain(options.categoria).trim() : ''
  const limit = options.limite === undefined ? 60 : Math.max(1, Math.min(500, Math.floor(options.limite)))
  const found = available.filter((sound) => {
    if (search && !plain(`${sound.group} ${sound.name}`).includes(search)) return false
    if (category && plain(sound.group) !== category) return false
    return true
  })
  return {
    sonidos: found.slice(0, limit).map((sound) => ({ id: sound.id, group: sound.group, name: sound.name, bytes: sound.bytes })),
    // Las categorías resumen todo lo que falta, aunque la búsqueda o el límite enseñen menos.
    categorias: categoriesOf(available),
    error: null,
  }
}

function urlOf(sound: RemoteSound, base: string): string {
  const baseUrl = new URL(base)
  return new URL(sound.file.split('/').map((segment) => encodeURIComponent(segment)).join('/'), baseUrl).href
}

function headerValue(headers: string, name: string): string | undefined {
  for (const line of headers.split(/\r?\n/)) {
    const colon = line.indexOf(':')
    if (colon < 0) continue
    if (line.slice(0, colon).trim().toLowerCase() === name.toLowerCase()) return line.slice(colon + 1).trim()
  }
  return undefined
}

/** Una redirección solo vale si no cambia de host, o si el destino es https y no es de este equipo. */
function checkRedirect(next: URL, base: URL): void {
  if (next.protocol !== 'http:' && next.protocol !== 'https:') throw new Error('La descarga redirige a una dirección que no es http ni https.')
  if (next.username || next.password) throw new Error('La descarga redirige a una dirección con usuario o contraseña.')
  const otherHost = next.hostname.toLowerCase() !== base.hostname.toLowerCase()
  if (otherHost && next.protocol !== 'https:') throw new Error('La descarga redirige a otro sitio que no es seguro (https): no se sigue.')
  if (isLocal(next.hostname) && !isLocal(base.hostname)) throw new Error('La descarga redirige a este equipo o a su red: no se sigue.')
}

/** Baja la URL a `part`, siguiendo como mucho cinco redirecciones seguras. */
function fetchToFile(address: string, part: string, maxBytes: number, base: URL): void {
  let current = new URL(address)
  for (let hop = 0; hop <= 5; hop++) {
    const headersFile = `${part}.cabeceras`
    rmSync(headersFile, { force: true })
    const run = spawnSync(
      'curl',
      ['-sS', '--max-time', '180', '--proto', '=http,https', '--max-filesize', String(maxBytes), '-D', headersFile, '-o', part, '-w', '%{http_code}', '--', current.href],
      { encoding: 'utf8', maxBuffer: 1024 * 1024 },
    )
    const headers = existsSync(headersFile) ? readFileSync(headersFile, 'utf8') : ''
    rmSync(headersFile, { force: true })
    if (run.error) throw new Error('No encuentro curl para descargar.')
    const status = Number((run.stdout ?? '').trim())
    if (run.status !== 0) {
      rmSync(part, { force: true })
      if (run.status === 63) throw new Error('El archivo pesa más de lo que dice el catálogo.')
      const detail = (run.stderr || '').trim().slice(0, 200)
      throw new Error(`No se pudo descargar: ${detail || 'sin respuesta'}.`)
    }
    if (status >= 300 && status < 400) {
      const location = headerValue(headers, 'location')
      if (!location) throw new Error(`La descarga redirige (${status}) sin decir a dónde.`)
      const next = new URL(location, current)
      checkRedirect(next, base)
      current = next
      continue
    }
    if (status !== 200 && status !== 206) throw new Error(`La descarga respondió ${status}.`)
    return
  }
  throw new Error('La descarga da demasiados saltos.')
}

/** Baja, comprueba tamaño y sha256, y solo entonces deja el archivo con su nombre bueno. */
function save(sound: RemoteSound, base: string): string {
  const target = join(core.soundFolder(), sound.group, `${sound.name}${extname(sound.file).toLowerCase()}`)
  mkdirSync(dirname(target), { recursive: true })
  const part = `${target}.parte`
  rmSync(part, { force: true })
  try {
    fetchToFile(urlOf(sound, base), part, sound.bytes, new URL(base))
    const size = statSync(part).size
    if (size !== sound.bytes) throw new Error(`El archivo descargado pesa ${size} bytes y el catálogo dice ${sound.bytes}: no es el que toca.`)
    const hash = createHash('sha256').update(readFileSync(part)).digest('hex')
    if (hash !== sound.sha256) throw new Error('El sha256 no coincide: la descarga no está completa o no es el archivo del catálogo.')
    // Si justo se descargó por otra vía, no se pisa: el sonido ya está en la biblioteca.
    const already = downloaded(sound.group, sound.name)
    if (already) {
      rmSync(part, { force: true })
      return already
    }
    renameSync(part, target)
    return target
  } catch (e) {
    rmSync(part, { force: true })
    throw e instanceof Error ? e : new Error(String(e))
  }
}

/** Descarga los ids pedidos o una categoría entera. Un fallo no impide los demás. */
export function downloadRemote(options: { ids?: string[]; categoria?: string; limite?: number } = {}): RemoteDownload {
  const catalog = readCatalog()
  if (catalog.error) {
    const ids = options.ids ?? []
    if (!ids.length) fail(catalog.error)
    return { rutas: [], fallidos: ids.map((id) => ({ id, error: catalog.error ?? 'El catálogo no se pudo leer.' })) }
  }

  const fallidos: { id: string; error: string }[] = []
  const targets: RemoteSound[] = []
  if (options.ids && options.ids.length) {
    for (const id of [...new Set(options.ids)]) {
      const sound = catalog.sounds.find((candidate) => candidate.id === id)
      if (sound) targets.push(sound)
      else fallidos.push({ id, error: `No está en el catálogo de sonidos: «${id}».` })
    }
  } else if (options.categoria) {
    const category = plain(options.categoria).trim()
    const available = catalog.sounds.filter((sound) => plain(sound.group) === category && !downloaded(sound.group, sound.name))
    if (!available.length) fail(`No hay sonidos pendientes en la categoría «${options.categoria}». Mira el catálogo con accion «listar».`)
    targets.push(...available)
  } else {
    fail('Falta «ids» o «categoria»: di qué sonidos descargar.')
  }

  const rutas: string[] = []
  for (const sound of targets) {
    const already = downloaded(sound.group, sound.name)
    if (already) {
      rutas.push(already)
      continue
    }
    try {
      rutas.push(save(sound, catalog.base))
    } catch (e) {
      fallidos.push({ id: sound.id, error: (e as Error).message })
    }
  }
  return { rutas, fallidos }
}

/** La categoría de una carpeta: sin el número inicial («01 Cinematic Booms» → «Cinematic Booms»). */
function cleanCategory(name: string): string {
  const stripped = name.replace(/^\d+[ .-]+/, '').trim()
  return stripped || name
}

/** Si `child` está dentro de `parent` (o es el mismo). */
function inside(parent: string, child: string): boolean {
  const rel = relative(parent, child)
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

interface SoundFile {
  file: string
  category: string
  name: string
  size: number
}

/** Los audios de una carpeta y sus subcarpetas, sin seguir enlaces ni uniones. */
function soundFiles(root: string): SoundFile[] {
  const found: SoundFile[] = []
  const stack = [root]
  while (stack.length) {
    const dir = stack.pop()!
    let entries: string[]
    try {
      entries = readdirSync(dir)
    } catch {
      // Una carpeta sin permiso no detiene las demás.
      continue
    }
    for (const entry of entries) {
      const full = join(dir, entry)
      let info: ReturnType<typeof lstatSync>
      try {
        info = lstatSync(full)
      } catch {
        // Un archivo que no se puede leer se cuenta al copiarlo, no aquí.
        continue
      }
      if (info.isSymbolicLink()) continue
      if (info.isDirectory()) {
        stack.push(full)
        continue
      }
      if (!info.isFile()) continue
      if (!AUDIO.has(extname(entry).toLowerCase())) continue
      found.push({ file: full, category: cleanCategory(basename(dir)) || 'Sonidos', name: entry, size: info.size })
    }
  }
  return found
}

const megabytes = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** Avisa antes de copiar si no cabe: así no se queda a medias por falta de disco. */
function checkSpace(library: string, needed: number): void {
  if (needed <= 0) return
  let available: number
  try {
    const stats = statfsSync(library)
    available = Number(stats.bsize) * Number(stats.bavail)
  } catch {
    // Si no se puede leer el disco, se intenta copiar y se dirá el error real.
    return
  }
  if (needed > available)
    fail(`No hay sitio en el disco para copiar ${megabytes(needed)}: quedan ${megabytes(available)} libres.`)
}

function copySound(library: string, sound: SoundFile): 'added' | 'skipped' | 'failed' {
  try {
    const place = join(library, sound.category)
    mkdirSync(place, { recursive: true })
    let target = join(place, sound.name)
    if (existsSync(target)) {
      const current = statSync(target)
      if (current.isFile() && current.size === sound.size) return 'skipped'
      const extension = extname(sound.name)
      const stem = sound.name.slice(0, sound.name.length - extension.length)
      for (let n = 2; ; n++) {
        target = join(place, `${stem} (${n})${extension}`)
        if (!existsSync(target)) break
      }
    }
    copyFileSync(sound.file, target, constants.COPYFILE_EXCL)
    return 'added'
  } catch {
    return 'failed'
  }
}

/**
 * Copia a la biblioteca todos los audios de una carpeta y sus subcarpetas, conservando como
 * categoría el nombre de la carpeta que contiene cada archivo (sin el número inicial).
 * Nunca mueve ni toca el origen, no sigue enlaces y no pisa lo que ya está.
 */
export function importSoundFolder(source: string): SoundFolderResult {
  const library = core.soundFolder()
  const root = resolve(source)
  let isFolder = false
  try {
    isFolder = statSync(root).isDirectory()
  } catch {
    isFolder = false
  }
  if (!existsSync(root) || !isFolder) fail('Esa carpeta no existe.')
  if (inside(library, root) || inside(root, library))
    fail('La carpeta elegida está dentro de tu biblioteca de sonidos o la contiene: elige otra.')
  try {
    mkdirSync(library, { recursive: true })
  } catch (e) {
    fail(`No se pudo preparar la biblioteca de sonidos: ${(e as Error).message}`)
  }

  const found = soundFiles(root)
  // Como en Windows, «Cine» y «cine» son la misma carpeta y cuentan una vez.
  const categories = new Set(found.map((sound) => sound.category.toLowerCase()))
  let needed = 0
  for (const sound of found) {
    const target = join(library, sound.category, sound.name)
    let same = false
    try {
      const current = existsSync(target) ? statSync(target) : null
      same = current?.isFile() === true && current.size === sound.size
    } catch {
      same = false
    }
    if (!same) needed += sound.size
  }
  checkSpace(library, needed)

  let added = 0
  let skipped = 0
  let failed = 0
  for (const sound of found) {
    const outcome = copySound(library, sound)
    if (outcome === 'added') added++
    else if (outcome === 'skipped') skipped++
    else failed++
  }
  return { added, skipped, failed, categories: categories.size }
}
