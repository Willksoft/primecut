/**
 * Croma (pantalla verde o azul). La vista previa (media/gl.ts) y la exportación (Renderer.Cut)
 * hacen la misma cuenta con estos números.
 */

export interface Chroma {
  /** Color que se quita, "#rrggbb". */
  color: string
  /** De 0 a 100: cuánto se parecido se quita. */
  tolerance: number
  /** De 0 a 100: transición entre quitado y no. */
  smooth: number
  /** De 0 a 100: cuánto reflejo del color se limpia en lo que queda. */
  spill: number
}

export const CHROMA: Chroma = { color: '#00b140', tolerance: 30, smooth: 25, spill: 60 }

export interface Keying {
  /** El color en las coordenadas U y V que compara el filtro. */
  u: number
  v: number
  similarity: number
  blend: number
  spill: number
  /** Qué reflejo se limpia: verde o azul. */
  blue: boolean
}

const clamp = (v: number) => Math.max(0, Math.min(100, v))
const round = (v: number) => Math.round(v * 1e4) / 1e4

export function keying(chroma: Chroma): Keying {
  const channel = (at: number) => parseInt(chroma.color.slice(at, at + 2), 16) || 0
  const [r, g, b] = [channel(1), channel(3), channel(5)]
  // En las mismas coordenadas que los píxeles del video (BT.601, rango de video).
  const u = Math.round(128 - 0.148223 * r - 0.290993 * g + 0.439216 * b)
  const v = Math.round(128 + 0.439216 * r - 0.367788 * g - 0.071427 * b)
  return {
    u,
    v,
    similarity: round(0.005 + (clamp(chroma.tolerance) / 100) * 0.4),
    blend: round((clamp(chroma.smooth) / 100) * 0.25),
    spill: round(clamp(chroma.spill) / 100),
    blue: b > g,
  }
}

/** De los píxeles del borde (RGBA), el color de fondo más probable: el verde o azul que más se repite. */
export function backdrop(pixels: Uint8ClampedArray, width: number, height: number): string | null {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  const margin = Math.max(1, Math.round(Math.min(width, height) * 0.08))
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (x >= margin && x < width - margin && y >= margin) continue
      const at = (y * width + x) * 4
      const [r, g, b] = [pixels[at], pixels[at + 1], pixels[at + 2]]
      // Solo cuentan los claramente verdes o azules.
      if (!((g > r * 1.15 && g > b * 1.1 && g > 40) || (b > r * 1.2 && b > g * 1.05 && b > 40))) continue
      const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
      const found = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
      buckets.set(key, { n: found.n + 1, r: found.r + r, g: found.g + g, b: found.b + b })
    }
  const most = [...buckets.values()].sort((a, b) => b.n - a.n)[0]
  if (!most || most.n < 8) return null
  const hex = (v: number) => Math.round(v / most.n).toString(16).padStart(2, '0')
  return `#${hex(most.r)}${hex(most.g)}${hex(most.b)}`
}
