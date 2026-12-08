/**
 * La biblioteca propia (ver ui/src/model/mylibrary.ts) vista desde las herramientas: un archivo JSON en
 * Documentos\Prime Cut Pro\Biblioteca propia, que se sincroniza con la aplicación cuando está abierta con el control
 * por IA encendido (lo que hay en la aplicación y en el archivo se une en los dos sitios). Todo lo que se guarda
 * aquí sale también en los catálogos de las herramientas y se pide por su id, igual que lo que trae la aplicación:
 * materiales, acabados, estilos de texto (con su fusión) y de varios textos, elementos y transiciones, movimientos,
 * efectos, preajustes, curvas de velocidad y plantillas (proyectos enteros). Se exporta e importa como un solo archivo.
 */
import { createHash } from 'node:crypto'
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { homedir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { compileFormula } from '../ui/src/model/formula.ts'
import type { Curve } from '../ui/src/model/ramp.ts'
import { crc32, dataStart, directory, localHeader, readDirectory, safeName, type ZipEntry } from '../ui/src/model/zip.ts'
import { applyMine } from '../ui/src/model/minelib.ts'
import type { Material } from '../ui/src/model/material.ts'
import { CAPS, noRoomFor,
  describe,
  elementFromItems,
  emptyLibrary,
  materialPreset,
  mergeLibrary,
  MEDIA_PATH,
  moveFromItem,
  myPackItems,
  packFromItems,
  projectFromFile,
  slugOf,
  tidyLibrary,
  type MyElementGroup,
  type MyImage,
  type MyLibrary,
  type MyMedia,
  type MyPack,
} from '../ui/src/model/mylibrary.ts'
import { cleanStack } from '../ui/src/model/myeffects.ts'
import type { Item } from '../ui/src/model/connected.ts'
import type { Title } from '../ui/src/model/title.ts'
import type { PluginDef } from '../ui/src/model/plugins.ts'
import { UsageError } from './core.ts'
import { tool } from './video.ts'
import * as live from './live.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

export const libraryFile = (): string => process.env.PRIMECUT_LIBRARY ?? join(homedir(), 'Documents', 'Prime Cut Pro', 'Biblioteca propia', 'biblioteca.json')

/** ¿Está abierta la aplicación? Su tubería existe (así no se espera en vano). */
const appOpen = (): boolean => {
  try {
    return existsSync(live.pipePath())
  } catch {
    return false
  }
}

export function readMine(): MyLibrary {
  try {
    return existsSync(libraryFile()) ? tidyLibrary(JSON.parse(readFileSync(libraryFile(), 'utf8'))) : emptyLibrary()
  } catch {
    return emptyLibrary()
  }
}

function writeMine(library: MyLibrary): void {
  mkdirSync(dirname(libraryFile()), { recursive: true })
  writeFileSync(libraryFile(), JSON.stringify(library, null, 2))
}

/** Deja lo propio a la vista de los catálogos y de las capas: se llama antes de listar o pedir algo. */
export function loadMine(): MyLibrary {
  const library = readMine()
  applyMine(library)
  return library
}

/**
 * Une el archivo con lo que tiene la aplicación abierta y deja los dos iguales. Sin aplicación abierta (o con el
 * control por IA apagado) solo cuenta el archivo.
 */
export function sync(): { library: MyLibrary; aplicacion: boolean } {
  const mine = readMine()
  try {
    if (!appOpen()) throw new Error('cerrada')
    const asked = live.ask({ orden: 'biblioteca', accion: 'leer' })
    const app = tidyLibrary(asked)
    // Las plantillas que la persona guardó en la aplicación («Mis plantillas», con sus archivos de este equipo) pasan a la biblioteca, con sus videos y sonidos.
    const raw = asked as { plantillasPropias?: { name?: unknown; file?: unknown }[] }
    let merged = mergeLibrary(app, mine)
    for (const legacy of Array.isArray(raw?.plantillasPropias) ? raw.plantillasPropias.slice(0, 40) : []) {
      if (typeof legacy?.name !== 'string' || merged.proyectos.some((p) => p.name === legacy.name)) continue
      try {
        merged = absorbProject(merged, legacy.name, 'Plantilla propia', legacy.file).library
      } catch {
        // Una plantilla que no se puede guardar no frena a las demás.
      }
    }
    // Lo que la persona guardó en la aplicación y lo que dejó una IA en el archivo quedan en los dos sitios.
    live.ask({ orden: 'biblioteca', accion: 'reemplazar', datos: merged })
    // Dónde están sus videos y sonidos en este equipo: la aplicación los abre desde ahí.
    live.ask({ orden: 'biblioteca', accion: 'carpeta', datos: dirname(libraryFile()) })
    writeMine(merged)
    applyMine(merged)
    return { library: merged, aplicacion: true }
  } catch {
    applyMine(mine)
    return { library: mine, aplicacion: false }
  }
}

/** Guarda en el archivo (y en la aplicación si está abierta) lo que `change` añada o quite. */
function update(change: (library: MyLibrary) => MyLibrary): { library: MyLibrary; aplicacion: boolean } {
  const { library } = sync()
  const wanted = change(library)
  const full = noRoomFor(library, wanted)
  if (full) fail(`No queda sitio en «${full}» de tu biblioteca (caben ${CAPS[full]}): no se guardó nada. Quita alguno (accion «quitar») y vuelve a guardarlo.`)
  const next = tidyLibrary(wanted)
  writeMine(next)
  applyMine(next)
  try {
    if (!appOpen()) throw new Error('cerrada')
    live.ask({ orden: 'biblioteca', accion: 'reemplazar', datos: next })
    return { library: next, aplicacion: true }
  } catch {
    return { library: next, aplicacion: false }
  }
}

const summary = (library: MyLibrary) => ({
  materiales: library.materiales.map((m) => ({ material: m.id, nombre: m.name, tipo: m.material.kind })),
  acabados: library.acabados.map((f) => ({ acabado: f.id, nombre: f.name, colores: f.finish.colors })),
  estilosDeTextos: library.packs.map((p) => ({ estiloDeDosTextos: p.id, nombre: p.name, grupo: p.group, animado: p.animated, textos: p.parts.map((x) => x.title.text.replace(/\r?\n/g, ' ')) })),
  estilosDeTexto: library.estilos.map((s) => ({ estiloDeProyecto: styleId(s.name), nombre: s.name, ...(s.blend ? { fusion: s.blend } : {}) })),
  elementos: library.elementos.filter((e) => e.group !== 'Transiciones').map((e) => ({ elemento: e.id, nombre: e.name, grupo: e.group, capas: e.items.length })),
  transiciones: library.elementos.filter((e) => e.group === 'Transiciones').map((e) => ({ elemento: e.id, nombre: e.name, capas: e.items.length })),
  movimientos: library.movimientos.map((m) => ({ trayecto: m.id, nombre: m.name, claves: m.keys.length })),
  efectos: library.efectos.map((e) => ({ nombre: e.name, partes: e.effects.length })),
  efectosNuevos: library.efectosNuevos.map((e) => ({ efecto: `a-${e.id}`, nombre: e.name, numeros: Object.keys(e.params) })),
  medios: library.medios.map((m) => ({ medio: m.file, nombre: m.name, tipo: m.kind, mb: Math.round(m.bytes / 10000) / 100, enElEquipo: existsSync(mediaPath(m.file)) })),
  fotos: library.imagenes.map((i) => ({ foto: `mi-img:${i.id}`, nombre: i.name, kb: Math.round(i.data.length / 1366) })),
  preajustes: library.preajustes.map((p) => ({ nombre: p.name })),
  curvas: library.curvas.map((c) => ({ nombre: c.name, puntos: c.points.length })),
  plantillas: library.proyectos.map((p) => ({ plantilla: p.id, nombre: p.name })),
  plugins: library.plugins.map((p) => ({ plugin: p.id, nombre: p.nombre, grupo: p.grupo })),
  resumen: describe(library),
})

const answer = (done: { library: MyLibrary; aplicacion: boolean }, extra: Record<string, unknown> = {}) => ({
  ...extra,
  ...summary(done.library),
  archivo: libraryFile(),
  enLaAplicacion: done.aplicacion
    ? 'Sincronizada: ya sale en la aplicación (Texto, Materiales, Plantillas, Gráficos → De plantillas, Animaciones y Plugins).'
    : 'Guardada en el archivo. La aplicación la recibe la próxima vez que una IA la use abierta (o con Texto → Mi biblioteca → Importar).',
})

/** El id con el que se pide un estilo de texto propio: «mi-nombre». */
export const styleId = (name: string): string => `mi-${slugOf(name) || 'sin-nombre'}`

/** Un id libre: «mi-nombre», «mi-nombre-2»… entre todo lo que tiene id. */
function freeId(library: MyLibrary, name: string): string {
  const base = styleId(name)
  const used = new Set([...library.materiales, ...library.packs, ...library.elementos, ...library.movimientos, ...library.acabados, ...library.proyectos, ...library.efectosNuevos].map((x) => x.id))
  let id = base
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`
  return id
}

const need = (name: string): string => name.trim() || fail('Falta «nombre».')

export const listMine = () => answer(sync())

export function saveMaterial(name: string, material: Material): unknown {
  need(name)
  let id = ''
  const done = update((library) => {
    id = freeId(library, name)
    return { ...library, materiales: [...library.materiales, { id, name: name.trim(), material }] }
  })
  return answer(done, { guardado: { material: id, nombre: name.trim() }, uso: `{"material":"${id}"} en una capa de texto o forma.` })
}

/** Un acabado de color: colores en degradado (hasta cuatro), relleno de la forma y resplandor. */
export function saveFinish(name: string, finish: { colors: string[]; paint?: string; glow?: { color: string; size: number; strength: number } }): unknown {
  need(name)
  let id = ''
  const done = update((library) => {
    id = freeId(library, name)
    return { ...library, acabados: [...library.acabados, { id, name: name.trim(), finish }] }
  })
  if (!done.library.acabados.some((f) => f.id === id)) fail('Los colores tienen que ser #rrggbb (de uno a cuatro).')
  return answer(done, { guardado: { acabado: id, nombre: name.trim() }, uso: 'Sale en Materiales → «Mis acabados» y en la biblioteca de materiales por su id.' })
}

/** Dos o más capas de texto de un proyecto, guardadas como un estilo: cada una vuelve a salir en su capa. */
export function savePack(name: string, items: Item[]): unknown {
  need(name)
  const made = packFromItems(name.trim(), items)
  if (!made) fail('Hacen falta al menos dos capas de texto (no formas ni piezas).')
  let id = ''
  const done = update((library) => {
    id = freeId(library, name)
    return { ...library, packs: [...library.packs, { ...made!, id }] }
  })
  return answer(done, { guardado: { estiloDeDosTextos: id, nombre: name.trim(), animado: made!.animated }, uso: `{"estiloDeDosTextos":"${id}","texto":"…","segundoTexto":"…"} (con "animado" no hace falta: sale según se mueva)` })
}

/** El estilo de un texto (su letra, color, animación…) con su modo de fusión, para pedirlo luego con «estiloDeProyecto». */
export function saveTextStyle(name: string, item: Item): unknown {
  need(name)
  if (!item.title || item.title.shape || item.title.graphic) fail('Esa capa no es un texto.')
  const { text: _, ...style } = item.title as Title
  const done = update((library) => ({
    ...library,
    estilos: [...library.estilos.filter((s) => s.name !== name.trim()), { name: name.trim(), style: structuredClone(style), ...(item.blend ? { blend: item.blend } : {}) }],
  }))
  const id = styleId(name)
  return answer(done, { guardado: { estiloDeProyecto: id, nombre: name.trim(), ...(item.blend ? { fusion: item.blend } : {}) }, uso: `{"estiloDeProyecto":"${id}","texto":"…","en":0,"hasta":3}` })
}

const IMAGE_FILE = /\.(png|jpe?g|webp)$/i
const MOST_BYTES = 650_000

/** Una foto de tu equipo como datos que viajan: a lo sumo 1280 de ancho y menos de 650 KB (con FFmpeg se reduce sola). */
function packImage(path: string): string {
  const full = resolve(path)
  if (!existsSync(full) || !IMAGE_FILE.test(full)) fail(`«${path}» no es una foto (png, jpg o webp) que exista.`)
  for (const [width, quality] of [[1280, 82], [1024, 70], [800, 60]]) {
    const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', full, '-vf', `scale='min(${width},iw)':-2`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(quality), '-f', 'webp', '-'], { maxBuffer: 64 * 1024 * 1024 })
    if (!out.error && out.status === 0 && out.stdout.length > 0 && out.stdout.length <= MOST_BYTES) return `data:image/webp;base64,${out.stdout.toString('base64')}`
  }
  // Sin FFmpeg o con una foto que no baja de tamaño: sirve tal cual si ya es pequeña.
  const raw = readFileSync(full)
  if (raw.length > MOST_BYTES) fail(`«${path}» pesa demasiado para viajar en la biblioteca (máximo ${Math.round(MOST_BYTES / 1000)} KB) y no pude reducirla: instala FFmpeg o usa una foto más pequeña.`)
  const type = extname(full).toLowerCase() === '.png' ? 'png' : extname(full).toLowerCase() === '.webp' ? 'webp' : 'jpeg'
  return `data:image/${type};base64,${raw.toString('base64')}`
}

/** Mete una foto en la biblioteca (o reutiliza la que ya estaba igual) y dice con qué id se pide. */
function addImage(library: MyLibrary, path: string, name?: string): { library: MyLibrary; id: string } {
  const data = packImage(path)
  const same = library.imagenes.find((i) => i.data === data)
  if (same) return { library, id: same.id }
  const base = slugOf(name ?? basename(path, extname(path))) || 'foto'
  const taken = new Set(library.imagenes.map((i) => i.id))
  let id = base
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
  const image: MyImage = { id, name: (name ?? basename(path, extname(path))).trim().slice(0, 60) || 'Mi foto', data }
  return { library: { ...library, imagenes: [...library.imagenes, image] }, id }
}

/** Las fotos de tu equipo que usan unas capas pasan a ser fotos de la biblioteca («mi-img:…»); las de muestra se quedan. */
function embedPhotos(library: MyLibrary, items: Item[]): { library: MyLibrary; items: Item[] } {
  let lib = library
  const ids = new Map<string, string>()
  const swap = (path: string): string | undefined => {
    if (/^(muestra|cara|mi-img):/.test(path)) return path
    if (!IMAGE_FILE.test(path) || !existsSync(path)) return undefined
    if (!ids.has(path)) {
      const made = addImage(lib, path)
      lib = made.library
      ids.set(path, made.id)
    }
    return `mi-img:${ids.get(path)}`
  }
  const next = items.map((item) => {
    const t = item.title
    if (!t || (!t.shape?.photo && !t.graphic?.images?.length)) return item
    const copy = structuredClone(item)
    if (copy.title!.shape?.photo) {
      const photo = swap(copy.title!.shape.photo)
      if (photo) copy.title!.shape.photo = photo
      else delete copy.title!.shape.photo
    }
    if (copy.title!.graphic?.images) copy.title!.graphic.images = copy.title!.graphic.images.map(swap).filter((x): x is string => Boolean(x))
    return copy
  })
  return { library: lib, items: next }
}

/** Una foto tuya guardada en la biblioteca: se pone con {"foto":"mi-img:…"} en una forma o pieza, y viaja con todo lo demás. */
export function saveImage(name: string, file: string): unknown {
  need(name)
  let id = ''
  const done = update((library) => {
    const made = addImage(library, file, name.trim())
    id = made.id
    return made.library
  })
  return answer(done, { guardado: { foto: `mi-img:${id}`, nombre: name.trim() }, uso: `{"tipo":"forma","foto":"mi-img:${id}"}; también sirve dentro de elementos y plantillas.` })
}

/** Un efecto nuevo hecho con fórmulas: cada número del efecto sale de una cuenta en t (segundos) y a (intensidad 0..1). */
export function saveNewEffect(name: string, params: Record<string, string>): unknown {
  need(name)
  const bad: string[] = []
  for (const [key, source] of Object.entries(params)) {
    const made = compileFormula(String(source))
    if ('error' in made) bad.push(`${key}: ${made.error}`)
  }
  if (bad.length) fail(`Fórmulas que no valen — ${bad.join('; ')}. Usa t, a, pi, tau, + - * / % ^, comparaciones y funciones como sin, cos, abs, min, max, clamp, mix, hash, beat, tri, saw, si.`)
  let id = ''
  const done = update((library) => {
    id = freeId(library, name)
    return { ...library, efectosNuevos: [...library.efectosNuevos, { id, name: name.trim(), params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) }] }
  })
  if (!done.library.efectosNuevos.some((e) => e.id === id)) fail('Ningún número del efecto es válido: usa nombres como zoom, dx, dy, angle, blur, flash, saturation, hue, fish, zblur… (mira primecut_catalogo «propiedadesAnimables» y la skill).')
  return answer(done, { guardado: { efecto: `a-${id}`, nombre: name.trim() }, uso: `{"efectos":[{"efecto":"a-${id}","fuerza":1}]} en una capa o un ajuste; sale en Efectos → «Mis efectos nuevos» y se exporta como los de fábrica.` })
}

// ---------- Videos, sonidos y fotos grandes: la carpeta «medios» y el paquete .zip ----------

const MEDIA_KINDS: [MyMedia['kind'], RegExp][] = [
  ['video', /\.(mp4|mov|mkv|webm|avi|m4v)$/i],
  ['audio', /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i],
  ['imagen', /\.(png|jpe?g|webp|gif)$/i],
]
const kindOf = (file: string): MyMedia['kind'] | undefined => MEDIA_KINDS.find(([, pattern]) => pattern.test(file))?.[0]

/** Donde viven los videos, sonidos y fotos de la biblioteca: junto al archivo de la biblioteca. */
export const mediaFolder = (): string => join(dirname(libraryFile()), 'medios')

/** La ruta de un medio de la biblioteca («medios/nombre.ext») en el equipo. */
export const mediaPath = (file: string): string => join(dirname(libraryFile()), ...file.split('/'))

/** El resumen de un archivo (para no guardar dos veces el mismo): su tamaño y SHA-1, leído por trozos. */
function fingerprint(path: string): string {
  const hash = createHash('sha1')
  const fd = openSync(path, 'r')
  try {
    const chunk = Buffer.alloc(1 << 20)
    for (let n = readSync(fd, chunk, 0, chunk.length, null); n > 0; n = readSync(fd, chunk, 0, chunk.length, null)) hash.update(chunk.subarray(0, n))
  } finally {
    closeSync(fd)
  }
  return `${statSync(path).size}:${hash.digest('hex')}`
}

/** Copia un video, sonido o foto a la carpeta «medios» (si ya hay uno idéntico, lo reutiliza) y dice con qué ruta se pide. */
function addMedia(library: MyLibrary, path: string, name?: string): { library: MyLibrary; file: string } {
  const full = resolve(path)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  const kind = kindOf(full) ?? fail(`«${basename(full)}» no es un video, sonido ni foto que se pueda guardar (mp4, mov, mkv, webm, mp3, wav, m4a, png, jpg, webp…).`)
  if (statSync(full).size >= 4_000_000_000) fail('Un archivo de 4 GB o más no cabe en un paquete de biblioteca.')
  const print = fingerprint(full)
  mkdirSync(mediaFolder(), { recursive: true })
  for (const known of library.medios) {
    const there = mediaPath(known.file)
    if (existsSync(there) && statSync(there).size === statSync(full).size && fingerprint(there) === print) return { library, file: known.file }
  }
  const ext = extname(full).toLowerCase()
  const base = slugOf(name ?? basename(full, extname(full))) || 'medio'
  const taken = new Set(library.medios.map((m) => m.file))
  let file = `medios/${base}${ext}`
  for (let n = 2; taken.has(file) || existsSync(mediaPath(file)); n++) file = `medios/${base}-${n}${ext}`
  copyFileSync(full, mediaPath(file))
  const media: MyMedia = { id: slugOf(basename(file, ext)), name: (name ?? basename(full, extname(full))).trim().slice(0, 60) || 'Medio', kind, file, bytes: statSync(full).size }
  return { library: { ...library, medios: [...library.medios, media] }, file }
}

/** Guarda un video, un sonido o una foto grande en la biblioteca: viaja en el paquete .zip y lo pueden pedir las plantillas. */
export function saveMedia(name: string, file: string): unknown {
  need(name)
  let saved = ''
  const done = update((library) => {
    const made = addMedia(library, file, name.trim())
    saved = made.file
    return made.library
  })
  return answer(done, { guardado: { medio: saved, nombre: name.trim() }, uso: 'Lo piden las plantillas que guardes con este archivo en el proyecto (guardarPlantilla); viaja en el paquete .zip (exportar).' })
}

/** La plantilla propia escrita como un proyecto nuevo, con sus videos y sonidos de la carpeta «medios» (todo lo que tiene viaja). */
export function projectFromTemplate(id: string, target: string, how: { name?: string; overwrite?: boolean } = {}): { file: string; faltan: string[] } | null {
  const own = readMine().proyectos.find((p) => p.id === id)
  if (!own) return null
  const full = resolve(target)
  if (existsSync(full) && !how.overwrite) fail(`Ya existe ${full}. Elige otro nombre o pide sobrescribirlo.`)
  const faltan: string[] = []
  const data = structuredClone(own.data) as typeof own.data & { name?: string }
  data.media = data.media.map((path) => {
    const there = mediaPath(path)
    if (!existsSync(there)) faltan.push(path)
    return there
  })
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, JSON.stringify({ ...data, ...(how.name ? { name: how.name } : {}) }))
  return { file: full, faltan }
}

/** El mismo contenido que un paquete, sin los archivos grandes: para saber qué falta. */
const missingMedia = (library: MyLibrary): string[] => library.medios.filter((m) => !existsSync(mediaPath(m.file))).map((m) => m.file)

const PACKAGE = /\.(zip|primecutlib)$/i

/** Escribe el paquete: `biblioteca.json` y, en `medios/`, cada archivo de la biblioteca (por trozos, sin cargarlos enteros). */
function writePackage(path: string, library: MyLibrary): { archivos: number; bytes: number } {
  const out = openSync(path, 'w')
  const entries: { name: string; crc: number; size: number; offset: number }[] = []
  let offset = 0
  const put = (bytes: Uint8Array) => {
    writeSync(out, bytes)
    offset += bytes.length
  }
  try {
    const jobs: { name: string; read: () => Buffer | null; size: number; crc: number }[] = []
    const json = Buffer.from(JSON.stringify(library, null, 2))
    jobs.push({ name: 'biblioteca.json', read: () => json, size: json.length, crc: crc32(json) })
    for (const m of library.medios) {
      const there = mediaPath(m.file)
      if (!existsSync(there)) continue
      let crc = 0
      const fd = openSync(there, 'r')
      try {
        const chunk = Buffer.alloc(1 << 20)
        for (let n = readSync(fd, chunk, 0, chunk.length, null); n > 0; n = readSync(fd, chunk, 0, chunk.length, null)) crc = crc32(chunk.subarray(0, n), crc)
      } finally {
        closeSync(fd)
      }
      jobs.push({ name: m.file, read: () => null, size: statSync(there).size, crc })
    }
    for (const job of jobs) {
      entries.push({ name: job.name, crc: job.crc, size: job.size, offset })
      put(localHeader(job.name, job.crc, job.size))
      const whole = job.read()
      if (whole) put(whole)
      else {
        const fd = openSync(mediaPath(job.name), 'r')
        try {
          const chunk = Buffer.alloc(1 << 20)
          for (let n = readSync(fd, chunk, 0, chunk.length, null); n > 0; n = readSync(fd, chunk, 0, chunk.length, null)) put(chunk.subarray(0, n))
        } finally {
          closeSync(fd)
        }
      }
      if (offset >= 4_000_000_000) fail('El paquete pasa de 4 GB: guarda menos videos en la biblioteca.')
    }
    put(directory(entries))
  } finally {
    closeSync(out)
  }
  return { archivos: entries.length, bytes: offset }
}

/** Lee un paquete: devuelve la biblioteca que trae y deja sus archivos en la carpeta «medios». */
function readPackage(path: string): { raw: unknown; extraidos: number } {
  const fd = openSync(path, 'r')
  try {
    const total = statSync(path).size
    const at = (offset: number, length: number): Uint8Array => {
      const buffer = Buffer.alloc(length)
      readSync(fd, buffer, 0, length, offset)
      return buffer
    }
    const entries = readDirectory(at(Math.max(0, total - 70000), Math.min(total, 70000)), at, total)
    const entry = entries.find((e) => e.name === 'biblioteca.json') ?? fail('El paquete no trae «biblioteca.json»: no es un paquete de biblioteca de Prime Cut Pro.')
    const bytesOf = (e: ZipEntry): Buffer => {
      const start = dataStart(e, at(e.offset, 30))
      const stored = Buffer.from(at(start, e.stored))
      const data = e.method === 0 ? stored : e.method === 8 ? inflateRawSync(stored) : fail(`«${e.name}» está comprimido de una forma que no se admite.`)
      if (crc32(data) !== e.crc) fail(`«${e.name}» está dañado (no coincide su CRC).`)
      return data
    }
    const raw = JSON.parse(bytesOf(entry).toString('utf8')) as unknown
    mkdirSync(mediaFolder(), { recursive: true })
    let extracted = 0
    for (const e of entries) {
      // Solo archivos planos de «medios/»: así nada se escribe fuera de esa carpeta.
      if (!MEDIA_PATH.test(e.name) || !safeName(e.name) || !kindOf(e.name)) continue
      const target = mediaPath(e.name)
      if (existsSync(target) && statSync(target).size === e.size) continue
      if (e.method === 0) {
        const start = dataStart(e, at(e.offset, 30))
        const output = openSync(target, 'w')
        try {
          let crc = 0
          for (let done = 0; done < e.size; done += 1 << 20) {
            const chunk = Buffer.from(at(start + done, Math.min(1 << 20, e.size - done)))
            crc = crc32(chunk, crc)
            writeSync(output, chunk)
          }
          if (crc !== e.crc) fail(`«${e.name}» está dañado (no coincide su CRC).`)
        } finally {
          closeSync(output)
        }
      } else writeFileSync(target, bytesOf(e))
      extracted++
    }
    return { raw, extraidos: extracted }
  } finally {
    closeSync(fd)
  }
}

/** Capas de un proyecto (textos, formas, piezas y ajustes) guardadas como un elemento o una transición, para ponerlas enteras con «elemento». */
export function saveElement(name: string, group: MyElementGroup, items: Item[], ratio: string): unknown {
  need(name)
  let made: ReturnType<typeof elementFromItems> = null
  let id = ''
  const done = update((library) => {
    // Las fotos que lleven las capas viajan dentro de la biblioteca.
    const withPhotos = embedPhotos(library, items)
    made = elementFromItems(name.trim(), group, withPhotos.items, ratio)
    if (!made) fail('Hacen falta capas de texto, forma, pieza o ajuste (no videos), hasta 60.')
    id = freeId(withPhotos.library, name)
    return { ...withPhotos.library, elementos: [...withPhotos.library.elementos, { ...made!, id }] }
  })
  return answer(done, {
    guardado: { elemento: id, nombre: name.trim(), grupo: group, capas: (made as unknown as { items: unknown[] }).items.length },
    uso: `{"elemento":"${id}","en":segundo}: entran todas sus capas. ${group === 'Transiciones' ? 'Una transición son sus capas de ajuste (efectos de cámara, brillo, desenfoque) y su velo: ponla en el corte.' : ''}`.trim(),
  })
}

/** El movimiento de entrada de una capa (las claves de su primer segundo y medio), para pedirlo como «trayecto». */
export function saveMove(name: string, item: Item): unknown {
  need(name)
  const made = moveFromItem(name.trim(), item)
  if (!made) fail('Esa capa no tiene al menos dos claves de movimiento en su primer segundo y medio.')
  let id = ''
  const done = update((library) => {
    id = freeId(library, name)
    return { ...library, movimientos: [...library.movimientos, { ...made!, id }] }
  })
  return answer(done, { guardado: { trayecto: id, nombre: name.trim() }, uso: 'Sale en Animaciones y se pide con el catálogo «recorridos».' })
}

/** Los efectos puestos en una capa, guardados juntos con su fuerza, velocidad, color y zona. */
export function saveEffect(name: string, item: Item): unknown {
  need(name)
  if (!item.effects?.length) fail('Esa capa no tiene efectos puestos.')
  const done = update((library) => ({ ...library, efectos: [...library.efectos.filter((e) => e.name !== name.trim()), { name: name.trim(), effects: cleanStack(item.effects!) }] }))
  return answer(done, { guardado: { efecto: name.trim(), partes: item.effects!.length }, uso: 'En la aplicación sale en Efectos → Mis efectos.' })
}

/** Los ajustes de un clip (aspecto, fusión, opacidad, color, filtro y efectos), para aplicarlos a otros. */
export function savePreset(name: string, item: Item): unknown {
  need(name)
  const { look, blend, opacity, color, filter, effects } = item
  const values = JSON.parse(JSON.stringify({ look, blend, opacity, color, filter, effects })) as Record<string, unknown>
  const done = update((library) => ({ ...library, preajustes: [...library.preajustes.filter((p) => p.name !== name.trim()), { name: name.trim(), values }] }))
  return answer(done, { guardado: { preajuste: name.trim() } })
}

/** Una curva de velocidad: puntos [posición 0..1, velocidad, curvatura del tramo -1..1 (opcional)]. */
export function saveCurve(name: string, points: Curve): unknown {
  need(name)
  const done = update((library) => ({ ...library, curvas: [...library.curvas.filter((c) => c.name !== name.trim()), { name: name.trim(), points }] }))
  if (!done.library.curvas.some((c) => c.name === name.trim())) fail('La curva necesita al menos dos puntos [posición, velocidad].')
  return answer(done, { guardado: { curva: styleId(name), nombre: name.trim() }, uso: `{"curvaDeVelocidad":"${styleId(name)}"} en una capa de video; sale en el catálogo «curvasDeVelocidad» y, en la aplicación, en Velocidad → Mis curvas.` })
}

/**
 * Un proyecto (los datos de un .primecut) como plantilla de la biblioteca: lo dibujado, sus fotos («mi-img:…») y sus videos y
 * sonidos, que se copian a la carpeta «medios». Con rutas de este equipo: nunca viajan, solo las de la biblioteca.
 */
function absorbProject(library: MyLibrary, name: string, note: string, data: unknown): { library: MyLibrary; id: string } {
  // Las fotos que usan las capas dibujadas pasan a ser fotos de la biblioteca (los videos y sonidos no viajan).
  const project = data as { media?: string[]; clips?: { title?: Title }[]; items?: { title?: Title }[] }
  const media = project.media ?? []
  const swapped = embedPhotos(
    library,
    [...(project.clips ?? []), ...(project.items ?? [])].map((c) => c as unknown as Item).map((c) => {
      const t = c.title
      if (!t) return c
      const at = (value: string | undefined) => (value !== undefined && /^\d+$/.test(value) ? media[Number(value)] : value)
      return { ...c, title: { ...t, ...(t.shape ? { shape: { ...t.shape, photo: at(t.shape.photo) } } : {}), ...(t.graphic ? { graphic: { ...t.graphic, images: t.graphic.images?.map((i) => at(i) ?? i) } } : {}) } }
    }),
  )
  const cut = (project.clips ?? []).length
  // Los videos, sonidos y fotos que usan las capas viajan en la carpeta «medios» de la biblioteca.
  let lib = swapped.library
  const used = new Set<number>()
  for (const c of [...(project.clips ?? []), ...(project.items ?? [])] as unknown as { media?: number }[]) if (typeof c.media === 'number' && c.media >= 0) used.add(c.media)
  const localized = media.map((path, n) => {
    if (!used.has(n)) return ''
    if (MEDIA_PATH.test(path)) return path
    try {
      const made = addMedia(lib, path)
      lib = made.library
      return made.file
    } catch {
      return ''
    }
  })
  const rewritten = {
    ...project,
    media: localized,
    clips: (project.clips ?? []).map((c, n) => (swapped.items[n]?.title ? { ...c, title: swapped.items[n].title } : c)),
    items: (project.items ?? []).map((c, n) => (swapped.items[cut + n]?.title ? { ...c, title: swapped.items[cut + n].title } : c)),
  }
  const made = projectFromFile(name.trim(), note, rewritten as never)
  if (!made) fail('Ese proyecto no se puede guardar como plantilla: no tiene capas dibujadas o pasa de 3 MB.')
  const id = freeId(lib, name)
  return { library: { ...lib, proyectos: [...lib.proyectos, { ...made!, id }] }, id }
}

/** Un proyecto entero como plantilla: lo dibujado, sus fotos y sus videos y sonidos (viajan en el paquete .zip). */
export function saveProject(name: string, note: string, file: string): unknown {
  need(name)
  let data: unknown
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fail(`No pude leer el proyecto ${file}.`)
  }
  let id = ''
  const done = update((library) => {
    const made = absorbProject(library, name, note, data)
    id = made.id
    return made.library
  })
  return answer(done, { guardado: { plantilla: id, nombre: name.trim() }, uso: `primecut_desde_plantilla con id «${id}»; en la aplicación sale la primera en Plantillas.` })
}

/** Una biblioteca de otra persona o de otra IA: un archivo JSON o un paquete .zip (con sus videos, sonidos y fotos). Se suma a la propia. */
export function importFile(path: string): unknown {
  const full = resolve(path)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  let raw: unknown
  let extracted = 0
  try {
    const head = Buffer.alloc(2)
    const fd = openSync(full, 'r')
    try {
      readSync(fd, head, 0, 2, 0)
    } finally {
      closeSync(fd)
    }
    if (head.toString('latin1') === 'PK') {
      const read = readPackage(full)
      raw = read.raw
      extracted = read.extraidos
    } else raw = JSON.parse(readFileSync(full, 'utf8'))
  } catch (e) {
    if (e instanceof UsageError) throw e
    return fail(`No pude leer ${path} como una biblioteca (JSON o paquete .zip): ${(e as Error).message}`)
  }
  const more = tidyLibrary(raw)
  if (describe(more) === 'nada') fail('Ese archivo no trae nada que se pueda usar (¿es una biblioteca de Prime Cut Pro?).')
  const done = update((library) => mergeLibrary(library, more))
  const faltan = missingMedia(done.library)
  return answer(done, {
    importado: describe(more),
    ...(extracted ? { archivosDelPaquete: extracted } : {}),
    ...(faltan.length ? { sinArchivo: faltan, aviso: 'Esos videos, sonidos o fotos no están en este equipo: importa el paquete .zip (no solo el JSON) para traerlos.' } : {}),
  })
}

/** Deja toda la biblioteca propia en un archivo, para pasársela a otra persona (o a otra IA): .zip con sus videos y sonidos, o solo el JSON. */
export function exportFile(path: string): unknown {
  const { library } = sync()
  const full = resolve(path)
  mkdirSync(dirname(full), { recursive: true })
  if (PACKAGE.test(full)) {
    const made = writePackage(full, library)
    return { exportado: full, contiene: describe(library), archivos: made.archivos, mb: Math.round(made.bytes / 10000) / 100, paquete: 'biblioteca.json y medios/ dentro de un .zip: se importa con «importar».', ...(missingMedia(library).length ? { sinArchivo: missingMedia(library) } : {}) }
  }
  writeFileSync(full, JSON.stringify(library, null, 2))
  return { exportado: full, contiene: describe(library), ...(library.medios.length ? { aviso: `El JSON no lleva los ${library.medios.length} videos, sonidos o fotos grandes: para que viajen, exporta a un archivo .zip.` } : {}) }
}

/** Quita lo que tenga ese id (o ese nombre, en estilos, efectos, preajustes y curvas). */
export function removeMine(id: string): unknown {
  const before = readMine()
  const done = update((library) => ({
    ...library,
    materiales: library.materiales.filter((m) => m.id !== id),
    packs: library.packs.filter((p) => p.id !== id),
    estilos: library.estilos.filter((s) => s.name !== id && styleId(s.name) !== id),
    elementos: library.elementos.filter((e) => e.id !== id),
    movimientos: library.movimientos.filter((m) => m.id !== id),
    acabados: library.acabados.filter((f) => f.id !== id),
    efectos: library.efectos.filter((e) => e.name !== id),
    preajustes: library.preajustes.filter((p) => p.name !== id),
    curvas: library.curvas.filter((c) => c.name !== id),
    proyectos: library.proyectos.filter((p) => p.id !== id),
    efectosNuevos: library.efectosNuevos.filter((e) => e.id !== id && `a-${e.id}` !== id),
    medios: library.medios.filter((m) => m.id !== id && m.file !== id),
    imagenes: library.imagenes.filter((i) => i.id !== id && `mi-img:${i.id}` !== id),
    plugins: library.plugins.filter((p) => p.id !== id),
  }))
  // Un archivo que ya no tiene ni lista ni plantilla que lo pida se borra de la carpeta «medios».
  for (const old of before.medios.filter((m) => !done.library.medios.some((x) => x.file === m.file))) rmSync(mediaPath(old.file), { force: true })
  return answer(done, { quitado: id })
}

/** Un estilo propio de varios textos, listo para colocar. */
export function minePack(id: string): MyPack | undefined {
  return readMine().packs.find((p) => p.id === id)
}

/** Las curvas de velocidad propias, con el id con el que se piden («mi-nombre») como las de siempre. */
export const mineCurves = (): { id: string; name: string; points: Curve }[] => readMine().curvas.map((c) => ({ id: styleId(c.name), name: c.name, points: c.points }))

/** Un estilo de texto propio, como una capa de texto de muestra (con su fusión). */
export function mineText(id: string): { title: Title; blend?: string } | undefined {
  const found = readMine().estilos.find((s) => styleId(s.name) === id || s.name === id)
  return found ? { title: { ...structuredClone(found.style), text: 'Texto' } as Title, ...(found.blend ? { blend: found.blend } : {}) } : undefined
}

/** Un plugin ya revisado (ver agent/plugins.ts): si había uno propio con el mismo id, lo sustituye. */
export function savePluginDef(plugin: PluginDef): Record<string, unknown> {
  const done = update((library) => ({ ...library, plugins: [...library.plugins.filter((p) => p.id !== plugin.id), plugin] }))
  return answer(done)
}
export { materialPreset, myPackItems }
