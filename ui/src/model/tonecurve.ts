/**
 * Curvas de color: para todo el video y para el rojo, el verde y el azul. Cada curva son puntos (entrada, salida)
 * de 0 a 1 unidos con una curva suave que no se pasa de largo entre ellos. Se aplican a la tabla de color, así que
 * el visor y la exportación ven lo mismo.
 */

export type Channel = 'master' | 'red' | 'green' | 'blue'
export type Point = [number, number]
export type ToneCurves = Partial<Record<Channel, Point[]>>

export const CHANNEL_NAMES: [Channel, string][] = [
  ['master', 'Todos'],
  ['red', 'Rojo'],
  ['green', 'Verde'],
  ['blue', 'Azul'],
]

export const MOST_POINTS = 16

const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** La recta: lo que entra es lo que sale. */
export const straight = (): Point[] => [
  [0, 0],
  [1, 1],
]

export const isStraight = (points: Point[] | undefined) => !points?.length || points.every(([x, y]) => Math.abs(x - y) < 0.002)

export const hasCurves = (curves: ToneCurves | undefined) => Boolean(curves && CHANNEL_NAMES.some(([channel]) => !isStraight(curves[channel])))

/** Puntos con forma segura: dentro de 0 a 1, en orden, sin dos en la misma entrada. */
export function tidyPoints(value: unknown): Point[] {
  if (!Array.isArray(value)) return straight()
  const points = value
    .filter((p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    .map(([x, y]) => [clamp(x), clamp(y)] as Point)
    .sort((a, b) => a[0] - b[0])
    .filter((p, i, all) => !i || p[0] - all[i - 1][0] > 0.004)
    .slice(0, MOST_POINTS)
  return points.length >= 2 ? points : straight()
}

/** Solo las curvas que cambian algo; sin ninguna, nada. */
export function tidyCurves(value: unknown): ToneCurves | undefined {
  if (!value || typeof value !== 'object') return undefined
  const source = value as Record<string, unknown>
  const curves: ToneCurves = {}
  for (const [channel] of CHANNEL_NAMES) {
    if (source[channel] === undefined) continue
    const points = tidyPoints(source[channel])
    if (!isStraight(points)) curves[channel] = points
  }
  return Object.keys(curves).length ? curves : undefined
}

/**
 * La curva como función. Interpolación cúbica monótona (Fritsch–Carlson): pasa por todos los puntos y entre dos de
 * ellos nunca sube ni baja de más. Fuera del primero y del último, el valor se queda quieto.
 */
export function curveOf(points: Point[]): (x: number) => number {
  const n = points.length
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const tangents = points.map((_, i) => (i === 0 ? slopes[0] : i === n - 1 ? slopes[n - 2] : slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2))
  slopes.forEach((slope, i) => {
    if (slope === 0) {
      tangents[i] = tangents[i + 1] = 0
      return
    }
    const a = tangents[i] / slope
    const b = tangents[i + 1] / slope
    const size = Math.hypot(a, b)
    if (size > 3) {
      tangents[i] = (3 / size) * a * slope
      tangents[i + 1] = (3 / size) * b * slope
    }
  })
  return (x) => {
    if (x <= points[0][0]) return points[0][1]
    if (x >= points[n - 1][0]) return points[n - 1][1]
    let i = 0
    while (x > points[i + 1][0]) i++
    const [x0, y0] = points[i]
    const [x1, y1] = points[i + 1]
    const h = x1 - x0
    const t = (x - x0) / h
    const t2 = t * t
    const t3 = t2 * t
    return clamp(y0 * (2 * t3 - 3 * t2 + 1) + h * tangents[i] * (t3 - 2 * t2 + t) + y1 * (-2 * t3 + 3 * t2) + h * tangents[i + 1] * (t3 - t2))
  }
}

/** Aplica la curva general y luego la de cada canal. */
export function applyCurves(curves: ToneCurves): (r: number, g: number, b: number) => [number, number, number] {
  const of = (points: Point[] | undefined) => (isStraight(points) ? (v: number) => v : curveOf(tidyPoints(points)))
  const master = of(curves.master)
  const red = of(curves.red)
  const green = of(curves.green)
  const blue = of(curves.blue)
  return (r, g, b) => [red(master(r)), green(master(g)), blue(master(b))]
}
