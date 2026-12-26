/**
 * Macros: lo que se hace en el editor, guardado para repetirlo en otro clip. Un cambio se guarda como la diferencia entre
 * antes y después, no como valores sueltos de un clip concreto: los tiempos cuentan desde el principio del clip, lo nuevo
 * desde el cursor y las selecciones desde la anterior. Todo es puro: quien graba y repite es macros.ts.
 */
import { follow, moveItem, pasteItems, setItemEdge, type Item, type Tracks } from './connected.ts'
import { isGap } from './gaps.ts'
import { avoiding } from './locks.ts'
import { copies, insert, insertionIndex, length, move, place, setEdge, type Clip, type Snap } from './timeline.ts'

/** Órdenes que se repiten tal cual, con las mismas funciones que usan los botones. */
export const ORDERS = [
  'split', 'trimStart', 'trimEnd', 'deleteSelection', 'copy', 'cut', 'paste', 'duplicate', 'toggleMute', 'pasteAttributes',
  'crossfadeAudio', 'detachAudio', 'compound', 'uncompound', 'group', 'ungroup', 'selectAll', 'deselect', 'markIn', 'markOut',
  'clearMarks', 'goStart', 'goEnd', 'previousCut', 'nextCut', 'previousMarker', 'nextMarker', 'addMarker', 'setTransition',
  'transitionEverywhere', 'freeze', 'reverse',
] as const
export type OrderName = (typeof ORDERS)[number]

/** Las que actúan donde está el cursor: antes de repetirlas hay que ponerlo en su sitio. */
export const AT_CURSOR: ReadonlySet<OrderName> = new Set<OrderName>(['split', 'trimStart', 'trimEnd', 'paste', 'markIn', 'markOut', 'previousCut', 'nextCut', 'previousMarker', 'nextMarker', 'addMarker', 'setTransition', 'freeze'])

/** Un cambio: `v` pone ese valor, `x` lo quita, `k` entra en sus campos (`w` es el valor entero, si allí no había nada) y `l` en una lista por identificador. */
export interface Patch {
  v?: unknown
  x?: true
  k?: Record<string, Patch>
  w?: unknown
  l?: Record<string, Patch>
}

export type Step =
  | { do: 'order'; name: OrderName; value?: string | number }
  /** Un cambio por clip elegido, en su orden. `trim`: segundos que se movieron sus bordes. */
  | { do: 'change'; patches: Patch[]; trims?: [from: number, to: number][] }
  | { do: 'move'; at: number; lane: number }
  | { do: 'reorder'; by: number }
  /** Capas nuevas (con `at` desde el cursor) y clips nuevos de la principal. */
  | { do: 'add'; items: Item[]; clips: Clip[] }
  /** Elegir otros: a cuántos puestos del que estaba elegido o del que está bajo el cursor, en esa pista. */
  | { do: 'select'; from: 'last' | 'cursor'; lane: number; by: number[] }
  /** Mover el cursor: a ese segundo del clip elegido o esa distancia. */
  | { do: 'cursor'; inside?: number; by?: number }

export interface Macro {
  id: string
  name: string
  steps: Step[]
}

export interface Scene {
  clips: Clip[]
  items: Item[]
}

const EPS = 0.002
const round = (n: number) => Math.round(n * 1000) / 1000

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]))
  if (!isRecord(a) || !isRecord(b)) return false
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every((k) => same(a[k], b[k]))
}

// ---------- Tiempos contados desde el principio del clip ----------

type Track = { keys?: unknown }

/** Mueve `by` segundos el instante de cada clave: `{at}` o `[at, …]`. */
function shiftKeys(keys: unknown, by: number): unknown {
  if (!Array.isArray(keys)) return keys
  return keys.map((key: unknown) => {
    if (Array.isArray(key) && typeof key[0] === 'number') return [round(key[0] + by), ...(key.slice(1) as unknown[])]
    if (isRecord(key) && typeof key.at === 'number') return { ...key, at: round(key.at + by) }
    return key
  })
}

const shiftTracks = (tracks: unknown, by: number): unknown =>
  isRecord(tracks) ? Object.fromEntries(Object.entries(tracks).map(([k, t]) => [k, isRecord(t) ? { ...t, keys: shiftKeys((t as Track).keys, by) } : t])) : tracks

const LISTS = ['keys', 'cornerKeys', 'pans', 'points', 'pathKeys'] as const
const GROUPS = ['channels', 'maskKeys', 'fxKeys', 'colorKeys', 'propKeys', 'materialKeys', 'materialColors'] as const

function shifted(value: Record<string, unknown>, by: number): Record<string, unknown> {
  const next = { ...value }
  for (const key of LISTS) if (next[key] !== undefined) next[key] = shiftKeys(next[key], by)
  for (const key of GROUPS) if (next[key] !== undefined) next[key] = shiftTracks(next[key], by)
  if (isRecord(next.title)) next.title = shifted(next.title, by)
  return next
}

// ---------- Diferencias ----------

/** Lo que no es del aspecto ni del sonido del clip, o depende de otras capas. */
const APART: ReadonlySet<string> = new Set(['id', 'mediaId', 'from', 'to', 'at', 'lane', 'group', 'link', 'sfxOf', 'follow', 'matte', 'behind', 'canvas', 'trimmed', 'fadeGroup'])
/** Salen de analizar o rehacer ese archivo: repetirlos en otro no se puede con copiar el valor. */
const ANALYZED: ReadonlySet<string> = new Set(['mediaId', 'sound', 'steady', 'clean', 'vst', 'fluid', 'cutout', 'inner'])
/** Campos en los que se entra: lo que no se tocó se queda como lo tenga el otro clip. */
const INSIDE: ReadonlySet<string> = new Set(['look', 'color', 'fx', 'fxKeys', 'channels', 'layerStyle', 'motion', 'title', 'title.fx', 'title.fxKeys', 'title.propKeys', 'title.colorKeys', 'title.shape', 'title.graphic'])

const named = (list: unknown): list is { id: string }[] => Array.isArray(list) && list.length > 0 && list.every((v) => isRecord(v) && typeof v.id === 'string') && new Set(list.map((v: { id: string }) => v.id)).size === list.length

function difference(before: unknown, after: unknown, path: string): Patch | null {
  if (same(before, after)) return null
  if (after === undefined) return { x: true }
  if (path === 'effects' && (before === undefined || named(before)) && named(after)) {
    const old = new Map((before ?? []).map((e) => [e.id, e]))
    const l: Record<string, Patch> = {}
    for (const effect of after) if (!same(old.get(effect.id), effect)) l[effect.id] = { v: effect }
    for (const id of old.keys()) if (!after.some((e) => e.id === id)) l[id] = { x: true }
    // Solo cambió el orden: no hay nada que decir de cada uno, va la lista entera.
    return Object.keys(l).length ? { l } : { v: after }
  }
  // Otra figura u otra pieza: entera, con sus números.
  const kind = (v: unknown) => (isRecord(v) ? v.kind : undefined)
  if (!INSIDE.has(path) || !isRecord(after) || (before !== undefined && !isRecord(before)) || (before !== undefined && kind(before) !== kind(after))) return { v: after }
  const k = fields(before ?? {}, after, path)
  return Object.keys(k).length ? { k, w: after } : null
}

function fields(before: Record<string, unknown>, after: Record<string, unknown>, path = ''): Record<string, Patch> {
  const out: Record<string, Patch> = {}
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!path && (APART.has(key) || ANALYZED.has(key))) continue
    const found = difference(before[key], after[key], path ? `${path}.${key}` : key)
    if (found) out[key] = found
  }
  return out
}

const asRecord = (clip: Clip) => clip as unknown as Record<string, unknown>

/** Lo que cambió en un clip, con sus tiempos desde donde empieza; null si nada. */
export function patchOf(before: Clip, after: Clip): Patch | null {
  const k = fields(shifted(asRecord(before), -before.from), shifted(asRecord(after), -after.from))
  // Al recortar un clip con curva, la curva cambia sola.
  if (before.from !== after.from || before.to !== after.to) delete k.curve
  return Object.keys(k).length ? { k } : null
}

function patched(value: unknown, patch: Patch, path: string): unknown {
  if (patch.x) return undefined
  if ('v' in patch) return structuredClone(patch.v)
  if (patch.l) {
    const list = Array.isArray(value) ? value.filter(isRecord) : []
    const next = list.flatMap((entry) => {
      const change = patch.l![String(entry.id)]
      return !change ? [entry] : change.x ? [] : [structuredClone(change.v)]
    })
    for (const [id, change] of Object.entries(patch.l)) if (!change.x && !list.some((entry) => entry.id === id)) next.push(structuredClone(change.v))
    return next.length ? next : undefined
  }
  if (!isRecord(value)) {
    // Un texto, una figura o una pieza no se le pone a quien no lo es.
    if (path === 'title' || path === 'title.shape' || path === 'title.graphic') return value
    return structuredClone(patch.w)
  }
  // Los números de una pieza solo le valen a otra igual.
  if (path === 'title.graphic' && isRecord(patch.w) && patch.w.kind !== value.kind) return value
  return inside(value, patch.k ?? {}, path)
}

function inside(value: Record<string, unknown>, k: Record<string, Patch>, path: string): Record<string, unknown> {
  const next = { ...value }
  let touched = false
  for (const [key, patch] of Object.entries(k)) {
    const result = patched(value[key], patch, path ? `${path}.${key}` : key)
    if (result === value[key] || same(result, value[key])) continue
    touched = true
    if (result === undefined) delete next[key]
    else next[key] = result
  }
  return touched ? next : value
}

/** El clip con ese cambio puesto; el mismo si no le toca. */
export function applyPatch<T extends Clip>(clip: T, patch: Patch): T {
  if (!patch.k) return clip
  const k = { ...patch.k }
  // Las transiciones son de la pista principal; un texto no lleva el color de un video.
  if ((clip as Partial<Item>).lane !== undefined) delete k.transition
  const local = shifted(asRecord(clip), -clip.from)
  const next = inside(local, k, '')
  return next === local ? clip : (shifted(next, clip.from) as unknown as T)
}

// ---------- Grabar ----------

/** Los elegidos en su orden: primero los de la principal y luego los de encima, de izquierda a derecha. */
export const inOrder = (scene: Scene, ids: ReadonlySet<number>): Clip[] => [
  ...scene.clips.filter((c) => ids.has(c.id)),
  ...scene.items.filter((i) => ids.has(i.id)).sort((a, b) => a.at - b.at || a.lane - b.lane),
]

/** Los pasos que dicen lo que hizo una edición; null si no se puede repetir en otro sitio. */
export function stepsOf(before: Scene & { selection: number[] }, after: Scene, cursor: number): { steps: Step[]; ids: number[] } | null {
  const old = new Map<number, Clip>([...before.clips, ...before.items].map((c) => [c.id, c]))
  const now = new Map<number, Clip>([...after.clips, ...after.items].map((c) => [c.id, c]))
  const isItem = (c: Clip): c is Item => (c as Partial<Item>).lane !== undefined
  const gone = [...old.values()].filter((c) => !now.has(c.id) && !isGap(c))
  const fresh = [...now.values()].filter((c) => !old.has(c.id) && !isGap(c))
  const chosen = new Set(before.selection)
  if (gone.length) return !fresh.length && gone.every((c) => chosen.has(c.id)) ? { steps: [{ do: 'order', name: 'deleteSelection' }], ids: before.selection } : null

  const steps: Step[] = []
  if (fresh.length) {
    const items = fresh.filter(isItem).map((i) => ({ ...i, at: round(i.at - cursor), group: undefined, link: undefined, follow: undefined, matte: undefined, behind: undefined, sfxOf: undefined }))
    return { steps: [{ do: 'add', items: structuredClone(items), clips: structuredClone(fresh.filter((c) => !isItem(c))) }], ids: before.selection }
  }

  const kept = [...now.values()].filter((c) => !isGap(c))
  // Pasar un clip de la principal a otra pista, o al revés, no es un ajuste suyo.
  if (kept.some((c) => isItem(c) !== isItem(old.get(c.id)!))) return null
  if (kept.some((c) => [...ANALYZED].some((key) => !same(asRecord(c)[key], asRecord(old.get(c.id)!)[key])))) return null

  const patches = new Map<number, Patch>()
  const trims = new Map<number, [number, number]>()
  for (const clip of kept) {
    const was = old.get(clip.id)!
    if (was === clip) continue
    const patch = patchOf(was, clip)
    if (patch) patches.set(clip.id, patch)
    const trim: [number, number] = [round(clip.from - was.from), round(clip.to - was.to)]
    if (trim[0] || trim[1]) trims.set(clip.id, trim)
  }
  const touched = new Set([...patches.keys(), ...trims.keys()])
  // Lo que se cambió sin estar elegido pasa a ser lo elegido.
  const ids = touched.size && ![...touched].every((id) => chosen.has(id)) ? [...touched] : before.selection
  if (touched.size) {
    const list = inOrder(after, new Set(ids))
    steps.push({
      do: 'change',
      patches: structuredClone(list.map((c) => patches.get(c.id) ?? { k: {} })),
      ...(trims.size ? { trims: list.map((c) => trims.get(c.id) ?? [0, 0]) } : {}),
    })
  }

  const order = (list: Clip[]) => list.filter((c) => !isGap(c)).map((c) => c.id)
  const [first, second] = [order(before.clips), order(after.clips)]
  if (!same(first, second)) {
    const moved = first.find((id) => chosen.has(id))
    if (moved === undefined) return null
    steps.push({ do: 'reorder', by: second.indexOf(moved) - first.indexOf(moved) })
  } else if (before.clips === after.clips || same(place(before.clips).map((p) => round(p.start)), place(after.clips).map((p) => round(p.start)))) {
    // Con la principal igual, si una capa cambió de sitio es que se movió a mano.
    const moves = after.items.flatMap((i) => {
      const was = old.get(i.id) as Item
      return trims.has(i.id) || (Math.abs(was.at - i.at) < EPS && was.lane === i.lane) ? [] : [{ id: i.id, at: round(i.at - was.at), lane: i.lane - was.lane }]
    })
    if (moves.length) {
      if (!moves.every((m) => chosen.has(m.id) && m.at === moves[0].at && m.lane === moves[0].lane)) return null
      steps.push({ do: 'move', at: moves[0].at, lane: moves[0].lane })
    }
  }
  return steps.length ? { steps, ids } : null
}

/** Los de una pista, de izquierda a derecha, con su sitio. */
const laneOf = (scene: Scene, lane: number): { clip: Clip; start: number }[] =>
  lane === 0
    ? place(scene.clips).filter((p) => !isGap(p.clip)).map((p) => ({ clip: p.clip, start: p.start }))
    : scene.items.filter((i) => i.lane === lane).sort((a, b) => a.at - b.at).map((i) => ({ clip: i, start: i.at }))

const laneAt = (scene: Scene, id: number): number | null => (scene.clips.some((c) => c.id === id) ? 0 : (scene.items.find((i) => i.id === id)?.lane ?? null))

/** El que está bajo el cursor en esa pista, o el último que empezó antes. */
const underCursor = (list: { start: number }[], cursor: number) => Math.max(0, list.findLastIndex((p) => p.start <= cursor + EPS))

/** Cómo decir «ahora está elegido esto»; null si son de varias pistas y no hay una forma de decirlo. */
export function selectStep(scene: Scene, last: number[], ids: number[], cursor: number): Step | null {
  if (!ids.length) return { do: 'order', name: 'deselect' }
  const lane = laneAt(scene, ids[0])
  if (lane === null || ids.some((id) => laneAt(scene, id) !== lane)) return null
  const list = laneOf(scene, lane)
  const at = list.findIndex((p) => p.clip.id === last[0])
  const origin = at >= 0 ? at : underCursor(list, cursor)
  const by = ids.map((id) => list.findIndex((p) => p.clip.id === id) - origin).sort((a, b) => a - b)
  return { do: 'select', from: at >= 0 ? 'last' : 'cursor', lane, by }
}

/** Dónde empieza un clip en el timeline. */
export function startOf(scene: Scene, id: number): number | null {
  return place(scene.clips).find((p) => p.clip.id === id)?.start ?? scene.items.find((i) => i.id === id)?.at ?? null
}

/** Cómo decir «el cursor se puso aquí»: dentro del clip elegido si está en él; si no, por la distancia. */
export function cursorStep(scene: Scene, selection: number[], from: number, to: number): Step | null {
  if (Math.abs(from - to) < EPS) return null
  if (selection.length === 1) {
    const start = startOf(scene, selection[0])
    const clip = [...scene.clips, ...scene.items].find((c) => c.id === selection[0])
    if (start !== null && clip && to >= start - EPS && to <= start + length(clip) + EPS) return { do: 'cursor', inside: round(Math.max(0, to - start)) }
  }
  return { do: 'cursor', by: round(to - from) }
}

// ---------- Repetir ----------

export interface Stage extends Scene {
  selection: number[]
  time: number
}

export interface World {
  tracks: Tracks
  /** Segundos que dura el archivo; Infinity si no es de un archivo. */
  lengthOf: (mediaId: string) => number
  /** Si ese archivo está en el proyecto (los textos, formas y piezas no llevan ninguno). */
  has: (clip: Clip) => boolean
  snap: Snap
}

/** Por qué no se pudo hacer un paso, dicho para quien lo usa. */
export class MacroError extends Error {}

/** El proyecto con ese paso hecho (los de `order` los hace la aplicación). */
export function applyStep(stage: Stage, step: Exclude<Step, { do: 'order' }>, world: World): Stage {
  if (step.do === 'cursor') {
    const start = step.inside === undefined ? null : stage.selection.length ? startOf(stage, stage.selection[0]) : null
    const clip = [...stage.clips, ...stage.items].find((c) => c.id === stage.selection[0])
    if (step.inside !== undefined && start !== null && clip) return { ...stage, time: start + Math.min(step.inside, length(clip)) }
    return { ...stage, time: Math.max(0, stage.time + (step.by ?? step.inside ?? 0)) }
  }
  if (step.do === 'select') {
    const list = laneOf(stage, step.lane)
    const at = step.from === 'last' ? list.findIndex((p) => p.clip.id === stage.selection[0]) : -1
    const origin = at >= 0 ? at : underCursor(list, stage.time)
    const ids = step.by.flatMap((by) => list[origin + by]?.clip.id ?? [])
    if (!ids.length) throw new MacroError('No hay más clips que elegir en esa pista.')
    return { ...stage, selection: ids }
  }
  if (step.do === 'add') return added(stage, step, world)

  const ids = new Set(stage.selection)
  const chosen = inOrder(stage, ids)
  if (!chosen.length) throw new MacroError('Elige primero un clip.')
  if (step.do === 'reorder') {
    const at = stage.clips.findIndex((c) => ids.has(c.id))
    if (at < 0) throw new MacroError('Ese macro mueve clips de la pista principal.')
    const to = at + step.by
    const clips = move(stage.clips, ids, Math.max(0, Math.min(stage.clips.length, step.by > 0 ? to + chosen.length : to)))
    return { ...stage, clips, items: follow(stage.clips, clips, stage.items) }
  }
  if (step.do === 'move') {
    let { items } = stage
    // Empezando por el que va delante, para que no se empujen entre ellos.
    for (const item of chosen.filter((c): c is Item => (c as Partial<Item>).lane !== undefined).sort((a, b) => (step.at > 0 ? b.at - a.at : a.at - b.at))) {
      const lane = item.lane + step.lane
      items = avoiding(world.tracks, items, (list) => ({ items: moveItem(list, item.id, item.at + step.at, Math.sign(lane) === Math.sign(item.lane) ? lane : item.lane) })).items
    }
    return { ...stage, items }
  }
  return changed(stage, step, chosen, world)
}

function added(stage: Stage, step: Extract<Step, { do: 'add' }>, world: World): Stage {
  if ([...step.items, ...step.clips].some((c) => !world.has(c))) throw new MacroError('Ese macro usa un archivo que no está en este proyecto. Impórtalo primero.')
  let { clips, items } = stage
  const clipsIn = copies(structuredClone(step.clips))
  if (clipsIn.length) {
    clips = insert(clips, clipsIn, insertionIndex(clips, stage.time))
    items = follow(stage.clips, clips, items)
  }
  const first = Math.min(...step.items.map((i) => i.at))
  const result = avoiding(world.tracks, items, (list) => pasteItems(list, structuredClone(step.items), Math.max(0, stage.time + (step.items.length ? first : 0))))
  items = result.items
  return { ...stage, clips, items, selection: [...clipsIn, ...result.added].map((c) => c.id) }
}

function changed(stage: Stage, step: Extract<Step, { do: 'change' }>, chosen: Clip[], world: World): Stage {
  const rank = new Map(chosen.map((c, i) => [c.id, i]))
  let { clips, items } = stage
  const longer: Item[] = []
  const change = <T extends Clip>(c: T): T => {
    const i = rank.get(c.id)
    if (i === undefined) return c
    // Más clips que al grabar: a los que sobran les toca lo del último.
    const next = applyPatch(c, step.patches[Math.min(i, step.patches.length - 1)] ?? { k: {} })
    if (length(next) > length(c) + EPS && (next as Partial<Item>).lane !== undefined) longer.push(next as unknown as Item)
    return next
  }
  clips = clips.map(change)
  items = items.map(change)
  for (const { id, from, to, mediaId, lane } of chosen as (Clip & Partial<Item>)[]) {
    const [a, b] = step.trims?.[Math.min(rank.get(id)!, step.trims.length - 1)] ?? [0, 0]
    const most = world.lengthOf(mediaId)
    for (const [edge, value, by] of [['from', from, a], ['to', to, b]] as const) {
      if (!by) continue
      if (lane === undefined) clips = setEdge(clips, id, edge, value + by, most, world.snap)
      else items = setItemEdge(items, id, edge, value + by, most)
    }
  }
  // Lo de encima sigue a la principal si algo de ella cambió de duración.
  if (clips.some((c, i) => c !== stage.clips[i])) items = follow(stage.clips, clips, items)
  // Lo que ahora dura más pasa a otra pista si pisa al siguiente.
  for (const item of longer) items = avoiding(world.tracks, items, (list) => ({ items: moveItem(list, item.id, items.find((i) => i.id === item.id)!.at, item.lane) })).items
  const equal = clips.every((c, i) => c === stage.clips[i]) && items.every((c, i) => c === stage.items[i])
  return equal ? stage : { ...stage, clips, items }
}

// ---------- Decirlo y guardarlo ----------

const ORDER_NAMES: Record<OrderName, string> = {
  split: 'Dividir', trimStart: 'Recortar el inicio', trimEnd: 'Recortar el final', deleteSelection: 'Borrar', copy: 'Copiar', cut: 'Cortar al portapapeles',
  paste: 'Pegar', duplicate: 'Duplicar', toggleMute: 'Silenciar', pasteAttributes: 'Pegar atributos', crossfadeAudio: 'Fundir sonidos', detachAudio: 'Separar audio',
  compound: 'Clip compuesto', uncompound: 'Deshacer compuesto', group: 'Agrupar', ungroup: 'Desagrupar', selectAll: 'Seleccionar todo', deselect: 'Quitar selección',
  markIn: 'Marcar entrada', markOut: 'Marcar salida', clearMarks: 'Quitar marcas', goStart: 'Ir al inicio', goEnd: 'Ir al final', previousCut: 'Corte anterior', nextCut: 'Corte siguiente',
  previousMarker: 'Marcador anterior', nextMarker: 'Marcador siguiente', addMarker: 'Marcador', setTransition: 'Transición', transitionEverywhere: 'Transición en todos', freeze: 'Congelar', reverse: 'Invertir',
}

const FIELD_NAMES: Record<string, string> = {
  look: 'Posición y tamaño', color: 'Color', filter: 'Filtro', effects: 'Efectos', fx: 'Propiedades', fxKeys: 'Propiedades', layerStyle: 'Sombra y contorno', motion: 'Animación', keys: 'Fotogramas clave',
  channels: 'Fotogramas clave', keyEase: 'Fotogramas clave', title: 'Texto o gráfico', volume: 'Volumen', muted: 'Volumen', fadeIn: 'Fundido', fadeOut: 'Fundido', pan: 'Balance', pans: 'Balance', points: 'Volumen',
  speed: 'Velocidad', curve: 'Velocidad', opacity: 'Opacidad', blend: 'Fusión', mask: 'Máscara', maskKeys: 'Máscara', chroma: 'Croma', corners: 'Esquinas', cornerKeys: 'Esquinas', transition: 'Transición',
  motionBlur: 'Desenfoque', estela: 'Desenfoque', name: 'Nombre', tag: 'Color de tarjeta', off: 'Apartados',
}

/** Lo que hace, en pocas palabras y sin repetir: «Color», «Dividir»… Cada una es un texto de la interfaz. */
export function summary(steps: Step[]): string[] {
  const out: string[] = []
  const add = (text: string) => {
    if (!out.includes(text)) out.push(text)
  }
  for (const step of steps) {
    if (step.do === 'order') add(ORDER_NAMES[step.name])
    else if (step.do === 'add') add('Añadir capa')
    else if (step.do === 'move' || step.do === 'reorder') add('Mover')
    else if (step.do === 'change') {
      for (const patch of step.patches) for (const key of Object.keys(patch.k ?? {})) add(FIELD_NAMES[key] ?? 'Ajustes')
      if (step.trims) add('Recortar')
    }
  }
  return out
}

/** Un cambio detrás de otro sobre lo mismo se queda en uno: mover un deslizador diez veces es un solo ajuste. */
export function joined(steps: Step[], next: Step): Step[] {
  const last = steps.at(-1)
  if (last?.do !== 'change' || next.do !== 'change' || last.trims || next.trims || last.patches.length !== next.patches.length) return [...steps, next]
  return [...steps.slice(0, -1), { do: 'change', patches: last.patches.map((p, i) => mix(p, next.patches[i])) }]
}

function mix(a: Patch, b: Patch): Patch {
  if (!a.k || !b.k) return b
  const k = { ...a.k }
  for (const [key, patch] of Object.entries(b.k)) k[key] = k[key] ? mix(k[key], patch) : patch
  return { k, ...(b.w === undefined ? (a.w === undefined ? {} : { w: a.w }) : { w: b.w }) }
}

const isPatch = (v: unknown): v is Patch =>
  isRecord(v) && (v.k === undefined || (isRecord(v.k) && Object.values(v.k).every(isPatch))) && (v.l === undefined || (isRecord(v.l) && Object.values(v.l).every(isPatch))) && ('v' in v || v.x === true || v.k !== undefined || v.l !== undefined)
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isClip = (v: unknown): v is Clip => isRecord(v) && isNumber(v.from) && isNumber(v.to) && typeof v.mediaId === 'string'

function isStep(v: unknown): v is Step {
  if (!isRecord(v)) return false
  if (v.do === 'order') return ORDERS.some((name) => name === v.name)
  if (v.do === 'change') return Array.isArray(v.patches) && v.patches.length > 0 && v.patches.every(isPatch) && (v.trims === undefined || (Array.isArray(v.trims) && v.trims.every((t) => Array.isArray(t) && isNumber(t[0]) && isNumber(t[1]))))
  if (v.do === 'move') return isNumber(v.at) && isNumber(v.lane)
  if (v.do === 'reorder') return isNumber(v.by)
  if (v.do === 'add') return Array.isArray(v.items) && Array.isArray(v.clips) && [...(v.items as unknown[]), ...(v.clips as unknown[])].every(isClip) && v.items.every((i: unknown) => isRecord(i) && isNumber(i.at) && isNumber(i.lane))
  if (v.do === 'select') return (v.from === 'last' || v.from === 'cursor') && isNumber(v.lane) && Array.isArray(v.by) && v.by.every(isNumber)
  return v.do === 'cursor' && (isNumber(v.inside) || isNumber(v.by))
}

/** Los macros guardados que se entienden; uno con un paso dañado se deja fuera entero. */
export function parseMacros(text: string | null): Macro[] {
  try {
    const list: unknown = JSON.parse(text ?? '[]')
    if (!Array.isArray(list)) return []
    return list.flatMap((m: unknown) => (isRecord(m) && typeof m.id === 'string' && typeof m.name === 'string' && Array.isArray(m.steps) && m.steps.length > 0 && m.steps.every(isStep) ? [{ id: m.id, name: m.name, steps: m.steps }] : []))
  } catch {
    // Guardado a medias o de otra versión: se empieza sin macros.
    return []
  }
}
