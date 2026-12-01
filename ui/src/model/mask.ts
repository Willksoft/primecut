/**
 * Máscaras y distorsión de esquinas. Los dos se miden sobre la capa (de 0 a 1), así que
 * se mueven y crecen con ella.
 */

export type MaskShape = 'rect' | 'ellipse' | 'half' | 'band' | 'star' | 'heart' | 'text' | 'free'

/** Qué hace una máscara de más con lo que ya había. */
export type MaskMode = 'add' | 'subtract' | 'intersect'

/** Los números de una máscara que se pueden animar. */
export type MaskNumber = 'x' | 'y' | 'width' | 'height' | 'turn' | 'feather' | 'round'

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
  /** Máscara de texto: lo que dice (cada línea aparte) y su letra. */
  text?: string
  font?: string
  /** Máscara libre: puntos de -0.5 a 0.5 dentro de su caja (ancho y alto). */
  points?: [number, number][]
  smooth?: boolean
  /** Más máscaras encima de esta: suman, restan o dejan lo común. */
  more?: (Mask & { mode: MaskMode })[]
}

export const MASK: Mask = { shape: 'ellipse', x: 0.5, y: 0.5, width: 0.6, height: 0.8, turn: 0, feather: 10, round: 0 }

export const SHAPES: { id: MaskShape; label: string }[] = [
  { id: 'ellipse', label: 'Círculo' },
  { id: 'rect', label: 'Rectángulo' },
  { id: 'half', label: 'Mitad' },
  { id: 'band', label: 'Franja' },
  { id: 'star', label: 'Estrella' },
  { id: 'heart', label: 'Corazón' },
  { id: 'text', label: 'Texto' },
  { id: 'free', label: 'Libre' },
]

export const MODES: { id: MaskMode; label: string }[] = [
  { id: 'add', label: 'Suma' },
  { id: 'subtract', label: 'Resta' },
  { id: 'intersect', label: 'Solo lo común' },
]

/** Cuántas máscaras de más caben sobre la primera. */
export const MAX_MORE = 7
const MAX_POINTS = 64

/** Los puntos con los que empieza una máscara libre. */
export const FREE_POINTS: [number, number][] = [
  [-0.5, -0.3],
  [0, -0.5],
  [0.5, -0.3],
  [0.4, 0.5],
  [-0.4, 0.5],
]

/** Lo que trae cada forma al elegirla. */
export function startOf(shape: MaskShape): Partial<Mask> {
  if (shape === 'band') return { height: 0.4 }
  if (shape === 'text') return { text: 'TEXTO', width: 0.9, height: 0.5, feather: 0 }
  if (shape === 'free') return { points: FREE_POINTS.map((p) => [...p] as [number, number]), width: 0.7, height: 0.7, feather: 0 }
  return {}
}

const within = (v: unknown, least: number, most: number, usual: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(least, Math.min(most, v)) : usual

const pair = (p: unknown): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v))

export function tidyMask(mask: Partial<Mask> | undefined): Mask | undefined {
  if (!mask || !SHAPES.some((s) => s.id === mask.shape)) return undefined
  const points = Array.isArray(mask.points) ? mask.points.filter(pair).slice(0, MAX_POINTS) : []
  const more = (Array.isArray(mask.more) ? mask.more : []).slice(0, MAX_MORE).flatMap((m) => {
    const tidy = tidyMask({ ...m, more: undefined })
    if (!tidy) return []
    const mode: MaskMode = MODES.some((x) => x.id === m.mode) ? m.mode : 'add'
    return [{ ...tidy, mode }]
  })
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
    ...(mask.shape === 'text' ? { text: typeof mask.text === 'string' ? mask.text.slice(0, 200) : 'TEXTO', ...(typeof mask.font === 'string' && mask.font ? { font: mask.font } : {}) } : {}),
    ...(mask.shape === 'free'
      ? { points: (points.length >= 3 ? points : FREE_POINTS).map(([x, y]): [number, number] => [within(x, -2, 2, 0), within(y, -2, 2, 0)]), ...(mask.smooth ? { smooth: true } : {}) }
      : {}),
    ...(more.length ? { more } : {}),
  }
}

/** La máscara número `index` (0 = la primera). */
export const maskAt = (mask: Mask | undefined, index: number): Mask | undefined => (index === 0 ? mask : mask?.more?.[index - 1])

/** La misma con el cambio puesto en la número `index`. */
export function withMask(mask: Mask, index: number, change: Partial<Mask> & { mode?: MaskMode }): Mask {
  if (index === 0) return { ...mask, ...change }
  return { ...mask, more: mask.more?.map((m, i) => (i === index - 1 ? { ...m, ...change } : m)) }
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
