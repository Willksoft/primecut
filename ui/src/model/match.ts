/** Igualar el color de un clip al de otro, comparando un cuadro de cada uno. */
import type { Color } from './color.ts'

export interface Tones {
  /** Medias de rojo, verde y azul, de 0 a 1. */
  r: number
  g: number
  b: number
  /** Cuánto se separan las luces de las sombras. */
  spread: number
  /** Cuánto color hay. */
  chroma: number
}

/** `pixels`: RGBA de un cuadro pequeño. */
export function tonesOf(pixels: ArrayLike<number>): Tones {
  let r = 0
  let g = 0
  let b = 0
  let light = 0
  let square = 0
  let chroma = 0
  let count = 0
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue
    const [x, y, z] = [pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255]
    const luma = 0.2126 * x + 0.7152 * y + 0.0722 * z
    r += x
    g += y
    b += z
    light += luma
    square += luma * luma
    chroma += Math.max(x, y, z) - Math.min(x, y, z)
    count++
  }
  if (!count) return { r: 0.5, g: 0.5, b: 0.5, spread: 0.2, chroma: 0.2 }
  const mean = light / count
  return { r: r / count, g: g / count, b: b / count, spread: Math.sqrt(Math.max(0, square / count - mean * mean)), chroma: chroma / count }
}

const limit = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100
const ratio = (a: number, b: number) => Math.max(0.35, Math.min(2.8, (a + 0.01) / (b + 0.01)))
const luma = (t: Tones) => 0.2126 * t.r + 0.7152 * t.g + 0.0722 * t.b

/** Los ajustes que acercan `from` al aspecto de `to`. */
export function matchColor(from: Tones, to: Tones): Color {
  // Inversa de `stages`: la luz es 2^(0,8·e), el contraste 1+0,6·c y la saturación 1+0,9·s.
  const exposure = limit(Math.log2(ratio(luma(to), luma(from))) / 0.8)
  const warm = ratio(to.r, to.b) / ratio(from.r, from.b)
  return {
    exposure,
    contrast: limit((ratio(to.spread, from.spread * ratio(luma(to), luma(from))) - 1) / 0.6),
    saturation: limit((ratio(to.chroma, from.chroma) - 1) / 0.9),
    temperature: limit((warm - 1) / (0.14 * (warm + 1))),
  }
}
