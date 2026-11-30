/**
 * Perspectiva ajustable de una capa dibujada: solo deforma su plano (como enderezar o inclinar
 * una foto). Las medidas son respecto al tamaño de la pieza, no del cuadro.
 */

export interface Perspective {
  /** De -100 a 100: arriba más estrecho (o más ancho), un lado más corto, y ladeado. */
  v?: number
  h?: number
  skew?: number
  /** Esquinas movidas a mano: x e y de arriba izquierda, arriba derecha, abajo derecha y abajo izquierda. */
  corners?: number[]
}

/** Lo más que se mueve una esquina a mano, en fracción de la pieza. */
export const CORNER_REACH = 0.45

export const hasPerspective = (p: Perspective | undefined): boolean => Boolean(p && (p.v || p.h || p.skew || p.corners?.some((c) => c)))

/** Cuánto se mueve cada esquina, sumando los tres mandos y lo movido a mano. */
export function cornersFor(p: Perspective): number[] {
  const v = (p.v ?? 0) / 500
  const h = (p.h ?? 0) / 500
  const k = (p.skew ?? 0) / 400
  const base = [
    // arriba izquierda
    v + k, -h / 2,
    // arriba derecha
    -v + k, h,
    // abajo derecha
    v / 2 - k, -h,
    // abajo izquierda
    -v / 2 - k, h / 2,
  ]
  return base.map((value, i) => value + (p.corners?.[i] ?? 0))
}

export const PERSPECTIVE_LOOKS: [name: string, value: Perspective][] = [
  ['Recta', {}],
  ['Hacia atrás', { v: 55 }],
  ['Hacia delante', { v: -55 }],
  ['Mira a la izquierda', { h: -55 }],
  ['Mira a la derecha', { h: 55 }],
  ['Ladeada', { skew: 35 }],
]
