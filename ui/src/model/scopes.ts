/**
 * Los medidores de color, a partir de los píxeles de lo que se ve: la parada RGB (dónde caen rojo, verde y azul en
 * cada columna), el histograma (cuántos píxeles hay de cada nivel) y el vectorscopio (hacia qué color y con cuánta
 * fuerza tira cada píxel). Devuelven puntos de imagen RGBA para pintarlos tal cual.
 */

export type ScopeKind = 'parade' | 'histogram' | 'vector'

export const SCOPES: [ScopeKind, string][] = [
  ['parade', 'Parada RGB'],
  ['histogram', 'Histograma'],
  ['vector', 'Vectorscopio'],
]

const CHANNEL_INK: [number, number, number][] = [
  [255, 90, 110],
  [90, 255, 110],
  [90, 150, 255],
]

/** Parada RGB: tres paneles de `panel` columnas, separados por `gap`. `pixels` es RGBA de `width`×`height`. */
export function parade(pixels: Uint8ClampedArray, width: number, height: number, out: Uint8ClampedArray, outWidth: number, outHeight: number, panel: number, gap: number): void {
  out.fill(0)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let channel = 0; channel < 3; channel++) {
        const value = pixels[(y * width + x) * 4 + channel]
        const row = outHeight - 1 - Math.round((value / 255) * (outHeight - 1))
        const column = channel * (panel + gap) + Math.floor((x * panel) / width)
        const at = (row * outWidth + column) * 4
        out[at] = CHANNEL_INK[channel][0]
        out[at + 1] = CHANNEL_INK[channel][1]
        out[at + 2] = CHANNEL_INK[channel][2]
        // Cuantos más puntos caen en el mismo sitio, más brilla.
        out[at + 3] = Math.min(255, out[at + 3] + 70)
      }
}

/** Cuántos píxeles hay de cada uno de los 256 niveles, por canal. */
export function histogramOf(pixels: Uint8ClampedArray): [Uint32Array, Uint32Array, Uint32Array] {
  const bins: [Uint32Array, Uint32Array, Uint32Array] = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]
  for (let at = 0; at < pixels.length; at += 4) {
    bins[0][pixels[at]]++
    bins[1][pixels[at + 1]]++
    bins[2][pixels[at + 2]]++
  }
  return bins
}

/** Histograma de los tres colores superpuestos: donde coinciden, el color se suma. */
export function histogram(pixels: Uint8ClampedArray, out: Uint8ClampedArray, outWidth: number, outHeight: number): void {
  out.fill(0)
  const bins = histogramOf(pixels)
  // Un fondo liso no debe aplastar todo lo demás: la altura la marca el 99 % de los niveles.
  const heights = bins.flatMap((channel) => Array.from(channel)).sort((a, b) => a - b)
  const top = Math.max(1, heights[Math.floor(heights.length * 0.99)])
  for (let x = 0; x < outWidth; x++) {
    const level = Math.min(255, Math.floor((x * 256) / outWidth))
    const next = Math.max(level + 1, Math.floor(((x + 1) * 256) / outWidth))
    for (let channel = 0; channel < 3; channel++) {
      let count = 0
      for (let i = level; i < next && i < 256; i++) count = Math.max(count, bins[channel][i])
      const tall = Math.min(outHeight, Math.round((count / top) * outHeight))
      for (let y = outHeight - tall; y < outHeight; y++) {
        const at = (y * outWidth + x) * 4
        out[at + channel] = 235
        out[at + 3] = 210
      }
    }
  }
}

/** Dónde cae un color en el vectorscopio: de -0,5 a 0,5 en cada eje (BT.709), el centro es gris. */
export function chromaOf(r: number, g: number, b: number): [number, number] {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return [(b - y) / 1.8556 / 255, (r - y) / 1.5748 / 255]
}

/** Los seis colores de referencia, al 75 %, y su letra. */
export const TARGETS: [string, number, number, number][] = [
  ['R', 191, 0, 0],
  ['Am', 191, 191, 0],
  ['V', 0, 191, 0],
  ['C', 0, 191, 191],
  ['Az', 0, 0, 191],
  ['M', 191, 0, 191],
]

/** Vectorscopio en un cuadrado de `size` píxeles; cada punto se pinta con su propio color. */
export function vector(pixels: Uint8ClampedArray, out: Uint8ClampedArray, size: number): void {
  out.fill(0)
  for (let at = 0; at < pixels.length; at += 4) {
    const r = pixels[at]
    const g = pixels[at + 1]
    const b = pixels[at + 2]
    const [cb, cr] = chromaOf(r, g, b)
    const x = Math.round((0.5 + cb) * (size - 2))
    const y = Math.round((0.5 - cr) * (size - 2))
    if (x < 0 || y < 0 || x > size - 2 || y > size - 2) continue
    // Los colores oscuros se aclaran para que se vean sobre el fondo.
    const lift = Math.max(1, 150 / Math.max(r, g, b, 1))
    // Puntos de 2×2: un color liso cae en un solo sitio y con un píxel no se veía.
    for (const dot of [y * size + x, y * size + x + 1, (y + 1) * size + x, (y + 1) * size + x + 1].map((i) => i * 4)) {
      out[dot] = Math.min(255, r * lift)
      out[dot + 1] = Math.min(255, g * lift)
      out[dot + 2] = Math.min(255, b * lift)
      out[dot + 3] = Math.min(255, out[dot + 3] + 90)
    }
  }
}
