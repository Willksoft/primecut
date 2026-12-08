/**
 * Barrido de píxeles (como el «Pixel Wipe» de los paquetes de After Effects): la imagen aparece o se va por bloques
 * cuadrados que avanzan en una dirección, con el borde dentado, una franja de bloques pixelados que se transparentan
 * y algunos de color. Lo pinta el paso de efectos animados (números pwipe… de animfx.ts) en la vista previa y al
 * exportar, así que sirve para entradas y salidas de cualquier capa y para transiciones.
 */
import type { Params } from './animfx.ts'

export interface PixelDirection {
  id: string
  /** La flecha que se ve en el nombre. */
  arrow: string
  /** Hacia dónde avanza, en radianes (0 hacia la derecha, π/2 hacia abajo). */
  angle: number
}

export const PIXEL_DIRECTIONS: PixelDirection[] = [
  { id: 'right', arrow: '→', angle: 0 },
  { id: 'left', arrow: '←', angle: Math.PI },
  { id: 'down', arrow: '↓', angle: Math.PI / 2 },
  { id: 'up', arrow: '↑', angle: -Math.PI / 2 },
  { id: 'upright', arrow: '↗', angle: -Math.PI / 4 },
  { id: 'downright', arrow: '↘', angle: Math.PI / 4 },
]

/** El amarillo lima de los píxeles de color del video de referencia. */
export const PIXEL_TINT = '#e6f53c'

const channels = (hex: string): [number, number, number] => {
  const clean = /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1] ?? PIXEL_TINT.slice(1)
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255) as [number, number, number]
}

export interface PixelLook {
  /** Tamaño del bloque, fracción del alto del cuadro. */
  cell?: number
  /** Cuánto se dentan los bloques del borde (0 recto). */
  ragged?: number
  /** Ancho de la franja que se pixela. */
  band?: number
  /** Cuánto se transparentan los bloques de la franja (0 nada). */
  soft?: number
  /** Parte de los bloques de la franja que van de color (0 ninguno). */
  tint?: number
  color?: string
}

/**
 * Los números del barrido: `hidden` 1 es todo tapado y 0 todo a la vista. Con 0 no cambia nada.
 */
export function pixelWipe(hidden: number, angle: number, look: PixelLook = {}): Params {
  const h = Math.max(0, Math.min(1, hidden))
  if (h <= 0) return {}
  const [pwr, pwg, pwb] = channels(look.color ?? PIXEL_TINT)
  return {
    pwipe: h,
    pwcell: look.cell ?? 0.03,
    pwangle: angle,
    pwrag: look.ragged ?? 0.3,
    pwband: look.band ?? 0.22,
    pwsoft: look.soft ?? 0.35,
    pwtint: look.tint ?? 0.3,
    pwr,
    pwg,
    pwb,
  }
}
