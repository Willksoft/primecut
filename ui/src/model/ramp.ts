/**
 * Curvas de velocidad. La curva va por puntos [posición, velocidad]: la posición es la
 * parte del trozo del original (de 0 a 1) y entre puntos la velocidad cambia suave.
 * De ella sale una tabla que convierte instantes del original en tiempo y al revés.
 */

export type Curve = [position: number, speed: number][]

export const MIN_SPEED = 0.1
export const MAX_SPEED = 10

export const CURVES: { id: string; name: string; points: Curve }[] = [
  { id: 'montage', name: 'Montaje', points: [[0, 1], [0.2, 1], [0.4, 3], [0.6, 0.5], [0.8, 3], [1, 1]] },
  { id: 'hero', name: 'Héroe', points: [[0, 1], [0.3, 3], [0.5, 0.35], [0.7, 3], [1, 1]] },
  { id: 'bullet', name: 'Bala', points: [[0, 3], [0.35, 3], [0.5, 0.2], [0.65, 3], [1, 3]] },
  { id: 'jump', name: 'Salto', points: [[0, 1], [0.4, 1], [0.5, 5], [0.6, 1], [1, 1]] },
  { id: 'flashin', name: 'Entrada rápida', points: [[0, 4], [0.35, 1], [1, 1]] },
  { id: 'flashout', name: 'Salida rápida', points: [[0, 1], [0.65, 1], [1, 4]] },
  { id: 'slowmid', name: 'Lento en medio', points: [[0, 1], [0.35, 0.4], [0.65, 0.4], [1, 1]] },
  { id: 'speedup', name: 'Acelerar', points: [[0, 0.5], [1, 3]] },
  { id: 'slowdown', name: 'Frenar', points: [[0, 3], [1, 0.5]] },
]

export const limitSpeed = (speed: number) => Math.max(MIN_SPEED, Math.min(MAX_SPEED, speed))

/** Velocidad en una posición. Se interpola en logaritmo: de 1× a 4× pasa por 2× a la mitad. */
export function speedAtPosition(curve: Curve, position: number): number {
  if (position <= curve[0][0]) return limitSpeed(curve[0][1])
  for (let i = 1; i < curve.length; i++) {
    const [p1, s1] = curve[i]
    if (position > p1) continue
    const [p0, s0] = curve[i - 1]
    const t = p1 === p0 ? 1 : (position - p0) / (p1 - p0)
    // Arranca y llega sin tirones.
    const eased = t * t * (3 - 2 * t)
    return Math.exp(Math.log(limitSpeed(s0)) * (1 - eased) + Math.log(limitSpeed(s1)) * eased)
  }
  return limitSpeed(curve.at(-1)![1])
}

/** Deja una curva ordenada, con extremos en 0 y 1 y sin puntos pegados. */
export function tidyCurve(curve: Curve): Curve {
  const sorted = curve
    .map(([p, s]) => [Math.max(0, Math.min(1, p)), limitSpeed(s)] as [number, number])
    .sort((a, b) => a[0] - b[0])
  const out: Curve = []
  for (const point of sorted) if (!out.length || point[0] - out.at(-1)![0] > 0.005) out.push(point)
  if (!out.length) return [[0, 1], [1, 1]]
  if (out[0][0] > 0) out.unshift([0, out[0][1]])
  if (out.at(-1)![0] < 1) out.push([1, out.at(-1)![1]])
  return out
}

/** La parte de la curva entre dos posiciones, estirada otra vez de 0 a 1. */
export function subCurve(curve: Curve, from: number, to: number): Curve {
  const width = to - from
  if (width <= 0) return curve
  const at = (p: number) => [(p - from) / width, Math.round(speedAtPosition(curve, p) * 1000) / 1000] as [number, number]
  const inside = curve.map(([p]) => p).filter((p) => p > from && p < to)
  const marks = [from, ...inside, to]
  const points = marks.map(at)
  // El tramo suave que queda cortado se muestrea: con solo sus puntas cambiaría de forma.
  for (let i = 0; i + 1 < marks.length; i++) {
    const [a, b] = [marks[i], marks[i + 1]]
    const whole = curve.some(([p], n) => Math.abs(p - a) < 1e-9 && Math.abs((curve[n + 1]?.[0] ?? 2) - b) < 1e-9)
    if (!whole) for (const t of [0.25, 0.5, 0.75]) points.push(at(a + (b - a) * t))
  }
  return tidyCurve(points)
}

export interface Ramp {
  /** Segundos del original, de menor a mayor. */
  source: number[]
  /** Segundos de salida que han pasado en cada uno de esos instantes. */
  time: number[]
}

const STEPS = 96
const made = new Map<string, Ramp>()

export function rampOf(from: number, to: number, curve: Curve): Ramp {
  const key = `${from}:${to}:${curve.join(';')}`
  let ramp = made.get(key)
  if (ramp) return ramp
  const source = [from]
  const time = [0]
  const step = (to - from) / STEPS
  for (let i = 0; i < STEPS; i++) {
    source.push(i === STEPS - 1 ? to : from + step * (i + 1))
    time.push(time[i] + step / speedAtPosition(curve, (i + 0.5) / STEPS))
  }
  ramp = { source, time }
  // La tabla se pide en cada redibujado; con pocas guardadas basta.
  if (made.size > 200) made.clear()
  made.set(key, ramp)
  return ramp
}

/** Interpola en una tabla; fuera de ella sigue con la pendiente del extremo. */
function read(from: number[], to: number[], value: number): number {
  let low = 0
  let high = from.length - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (from[mid] <= value) low = mid
    else high = mid
  }
  const width = from[high] - from[low]
  return width ? to[low] + ((value - from[low]) * (to[high] - to[low])) / width : to[low]
}

export const timeAt = (ramp: Ramp, source: number) => read(ramp.source, ramp.time, source)
export const sourceAtTime = (ramp: Ramp, time: number) => read(ramp.time, ramp.source, time)

/** Trozos a velocidad fija que juntos hacen la curva, para el sonido. */
export function steps(ramp: Ramp, from = ramp.source[0], to = ramp.source.at(-1)!): { from: number; to: number; at: number; speed: number }[] {
  const start = timeAt(ramp, from)
  const length = timeAt(ramp, to) - start
  // Trozos de al menos un cuarto de segundo: más cortos suenan a golpecitos.
  const count = Math.max(1, Math.min(40, Math.round(length / 0.25)))
  return Array.from({ length: count }, (_, i) => {
    const a = i === 0 ? from : sourceAtTime(ramp, start + (length * i) / count)
    const b = i === count - 1 ? to : sourceAtTime(ramp, start + (length * (i + 1)) / count)
    return { from: a, to: b, at: (length * i) / count, speed: (b - a) / (length / count) }
  })
}
