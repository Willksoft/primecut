/**
 * Clips compuestos: varias capas guardadas dentro de un solo clip. Para ver, oír y exportar
 * se vuelven a abrir (`flatten`) y se les aplica lo del compuesto, así que todo lo demás
 * sigue trabajando con clips normales.
 */
import type { Size } from './compose.ts'
import { baked } from './channels.ts'
import { follow, type Item, type Tracks } from './connected.ts'
import { gap, isGap } from './gaps.ts'
import { poseAt, simplify, type Keyframe, type Pose } from './keyframes.ts'
import { cropRange } from './range.ts'
import { duration, length, nextId, offsetOf, sourceAt, type Clip } from './timeline.ts'
import { TITLE } from './title.ts'

export const COMPOUND = 'compound'

/** Lo de dentro, con los instantes contados desde que empieza el compuesto. */
export interface Inner {
  clips: Clip[]
  items: Item[]
}

export const isCompound = (clip: Clip) => clip.mediaId === COMPOUND && Boolean(clip.inner)

export function innerDuration(inner: Inner): number {
  return Math.max(inner.clips.length ? duration(inner.clips) : 0, ...inner.items.map((i) => i.at + length(i)), 0)
}

/** Todo lo que hay, entrando también en los compuestos. */
export function everyClip(clips: Clip[]): Clip[] {
  return clips.flatMap((c) => (c.inner ? [c, ...everyClip(c.inner.clips), ...everyClip(c.inner.items)] : [c]))
}

// ---------- juntar y separar ----------

/**
 * Junta los clips elegidos. Con alguno de la principal, el compuesto queda en la principal (tienen
 * que estar seguidos); si no, encima, en la pista más baja de las elegidas. null: no se puede.
 */
export function group(clips: Clip[], items: Item[], ids: ReadonlySet<number>): { clips: Clip[]; items: Item[]; made: number } | null {
  const main = clips.flatMap((c, i) => (ids.has(c.id) ? [i] : []))
  const chosen = items.filter((i) => ids.has(i.id))
  if (main.length && main.at(-1)! - main[0] + 1 !== main.length) return null
  // Los sonidos sueltos se quedan fuera: tienen su propia pista.
  const visual = chosen.filter((i) => i.lane > 0)
  if (main.length + visual.length < 2) return null
  const starts: number[] = []
  let at = 0
  for (const clip of clips) {
    starts.push(at)
    at += length(clip)
  }
  const begins = main.length ? starts[main[0]] : Math.min(...visual.map((i) => i.at))
  const taken = new Set([...main.map((i) => clips[i].id), ...visual.map((i) => i.id)])
  const inner: Inner = {
    clips: main.map((i) => clips[i]),
    items: visual.map((i) => ({ ...i, at: Math.max(0, i.at - begins) })),
  }
  const total = main.length ? duration(inner.clips) : innerDuration(inner)
  const made: Clip = { id: nextId(), mediaId: COMPOUND, from: 0, to: total, volume: 1, muted: false, inner }
  const rest = items.filter((i) => !taken.has(i.id))
  if (main.length) {
    const next = [...clips.slice(0, main[0]), made, ...clips.slice(main.at(-1)! + 1)]
    return { clips: next, items: rest, made: made.id }
  }
  return { clips, items: [...rest, { ...made, at: begins, lane: Math.min(...visual.map((i) => i.lane)) }], made: made.id }
}

/** Devuelve lo de dentro a su sitio (solo la parte que el compuesto dejaba ver). */
export function ungroup(clips: Clip[], items: Item[], id: number): { clips: Clip[]; items: Item[]; made: number[] } | null {
  const index = clips.findIndex((c) => c.id === id)
  const item = items.find((i) => i.id === id)
  const compound = clips[index] ?? item
  if (!compound?.inner) return null
  const shown = cropRange(compound.inner.clips, compound.inner.items, compound.from, compound.to)
  // Al separarlos son clips normales, cada uno con su propio principio.
  const own = <T extends Clip>({ trimmed: _, ...clip }: T) => clip as T
  const part = { clips: shown.clips.map(own), items: shown.items.map(own) }
  if (index >= 0) {
    const start = clips.slice(0, index).reduce((sum, c) => sum + length(c), 0)
    const inside = [...part.clips]
    const spare = length(compound) - duration(inside)
    if (spare > 0.01) inside.push(gap(spare))
    const placed = part.items.map((i) => ({ ...i, at: i.at + start }))
    const others = items.map((i) => (i.lane > 0 && placed.some((p) => p.lane === i.lane && overlaps(p, i)) ? { ...i, lane: i.lane + highest(placed) } : i))
    return {
      clips: [...clips.slice(0, index), ...inside, ...clips.slice(index + 1)],
      items: [...others, ...placed],
      made: [...inside.filter((c) => !isGap(c)), ...placed].map((c) => c.id),
    }
  }
  const lane = item!.lane
  const placed = part.items.map((i) => ({ ...i, at: i.at + item!.at, lane: lane + Math.max(0, i.lane - Math.min(...part.items.map((p) => p.lane))) }))
  const others = items
    .filter((i) => i.id !== id)
    .map((i) => (i.lane >= lane && placed.some((p) => p.lane === i.lane && overlaps(p, i)) ? { ...i, lane: i.lane + highest(placed) } : i))
  return { clips, items: [...others, ...placed], made: placed.map((c) => c.id) }
}

const overlaps = (a: Item, b: Item) => a.at < b.at + length(b) - 0.001 && b.at < a.at + length(a) - 0.001
const highest = (items: Item[]) => Math.max(0, ...items.map((i) => i.lane))

// ---------- editar dentro ----------

/** Si lo de dentro tiene algo en su principal (si no, es un compuesto hecho solo de capas). */
export const hasMain = (inner: Inner) => inner.clips.some((c) => !isGap(c))

/** Las pistas de imagen seguidas desde la 1, sin cambiar quién va encima. */
function compact(items: Item[]): Item[] {
  const lanes = [...new Set(items.filter((i) => i.lane > 0).map((i) => i.lane))].sort((a, b) => a - b)
  if (lanes.every((lane, i) => lane === i + 1)) return items
  return items.map((i) => (i.lane > 0 ? { ...i, lane: lanes.indexOf(i.lane) + 1 } : i))
}

/**
 * Lo de dentro tal como se edita. Un compuesto hecho solo de capas necesita algo debajo: se le pone
 * un lienzo negro (`blank`) que crece y encoge con ellas y que no se guarda al volver.
 */
export function opened(compound: Clip, blank?: Clip): Inner {
  const inner = compound.inner!
  const items = compact(inner.items)
  if (hasMain(inner) || !blank) return { clips: inner.clips, items }
  return { clips: [{ ...blank, from: 0, to: Math.max(0.1, innerDuration(inner)), muted: true, canvas: 0 }], items }
}

/** El compuesto con lo que se ha cambiado dentro. El mismo si no cambió nada o se quedó vacío. */
export function closed(compound: Clip, clips: Clip[], items: Item[]): Clip {
  const old = compound.inner!
  // El lienzo que se puso solo para poder editar no vuelve dentro.
  const kept = new Set(old.clips.map((c) => c.id))
  const main = clips.filter((c) => c.canvas === undefined || kept.has(c.id))
  const inner: Inner = { clips: hasMain({ clips: main, items }) ? main : [], items }
  if (!inner.clips.length && !inner.items.length) return compound
  const same = JSON.stringify([hasMain(old) ? old.clips : [], compact(old.items)]) === JSON.stringify([inner.clips, compact(inner.items)])
  if (same) return compound
  const before = innerDuration(old)
  const after = innerDuration(inner)
  // Si enseñaba todo, sigue enseñándolo todo; si estaba recortado, se respeta el recorte.
  const whole = compound.from < 0.001 && Math.abs(compound.to - before) < 0.02
  const to = whole ? after : Math.min(compound.to, after)
  return { ...compound, inner, from: Math.min(compound.from, Math.max(0, to - 0.1)), to }
}

/** El compuesto cambiado en su sitio; lo conectado a la principal le sigue si cambia de largo. */
export function putCompound(clips: Clip[], items: Item[], next: Clip): { clips: Clip[]; items: Item[] } {
  if (clips.some((c) => c.id === next.id)) {
    const main = clips.map((c) => (c.id === next.id ? next : c))
    return { clips: main, items: follow(clips, main, items) }
  }
  const item = items.find((i) => i.id === next.id)
  if (!item || item === next) return { clips, items }
  const moved = { ...next, at: item.at, lane: item.lane } as Item
  // Si al alargarse pisa a otra de su pista, sube a una libre.
  const crowded = items.some((i) => i.id !== next.id && i.lane === moved.lane && overlaps(i, moved))
  const lane = crowded ? highest(items) + 1 : moved.lane
  return { clips, items: items.map((i) => (i.id === next.id ? { ...moved, lane } : i)) }
}

// ---------- abrir para ver y exportar ----------

type Keyed = Item & { order: number[] }

export interface Flat {
  clips: Clip[]
  items: Item[]
  tracks: Tracks
}

export function flatten(clips: Clip[], items: Item[], tracks: Tracks, canvas: Size): Flat {
  if (!clips.some(isCompound) && !items.some(isCompound)) return { clips, items, tracks }
  let count = 0
  const main: Clip[] = []
  const over: Keyed[] = []

  /** Los de dentro de un compuesto, ya recortados a su ventana y con lo del compuesto puesto. */
  const open = (compound: Clip, top: number): Inner => {
    const inner = compound.inner!
    const part = cropRange(inner.clips, inner.items, compound.from, compound.to)
    const total = length(compound)
    let start = 0
    const give = (child: Clip, at: number): Clip => {
      // Un identificador propio que dice de qué compuesto salió.
      const id = -(top * 10_000 + ++count)
      return { ...applied(compound, child, at, total, canvas), id }
    }
    const inside = part.clips.map((child) => {
      const made = isGap(child) ? { ...child, id: -(top * 10_000 + ++count) } : give(child, start)
      start += length(child)
      return made
    })
    if (inside.length && compound.transition) inside[0] = { ...inside[0], transition: compound.transition }
    return { clips: inside, items: part.items.map((child) => ({ ...(give(child, child.at) as Item), at: child.at, lane: child.lane })) }
  }

  /** Un clip colocado encima, que puede ser otro compuesto. */
  const place = (clip: Item, order: number[], top: number) => {
    if (!isCompound(clip)) {
      over.push({ ...clip, order })
      return
    }
    const inside = open(clip, top)
    let at = clip.at
    for (const child of inside.clips) {
      if (!isGap(child)) place({ ...child, at, lane: clip.lane }, [...order, 0], top)
      at += length(child)
    }
    for (const child of inside.items) place({ ...child, at: clip.at + child.at, lane: child.lane }, [...order, child.lane], top)
  }

  let start = 0
  const walk = (clip: Clip, top: number) => {
    if (!isCompound(clip)) {
      main.push(clip)
      start += length(clip)
      return
    }
    const begins = start
    const inside = open(clip, top)
    for (const child of inside.items) place({ ...child, at: begins + child.at }, [0, child.lane], top)
    for (const child of inside.clips) walk(child, top)
    const spare = begins + length(clip) - start
    if (spare > 0.001) {
      main.push({ ...gap(spare), id: -(top * 10_000 + ++count) })
      start += spare
    }
  }
  for (const clip of clips) walk(clip, clip.id)
  for (const item of items) place(item, [item.lane], item.id)

  // Las pistas de imagen se renumeran seguidas, conservando quién va encima.
  const compare = (a: number[], b: number[]) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0)
    return 0
  }
  const orders = [...new Map(over.filter((i) => i.order[0] >= 0 && (i.lane > 0 || i.order.length > 1)).map((i) => [i.order.join(), i.order])).values()].sort(compare)
  const lanes: Tracks = {}
  for (const [key, value] of Object.entries(tracks)) if (Number(key) <= 0) lanes[Number(key)] = value
  orders.forEach((order, i) => {
    const settings = tracks[order[0]]
    if (settings) lanes[i + 1] = settings
  })
  return {
    clips: main,
    items: over.map(({ order, ...item }) => {
      const lane = orders.findIndex((o) => o.join() === order.join())
      return lane >= 0 ? { ...item, lane: lane + 1 } : item
    }),
    tracks: lanes,
  }
}

const TRIVIAL: Pose = { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }

/** Si el texto crece desde donde está escrito (como en compose), no desde el centro. */
const pivots = (c: Clip) => (c.title && c.mediaId === TITLE && !c.title.graphic ? c.title : null)

/** Colocación de verdad (respecto al centro del cuadro) de un clip en uno de sus instantes. */
function poseOfClip(clip: Clip, offset: number): Pose {
  if (!clip.keys?.length)
    return {
      x: clip.look?.x ?? 0,
      y: clip.look?.y ?? 0,
      zoom: clip.look?.zoom ?? 1,
      rotate: clip.look?.rotate ?? 0,
      opacity: clip.opacity ?? 1,
    }
  const pose = poseAt(clip.keys, sourceAt(clip, offset), clip.keyEase)
  const title = pivots(clip)
  if (!title) return pose
  return { ...pose, x: pose.x + (0.5 - title.x) * (pose.zoom - 1), y: pose.y + (0.5 - title.y) * (pose.zoom - 1) }
}

/** `outer` aplicado a lo que ya estaba en `inner`: mueve, agranda y gira alrededor del centro del cuadro. */
export function combine(outer: Pose, inner: Pose, canvas: Size): Pose {
  const angle = (outer.rotate * Math.PI) / 180
  const px = inner.x * canvas.width * outer.zoom
  const py = inner.y * canvas.height * outer.zoom
  return {
    x: (px * Math.cos(angle) - py * Math.sin(angle)) / canvas.width + outer.x,
    y: (px * Math.sin(angle) + py * Math.cos(angle)) / canvas.height + outer.y,
    zoom: inner.zoom * outer.zoom,
    rotate: inner.rotate + outer.rotate,
    opacity: inner.opacity * outer.opacity,
  }
}

const same = (a: Pose, b: Pose) => (Object.keys(a) as (keyof Pose)[]).every((k) => Math.abs(a[k] - b[k]) < 1e-9)

/** Lo que coloca una clave (sin su instante ni su curva); `opaque`: con opacidad 1. */
const bare = (k: Keyframe, opaque = false): Pose => ({ x: k.x, y: k.y, zoom: k.zoom, rotate: k.rotate, opacity: opaque ? 1 : k.opacity })

/** La opacidad de cada compuesto que se funde, cuadro a cuadro de 60 desde que empieza (se calcula una vez). */
const fades = new WeakMap<Clip, [number, number][]>()
const r4 = (v: number) => Math.round(v * 10000) / 10000

/** Su valor en `offset` de una pista [segundos, valor] (en línea recta entre puntos; fuera, el del extremo). */
export function fadeAt(track: [number, number][], offset: number): number {
  if (!track.length) return 1
  if (offset <= track[0][0]) return track[0][1]
  const next = track.findIndex(([t]) => t > offset)
  if (next < 0) return track[track.length - 1][1]
  const [[t0, v0], [t1, v1]] = [track[next - 1], track[next]]
  return t1 > t0 ? v0 + ((v1 - v0) * (offset - t0)) / (t1 - t0) : v1
}

/** Quita los puntos que caen en la recta de los de al lado: lo quieto o lo que cambia igual queda en sus extremos. */
function straight(track: [number, number][]): [number, number][] {
  if (track.length < 3) return track
  const out = [track[0]]
  for (let i = 1; i < track.length - 1; i++) {
    const [t0, v0] = out[out.length - 1]
    const [t1, v1] = track[i + 1]
    const [t, v] = track[i]
    if (Math.abs(v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) - v) > 0.0015) out.push(track[i])
  }
  out.push(track[track.length - 1])
  return out
}

/** La opacidad de un compuesto que se funde, vista desde una capa que empieza `at` segundos dentro de él y dura `long`. */
function fadeTrack(compound: Clip, given: Clip, at: number, long: number): [number, number][] {
  if (!compound.keys?.length) return [[0, compound.opacity ?? 1]]
  let full = fades.get(given)
  if (!full) {
    // Cada cuadro de 60 (las claves pueden ir muy seguidas y con curva) y cada clave: un cambio a medio cuadro, como el
    // de una imagen a la siguiente de un video a 24, cae en su sitio y no se reparte entre los dos cuadros de al lado.
    // Se mira en el instante exacto y se anota redondeado: una clave en 10/60 no se mira en 0,1667, ya pasada.
    const total = length(compound)
    const times = new Map<number, number>()
    for (const k of compound.keys) {
      const t = offsetOf(compound, k.at)
      if (t > 0 && t < total) times.set(r4(t), t)
    }
    for (let i = 0; i <= Math.ceil(total * 60); i++) {
      const t = Math.min(total, i / 60)
      if (!times.has(r4(t))) times.set(r4(t), t)
    }
    const list = [...times]
      .sort((a, b) => a[0] - b[0])
      .map(([shown, t]): [number, number] => [shown, r4(Math.max(0, Math.min(1, poseOfClip(compound, t).opacity)))])
    full = straight(list)
    fades.set(given, full)
  }
  return slice(full, at, long)
}

/** El trozo de una pista [segundos, valor] que va de `at` a `at + long`, contado desde `at`. */
function slice(track: [number, number][], at: number, long: number): [number, number][] {
  const inside = track.filter(([t]) => t > at && t < at + long).map(([t, v]): [number, number] => [r4(t - at), v])
  return [[0, fadeAt(track, at)], ...inside, [r4(long), fadeAt(track, at + long)]]
}

/** Un hijo con el sonido, el color y la colocación del compuesto. `at`: cuándo empieza dentro de él. */
function applied(given: Clip, inside: Clip, at: number, total: number, canvas: Size): Clip {
  // Las propiedades con pista propia cuentan como claves.
  const compound = baked(given)
  const child = baked(inside)
  let result: Clip = {
    ...child,
    volume: child.volume * compound.volume,
    muted: child.muted || compound.muted,
    ...(compound.fadeIn && at < 0.001 ? { fadeIn: Math.max(child.fadeIn ?? 0, compound.fadeIn) } : {}),
    ...(compound.fadeOut && at + length(child) > total - 0.001 ? { fadeOut: Math.max(child.fadeOut ?? 0, compound.fadeOut) } : {}),
    ...(compound.color && !child.color ? { color: compound.color } : {}),
    ...(compound.filter && !child.filter ? { filter: compound.filter } : {}),
    ...(compound.effects?.length ? { effects: [...(child.effects ?? []), ...compound.effects] } : {}),
    ...(compound.blend && !child.blend ? { blend: compound.blend } : {}),
  }
  const still: Pose = {
    x: compound.look?.x ?? 0,
    y: compound.look?.y ?? 0,
    zoom: compound.look?.zoom ?? 1,
    rotate: compound.look?.rotate ?? 0,
    opacity: compound.opacity ?? 1,
  }
  // Con opacidad, el compuesto se funde entero, como una sola imagen (lo pinta así player.ts): sus capas guardan la
  // suya y llevan la del compuesto aparte. Si no, una capa encima de otra se transparentaría por separado.
  // Dentro de otro que ya se funde entero, este pasa su opacidad a cada capa (solo se pinta aparte un nivel).
  const outerGroup = given.fadeGroup
  const whole = !outerGroup && (compound.keys?.length ? compound.keys.some((k) => k.opacity < 0.999) : still.opacity < 0.999)
  if (whole) result = { ...result, fadeGroup: { id: given.id, keys: fadeTrack(compound, given, at, length(child)) } }
  else if (outerGroup) result = { ...result, fadeGroup: { id: outerGroup.id, keys: slice(outerGroup.keys, at, length(child)) } }
  const outer = (offset: number): Pose => {
    const pose = compound.keys?.length ? poseOfClip(compound, offset) : still
    return whole ? { ...pose, opacity: 1 } : pose
  }
  // Lo que queda por pasar a cada capa: dónde va el compuesto (y su opacidad si no se funde entero).
  const keyed = Boolean(compound.keys?.some((k) => !same(bare(k, whole), TRIVIAL)))
  if (!keyed && same(outer(0), TRIVIAL)) return result

  if (!keyed && !child.keys?.length) {
    const pose = combine(outer(0), poseOfClip(child, 0), canvas)
    result = {
      ...result,
      look: { ...child.look, x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate },
      ...(pose.opacity < 0.999 ? { opacity: pose.opacity } : {}),
    }
    return result
  }
  // Algo se anima: se anota cómo queda el conjunto en cada cuadro de 60 y en cada clave (de la capa y del compuesto),
  // así un salto o un cambio de ritmo cae en su sitio; luego se quita lo que la recta entre vecinos ya explica.
  const long = length(child)
  const times = new Set<number>()
  const add = (t: number) => {
    if (t > -1e-6 && t < long + 1e-6) times.add(Math.round(Math.min(long, Math.max(0, t)) * 10000) / 10000)
  }
  for (let i = 0; i / 60 < long; i++) add(i / 60)
  add(long)
  for (const k of child.keys ?? []) add(offsetOf(child, k.at))
  for (const k of compound.keys ?? []) add(offsetOf(compound, k.at) - at)
  const title = pivots(child)
  const keys: Keyframe[] = [...times]
    .sort((a, b) => a - b)
    .map((t) => {
      const pose = combine(outer(at + t), poseOfClip(child, t), canvas)
      // compose vuelve a sumar el eje del texto: aquí se le quita.
      const x = title ? pose.x - (0.5 - title.x) * (pose.zoom - 1) : pose.x
      const y = title ? pose.y - (0.5 - title.y) * (pose.zoom - 1) : pose.y
      return { at: Math.round(sourceAt(child, t) * 10000) / 10000, ...pose, x, y }
    })
  // A menos de una décima de píxel: lo de dentro se mueve igual que si no estuviera en el compuesto.
  return { ...result, opacity: undefined, keys: simplify(keys, 0.0001), keyEase: 'linear' }
}
