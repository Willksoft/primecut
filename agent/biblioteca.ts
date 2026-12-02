/**
 * La biblioteca propia (ver ui/src/model/mylibrary.ts) vista desde las herramientas: un archivo JSON en
 * Documentos\Prime Cut Pro\Biblioteca propia, que se sincroniza con la aplicación cuando está abierta con el control
 * por IA encendido (lo que hay en la aplicación y en el archivo se une en los dos sitios). Todo lo que se guarda
 * aquí sale también en los catálogos de las herramientas y se pide por su id, igual que lo que trae la aplicación:
 * materiales, acabados, estilos de texto (con su fusión) y de varios textos, elementos y transiciones, movimientos,
 * efectos, preajustes, curvas de velocidad y plantillas (proyectos enteros). Se exporta e importa como un solo archivo.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { compileFormula } from '../ui/src/model/formula.ts'
import { applyMine } from '../ui/src/model/minelib.ts'
import type { Material } from '../ui/src/model/material.ts'
import {
  describe,
  elementFromItems,
  emptyLibrary,
  materialPreset,
  mergeLibrary,
  moveFromItem,
  myPackItems,
  packFromItems,
  projectFromFile,
  slugOf,
  tidyLibrary,
  type MyElementGroup,
  type MyImage,
  type MyLibrary,
  type MyPack,
} from '../ui/src/model/mylibrary.ts'
import { cleanStack } from '../ui/src/model/myeffects.ts'
import type { Item } from '../ui/src/model/connected.ts'
import type { Title } from '../ui/src/model/title.ts'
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
    const app = tidyLibrary(live.ask({ orden: 'biblioteca', accion: 'leer' }))
    const merged = mergeLibrary(app, mine)
    // Lo que la persona guardó en la aplicación y lo que dejó una IA en el archivo quedan en los dos sitios.
    live.ask({ orden: 'biblioteca', accion: 'reemplazar', datos: merged })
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
  const next = tidyLibrary(change(library))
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
  fotos: library.imagenes.map((i) => ({ foto: `mi-img:${i.id}`, nombre: i.name, kb: Math.round(i.data.length / 1366) })),
  preajustes: library.preajustes.map((p) => ({ nombre: p.name })),
  curvas: library.curvas.map((c) => ({ nombre: c.name, puntos: c.points.length })),
  plantillas: library.proyectos.map((p) => ({ plantilla: p.id, nombre: p.name })),
  resumen: describe(library),
})

const answer = (done: { library: MyLibrary; aplicacion: boolean }, extra: Record<string, unknown> = {}) => ({
  ...extra,
  ...summary(done.library),
  archivo: libraryFile(),
  enLaAplicacion: done.aplicacion
    ? 'Sincronizada: ya sale en la aplicación (Texto, Materiales, Proyectos y su biblioteca, Animaciones).'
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

/** Una curva de velocidad: puntos [posición 0..1, velocidad]. */
export function saveCurve(name: string, points: [number, number][]): unknown {
  need(name)
  const done = update((library) => ({ ...library, curvas: [...library.curvas.filter((c) => c.name !== name.trim()), { name: name.trim(), points }] }))
  if (!done.library.curvas.some((c) => c.name === name.trim())) fail('La curva necesita al menos dos puntos [posición, velocidad].')
  return answer(done, { guardado: { curva: styleId(name), nombre: name.trim() }, uso: `{"curvaDeVelocidad":"${styleId(name)}"} en una capa de video; sale en el catálogo «curvasDeVelocidad» y, en la aplicación, en Velocidad → Mis curvas.` })
}

/** Un proyecto entero como plantilla (solo lo dibujado: textos, formas, piezas y ajustes; sin fotos ni videos). */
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
    const rewritten = {
      ...project,
      clips: (project.clips ?? []).map((c, n) => (swapped.items[n]?.title ? { ...c, title: swapped.items[n].title } : c)),
      items: (project.items ?? []).map((c, n) => (swapped.items[cut + n]?.title ? { ...c, title: swapped.items[cut + n].title } : c)),
    }
    const made = projectFromFile(name.trim(), note, rewritten as never)
    if (!made) fail('Ese proyecto no se puede guardar como plantilla: no tiene capas dibujadas o pasa de 3 MB.')
    id = freeId(swapped.library, name)
    return { ...swapped.library, proyectos: [...swapped.library.proyectos, { ...made!, id }] }
  })
  return answer(done, { guardado: { plantilla: id, nombre: name.trim() }, uso: `primecut_desde_plantilla con id «${id}»; en la aplicación sale la primera en Proyectos.` })
}

/** Una biblioteca de otra persona o de otra IA (un archivo JSON): se suma a la propia. */
export function importFile(path: string): unknown {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(resolve(path), 'utf8'))
  } catch {
    return fail(`No pude leer ${path} como una biblioteca (JSON).`)
  }
  const more = tidyLibrary(raw)
  if (describe(more) === 'nada') fail('Ese archivo no trae nada que se pueda usar (¿es una biblioteca de Prime Cut Pro?).')
  const done = update((library) => mergeLibrary(library, more))
  return answer(done, { importado: describe(more) })
}

/** Deja toda la biblioteca propia en un archivo, para pasársela a otra persona (o a otra IA). */
export function exportFile(path: string): unknown {
  const { library } = sync()
  const full = resolve(path)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, JSON.stringify(library, null, 2))
  return { exportado: full, contiene: describe(library) }
}

/** Quita lo que tenga ese id (o ese nombre, en estilos, efectos, preajustes y curvas). */
export function removeMine(id: string): unknown {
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
    imagenes: library.imagenes.filter((i) => i.id !== id && `mi-img:${i.id}` !== id),
  }))
  return answer(done, { quitado: id })
}

/** Un estilo propio de varios textos, listo para colocar. */
export function minePack(id: string): MyPack | undefined {
  return readMine().packs.find((p) => p.id === id)
}

/** Las curvas de velocidad propias, con el id con el que se piden («mi-nombre») como las de siempre. */
export const mineCurves = (): { id: string; name: string; points: [number, number][] }[] => readMine().curvas.map((c) => ({ id: styleId(c.name), name: c.name, points: c.points }))

/** Un estilo de texto propio, como una capa de texto de muestra (con su fusión). */
export function mineText(id: string): { title: Title; blend?: string } | undefined {
  const found = readMine().estilos.find((s) => styleId(s.name) === id || s.name === id)
  return found ? { title: { ...structuredClone(found.style), text: 'Texto' } as Title, ...(found.blend ? { blend: found.blend } : {}) } : undefined
}

export { materialPreset, myPackItems }
