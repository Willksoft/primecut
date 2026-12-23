/**
 * Los fondos de las referencias de «Luz y cristal». `colors`: base y tres colores. Se mueven muy
 * despacio. Medidas en proporción al cuadro, así valen en vertical y apaisado.
 */

import { GRADIENTS } from '../model/gradients'
import { alVolverGrafica } from './grafica.ts'
import { applyMaterial } from './material'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D
type Background = (g: G, colors: [string, string, string, string], t: number, W: number, H: number) => void

let white: OffscreenCanvas | undefined
alVolverGrafica(() => (white = undefined))
/** Un lienzo blanco del tamaño pedido: la silueta de todo el cuadro (se reutiliza). */
function solid(width: number, height: number): OffscreenCanvas {
  if (white?.width === width && white.height === height) return white
  white = new OffscreenCanvas(width, height)
  const g = white.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, width, height)
  return white
}

/** Uno de los degradados de luz a pantalla completa. `colors`: base, principal, segundo y la base otra vez. */
const gradient =
  (design: string): Background =>
  (g, [base, main, second], t, W, H) => {
    g.drawImage(applyMaterial(solid(Math.round(W), Math.round(H)), { kind: 'gradient', design, tint: main, tint2: second, tint3: base, shine: 0, speed: 0.7, grain: 0.03, adapt: 0 }, t), 0, 0, W, H)
  }

const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${Math.max(0, Math.min(1, alpha))})`
}
const fill = (g: G, color: string, W: number, H: number) => {
  g.fillStyle = color
  g.fillRect(0, 0, W, H)
}

/** Una luz redonda u ovalada, con caída suave. */
function light(g: G, x: number, y: number, rx: number, ry: number, color: string, alpha = 1, turn = 0): void {
  if (rx <= 0 || ry <= 0) return
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.scale(1, ry / rx)
  const paint = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  for (const [at, k] of [[0, 1], [0.25, 0.86], [0.5, 0.52], [0.75, 0.18], [1, 0]]) paint.addColorStop(at, rgba(color, alpha * k))
  g.fillStyle = paint
  g.fillRect(-rx, -rx, rx * 2, rx * 2)
  g.restore()
}

/** Una masa líquida: contorno de curvas que respira, con un filo de luz en el borde. */
function wave(g: G, points: [number, number][], t: number, W: number, H: number, colors: [string, string, string], from: [number, number], to: [number, number]): void {
  const moved = points.map(([x, y], i): [number, number] => [x * W + Math.sin(t * 0.5 + i * 1.9) * W * 0.018, y * H + Math.cos(t * 0.42 + i * 2.3) * H * 0.014])
  const path = new Path2D()
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  path.moveTo(...mid(moved.at(-1)!, moved[0]))
  moved.forEach((p, i) => path.quadraticCurveTo(...p, ...mid(p, moved[(i + 1) % moved.length])))
  path.closePath()
  const body = g.createLinearGradient(from[0] * W, from[1] * H, to[0] * W, to[1] * H)
  body.addColorStop(0, colors[0])
  body.addColorStop(0.55, colors[1])
  body.addColorStop(1, colors[2])
  g.fillStyle = body
  g.fill(path)
  g.save()
  g.clip(path)
  g.filter = `blur(${H * 0.016}px)`
  g.lineWidth = H * 0.034
  const edge = g.createLinearGradient(0, 0, W, H)
  edge.addColorStop(0, rgba('#d9c4ff', 0.85))
  edge.addColorStop(0.5, rgba('#a9a4ff', 0.35))
  edge.addColorStop(1, rgba('#b07cff', 0.8))
  g.strokeStyle = edge
  g.stroke(path)
  g.filter = 'none'
  g.restore()
}

export const BACKGROUNDS4: Record<string, Background> = {
  ...Object.fromEntries(GRADIENTS.map((x) => [`bg-g-${x.id}`, gradient(x.id)])),
  // Masas azules que se mueven como líquido (la barra «liquid glass»).
  'bg-liquidblue': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    wave(g, [[-0.2, -0.15], [0.75, -0.2], [0.82, 0.12], [1.2, 0.28], [1.2, 0.5], [0.72, 0.5], [0.4, 0.4], [0.22, 0.2], [-0.2, 0.06]], t, W, H, [a, b, base], [0.5, -0.05], [0.9, 0.5])
    wave(g, [[-0.2, 0.34], [0.12, 0.5], [0.06, 0.72], [-0.1, 0.9], [-0.2, 0.9]], t + 2, W, H, [c, b, base], [0, 0.4], [0.3, 0.9])
    wave(g, [[0.56, 0.55], [0.36, 0.7], [0.48, 0.84], [0.74, 0.92], [0.84, 1.2], [1.2, 1.2], [1.2, 0.72], [0.86, 0.66]], t + 4, W, H, [a, b, base], [0.4, 0.62], [1, 1])
    wave(g, [[-0.2, 0.74], [0.1, 0.86], [0.42, 0.92], [0.7, 1.05], [0.5, 1.2], [-0.2, 1.2]], t + 1, W, H, [c, a, base], [0, 0.75], [0.6, 1.1])
  },
  // Verde azulado con dos focos que entran por los lados (el reproductor).
  'bg-tealglow': (g, [base, a, b, c], t, W, H) => {
    const s = Math.max(W, H)
    const sky = g.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, a)
    sky.addColorStop(0.42, c)
    sky.addColorStop(0.74, base)
    sky.addColorStop(1, base)
    fill(g, a, W, H)
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)
    light(g, W * (1.08 + 0.03 * Math.sin(t * 0.5)), H * (0.3 + 0.025 * Math.cos(t * 0.4)), s * 0.3, s * 0.27, b, 1)
    light(g, W * (-0.1 + 0.04 * Math.sin(t * 0.35)), H * (0.64 + 0.03 * Math.sin(t * 0.55)), s * 0.28, s * 0.25, b, 0.7)
    light(g, W * 0.45, H * 0.36, s * 0.3, s * 0.24, base, 0.5)
  },
  // Haces azules en diagonal sobre negro (el acceso).
  'bg-beams': (g, [base, a], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.hypot(W, H)
    g.save()
    g.translate(W / 2, H / 2)
    g.rotate(0.48)
    for (const [i, x] of [-0.34, -0.04, 0.27, 0.5].entries()) {
      const drift = Math.sin(t * 0.4 + i * 2) * W * 0.03
      const wide = s * (i === 1 ? 0.085 : 0.055)
      const cx = x * s * 0.8 + drift
      const beam = g.createLinearGradient(cx - wide, 0, cx + wide, 0)
      beam.addColorStop(0, rgba(a, 0))
      beam.addColorStop(0.8, rgba(a, 0.72))
      beam.addColorStop(0.82, rgba(a, 0))
      g.fillStyle = beam
      g.fillRect(cx - wide, -s / 2, wide * 2, s)
    }
    g.restore()
    // Los extremos se pierden en lo oscuro.
    const fade = g.createLinearGradient(0, 0, 0, H)
    fade.addColorStop(0, base)
    fade.addColorStop(0.28, rgba(base, 0))
    fade.addColorStop(0.72, rgba(base, 0))
    fade.addColorStop(1, base)
    g.fillStyle = fade
    g.fillRect(0, 0, W, H)
  },
  // Negro con un amanecer de luz abajo (la caja de preguntar).
  'bg-horizon': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const breath = 1 + 0.03 * Math.sin(t * 0.7)
    light(g, W / 2, H * 1.04, W * 0.95 * breath, H * 0.5 * breath, a, 0.85)
    light(g, W / 2, H * 1.08, W * 0.72, H * 0.24, b, 1)
    light(g, W / 2, -H * 0.06, W * 0.5, H * 0.2, a, 0.2)
  },
  // Claro con trama de puntos, recuadros y puntos de colores arriba (el botón perla).
  'bg-dotgrid': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const u = Math.min(W, H) / 1000
    g.fillStyle = 'rgba(20,24,40,0.07)'
    for (let y = 20 * u; y < H; y += 44 * u) for (let x = 20 * u; x < W; x += 44 * u) g.fillRect(x, y, 5 * u, 5 * u)
    g.strokeStyle = 'rgba(20,24,40,0.06)'
    g.lineWidth = 3 * u
    for (const y of [0.28, 0.72]) {
      g.beginPath()
      g.moveTo(0, H * y)
      g.lineTo(W, H * y)
      g.stroke()
    }
    for (const x of [0.1, 0.9]) {
      g.beginPath()
      g.moveTo(W * x, 0)
      g.lineTo(W * x, H)
      g.stroke()
    }
    // Un arco de puntos de colores que titilan.
    for (let i = 0; i < 90; i++) {
      const angle = Math.PI * (1.02 + ((i * 0.61803) % 1) * 0.96)
      const reach = 0.28 + ((i * 0.37) % 1) * 0.16
      const x = W / 2 + Math.cos(angle) * W * reach * 1.25
      const y = H * 0.3 + Math.sin(angle) * H * reach * 0.62
      const side = Math.cos(angle) < -0.45 ? b : Math.cos(angle) > 0.45 ? c : a
      g.fillStyle = rgba(side, 0.22 + 0.4 * Math.max(0, Math.sin(t * 1.6 + i * 1.3)))
      g.beginPath()
      g.arc(Math.round(x / (22 * u)) * 22 * u, Math.round(y / (22 * u)) * 22 * u, 4.4 * u, 0, Math.PI * 2)
      g.fill()
    }
  },
  // Negro arriba y abajo con una franja azul profunda en medio (el buscador).
  'bg-navyglow': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    light(g, W / 2, H * (0.52 + 0.01 * Math.sin(t * 0.6)), s * 0.85, H * 0.3, a, 1)
    light(g, W / 2, H * 0.52, W * 0.55, H * 0.09, b, 0.5)
  },
}
