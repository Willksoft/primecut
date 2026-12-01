/**
 * Emisor de partículas: chispas, fuente, nieve, burbujas u órbitas. Cada mota se calcula del tiempo y
 * de su número (nada es al azar de verdad), así que la vista previa y la exportación coinciden y
 * cualquier momento se puede dibujar sin haber pintado los anteriores.
 */
import { clamp, DRAW, hash, rgba, TAU } from './elements'
import { unit } from './parts'

const mix = (a: string, z: string, k: number) => {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `#${[1, 3, 5].map((at) => Math.round(part(a, at) + (part(z, at) - part(a, at)) * k).toString(16).padStart(2, '0')).join('')}`
}

/** Segundos que dura la vida de cada mota, según el diseño. */
const LIFE: Record<string, number> = { chispas: 2.6, fuente: 3, nieve: 7, burbujas: 6, orbita: 9 }

DRAW['fx-emitter'] = (b) =>
  unit(() => {
    const g = b.g
    const style = b.title.graphic?.style && LIFE[b.title.graphic.style] ? b.title.graphic.style : 'chispas'
    const count = Math.max(10, Math.min(500, Math.round(b.value || 140)))
    const { w, h } = b.frame
    const life = LIFE[style]
    const [first, second] = [b.accent, b.panel]

    g.save()
    for (let i = 0; i < count; i++) {
      // Cada mota nace en un momento distinto y repite su vida sin parar.
      const k = ((b.t + hash(i * 7 + 1) * life) % life) / life
      const side = hash(i * 13 + 5) * 2 - 1
      const spin = hash(i * 17 + 9)
      let x = 0
      let y = 0
      let radius = 0
      let alpha = 1
      let ring = false

      if (style === 'chispas') {
        // Salen del centro en todas direcciones y caen un poco.
        const angle = hash(i * 11 + 3) * TAU
        const reach = (0.2 + 0.8 * hash(i * 19 + 7)) * h * 0.6
        x = Math.cos(angle) * reach * k
        y = Math.sin(angle) * reach * k + h * 0.35 * k * k
        radius = (3 + 7 * hash(i * 23 + 2)) * (1 - k) ** 0.6
        alpha = (1 - k) ** 1.4
      } else if (style === 'fuente') {
        // Suben desde abajo y caen en arco.
        x = side * w * 0.12 * (k * 2.2) + side * h * 0.05
        y = h * 0.5 - h * 1.1 * (0.4 + 0.5 * spin) * 4 * k * (1 - k) * 0.9 + h * 0.15 * k * k
        radius = 3 + 6 * hash(i * 23 + 2)
        alpha = Math.min(1, k * 8) * (1 - clamp((k - 0.8) / 0.2))
      } else if (style === 'nieve') {
        x = side * w * 0.5 + Math.sin(k * TAU * 2 + i) * h * 0.03
        y = -h * 0.55 + k * h * 1.1
        radius = 2 + 5 * hash(i * 23 + 2)
        alpha = (0.55 + 0.45 * spin) * Math.min(1, k * 10) * Math.min(1, (1 - k) * 10)
      } else if (style === 'burbujas') {
        x = side * w * 0.45 + Math.sin(k * TAU * 3 + i) * h * 0.04
        y = h * 0.55 - k * h * 1.1
        radius = 6 + 16 * hash(i * 23 + 2)
        alpha = 0.7 * Math.min(1, k * 8) * Math.min(1, (1 - k) * 8)
        ring = true
      } else {
        // En órbita: cada una a su distancia y con su velocidad.
        const reach = h * (0.1 + 0.38 * hash(i * 19 + 7))
        const angle = hash(i * 11 + 3) * TAU + b.t * (0.25 + 0.75 * spin) * (hash(i * 29) < 0.5 ? 1 : -1)
        x = Math.cos(angle) * reach * 1.5
        y = Math.sin(angle) * reach * 0.55
        radius = 2 + 5 * hash(i * 23 + 2)
        alpha = 0.35 + 0.65 * Math.abs(Math.sin(k * TAU))
      }

      const color = mix(first, second, hash(i * 31 + 4))
      g.beginPath()
      g.arc(x, y, Math.max(0.5, radius), 0, TAU)
      if (ring) {
        g.lineWidth = Math.max(1, radius * 0.12)
        g.strokeStyle = rgba(color, alpha)
        g.stroke()
      } else {
        g.fillStyle = rgba(color, alpha)
        g.fill()
      }
    }
    g.restore()
  })
