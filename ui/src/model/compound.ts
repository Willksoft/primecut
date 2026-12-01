/**
 * Clips compuestos: varias capas guardadas dentro de un solo clip. Para ver, oír y exportar
 * se vuelven a abrir (`flatten`) y se les aplica lo del compuesto, así que todo lo demás
 * sigue trabajando con clips normales.
 */
import type { Size } from './compose.ts'
import { baked } from './channels.ts'
import type { Item, Tracks } from './connected.ts'
import { gap, isGap } from './gaps.ts'
import { poseAt, simplify, type Keyframe, type Pose } from './keyframes.ts'
import { cropRange } from './range.ts'
import { duration, length, nextId, sourceAt, type Clip } from './timeline.ts'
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
  const part = cropRange(compound.inner.clips, compound.inner.items, compound.from, compound.to)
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
  const outer = (offset: number) => (compound.keys?.length ? poseOfClip(compound, offset) : still)
  if (!compound.keys?.length && same(still, TRIVIAL)) return result

  if (!compound.keys?.length && !child.keys?.length) {
    const pose = combine(still, poseOfClip(child, 0), canvas)
    result = {
      ...result,
      look: { ...child.look, x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate },
      ...(pose.opacity < 0.999 ? { opacity: pose.opacity } : {}),
    }
    return result
  }
  // Algo se anima: se anota cómo queda el conjunto a menudo y donde había claves.
  const long = length(child)
  const times = new Set<number>()
  for (let t = 0; t < long; t += 0.1) times.add(Math.round(t * 1000) / 1000)
  times.add(Math.round(long * 1000) / 1000)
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
  return { ...result, opacity: undefined, keys: simplify(keys), keyEase: 'linear' }
}
