/**
 * Varias líneas de tiempo en un mismo proyecto. La que se está editando es la de siempre (clips, pistas y marcadores del
 * almacén); las demás esperan guardadas en `sequences`, cada una con su historial. Comparten los archivos, la forma del
 * cuadro y los ajustes del proyecto.
 */
import { base } from './model/background'
import { COMPOUND, innerDuration } from './model/compound'
import { isBase } from './model/gaps'
import { duration, nextId, place, type Clip } from './model/timeline'
import type { Item, Tracks } from './model/connected'
import { leaveAllCompounds } from './compounds'
import { ask, commit, get, notify, player, set } from './store'
import type { Sequence } from './storeTypes'

/** Cuántas caben en un proyecto. */
export const MAX_SEQUENCES = 30

/** Las líneas de tiempo del proyecto, en orden; con una sola no hay pestañas. */
export const sequenceList = (): { id: number; name: string; active: boolean }[] => {
  const { sequences, sequence } = get()
  return sequences.map(({ id, name }) => ({ id, name, active: id === sequence }))
}

/** Un nombre que no esté cogido: «Secuencia 2», «Secuencia 3»… */
function freeName(taken: Sequence[], wanted?: string): string {
  const used = new Set(taken.map((s) => s.name))
  if (wanted && !used.has(wanted)) return wanted
  for (let n = wanted ? 2 : taken.length + 1; ; n++) {
    const name = wanted ? `${wanted} ${n}` : `Secuencia ${n}`
    if (!used.has(name)) return name
  }
}

/** Las que hay, con lo que se está editando ya anotado en la suya. */
function stored(): Sequence[] {
  const s = get()
  const live = (entry: Sequence): Sequence => ({
    ...entry,
    clips: s.clips,
    items: s.items,
    tracks: s.tracks,
    markers: s.markers,
    view: { past: s.past, future: s.future, selection: s.selection, markIn: s.markIn, markOut: s.markOut, time: player.time },
  })
  if (!s.sequences.length) return [live({ id: nextId(), name: 'Secuencia 1', clips: [], items: [], tracks: {}, markers: [] })]
  return s.sequences.map((entry) => (entry.id === s.sequence ? live(entry) : entry))
}

/** Pone en pantalla una de ellas. */
function show(list: Sequence[], id: number): void {
  const next = list.find((s) => s.id === id)
  if (!next) return
  const view = next.view
  player.pause()
  set({
    sequences: list,
    sequence: id,
    clips: next.clips,
    items: next.items,
    tracks: next.tracks,
    markers: next.markers,
    past: view?.past ?? [],
    future: view?.future ?? [],
    selection: view?.selection ?? [],
    markIn: view?.markIn ?? null,
    markOut: view?.markOut ?? null,
    openGroup: null,
    cornerEdit: null,
    maskEdit: null,
    penEdit: null,
    trackBox: null,
  })
  player.seek(Math.min(view?.time ?? 0, duration(next.clips)))
}

/** Antes de cambiar: fuera de los compuestos y sin nada a medias. */
function ready(): boolean {
  if (get().progress !== null) {
    notify('Espera a que termine la exportación.')
    return false
  }
  if (get().recording) {
    notify('Para la grabación antes de cambiar de línea de tiempo.')
    return false
  }
  leaveAllCompounds()
  return true
}

export function openSequence(id: number): void {
  if (id === get().sequence || !get().sequences.some((s) => s.id === id) || !ready()) return
  show(stored(), id)
}

/** Una línea de tiempo nueva, vacía o copia de la que se ve. Devuelve su identificador. */
export function addSequence(copy = false, name?: string): number | null {
  if (!ready()) return null
  const list = stored()
  if (list.length >= MAX_SEQUENCES) {
    notify(`Un proyecto admite hasta ${MAX_SEQUENCES} líneas de tiempo.`)
    return null
  }
  const now = list.find((s) => s.id === get().sequence) ?? list[0]
  const id = nextId()
  const content = copy ? { clips: now.clips, items: now.items, tracks: now.tracks, markers: now.markers } : { clips: [base()], items: [], tracks: {}, markers: [] }
  const made: Sequence = { id, name: freeName(list, name?.trim().slice(0, 60) || (copy ? `${now.name} copia` : undefined)), ...content }
  const at = list.indexOf(now) + 1
  show([...list.slice(0, at), made, ...list.slice(at)], id)
  return id
}

export function renameSequence(id: number, name: string): void {
  const clean = name.trim().slice(0, 60)
  if (clean) set((s) => ({ sequences: s.sequences.map((q) => (q.id === id ? { ...q, name: clean } : q)) }))
}

/** La quita del proyecto. La última no se puede quitar. */
export function removeSequence(id: number): void {
  const list = stored()
  const at = list.findIndex((s) => s.id === id)
  if (at < 0 || list.length < 2 || !ready()) return
  // ready() pudo salir de un compuesto: se vuelve a leer lo que hay.
  const rest = stored().filter((s) => s.id !== id)
  if (get().sequence === id) show(rest, rest[Math.max(0, at - 1)].id)
  else set({ sequences: rest })
  // Con una sola vuelve a ser un proyecto normal.
  if (rest.length === 1) set({ sequences: [], sequence: 0 })
}

export function askRemoveSequence(id: number): void {
  const found = get().sequences.find((s) => s.id === id)
  if (!found) return
  void ask({ title: `¿Quitar «${found.name}»?`, text: 'Se quita esa línea de tiempo con todo su montaje. Los archivos se quedan en la biblioteca. No se puede deshacer.', action: 'Quitar', danger: true }).then(
    (yes) => yes && removeSequence(id),
  )
}

/** Lo de una línea de tiempo tal como se ve y se oye, para meterlo en otra: sin lo oculto y con lo callado callado. */
function heard(clips: Clip[], items: Item[], tracks: Tracks): { clips: Clip[]; items: Item[] } {
  const quiet = <T extends Clip>(c: T, lane: number): T => (tracks[lane]?.muted ? { ...c, muted: true } : c)
  return {
    clips: clips.map((c) => quiet(c, 0)),
    items: items.filter((i) => !(i.lane > 0 && tracks[i.lane]?.hidden)).map((i) => quiet(i, i.lane)),
  }
}

/** Mete otra línea de tiempo en la que se ve, en el corte más cercano al cursor, como un clip compuesto (una copia). */
export function insertSequence(id: number): boolean {
  const { sequences, sequence, clips } = get()
  const other = sequences.find((s) => s.id === id)
  if (!other || id === sequence) return false
  const inner = heard(other.clips, other.items, other.tracks)
  const total = innerDuration(inner)
  if (total < 0.1 || (!inner.items.length && inner.clips.every(isBase))) {
    notify(`«${other.name}» está vacía.`)
    return false
  }
  const made: Clip = { id: nextId(), name: other.name, mediaId: COMPOUND, from: 0, to: total, volume: 1, muted: false, inner }
  const time = player.time
  const only = clips.filter((c) => !isBase(c))
  const at = place(only).findIndex((p) => (p.start + p.end) / 2 > time)
  const index = at < 0 ? only.length : at
  return commit([...only.slice(0, index), made, ...only.slice(index)], { selection: [made.id], time })
}
