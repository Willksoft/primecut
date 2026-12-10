/**
 * De un recorrido medido en el video (ver VideoAnalysis.TrackAsync) a lo que se guarda en el clip: claves de una
 * máscara que sigue algo, o las cuatro esquinas de una imagen pegada a una superficie. Todo en segundos del original
 * del clip, como el resto de sus claves.
 */
import type { Geometry, Size } from './compose.ts'
import { toCanvas, toSource } from './follow.ts'
import type { FxTrack } from './fxanim.ts'
import { simplify, type Keyframe } from './keyframes.ts'
import { FLAT, type Corners, type Mask, type MaskNumber } from './mask.ts'

/** [segundos del original, x, y, parecido, cuánto creció]. Los dos primeros, en fracciones del video. */
export type TrackPoint = [at: number, x: number, y: number, score: number, size?: number]

/** Esquinas que cambian con el tiempo, en orden. */
export type CornerKeys = [at: number, corners: Corners][]

const round = (v: number) => Math.round(v * 10000) / 10000

/** Un sitio de la máscara, medido. */
export interface MaskStop {
  at: number
  x: number
  y: number
  size: number
}

/**
 * Las pistas de la máscara para que vaya por esos sitios. Lo que ya tuviera antes del primero se conserva;
 * lo de después manda lo medido.
 */
export function maskTracks(mask: Mask, keys: Partial<Record<MaskNumber, FxTrack>> | undefined, stops: MaskStop[]): Partial<Record<MaskNumber, FxTrack>> {
  if (!stops.length) return keys ?? {}
  const [first] = stops
  const list = simplify(
    stops.map((s): Keyframe => ({ at: s.at, x: mask.x + s.x - first.x, y: mask.y + s.y - first.y, zoom: s.size / (first.size || 1), rotate: 0, opacity: 1 })),
    0.003,
  )
  const grows = list.some((k) => Math.abs(k.zoom - 1) > 0.04)
  const track = (name: MaskNumber, value: (k: Keyframe) => number): FxTrack => ({
    keys: [...(keys?.[name]?.keys ?? []).filter(([at]) => at < first.at - 0.02), ...list.map((k): [number, number] => [round(k.at), round(value(k))])],
    ease: 'linear',
  })
  return {
    ...keys,
    x: track('x', (k) => k.x),
    y: track('y', (k) => k.y),
    ...(grows ? { width: track('width', (k) => mask.width * k.zoom), height: track('height', (k) => mask.height * k.zoom) } : {}),
  }
}

/** Las esquinas en ese instante: antes de la primera clave y después de la última, quietas. */
export function cornersAt(keys: CornerKeys, at: number): Corners {
  const next = keys.findIndex(([t]) => t > at)
  if (next === 0) return keys[0][1]
  if (next < 0) return keys[keys.length - 1][1]
  const [from, a] = keys[next - 1]
  const [to, b] = keys[next]
  const p = (at - from) / Math.max(1e-6, to - from)
  return a.map((v, i) => v + (b[i] - v) * p)
}

/** Más de esto y la imagen se daría la vuelta. */
const LIMIT = 0.9

/** Lo guardado con forma segura; sin nada que valga, undefined. */
export function tidyCornerKeys(keys: unknown): CornerKeys | undefined {
  if (!Array.isArray(keys)) return undefined
  const fine = keys.flatMap((k: unknown): CornerKeys => {
    if (!Array.isArray(k) || typeof k[0] !== 'number' || !Number.isFinite(k[0])) return []
    const list: unknown = k[1]
    if (!Array.isArray(list) || list.length !== 8 || !list.every((v) => typeof v === 'number' && Number.isFinite(v))) return []
    return [[k[0], (list as number[]).map((v) => round(Math.max(-LIMIT, Math.min(LIMIT, v))))]]
  })
  return fine.length ? fine.sort((a, b) => a[0] - b[0]) : undefined
}

/** Un instante de la superficie: sus cuatro esquinas en el cuadro (arriba izquierda, arriba derecha, abajo derecha, abajo izquierda). */
export interface Surface {
  at: number
  points: [number, number][]
}

const plain = (g: Geometry): Geometry => ({ ...g, crop: [0, 0, 0, 0] })
const CORNER: [number, number][] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]

/** Dónde caen en el cuadro las cuatro esquinas de una imagen colocada así. */
export function cornerPoints(g: Geometry, canvas: Size, corners: Corners = FLAT): [number, number][] {
  return CORNER.map(([u, v], i) => toCanvas(plain(g), canvas, u + corners[i * 2], v + corners[i * 2 + 1]))
}

const perimeter = (points: [number, number][], canvas: Size) =>
  points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length]
    return sum + Math.hypot((q[0] - p[0]) * canvas.width, (q[1] - p[1]) * canvas.height)
  }, 0)

/**
 * La colocación (claves) y las esquinas que dejan la imagen pegada a esa superficie. El centro y el tamaño van en las
 * claves y lo que queda (la perspectiva), en las esquinas: así lo que se desplaza mucho no se queda sin recorrido.
 * `base`: cómo está colocada la imagen al empezar, y `pose`, la colocación que da ese sitio.
 */
export function surfaceKeys(stops: Surface[], base: Geometry, pose: Omit<Keyframe, 'at'>, canvas: Size): { keys: Keyframe[]; corners: CornerKeys } {
  if (!stops.length) return { keys: [], corners: [] }
  const whole = perimeter(stops[0].points, canvas) || 1
  const keys: Keyframe[] = []
  const corners: CornerKeys = []
  for (const { at, points } of stops) {
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length
    const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length
    const grown = Math.max(0.05, perimeter(points, canvas) / whole)
    const g: Geometry = { ...plain(base), x: cx, y: cy, width: base.width * grown, height: base.height * grown }
    keys.push({ at: round(at), x: round(pose.x + cx - base.x), y: round(pose.y + cy - base.y), zoom: round(pose.zoom * grown), rotate: pose.rotate, opacity: pose.opacity })
    corners.push([
      round(at),
      points.flatMap(([px, py], i) => {
        const [u, v] = toSource(g, canvas, px, py)
        return [round(Math.max(-LIMIT, Math.min(LIMIT, u - CORNER[i][0]))), round(Math.max(-LIMIT, Math.min(LIMIT, v - CORNER[i][1])))]
      }),
    ])
  }
  return { keys, corners }
}
