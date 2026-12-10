/**
 * Curvas de volumen: fundidos y "bajar la música cuando hay voz". La misma curva
 * se usa en la vista previa y en la exportación, así suenan igual.
 */

/** Puntos [segundos desde el inicio del trozo, ganancia 0..1]; entre ellos, línea recta. */
export type Envelope = [time: number, gain: number][]

export type Range = [from: number, to: number]

export const DUCK_LEVEL = 0.25
/** Por encima de esto se considera que alguien habla (dBFS). */
const VOICE_DB = -34
/** La música empieza a bajar un poco antes de la voz y tarda más en volver. */
export const ATTACK = 0.25
export const RELEASE = 0.5
/** Pausas más cortas que esto no hacen subir la música entre palabra y palabra. */
const BRIDGE = 0.9
/** Ruidos más cortos que esto no cuentan como voz. */
const SHORTEST = 0.12

export function valueAt(envelope: Envelope, time: number): number {
  if (!envelope.length) return 1
  if (time <= envelope[0][0]) return envelope[0][1]
  for (let i = 1; i < envelope.length; i++) {
    const [t1, g1] = envelope[i]
    if (time > t1) continue
    const [t0, g0] = envelope[i - 1]
    return t1 === t0 ? g1 : g0 + ((g1 - g0) * (time - t0)) / (t1 - t0)
  }
  return envelope.at(-1)![1]
}

export function fades(length: number, fadeIn = 0, fadeOut = 0): Envelope {
  const into = Math.max(0, Math.min(fadeIn, length))
  const out = Math.max(0, Math.min(fadeOut, length - into))
  if (!into && !out) return []
  const points: Envelope = [[0, into ? 0 : 1]]
  if (into) points.push([into, 1])
  if (out) points.push([length - out, 1], [length, 0])
  else points.push([length, 1])
  return points.filter((p, i) => i === 0 || p[0] > points[i - 1][0])
}

/**
 * Curva de los puntos de volumen para el trozo [from, to] del original. Los puntos
 * se guardan en tiempo del original, así cortar o mover el clip no los desplaza.
 */
export function pointsEnvelope(
  points: Envelope | undefined,
  from: number,
  to: number,
  /** Velocidad fija, o la función que pasa de instante del original a tiempo (con curva). */
  speed: number | ((source: number) => number) = 1,
): Envelope {
  const place = typeof speed === 'function' ? speed : (at: number) => (at - from) / speed
  if (!points?.length) return []
  const inside: Envelope = points.filter(([at]) => at > from && at < to)
  return [[from, valueAt(points, from)] as [number, number], ...inside, [to, valueAt(points, to)] as [number, number]].map(
    ([at, gain]) => [place(at), gain],
  )
}

/** Pone un punto, o cambia el que esté a menos de `near` segundos. */
export function withPoint(points: Envelope | undefined, at: number, gain: number, near = 0.05): Envelope {
  const rest = (points ?? []).filter(([t]) => Math.abs(t - at) > near)
  return [...rest, [at, Math.max(0, Math.min(1, gain))] as [number, number]].sort((a, b) => a[0] - b[0])
}

const side = (pan: number) => Math.max(-1, Math.min(1, pan))

/** Pone un punto de balance, o cambia el que esté a menos de `near` segundos. */
export const withPan = (points: Envelope | undefined, at: number, pan: number, near = 0.05): Envelope =>
  [...(points ?? []).filter(([t]) => Math.abs(t - at) > near), [at, side(pan)] as [number, number]].sort((a, b) => a[0] - b[0])

/** Los puntos de balance leídos de un archivo, en orden y dentro de sus límites. */
export function tidyPans(value: unknown): Envelope | undefined {
  if (!Array.isArray(value)) return undefined
  const points = value.flatMap((p: unknown): Envelope =>
    Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [[p[0] as number, side(p[1] as number)]] : [],
  )
  return points.length ? points.sort((a, b) => a[0] - b[0]) : undefined
}

/**
 * Curva de balance del trozo [from, to] del original, sumada al balance de su pista. Lleva un punto donde cruza el
 * centro: cada oído solo cambia de pendiente ahí, así la vista previa y la exportación reparten igual.
 */
export function panEnvelope(points: Envelope | undefined, from: number, to: number, place: (source: number) => number, track = 0): Envelope {
  const curve = pointsEnvelope(points, from, to, place).map(([t, pan]): [number, number] => [t, side(pan + track)])
  return curve.flatMap((point, n): Envelope => {
    const last = curve[n - 1]
    if (!last || last[1] * point[1] >= 0) return [point]
    return [[last[0] + ((point[0] - last[0]) * last[1]) / (last[1] - point[1]), 0], point]
  })
}

/** Un trozo que suena en el timeline y la forma de onda de su archivo. */
export interface Voice {
  peaks: Uint8Array
  /** Segundos desde el inicio del archivo donde empieza el trozo. */
  source: number
  at: number
  length: number
  volume: number
  /** Velocidad del clip: cada segundo del timeline recorre `speed` del archivo. */
  speed?: number
}

/** Tramos del timeline donde alguien habla. */
export function voiceRanges(voices: Voice[]): Range[] {
  const limit = 10 ** (VOICE_DB / 20) * 255
  const found: Range[] = []
  for (const voice of voices) {
    if (voice.volume <= 0) continue
    const first = Math.round(voice.source * 100)
    const count = Math.round(voice.length * 100)
    const speed = voice.speed ?? 1
    let start: number | null = null
    for (let i = 0; i <= count; i++) {
      const loud = i < count && (voice.peaks[first + Math.round(i * speed)] ?? 0) * voice.volume > limit
      if (loud) start ??= i
      else if (start !== null) {
        found.push([voice.at + start / 100, voice.at + i / 100])
        start = null
      }
    }
  }

  // Se unen los tramos cercanos y luego se descartan los ruidos sueltos.
  found.sort((a, b) => a[0] - b[0])
  const merged: Range[] = []
  for (const [from, to] of found) {
    const last = merged.at(-1)
    if (last && from - last[1] < BRIDGE) last[1] = Math.max(last[1], to)
    else merged.push([from, to])
  }
  return merged.filter(([from, to]) => to - from >= SHORTEST)
}

/** Curva de un trozo que empieza en `at` y dura `length`: baja a `level` mientras hay voz. */
export function duck(ranges: Range[], at: number, length: number, level = DUCK_LEVEL): Envelope {
  const near = ranges.filter(([from, to]) => to + RELEASE > at && from - ATTACK < at + length)
  if (!near.length) return []

  /** Ganancia que pide cada tramo de voz en un instante; manda la más baja. */
  const gain = (t: number) =>
    near.reduce((lowest, [from, to]) => {
      const away = t < from ? (from - t) / ATTACK : t > to ? (t - to) / RELEASE : 0
      return Math.min(lowest, level + (1 - level) * Math.min(1, away))
    }, 1)

  const corners = near.flatMap(([from, to]) => [from - ATTACK, from, to, to + RELEASE])
  // Donde la subida de una voz se cruza con la bajada de la siguiente.
  for (let i = 1; i < near.length; i++) {
    const to = near[i - 1][1]
    const from = near[i][0]
    const cross = (ATTACK * to + RELEASE * from) / (ATTACK + RELEASE)
    if (cross > to && cross < from) corners.push(cross)
  }
  const inside = [...new Set(corners)].filter((t) => t > at && t < at + length).sort((x, y) => x - y)
  return [at, ...inside, at + length].map((t) => [t - at, gain(t)])
}

/** Aplica dos curvas a la vez. Devuelve [] si el resultado no cambia nada. */
export function combine(a: Envelope, b: Envelope): Envelope {
  if (!a.length) return b
  if (!b.length) return a
  const times = [...new Set([...a.map((p) => p[0]), ...b.map((p) => p[0])])].sort((x, y) => x - y)
  return times.map((t) => [t, valueAt(a, t) * valueAt(b, t)])
}

/** La parte de la curva a partir de `skip` segundos (al empezar a reproducir a mitad). */
export function shift(envelope: Envelope, skip: number): Envelope {
  if (!envelope.length || skip <= 0) return envelope
  const rest: Envelope = envelope.filter(([t]) => t > skip).map(([t, g]) => [t - skip, g])
  return [[0, valueAt(envelope, skip)], ...rest]
}
