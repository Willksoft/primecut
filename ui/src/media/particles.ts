/**
 * Partículas: un enjambre de motas que forma un texto, lo deshace o solo da vueltas.
 * Siempre sale igual (nada es al azar de verdad), así la vista previa y la exportación coinciden.
 */
import { clamp, DRAW, hash, rgba, TAU, type Brush } from './elements'
import { unit } from './parts'
import { expoInOut, fitted, font } from './stage'

/** Cuántas motas como mucho: más no se distingue y tarda en pintarse. */
const MOST = 2600
const COLORS = 10

interface Cloud {
  points: [number, number][]
  half: number
}

const sampled = new Map<string, Cloud>()

/** Los puntos que cubren las letras, en unidades del dibujo y respecto a su centro. */
function sample(b: Brush, value: string, size: number): Cloud {
  font(b, size, 600)
  const family = b.g.font
  // Si la letra aún no ha llegado se vuelve a mirar cuando llegue.
  const key = `${value}|${family}|${document.fonts.check(family)}`
  const known = sampled.get(key)
  if (known) return known
  const wide = Math.ceil(b.g.measureText(value).width) + 20
  const tall = Math.ceil(size * 1.5)
  const canvas = new OffscreenCanvas(wide, tall)
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.font = family
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#fff'
  g.fillText(value, wide / 2, tall / 2)
  const data = g.getImageData(0, 0, wide, tall).data
  const step = Math.max(2, Math.round(size / 40))
  const all: [number, number][] = []
  for (let y = 0; y < tall; y += step)
    for (let x = 0; x < wide; x += step) if (data[(y * wide + x) * 4 + 3] > 128) all.push([x - wide / 2, y - tall / 2])
  const points = all.length <= MOST ? all : all.filter((_, i) => hash(i + 7) < MOST / all.length)
  const made = { points, half: wide / 2 }
  sampled.set(key, made)
  if (sampled.size > 12) sampled.delete(sampled.keys().next().value!)
  return made
}

/** Dónde está la mota `i` dando vueltas en el segundo `t`: un remolino aplastado que se mueve. */
function swirl(i: number, t: number, spread: number): [number, number] {
  const turn = hash(i + 1) * TAU + t * (1.3 + hash(i + 2) * 1.1)
  const reach = spread * (0.2 + hash(i + 3) ** 0.7 * 0.8)
  const drift = Math.sin(t * 0.9) * spread * 0.18
  const wave = Math.sin(turn * 2 + t * 2 + hash(i + 4) * 3) * spread * 0.07
  return [Math.cos(turn) * reach + drift, Math.sin(turn) * reach * 0.38 + wave + (hash(i + 5) - 0.5) * spread * 0.18]
}

const mix = (a: string, z: string, k: number) => {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `#${[1, 3, 5].map((at) => Math.round(part(a, at) + (part(z, at) - part(a, at)) * k).toString(16).padStart(2, '0')).join('')}`
}

DRAW['tx-swarm'] = (b) =>
  unit(() => {
    const g = b.g
    const value = b.title.text || ' '
    const style = b.title.graphic?.style || 'formar'
    const size = fitted(b, value, 230, b.frame.w * 0.82, 600)
    const { points, half } = sample(b, value, size)
    const spread = Math.min(b.frame.w * 0.46, 900)
    const [first, second] = [b.accent, b.panel]

    /** De 0 (enjambre) a 1 (en su letra) para cada mota. */
    const settled = (i: number, t: number) => {
      const wait = hash(i + 9) * 0.55
      if (style === 'nube') return 0
      if (style === 'deshacer') return 1 - expoInOut(clamp((t - wait * 0.7) / 0.9))
      return expoInOut(clamp((t - 0.15 - wait) / 1.25))
    }
    const at = (i: number, t: number): [number, number] => {
      const [x, y] = points[i]
      const [sx, sy] = swirl(i, t, spread)
      const k = settled(i, t)
      return [sx + (x - sx) * k, sy + (y - sy) * k]
    }
    // Las letras macizas aparecen cuando las motas ya han llegado (y se van antes de que salgan).
    const solid = style === 'formar' ? clamp((b.t - 1.7) / 0.3) : style === 'deshacer' ? 1 - clamp(b.t / 0.45) : 0

    g.save()
    g.lineCap = 'round'
    // Se pintan por color, de una vez cada grupo.
    for (let c = 0; c < COLORS; c++) {
      for (const [thick, alpha] of [[size * 0.12, 0.4], [size * 0.042, 0.95]]) {
        g.beginPath()
        for (let i = 0; i < points.length; i++) {
          if (Math.min(COLORS - 1, Math.floor(((points[i][0] + half) / (half * 2)) * COLORS)) !== c) continue
          // La mitad de las motas son grandes y más suaves.
          if (hash(i + 11) < 0.22 !== thick > size * 0.05) continue
          const [x, y] = at(i, b.t)
          const [px, py] = at(i, b.t - 0.012)
          g.moveTo(px, py)
          g.lineTo(x + 0.01, y)
        }
        g.lineWidth = thick
        g.strokeStyle = rgba(mix(first, second, c / (COLORS - 1)), alpha * (1 - solid) ** 2)
        g.stroke()
      }
    }
    if (solid > 0) {
      font(b, size, 600)
      const paint = g.createLinearGradient(-half, 0, half, 0)
      paint.addColorStop(0, first)
      paint.addColorStop(0.5, second)
      paint.addColorStop(1, first)
      g.globalAlpha *= solid
      g.fillStyle = paint
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(value, 0, 0)
    }
    g.restore()
  })
