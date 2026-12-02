/**
 * La biblioteca propia dentro de la aplicación (ver model/mylibrary.ts): se guarda en el almacén del navegador. Los estilos de
 * texto y los efectos propios viven en sus almacenes de siempre («Mis estilos», «Mis efectos»); el resto, aquí.
 */
import { create } from 'zustand'
import type { Item } from './model/connected'
import { applyMine } from './model/minelib'
import {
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
import type { ProjectFile } from './model/project'
import { useMyCurves } from './myCurves'
import { useMyEffects } from './myEffects'
import { useMyElements } from './myElements'
import { usePresets } from './myPresets'
import { useMyStyles } from './myStyles'

const KEY = 'my-library'

/** Lo que guarda este almacén: todo menos lo que ya tiene el suyo (estilos de texto, efectos, preajustes, curvas). */
export type Stored = Omit<MyLibrary, 'version' | 'estilos' | 'efectos' | 'preajustes' | 'curvas'>
const none = (): Stored => {
  const { materiales, packs, elementos, movimientos, acabados, proyectos } = emptyLibrary()
  return { materiales, packs, elementos, movimientos, acabados, proyectos }
}

function stored(): Stored {
  try {
    const { materiales, packs, elementos, movimientos, acabados, proyectos } = tidyLibrary(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
    return { materiales, packs, elementos, movimientos, acabados, proyectos }
  } catch {
    return none()
  }
}

export const useMyLibrary = create<Stored>()(() => stored())
applyMine(useMyLibrary.getState())

const total = (s: Stored) => Object.values(s).reduce((sum, list) => sum + list.length, 0)

function keep(all: Stored): void {
  // Solo lo que guarda este almacén (a veces llega la biblioteca entera, con lo que guardan los demás).
  const { materiales, packs, elementos, movimientos, acabados, proyectos } = all
  const next: Stored = { materiales, packs, elementos, movimientos, acabados, proyectos }
  try {
    if (total(next)) localStorage.setItem(KEY, JSON.stringify({ version: 2, ...next }))
    else localStorage.removeItem(KEY)
  } catch {
    // Sin sitio en el almacén (un proyecto muy grande): se queda en memoria hasta cerrar.
  }
  // Primero lo que ven los demás y luego el aviso: quien se repinta al cambiar ya encuentra lo nuevo.
  applyMine(next)
  useMyLibrary.setState(next)
}

/** Lo de «Mis elementos» (Gráficos), que ya tenía su almacén, pasa también como elemento de la biblioteca. */
const legacyElements = (): Stored['elementos'] =>
  useMyElements
    .getState()
    .list.map((e) => elementFromItems(e.name, 'Interfaz', e.items, '16:9'))
    .filter((e): e is NonNullable<typeof e> => e !== null)

/** Todo junto, como se exporta y como lo lee una IA: cada cosa sale de su almacén («Mis estilos», «Mis efectos», «Mis preajustes», «Mis curvas»). */
export function currentLibrary(): MyLibrary {
  const mine = useMyLibrary.getState()
  return {
    version: 2,
    ...mine,
    elementos: mergeLibrary({ ...emptyLibrary(), elementos: legacyElements() }, { ...emptyLibrary(), elementos: mine.elementos }).elementos,
    estilos: useMyStyles.getState().list,
    efectos: useMyEffects.getState().list,
    preajustes: usePresets.getState().list as MyLibrary['preajustes'],
    curvas: useMyCurves.getState().list,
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
export function addToLibrary(raw: unknown): ReturnType<typeof counts> {
  const more = tidyLibrary(raw)
  const merged = mergeLibrary(currentLibrary(), more)
  keep(merged)
  setStyles(merged.estilos)
  setEffects(merged.efectos)
  setPresets(merged.preajustes)
  setCurves(merged.curvas)
  return counts(more)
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

type Kind = 'materiales' | 'packs' | 'elementos' | 'movimientos' | 'acabados' | 'proyectos'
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

/** Guarda como estilo propio las capas de texto elegidas (dos o más, de abajo arriba). */
export function savePack(items: Item[]): string | null {
  const now = useMyLibrary.getState()
  const made = packFromItems(free('Mi estilo de textos', now.packs.map((p) => p.id)), items)
  if (!made) return null
  keep({ ...now, packs: [...now.packs, made] })
  return made.name
}

/** Guarda las capas elegidas como un elemento (o una transición): se pone entero donde se quiera desde «Proyectos». */
export function saveElement(items: Item[], group: MyElementGroup, ratio: string): string | null {
  const now = useMyLibrary.getState()
  const made = elementFromItems(free(group === 'Transiciones' ? 'Mi transición' : 'Mi elemento', now.elementos.map((e) => e.id)), group, items, ratio)
  if (!made) return null
  keep({ ...now, elementos: [...now.elementos, made] })
  return made.name
}

/** Guarda el movimiento de entrada (las claves del primer segundo y medio) de una capa. */
export function saveMove(item: Item): string | null {
  const now = useMyLibrary.getState()
  const made = moveFromItem(free('Mi movimiento', now.movimientos.map((m) => m.id)), item)
  if (!made) return null
  keep({ ...now, movimientos: [...now.movimientos, made] })
  return made.name
}

/** Guarda el proyecto entero (solo lo dibujado) como plantilla. */
export function saveProject(file: ProjectFile, poster = 0): string | null {
  const now = useMyLibrary.getState()
  const label = free('Mi plantilla', now.proyectos.map((p) => p.id))
  const made = projectFromFile(label, '', file, poster)
  if (!made) return null
  keep({ ...now, proyectos: [...now.proyectos, made] })
  return made.name
}

export { emptyLibrary }
