/**
 * La pluma: una figura libre son puntos (de -0,5 a 0,5 de su caja) y, en cada uno, dos tiradores
 * opcionales medidos desde el punto. Con ellos se edita, y animándolos la figura se transforma
 * («animar el trazado» de After Effects).
 */
import { bezierAt, easeBy, SAME, type Bezier } from './keyframes.ts'
import type { Shape } from './shapes.ts'

export type PenPoint = [x: number, y: number]
/** Tiradores de un punto: [entrada x, entrada y, salida x, salida y], desde el punto. null = esquina. */
export type Handle = [number, number, number, number] | null

export interface Pen {
  points: PenPoint[]
  handles: Handle[]
}

/** Cómo es la figura en un instante: [segundo, puntos, tiradores, curva hasta la siguiente]. */
export type PathKey = [at: number, points: PenPoint[], handles: Handle[], curve?: Bezier]

const round = (v: number) => Math.round(v * 1e4) / 1e4

/** Lo que hace de figura si no se ha puesto ningún punto. */
const DEFAULT: PenPoint[] = [[-0.5, 0.3], [0, -0.3], [0.5, 0.3]]

export const penOf = (shape: Shape): Pen => {
  const points = (shape.points?.length ? shape.points : DEFAULT) as PenPoint[]
  return { points, handles: points.map((_, i) => shape.handles?.[i] ?? null) }
}

export const isFree = (shape: Shape) => shape.kind === 'custom' || shape.kind === 'free'

/** El redondeo de un círculo con cuatro puntos. */
const ROUND = 0.2761

/** Un rectángulo o un círculo convertidos en figura de pluma, para poder deformarlos punto a punto. */
export function freed(shape: Shape): Shape | null {
  if (shape.kind === 'circle')
    return {
      ...shape,
      kind: 'free',
      closed: true,
      smooth: false,
      points: [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]],
      handles: [[-ROUND, 0, ROUND, 0], [0, -ROUND, 0, ROUND], [ROUND, 0, -ROUND, 0], [0, ROUND, 0, -ROUND]],
    }
  if (shape.kind === 'rect') return { ...shape, kind: 'free', corner: undefined, closed: true, smooth: false, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] }
  return null
}

const mix = (a: number, b: number, p: number) => a + (b - a) * p
const middle = (a: PenPoint, b: PenPoint): PenPoint => [round((a[0] + b[0]) / 2), round((a[1] + b[1]) / 2)]

/** Un punto nuevo en mitad del tramo que sale de `after`, sin cambiar la forma. */
export function insertPoint({ points, handles }: Pen, after: number, closed: boolean): Pen {
  const n = points.length
  const next = after + 1 < n ? after + 1 : closed ? 0 : after
  if (next === after) {
    // Al final de una línea abierta: se alarga un poco.
    const [x, y] = points[after]
    return { points: [...points, [round(x + 0.1), round(y)]], handles: [...handles, null] }
  }
  const [a, b] = [points[after], points[next]]
  const [out, into] = [handles[after], handles[next]]
  let point = middle(a, b)
  let added: Handle = null
  const kept = [...handles]
  if (out || into) {
    // Partir la curva por la mitad (de Casteljau).
    const c1: PenPoint = [a[0] + (out?.[2] ?? 0), a[1] + (out?.[3] ?? 0)]
    const c2: PenPoint = [b[0] + (into?.[0] ?? 0), b[1] + (into?.[1] ?? 0)]
    const [p, q, r] = [middle(a, c1), middle(c1, c2), middle(c2, b)]
    const [s, t] = [middle(p, q), middle(q, r)]
    point = middle(s, t)
    added = [round(s[0] - point[0]), round(s[1] - point[1]), round(t[0] - point[0]), round(t[1] - point[1])]
    kept[after] = [out?.[0] ?? 0, out?.[1] ?? 0, round(p[0] - a[0]), round(p[1] - a[1])]
    kept[next] = [round(r[0] - b[0]), round(r[1] - b[1]), into?.[2] ?? 0, into?.[3] ?? 0]
  }
  const grown = [...points]
  grown.splice(after + 1, 0, point)
  kept.splice(after + 1, 0, added)
  return { points: grown, handles: kept }
}

export function removePoint({ points, handles }: Pen, at: number): Pen {
  if (points.length <= 2) return { points, handles }
  return { points: points.filter((_, i) => i !== at), handles: handles.filter((_, i) => i !== at) }
}

/** De esquina a curva (tiradores a lo largo de sus vecinos) y al revés. */
export function toggleCurve({ points, handles }: Pen, at: number): Pen {
  const next = [...handles]
  if (next[at]) next[at] = null
  else {
    const n = points.length
    const [before, after] = [points[(at - 1 + n) % n], points[(at + 1) % n]]
    const [dx, dy] = [(after[0] - before[0]) / 6, (after[1] - before[1]) / 6]
    next[at] = [round(-dx), round(-dy), round(dx), round(dy)]
  }
  return { points, handles: next }
}

/** El mismo cambio de puntos en todas las claves: así se pueden añadir o quitar con la figura animada. */
export const onEveryKey = (keys: PathKey[], change: (pen: Pen) => Pen): PathKey[] =>
  keys.map(([at, points, handles, curve]): PathKey => {
    const next = change({ points, handles })
    return curve ? [at, next.points, next.handles, curve] : [at, next.points, next.handles]
  })

/** La figura en el instante `at`. Si dos claves no tienen los mismos puntos, salta de una a otra. */
export function pathAt(keys: PathKey[], at: number): Pen {
  const next = keys.findIndex(([time]) => time > at)
  const held = (key: PathKey): Pen => ({ points: key[1], handles: key[2] })
  if (next === 0) return held(keys[0])
  if (next < 0) return held(keys[keys.length - 1])
  const [a, b] = [keys[next - 1], keys[next]]
  if (a[1].length !== b[1].length) return held(a)
  const raw = Math.max(0, Math.min(1, (at - a[0]) / Math.max(1e-6, b[0] - a[0])))
  const p = a[3] ? bezierAt(a[3], raw) : easeBy('smooth', raw)
  const points = a[1].map(([x, y], i): PenPoint => [round(mix(x, b[1][i][0], p)), round(mix(y, b[1][i][1], p))])
  const handles = a[2].map((one, i): Handle => {
    const other = b[2][i]
    if (!one && !other) return null
    return [0, 1, 2, 3].map((k) => round(mix(one?.[k] ?? 0, other?.[k] ?? 0, p))) as Handle
  })
  return { points, handles }
}

export const pathKeyIndex = (keys: PathKey[] | undefined, at: number) => (keys ?? []).findIndex(([time]) => Math.abs(time - at) < SAME)

/** Pone o cambia la clave de ese instante. */
export function setPathKey(keys: PathKey[], at: number, pen: Pen): PathKey[] {
  const found = pathKeyIndex(keys, at)
  const curve = found >= 0 ? keys[found][3] : undefined
  const key: PathKey = [round(found >= 0 ? keys[found][0] : at), pen.points, pen.handles, ...(curve ? [curve] : [])] as PathKey
  return [...keys.filter((_, i) => i !== found), key].sort((a, b) => a[0] - b[0])
}

export const pathMoves = (keys: PathKey[] | undefined, from: number, to: number) =>
  (keys ?? []).some((key, i) => {
    const next = keys![i + 1]
    return Boolean(next) && next[0] > from + 0.001 && key[0] < to - 0.001 && JSON.stringify([key[1], key[2]]) !== JSON.stringify([next[1], next[2]])
  })
