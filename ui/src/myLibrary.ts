/**
 * La biblioteca propia dentro de la aplicación (ver model/mylibrary.ts): se guarda en el almacén del navegador. Los estilos de
 * texto y los efectos propios viven en sus almacenes de siempre («Mis estilos», «Mis efectos»); el resto, aquí.
 */
import { create } from 'zustand'
import type { Item } from './model/connected'
import { applyMine } from './model/minelib'
import {
  CAPS,
  counts,
  elementFromItems,
  emptyLibrary,
  mergeLibrary,
  moveFromItem,
  packFromItems,
  projectFromFile,
  slugOf,
  tidyLibrary,
  type MyElementGroup,
  type MyLibrary,
} from './model/mylibrary'
import type { Macro } from './model/macro'
import type { ProjectFile } from './model/project'
import type { Title } from './model/title'
import { registerMyImages } from './media/myimages'
import { useMyCurves } from './myCurves'
import { useMyEffects } from './myEffects'
import { useMyElements } from './myElements'
import { addMacros, useMacros } from './myMacros'
import { usePresets } from './myPresets'
import { useMyTemplates } from './myTemplates'
import { useMyStyles } from './myStyles'

const KEY = 'my-library'

/** Lo que guarda este almacén: todo menos lo que ya tiene el suyo (estilos de texto, efectos, preajustes, curvas). */
export type Stored = Omit<MyLibrary, 'version' | 'estilos' | 'efectos' | 'preajustes' | 'curvas'>
const none = (): Stored => {
  const { materiales, packs, elementos, movimientos, acabados, proyectos, efectosNuevos, imagenes, medios, plugins } = emptyLibrary()
  return { materiales, packs, elementos, movimientos, acabados, proyectos, efectosNuevos, imagenes, medios, plugins }
}

function stored(): Stored {
  try {
    const { materiales, packs, elementos, movimientos, acabados, proyectos, efectosNuevos, imagenes, medios, plugins } = tidyLibrary(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
    return { materiales, packs, elementos, movimientos, acabados, proyectos, efectosNuevos, imagenes, medios, plugins }
  } catch {
    return none()
  }
}

export const useMyLibrary = create<Stored>()(() => stored())
applyMine(useMyLibrary.getState())
void registerMyImages(useMyLibrary.getState().imagenes)

const total = (s: Stored) => Object.values(s).reduce((sum, list) => sum + list.length, 0)

function keep(all: Stored): void {
  // Solo lo que guarda este almacén (a veces llega la biblioteca entera, con lo que guardan los demás).
  const { materiales, packs, elementos, movimientos, acabados, proyectos, efectosNuevos, imagenes, medios, plugins } = all
  const next: Stored = { materiales, packs, elementos, movimientos, acabados, proyectos, efectosNuevos, imagenes, medios, plugins }
  try {
    if (total(next)) localStorage.setItem(KEY, JSON.stringify({ version: 2, ...next }))
    else localStorage.removeItem(KEY)
  } catch {
    // Sin sitio en el almacén (un proyecto muy grande): se queda en memoria hasta cerrar.
  }
  // Primero lo que ven los demás y luego el aviso: quien se repinta al cambiar ya encuentra lo nuevo.
  applyMine(next)
  void registerMyImages(next.imagenes)
  useMyLibrary.setState(next)
}

/** Lo de «Mis elementos» (Gráficos), que ya tenía su almacén, pasa también como elemento de la biblioteca. */
const legacyElements = (): Stored['elementos'] =>
  useMyElements
    .getState()
    .list.map((e) => elementFromItems(e.name, 'Interfaz', e.items, '16:9'))
    .filter((e): e is NonNullable<typeof e> => e !== null)

/** Todo junto, como se exporta y como lo lee una IA: cada cosa sale de su almacén («Mis estilos», «Mis efectos», «Mis preajustes», «Mis curvas»). */
export function currentLibrary(): MyLibrary & { macros?: Macro[]; plantillasPropias?: { name: string; file: unknown }[] } {
  const mine = useMyLibrary.getState()
  return {
    version: 2,
    ...mine,
    elementos: mergeLibrary({ ...emptyLibrary(), elementos: legacyElements() }, { ...emptyLibrary(), elementos: mine.elementos }).elementos,
    estilos: useMyStyles.getState().list,
    efectos: useMyEffects.getState().list,
    preajustes: usePresets.getState().list as MyLibrary['preajustes'],
    curvas: useMyCurves.getState().list,
    macros: useMacros.getState().list,
    // «Mis plantillas» (con archivos de este equipo): la herramienta de las IA las pasa a la biblioteca con sus videos y sonidos.
    plantillasPropias: useMyTemplates.getState().list,
  }
}

function setStyles(list: MyLibrary['estilos']): void {
  if (list.length) localStorage.setItem('my-styles', JSON.stringify(list))
  else localStorage.removeItem('my-styles')
  useMyStyles.setState({ list })
}

function setEffects(list: MyLibrary['efectos']): void {
  if (list.length) localStorage.setItem('my-effects', JSON.stringify(list))
  else localStorage.removeItem('my-effects')
  useMyEffects.setState({ list })
}

function setPresets(list: MyLibrary['preajustes']): void {
  if (list.length) localStorage.setItem('my-presets', JSON.stringify(list))
  else localStorage.removeItem('my-presets')
  usePresets.setState({ list: list as never })
}

function setCurves(list: MyLibrary['curvas']): void {
  if (list.length) localStorage.setItem('my-curves', JSON.stringify(list))
  else localStorage.removeItem('my-curves')
  useMyCurves.setState({ list })
}

/** Suma lo que llega (un archivo o una IA) a lo que ya hay. Devuelve cuántas cosas de cada clase entraron. */
export function addToLibrary(raw: unknown): ReturnType<typeof counts> & { macros: number } {
  const more = tidyLibrary(raw)
  const merged = mergeLibrary(currentLibrary(), more)
  keep(merged)
  setStyles(merged.estilos)
  setEffects(merged.efectos)
  setPresets(merged.preajustes)
  setCurves(merged.curvas)
  return { ...counts(more), macros: addMacros((raw as { macros?: unknown } | null)?.macros) }
}

/** Deja la biblioteca exactamente como llega (para que la IA y la aplicación tengan la misma). */
export function replaceLibrary(raw: unknown): void {
  const lib = tidyLibrary(raw)
  keep(lib)
  setStyles(lib.estilos)
  setEffects(lib.efectos)
  setPresets(lib.preajustes)
  setCurves(lib.curvas)
}

type Kind = 'materiales' | 'packs' | 'elementos' | 'movimientos' | 'acabados' | 'proyectos' | 'efectosNuevos' | 'imagenes' | 'medios' | 'plugins'
export function removeMine(kind: Kind, id: string): void {
  const now = useMyLibrary.getState()
  keep({ ...now, [kind]: (now[kind] as { id: string }[]).filter((x) => x.id !== id) })
}

/** Un nombre libre: «Mi elemento», «Mi elemento 2»… */
function free(base: string, taken: string[]): string {
  const used = new Set(taken)
  let name = base
  for (let n = 2; used.has(`mi-${slugOf(name)}`); n++) name = `${base} ${n}`
  return name
}

/** Lo que se dice cuando no cabe nada más de esa clase, o null si aún hay sitio. */
export const fullNote = (kind: 'packs' | 'elementos' | 'movimientos' | 'proyectos'): string | null =>
  useMyLibrary.getState()[kind].length < CAPS[kind] ? null : `Tu biblioteca está llena (caben ${CAPS[kind]}): quita alguno y vuelve a guardarlo.`

/** Guarda como estilo propio las capas de texto elegidas (dos o más, de abajo arriba). */
export function savePack(items: Item[]): string | null {
  const now = useMyLibrary.getState()
  if (fullNote('packs')) return null
  const made = packFromItems(free('Mi estilo de textos', now.packs.map((p) => p.id)), items)
  if (!made) return null
  keep({ ...now, packs: [...now.packs, made] })
  return made.name
}

/** Guarda las capas elegidas como un elemento (o una transición): se pone entero donde se quiera desde «Proyectos». */
export function saveElement(items: Item[], group: MyElementGroup, ratio: string): string | null {
  const now = useMyLibrary.getState()
  if (fullNote('elementos')) return null
  const made = elementFromItems(free(group === 'Transiciones' ? 'Mi transición' : 'Mi elemento', now.elementos.map((e) => e.id)), group, items, ratio)
  if (!made) return null
  keep({ ...now, elementos: [...now.elementos, made] })
  return made.name
}

/** Guarda el movimiento de entrada (las claves del primer segundo y medio) de una capa. */
export function saveMove(item: Item): string | null {
  const now = useMyLibrary.getState()
  if (fullNote('movimientos')) return null
  const made = moveFromItem(free('Mi movimiento', now.movimientos.map((m) => m.id)), item)
  if (!made) return null
  keep({ ...now, movimientos: [...now.movimientos, made] })
  return made.name
}

/** Una foto abierta como datos que viajan (webp, a lo sumo 1280 de ancho y menos de 900 mil caracteres), o null si no se puede reducir. */
async function encodePicture(bitmap: ImageBitmap): Promise<string | null> {
  for (const [width, quality] of [[1280, 0.82], [1024, 0.7], [800, 0.6]]) {
    const scale = Math.min(1, width / bitmap.width)
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await canvas.convertToBlob({ type: 'image/webp', quality })
    const data = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsDataURL(blob)
    })
    if (data.startsWith('data:image/webp') && data.length <= 880_000) return data
  }
  return null
}

/**
 * Guarda el proyecto entero como plantilla: lo dibujado (textos, formas, piezas y ajustes) y las fotos que usa, que viajan
 * dentro de la biblioteca («mi-img:…»). Los videos y sonidos no viajan. `bitmapOf` da la foto abierta de un archivo del proyecto.
 */
export async function saveProject(file: ProjectFile, bitmapOf: (path: string) => ImageBitmap | undefined, poster = 0): Promise<string | null> {
  const now = useMyLibrary.getState()
  if (fullNote('proyectos')) return null
  const label = free('Mi plantilla', now.proyectos.map((p) => p.id))
  const images = [...now.imagenes]
  const swapped = new Map<string, string>()
  const swap = async (index: string | undefined): Promise<string | undefined> => {
    if (index === undefined || !/^\d+$/.test(index)) return index
    const path = file.media[Number(index)]
    if (!path) return undefined
    if (swapped.has(path)) return swapped.get(path)
    const bitmap = bitmapOf(path)
    const data = bitmap ? await encodePicture(bitmap) : null
    if (!data) return undefined
    const known = images.find((i) => i.data === data)
    let id = known?.id
    if (!id) {
      const base = slugOf(path.split(/[\\/]/).pop()!.replace(/\.[^.]+$/, '')) || 'foto'
      id = base
      for (let n = 2; images.some((i) => i.id === id); n++) id = `${base}-${n}`
      images.push({ id, name: base, data })
    }
    swapped.set(path, `mi-img:${id}`)
    return `mi-img:${id}`
  }
  const clean = async <T extends { title?: Title }>(layer: T): Promise<T> => {
    const t = layer.title
    if (!t) return layer
    const shape = t.shape ? { ...t.shape, photo: await swap(t.shape.photo) } : undefined
    const graphic = t.graphic ? { ...t.graphic, images: t.graphic.images ? (await Promise.all(t.graphic.images.map((i) => swap(i)))).filter((i): i is string => Boolean(i)) : undefined, logo: undefined } : undefined
    return { ...layer, title: { ...t, ...(shape ? { shape } : {}), ...(graphic ? { graphic } : {}) } }
  }
  const rewritten = { ...file, clips: await Promise.all(file.clips.map(clean)), items: await Promise.all((file.items ?? []).map(clean)) } as ProjectFile
  const made = projectFromFile(label, '', rewritten, poster)
  if (!made) return null
  keep({ ...now, imagenes: images, proyectos: [...now.proyectos, made] })
  return made.name
}

const FOLDER = 'my-library-media'
/** La carpeta de la biblioteca en este equipo (donde está «medios/»): la dice la herramienta de las IA al sincronizar. */
export const mediaFolder = (): string => localStorage.getItem(FOLDER) ?? ''
export function setMediaFolder(path: string): void {
  if (path) localStorage.setItem(FOLDER, path)
  else localStorage.removeItem(FOLDER)
}

/** El proyecto de una plantilla propia con sus videos y sonidos: las rutas «medios/…» pasan a ser las de este equipo. */
export function templateWithMedia(file: ProjectFile): { file: ProjectFile; problem: string | null } {
  const folder = mediaFolder().replace(/[\\/]+$/, '')
  if (!file.media.length) return { file, problem: null }
  if (!folder) return { file, problem: 'Esta plantilla lleva videos o sonidos de la biblioteca y la aplicación aún no sabe dónde están. Pide a la IA que sincronice la biblioteca (primecut_biblioteca listar) o importa el paquete .zip con ella.' }
  // En Windows las rutas llevan «\»; «medios/nombre.ext» pasa a «<carpeta>\medios\nombre.ext».
  return { file: { ...file, media: file.media.map((path) => `${folder}\\${path.split('/').join('\\')}`) }, problem: null }
}

export { emptyLibrary }
