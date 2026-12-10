/**
 * Clips conectados, como en Final Cut: video por encima de la pista principal y
 * música o efectos por debajo. Viven en un instante del timeline y siguen al clip
 * principal que tienen debajo cuando se edita.
 */
import { combine, duck, DUCK_LEVEL, fades, panEnvelope, pointsEnvelope, valueAt, voiceRanges, type Envelope } from './audio.ts'
import { ADJUSTMENT } from './fx.ts'
import { tagId } from './tags.ts'
import { rampOf, sourceAtTime, steps, timeAt, type Ramp } from './ramp.ts'
import { isGap, lift, moveTo } from './gaps.ts'
import {
  clipAt,
  duration,
  insert,
  insertionIndex,
  length,
  MIN_CLIP,
  nextId,
  offsetOf,
  place,
  ranged,
  remove,
  sourceAt,
  speedOf,
  type Clip,
} from './timeline.ts'

export interface Item extends Clip {
  /** Segundos del timeline donde empieza. */
  at: number
  /** Positivas: video sobre la principal. Negativas: solo audio, debajo. */
  lane: number
  /** Música: baja sola mientras suena una voz. */
  duck?: boolean
  /** Cuánto queda del volumen mientras hay voz (0..1). */
  duckLevel?: number
  /** Multicámara: número de cámara (la principal es la 1). */
  angle?: number
  /** No se ve: otra cámara está elegida en este tramo. */
  hidden?: boolean
  /** Pieza con sonido: el número que comparte con él. */
  link?: number
  /** Sonido de una pieza: el `link` de ella (ver elementsounds.ts). */
  sfxOf?: number
}

/** Por dónde suena una pista al exportar en 5.1; sin definir, por los altavoces de delante. */
export type Speaker = 'center' | 'rear' | 'all' | 'lfe'

export const SPEAKERS: [Speaker | 'front', string][] = [
  ['front', 'Delante'],
  ['center', 'Centro'],
  ['rear', 'Detrás'],
  ['all', 'Alrededor'],
  ['lfe', 'Subgrave'],
]

export const speakerOf = (v: unknown): Speaker | undefined => (v === 'center' || v === 'rear' || v === 'all' || v === 'lfe' ? v : undefined)

/** Estado de una pista entera; la 0 es la principal. */
export interface Track {
  muted?: boolean
  locked?: boolean
  /** No se ve ni se exporta; su sonido sigue. */
  hidden?: boolean
  /** Nombre propio de la pista; sin él vale «Principal», «Pista 1» o «Audio 1». */
  name?: string
  /** Color de la tarjeta de la pista (uno de los de tags.ts). */
  color?: string
  /** Mezclador: ganancia de toda la pista (1 = la de cada clip), de 0 a 2. */
  volume?: number
  /** Mezclador: balance izquierda (-1) a derecha (1); 0 = centrado. */
  pan?: number
  /** Mezclador: si alguna pista tiene «solo», solo suenan las que lo tienen. */
  solo?: boolean
  /** Mezclador: graves y agudos de toda la pista, de -12 a 12 dB; sin definir, sin tocar. */
  bass?: number
  treble?: number
  /** Mezclador: por dónde suena al exportar en 5.1. */
  speaker?: Speaker
}

/** Una pista sin nada que guardar no hace falta en el estado. */
export const isPlainTrack = (t: Track): boolean =>
  !t.muted && !t.locked && !t.hidden && !t.name && !t.color && !t.solo && (t.volume ?? 1) === 1 && !t.pan && !t.bass && !t.treble && !t.speaker

/** Graves o agudos de una pista: de -12 a 12 dB, con un decimal. */
export const tidyTone = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.max(-12, Math.min(12, value)) * 10) / 10 : 0

/** Balance de -1 a 1 con dos decimales. */
export const tidyPan = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.max(-1, Math.min(1, value)) * 100) / 100 : 0
export type Tracks = Record<number, Track>

/** Tope de pistas por encima y por debajo de la principal. */
export const MAX_LANES = 64
export const VIDEO_LANES = Array.from({ length: MAX_LANES }, (_, i) => i + 1)
export const AUDIO_LANES = Array.from({ length: MAX_LANES }, (_, i) => -(i + 1))
const EPS = 0.0005

/** El nombre de siempre de una pista. */
export const trackName = (lane: number): string => (lane === 0 ? 'Principal' : lane > 0 ? `Pista ${lane}` : `Audio ${-lane}`)

/** El nombre que se enseña: el propio si lo tiene. */
export const namedTrack = (tracks: Tracks, lane: number): string => tracks[lane]?.name ?? trackName(lane)

/** Deja solo el estado de pistas que se entiende (lo que llega de un archivo es desconocido). */
export function tidyTrackState(value: unknown): Tracks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Tracks = {}
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const lane = Number(key)
    if (!Number.isInteger(lane) || Math.abs(lane) > MAX_LANES) continue
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue
    const given = raw as Record<string, unknown>
    const track: Track = {}
    if (given.muted === true) track.muted = true
    if (given.locked === true) track.locked = true
    if (given.hidden === true) track.hidden = true
    if (typeof given.name === 'string' && given.name.trim()) track.name = given.name.trim().slice(0, 60)
    const color = tagId(given.color)
    if (color) track.color = color
    if (given.solo === true) track.solo = true
    if (typeof given.volume === 'number' && Number.isFinite(given.volume)) {
      const volume = Math.round(Math.max(0, Math.min(2, given.volume)) * 100) / 100
      if (volume !== 1) track.volume = volume
    }
    const pan = tidyPan(given.pan)
    if (pan) track.pan = pan
    const [bass, treble] = [tidyTone(given.bass), tidyTone(given.treble)]
    if (bass) track.bass = bass
    if (treble) track.treble = treble
    const speaker = speakerOf(given.speaker)
    if (speaker) track.speaker = speaker
    if (Object.keys(track).length) out[lane] = track
  }
  return out
}

const end = (item: Item) => item.at + length(item)

/**
 * Reubica los conectados tras editar la pista principal: cada uno sigue al punto
 * del original que tenía debajo. Si ese punto se borró, queda donde estuvo el corte.
 */
export function follow<T extends { at: number }>(before: Clip[], after: Clip[], items: T[]): T[] {
  if (before === after || !items.length) return items
  const placedBefore = place(before)
  const placedAfter = place(after)
  const totalBefore = duration(before)
  const totalAfter = duration(after)
  const old = new Set(before.map((c) => c.id))

  const moved = (item: T): number => {
    if (!before.length) return item.at
    // Lo que sobresale del final mantiene su distancia al final.
    if (item.at >= totalBefore - EPS) return Math.max(0, totalAfter + (item.at - totalBefore))
    const anchor = clipAt(before, item.at)!
    const source = sourceAt(anchor.clip, item.at - anchor.start)
    const holds = (c: Clip) => c.mediaId === anchor.clip.mediaId && source >= c.from - EPS && source < c.to - EPS

    // El mismo clip; si se dividió, el trozo nuevo que contiene el punto.
    const target =
      placedAfter.find((p) => p.clip.id === anchor.clip.id && holds(p.clip)) ??
      placedAfter.find((p) => !old.has(p.clip.id) && holds(p.clip))
    if (target) return target.start + offsetOf(target.clip, source)

    // Recortado: se queda en el borde más cercano del mismo clip.
    const same = placedAfter.find((p) => p.clip.id === anchor.clip.id)
    if (same) return source < same.clip.from ? same.start : same.end

    // Borrado: donde ahora empieza lo que venía después.
    for (const next of placedBefore.slice(anchor.index + 1)) {
      const survivor = placedAfter.find((p) => p.clip.id === next.clip.id)
      if (survivor) return survivor.start
    }
    return totalAfter
  }

  let changed = false
  const result = items.map((item) => {
    const at = moved(item)
    if (Math.abs(at - item.at) < EPS) return item
    changed = true
    return { ...item, at }
  })
  return changed ? result : items
}

/** Primera pista del grupo donde cabe sin pisar a otro; si no hay, la última. */
export function freeLane(items: Item[], lanes: number[], from: number, to: number, ignore?: number): number {
  return (
    lanes.find((lane) =>
      items.every((i) => i.id === ignore || i.lane !== lane || end(i) <= from + EPS || i.at >= to - EPS),
    ) ?? lanes[lanes.length - 1]
  )
}

/** Los principios y finales de lo que hay encima: sitios donde pegarse al arrastrar. */
export const itemEdges = (items: Item[], ignore: ReadonlySet<number> = new Set()): number[] =>
  items.filter((i) => !ignore.has(i.id)).flatMap((i) => [i.at, end(i)])

/**
 * Dónde queda algo que dura `len` soltado en `at` en esa pista: si pisa a un vecino, se pega a
 * su lado. `null` si ahí no cabe sin irse lejos (entonces va a otra pista).
 */
export function flush(items: Item[], lane: number, at: number, len: number, ignore: ReadonlySet<number> = new Set()): number | null {
  const others = items.filter((i) => i.lane === lane && !ignore.has(i.id))
  const free = (from: number) => from >= -EPS && others.every((i) => end(i) <= from + EPS || i.at >= from + len - EPS)
  if (free(at)) return at
  const near = others
    .flatMap((i) => [end(i), i.at - len])
    .filter(free)
    .sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0]
  // Solo si había que moverlo menos de lo que mide: más lejos ya no es «ahí».
  return near !== undefined && Math.abs(near - at) <= Math.max(len, 1) ? Math.max(0, near) : null
}

/** Hasta dónde puede estirarse un conectado sin meterse en su vecino de pista: [desde, hasta]. */
export function limits(items: Item[], id: number): [number, number] {
  const item = items.find((i) => i.id === id)
  if (!item) return [0, Infinity]
  const others = items.filter((i) => i.id !== id && i.lane === item.lane)
  const before = Math.max(0, ...others.filter((i) => end(i) <= item.at + EPS).map(end))
  const after = Math.min(Infinity, ...others.filter((i) => i.at >= end(item) - EPS).map((i) => i.at))
  return [before, after]
}

/** La pista pedida si está libre; si no, la siguiente hacia fuera. */
function laneFrom(items: Item[], wanted: number, from: number, to: number, ignore?: number): number {
  const lanes = wanted > 0 ? VIDEO_LANES : AUDIO_LANES
  const start = lanes.indexOf(wanted)
  const order = start < 0 ? lanes : [...lanes.slice(start), ...lanes.slice(0, start)]
  return freeLane(items, order, from, to, ignore)
}

export function connect(
  items: Item[],
  mediaId: string,
  mediaDuration: number,
  at: number,
  audioOnly: boolean,
  wanted?: number,
): { items: Item[]; added: Item } {
  const group = audioOnly ? AUDIO_LANES : VIDEO_LANES
  const lane =
    wanted && group.includes(wanted)
      ? laneFrom(items, wanted, at, at + mediaDuration)
      : freeLane(items, group, at, at + mediaDuration)
  const added: Item = { id: nextId(), mediaId, from: 0, to: mediaDuration, volume: 1, muted: false, at, lane }
  return { items: [...items, added], added }
}

/** El sonido de un clip principal pasa a una pista de audio y el clip queda en silencio. */
export function detach(clips: Clip[], items: Item[], id: number): { clips: Clip[]; items: Item[]; added: Item } | null {
  const found = place(clips).find((p) => p.clip.id === id)
  if (!found || found.clip.muted) return null
  const { clip, start } = found
  const lane = freeLane(items, AUDIO_LANES, start, start + length(clip))
  const added: Item = { ...clip, id: nextId(), at: start, lane }
  return {
    clips: clips.map((c) => (c.id === id ? { ...c, muted: true } : c)),
    items: [...items, added],
    added,
  }
}

/**
 * Mueve un conectado en el tiempo y, si se indica, a otra pista. Si en la pista
 * pedida ya hay algo, pasa a la siguiente.
 */
export function moveItem(items: Item[], id: number, at: number, wanted?: number): Item[] {
  return items.map((item) => {
    if (item.id !== id) return item
    const start = Math.max(0, at)
    return { ...item, at: start, lane: laneFrom(items, wanted || item.lane, start, start + length(item), id) }
  })
}

/**
 * Saca un clip de la pista principal a una pista conectada. Con el imán puesto
 * la principal se cierra; sin él, queda un hueco. Null si es el único video.
 */
export function liftToLane(
  clips: Clip[],
  items: Item[],
  id: number,
  at: number,
  lane: number,
  magnet: boolean,
): { clips: Clip[]; items: Item[] } | null {
  const moving = clips.find((c) => c.id === id)
  if (!moving || isGap(moving) || !clips.some((c) => c.id !== id && !isGap(c))) return null
  const next = magnet ? remove(clips, new Set([id])) : lift(clips, new Set([id]))
  const rest = magnet ? follow(clips, next, items) : items
  const start = Math.max(0, Math.min(at, duration(next) - 0.1))
  const target = laneFrom(rest, lane, start, start + length(moving))
  return { clips: next, items: [...rest, { ...moving, at: start, lane: target }] }
}

/** Mete un clip conectado en la pista principal, en el corte más cercano o, sin imán, donde se suelte. */
export function dropToPrimary(
  clips: Clip[],
  items: Item[],
  id: number,
  time: number,
  magnet: boolean,
): { clips: Clip[]; items: Item[] } | null {
  const item = items.find((i) => i.id === id)
  if (!item) return null
  const { at: _, lane: __, duck: ___, duckLevel: ____, angle: _____, hidden: ______, ...clip } = item
  const rest = items.filter((i) => i.id !== id)
  let next = insert(clips, [clip], insertionIndex(clips, time))
  if (!magnet) next = moveTo(next, clip.id, time)
  return { clips: next, items: follow(clips, next, rest) }
}

/** Recorta arrastrando un borde: el otro borde no se mueve en el timeline. */
export function setItemEdge(items: Item[], id: number, edge: 'from' | 'to', source: number, mediaDuration: number): Item[] {
  return items.map((item) => {
    if (item.id !== id) return item
    if (edge === 'to') return ranged(item, item.from, Math.min(mediaDuration, Math.max(item.from + MIN_CLIP, source)))
    // Hacia la izquierda no puede pasar del inicio del timeline.
    const from = Math.max(0, sourceAt(item, -item.at), Math.min(source, item.to - MIN_CLIP))
    return { ...ranged(item, from, item.to), at: item.at + offsetOf(item, from) }
  })
}

export function splitItem(items: Item[], id: number, time: number): Item[] {
  const item = items.find((i) => i.id === id)
  if (!item) return items
  const cut = sourceAt(item, time - item.at)
  if (cut - item.from < MIN_CLIP || item.to - cut < MIN_CLIP) return items
  return items.flatMap((i) =>
    i.id === id ? [{ ...ranged(i, i.from, cut), fadeOut: 0 }, { ...ranged(i, cut, i.to), id: nextId(), at: time, fadeIn: 0 }] : [i],
  )
}

/** Pega copias de unos conectados a partir de `at`, conservando la distancia entre ellos. */
export function pasteItems(items: Item[], copied: Item[], at: number): { items: Item[]; added: Item[] } {
  if (!copied.length) return { items, added: [] }
  const origin = Math.min(...copied.map((c) => c.at))
  const result = [...items]
  const added: Item[] = []
  for (const item of copied) {
    const start = at + (item.at - origin)
    const copy = { ...item, id: nextId(), at: start }
    copy.lane = laneFrom(result, item.lane, start, end(copy))
    result.push(copy)
    added.push(copy)
  }
  return { items: result, added }
}

/** Duplica cada conectado elegido justo detrás de sí mismo. */
export function duplicateItems(items: Item[], ids: ReadonlySet<number>): { items: Item[]; added: Item[] } {
  let result = items
  const added: Item[] = []
  for (const item of items.filter((i) => ids.has(i.id))) {
    const next = pasteItems(result, [item], end(item))
    result = next.items
    added.push(...next.added)
  }
  return { items: result, added }
}

/** Un trozo de un archivo colocado en el timeline. */
export interface Placed {
  mediaId: string
  from: number
  to: number
  at: number
  volume: number
  /** Solo si no es 1. */
  speed?: number
  /** Con curva de velocidad (solo en la imagen: el sonido va troceado). */
  ramp?: Ramp & { start: number }
  /** Curva de volumen (fundidos y música que baja), en segundos desde su inicio. */
  envelope?: Envelope
  /** Balance de -1 (izquierda) a 1 (derecha); solo si no es 0. */
  pan?: number
  /** Balance que cambia: [segundos desde su inicio, balance]. Manda sobre `pan`. */
  pans?: Envelope
  /** Pista de la que sale (mezclador); sin ella, la principal. */
  lane?: number
  /** Graves y agudos de su pista, en dB; solo si no son 0. */
  bass?: number
  treble?: number
  /** Por dónde suena en 5.1; sin él, delante. */
  speaker?: Speaker
}

/** Lo que dura en el timeline. */
export const span = (p: { from: number; to: number; speed?: number; ramp?: Ramp }) =>
  p.ramp ? timeAt(p.ramp, p.to) - timeAt(p.ramp, p.from) : (p.to - p.from) / (p.speed ?? 1)

/** Instante del original que se ve `offset` segundos después de que empiece el tramo. */
export const sourceAfter = (p: { from: number; speed?: number; ramp?: Ramp }, offset: number) =>
  p.ramp ? sourceAtTime(p.ramp, timeAt(p.ramp, p.from) + offset) : p.from + offset * (p.speed ?? 1)

/** A cuántos segundos del inicio del tramo cae un instante del original. */
export const offsetAfter = (p: { from: number; speed?: number; ramp?: Ramp }, source: number) =>
  p.ramp ? timeAt(p.ramp, source) - timeAt(p.ramp, p.from) : (source - p.from) / (p.speed ?? 1)

/** La parte de una curva de volumen entre dos momentos, contada desde el primero. */
function slice(envelope: Envelope, from: number, to: number): Envelope {
  return [
    [0, valueAt(envelope, from)],
    ...envelope.filter(([t]) => t > from && t < to).map(([t, g]) => [t - from, g] as [number, number]),
    [to - from, valueAt(envelope, to)],
  ]
}

const rate = (clip: Clip) => (speedOf(clip) === 1 ? {} : { speed: clip.speed })

/**
 * Qué imagen se ve en cada momento: el conectado de video más alto y, si no hay, la
 * pista principal. El resultado no tiene huecos y dura lo que la principal.
 */
export function pictureTrack(clips: Clip[], items: Item[]): Placed[] {
  const total = duration(clips)
  const overlays = items
    // Los textos no cuentan: no tienen cuadros que recorrer.
    .filter((i) => i.lane > 0 && i.at < total - EPS && !i.title && i.mediaId !== ADJUSTMENT && !i.hidden)
    .sort((a, b) => b.lane - a.lane || b.at - a.at)
  const main = place(clips)

  const cuts = new Set<number>([0, total])
  for (const p of main) cuts.add(p.start)
  for (const i of overlays) {
    cuts.add(i.at)
    cuts.add(Math.min(total, end(i)))
  }
  const points = [...cuts].sort((a, b) => a - b)

  const result: (Placed & { key: number })[] = []
  for (let n = 0; n + 1 < points.length; n++) {
    const a = points[n]
    const b = points[n + 1]
    if (b - a < EPS) continue
    const middle = (a + b) / 2
    const over = overlays.find((i) => i.at < middle && end(i) > middle)
    const under = over ? null : clipAt(clips, middle)!
    const clip: Clip = over ?? under!.clip
    const start = over ? over.at : under!.start
    const from = sourceAt(clip, a - start)
    const to = sourceAt(clip, b - start)

    const previous = result.at(-1)
    // Trozos seguidos del mismo clip se unen.
    if (previous && previous.key === clip.id && Math.abs(previous.to - from) < EPS) previous.to = to
    else
      result.push({
        key: clip.id,
        mediaId: clip.mediaId,
        from,
        to,
        at: a,
        volume: 1,
        ...rate(clip),
        ...(clip.curve ? { ramp: { ...rampOf(clip.from, clip.to, clip.curve), start } } : {}),
      })
  }
  return result.map(({ key: _, ...rest }) => rest)
}

/** Forma de onda de un archivo, para saber dónde hay voz. */
export interface Waveform {
  peaks: Uint8Array
  /** Segundos entre el inicio del archivo y su primer cuadro. */
  offset: number
}

export interface SoundOptions {
  tracks?: Tracks
  waveform?: (mediaId: string) => Waveform | undefined
}

/** Todo lo que suena: la pista principal y los conectados, que se mezclan. */
export function soundTracks(clips: Clip[], items: Item[], options: SoundOptions = {}): { main: Placed[]; extra: Placed[] } {
  const { tracks = {}, waveform } = options
  const total = duration(clips)
  // Con «solo» en alguna pista, solo suenan las que lo tienen; una silenciada no suena aunque tenga «solo».
  const soloing = Object.values(tracks).some((t) => t.solo)
  const quiet = (lane: number) => Boolean(tracks[lane]?.muted) || (soloing && !tracks[lane]?.solo)
  const volume = (c: Clip, lane: number) => (c.muted || quiet(lane) ? 0 : c.volume * (tracks[lane]?.volume ?? 1))
  const balance = (c: Clip, lane: number) => tidyPan((c.pan ?? 0) + (tracks[lane]?.pan ?? 0))
  const curved = new Map<Placed, Clip>()
  const piece = (c: Clip, at: number, to: number, lane: number): Placed => {
    const where = (source: number) => offsetOf(c, source)
    const envelope = combine(fades(where(to), c.fadeIn, c.fadeOut), pointsEnvelope(c.points, c.from, to, where))
    const pans = panEnvelope(c.pans, c.from, to, where, tracks[lane]?.pan ?? 0)
    const pan = pans.length ? 0 : balance(c, lane)
    const made: Placed = {
      mediaId: c.mediaId,
      from: c.from,
      to,
      at,
      volume: volume(c, lane),
      ...rate(c),
      ...(envelope.length ? { envelope } : {}),
      ...(pan ? { pan } : {}),
      ...(pans.length ? { pans } : {}),
      ...(lane ? { lane } : {}),
      ...(tracks[lane]?.bass ? { bass: tracks[lane]!.bass } : {}),
      ...(tracks[lane]?.treble ? { treble: tracks[lane]!.treble } : {}),
      ...(tracks[lane]?.speaker ? { speaker: tracks[lane]!.speaker } : {}),
    }
    if (c.curve) curved.set(made, c)
    return made
  }
  /** Con curva de velocidad, el sonido va en trozos cortos a velocidad fija. */
  const stepped = (p: Placed): Placed[] => {
    const c = curved.get(p)
    if (!c) return [p]
    return steps(rampOf(c.from, c.to, c.curve!), p.from, p.to).map((s) => {
      const length = (s.to - s.from) / s.speed
      return {
        mediaId: p.mediaId,
        from: s.from,
        to: s.to,
        at: p.at + s.at,
        volume: p.volume,
        speed: s.speed,
        ...(p.pan ? { pan: p.pan } : {}),
        ...(p.pans ? { pans: slice(p.pans, s.at, s.at + length) } : {}),
        ...(p.lane ? { lane: p.lane } : {}),
        ...(p.bass ? { bass: p.bass } : {}),
        ...(p.treble ? { treble: p.treble } : {}),
        ...(p.speaker ? { speaker: p.speaker } : {}),
        ...(p.envelope ? { envelope: slice(p.envelope, s.at, s.at + length) } : {}),
      }
    })
  }

  const main = place(clips).map(({ clip, start }) => piece(clip, start, clip.to, 0))
  // Lo que pasa del final del video se corta ahí.
  const audible = items.filter((i) => i.at < total - EPS && !i.title && i.mediaId !== ADJUSTMENT && volume(i, i.lane) > 0)
  const extra = audible.map((i) => piece(i, i.at, Math.min(i.to, sourceAt(i, total - i.at)), i.lane))

  const ducked = audible.map((item, n) => ({ item, n })).filter(({ item }) => item.duck)
  if (ducked.length && waveform) {
    const voices = [...main, ...extra.filter((_, n) => !audible[n].duck)].flatMap((p) => {
      const wave = p.mediaId ? waveform(p.mediaId) : undefined
      if (!wave) return []
      const c = curved.get(p)
      const length = c ? offsetOf(c, p.to) : span(p)
      return [{ peaks: wave.peaks, source: p.from + wave.offset, at: p.at, length, volume: p.volume, speed: p.speed }]
    })
    const ranges = voiceRanges(voices)
    for (const { item, n } of ducked) {
      const p = extra[n]
      const c = curved.get(p)
      const envelope = combine(p.envelope ?? [], duck(ranges, p.at, c ? offsetOf(c, p.to) : span(p), item.duckLevel ?? DUCK_LEVEL))
      if (!envelope.length) continue
      extra[n] = { ...p, envelope }
      if (c) curved.set(extra[n], c)
    }
  }
  return { main: main.flatMap(stepped), extra: extra.flatMap(stepped) }
}
