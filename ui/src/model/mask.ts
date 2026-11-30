/**
 * Máscaras y distorsión de esquinas. Los dos se miden sobre la capa (de 0 a 1), así que
 * se mueven y crecen con ella.
 */

export type MaskShape = 'rect' | 'ellipse' | 'half' | 'band' | 'star' | 'heart'

export interface Mask {
  shape: MaskShape
  /** Centro, como fracción de la capa. */
  x: number
  y: number
  /** Tamaño, como fracción del ancho y del alto de la capa. */
  width: number
  height: number
  /** Grados. */
  turn: number
  /** De 0 a 100: borde difuminado. */
  feather: number
  /** De 0 a 100: esquinas redondeadas (solo el rectángulo). */
  round: number
  invert?: boolean
}

export const MASK: Mask = { shape: 'ellipse', x: 0.5, y: 0.5, width: 0.6, height: 0.8, turn: 0, feather: 10, round: 0 }

export const SHAPES: { id: MaskShape; label: string }[] = [
  { id: 'ellipse', label: 'Círculo' },
  { id: 'rect', label: 'Rectángulo' },
  { id: 'half', label: 'Mitad' },
  { id: 'band', label: 'Franja' },
  { id: 'star', label: 'Estrella' },
  { id: 'heart', label: 'Corazón' },
]

const within = (v: unknown, least: number, most: number, usual: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(least, Math.min(most, v)) : usual

export function tidyMask(mask: Partial<Mask> | undefined): Mask | undefined {
  if (!mask || !SHAPES.some((s) => s.id === mask.shape)) return undefined
  return {
    shape: mask.shape!,
    x: within(mask.x, -0.5, 1.5, 0.5),
    y: within(mask.y, -0.5, 1.5, 0.5),
    width: within(mask.width, 0.02, 2, MASK.width),
    height: within(mask.height, 0.02, 2, MASK.height),
    turn: within(mask.turn, -180, 180, 0),
    feather: within(mask.feather, 0, 100, 0),
    round: within(mask.round, 0, 100, 0),
    ...(mask.invert ? { invert: true } : {}),
  }
}

/** Cuánto se mueve cada esquina (x, y) en este orden: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda. */
export type Corners = number[]

export const FLAT: Corners = [0, 0, 0, 0, 0, 0, 0, 0]

/** Más de esto y la imagen podría darse la vuelta. */
export const REACH = 0.45

export function tidyCorners(corners: unknown): Corners | undefined {
  if (!Array.isArray(corners) || corners.length !== 8) return undefined
  const tidy = corners.map((v) => Math.round(within(v, -REACH, REACH, 0) * 1000) / 1000)
  return tidy.some((v) => v !== 0) ? tidy : undefined
}

/** Cuánto sobresale la imagen distorsionada por cada lado, en fracción de la capa. */
export function overhang(corners: Corners): [number, number] {
  const [ax, ay, bx, by, cx, cy, dx, dy] = corners
  return [Math.max(0, -ax, bx, cx, -dx), Math.max(0, -ay, -by, cy, dy)]
}

/** Matriz (por filas) que lleva un punto de la capa plana a su sitio ya distorsionada. */
export function homography(corners: Corners): number[] {
  const [ax, ay, bx, by, cx, cy, dx, dy] = corners
  const [x0, y0, x1, y1, x2, y2, x3, y3] = [ax, ay, 1 + bx, by, 1 + cx, 1 + cy, dx, 1 + dy]
  const [dx1, dx2, sx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3]
  const [dy1, dy2, sy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3]
  const den = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / den
  const h = (dx1 * sy - sx * dy1) / den
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1]
}

export function invert3(m: number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = m
  const A = e * i - f * h
  const B = f * g - d * i
  const C = d * h - e * g
  const det = a * A + b * B + c * C
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / det)
}

export function apply(m: number[], x: number, y: number): [number, number] {
  const w = m[6] * x + m[7] * y + m[8]
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]
}
