/** Lo que comparten las piezas de los videos de lanzamiento (diseñadas en 1280×720). */
import { ownLogo } from './brand'
import { box, circle, fit, measure, write, type Space } from './agents'
import { clamp, TAU } from './elements'
import { unit } from './parts'
import { expoOut, mixed, overshoot, phase } from './stage'

/** Escribe letra a letra a `cps` letras por segundo desde `from`, con su raya. Devuelve lo escrito. */
export function typed(p: Space, text: string, x: number, y: number, size: number, color: string, from: number, cps: number, weight = 500, caret: string | null = color): number {
  const count = Math.max(0, Math.floor((p.t - from) * cps))
  const shown = text.slice(0, count)
  const w = write(p, shown, x, y, size, color, weight, 'left')
  if (caret && (count < text.length || Math.floor(p.t * 2.5) % 2 === 0)) box(p.g, x + (shown ? w : 0) + 4, y - size * 0.55, Math.max(2, size * 0.07), size * 1.1, 1, caret)
  return shown ? w : 0
}

/** Las palabras entran una a una, centradas en una línea; la última puede ir en degradado. */
export function words(p: Space, text: string, y: number, size: number, color: string, from: number, step: number, weight = 700, last?: [string, string], drop = 22): void {
  const list = text.split(/\s+/).filter(Boolean)
  const space = measure(p, ' ', size, weight) || size * 0.28
  const widths = list.map((w) => measure(p, w, size, weight))
  let x = -(widths.reduce((a, b) => a + b, 0) + space * (list.length - 1)) / 2
  list.forEach((word, i) => {
    const k = expoOut(phase(p.t, from + i * step, 0.35))
    if (k > 0) {
      p.g.save()
      p.g.globalAlpha *= k
      const paint = last && i === list.length - 1 ? gradient(p, x, 0, x + widths[i], 0, last) : color
      write(p, word, x, y - (1 - k) * drop, size, color, weight, 'left')
      if (typeof paint !== 'string') {
        p.g.fillStyle = paint
        p.g.fillText(word, x, y - (1 - k) * drop)
      }
      p.g.restore()
    }
    x += widths[i] + space
  })
}

export function gradient(p: Space, x0: number, y0: number, x1: number, y1: number, colors: string[]): CanvasGradient {
  const paint = p.g.createLinearGradient(x0, y0, x1, y1)
  colors.forEach((c, i) => paint.addColorStop(i / Math.max(1, colors.length - 1), c))
  return paint
}

/** El cursor grande de los anuncios: con degradado y borde. */
export function arrow(p: Space, x: number, y: number, scale: number, colors: string[] = ['#1b1b24', '#1b1b24'], press = 0): void {
  return unit(() => {
    const { g } = p
    g.save()
    g.translate(x, y)
    const s = scale * (1 - 0.14 * clamp(press))
    g.scale(s, s)
    const shape = new Path2D('M0 0 L58 34 L33 40 L22 64 Z')
    g.lineJoin = 'round'
    g.shadowColor = 'rgba(0,0,0,0.35)'
    g.shadowBlur = 14 * p.s
    g.fillStyle = gradient(p, 0, 0, 58, 60, colors)
    g.fill(shape)
    g.shadowColor = 'transparent'
    g.strokeStyle = 'rgba(255,255,255,0.55)'
    g.lineWidth = 3
    g.stroke(shape)
    g.restore()
  })
}

/** Un anillo que estalla desde un punto. */
export function burstRing(p: Space, x: number, y: number, from: number, color: string, size = 90): void {
  const k = phase(p.t, from, 0.45)
  if (k <= 0 || k >= 1) return
  p.g.globalAlpha = 1 - k
  circle(p.g, x, y, size * expoOut(k), undefined, color, 6 * (1 - k) + 1)
  p.g.globalAlpha = 1
}

/** Marca genérica: una ficha redondeada con un rombo dentro. */
export function mark(p: Space, x: number, y: number, side: number, colors: string[], turn = 0): void {
  return unit(() => {
    const { g } = p
    if (side <= 1) return
    if (ownLogo(g, p.b.title.graphic, x, y, side, 1.15)) return
    g.save()
    g.translate(x, y)
    g.rotate(turn)
    box(g, -side / 2, -side / 2, side, side, side * 0.28, gradient(p, -side / 2, -side / 2, side / 2, side / 2, colors))
    g.rotate(Math.PI / 4)
    box(g, -side * 0.2, -side * 0.2, side * 0.4, side * 0.4, side * 0.1, 'rgba(255,255,255,0.94)')
    g.restore()
  })
}

/** La marca y el nombre juntos, centrados. */
export function lockup(p: Space, name: string, y: number, size: number, color: string | string[], colors: string[], open = 1): void {
  const side = size * 1.05
  const fitted = fit(p, name, size, 900, 800)
  const w = measure(p, name, fitted, 800)
  const gap = size * 0.28
  const left = -(side + gap + w * open) / 2
  mark(p, left + side / 2, y, side * overshoot(phase(p.t, 0, 0.45)), colors)
  if (open <= 0) return
  p.g.save()
  p.g.beginPath()
  p.g.rect(left + side + gap - 4, y - size, (w + 8) * open, size * 2)
  p.g.clip()
  const x = left + side + gap - (1 - open) * 60
  write(p, name, x, y + 2, fitted, typeof color === 'string' ? color : color[0], 800, 'left')
  if (typeof color !== 'string') {
    p.g.fillStyle = gradient(p, x, 0, x + w, 0, color)
    p.g.fillText(name, x, y + 2)
  }
  p.g.restore()
}

/** Una barra de ventana con sus tres puntos. */
export function windowBar(p: Space, x: number, y: number, w: number, dots = true): void {
  if (dots) ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => circle(p.g, x + 20 + i * 18, y + 18, 5.5, c))
  box(p.g, x + w / 2 - 90, y + 11, 180, 14, 7, 'rgba(0,0,0,0.06)')
}

export const spin = (p: Space, from: number, to: number, a: number, b: number) => mixed(a, b, expoOut(phase(p.t, from, to - from)))
export const pop = (p: Space, from: number, span = 0.4) => overshoot(phase(p.t, from, span))
export { TAU }
