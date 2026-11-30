/** Lo que comparten las piezas de los videos de brillos, píxeles y escritorio (en 1280×720). */
import { box, measure, write, type Space } from './agents'
import { clamp, hash } from './elements'
import { expoOut, phase } from './stage'

export const W = 1280
export const H = 720
export const SERIF = '"EB Garamond", Garamond, "Palatino Linotype", Georgia, serif'
export const SANS = '"DM Sans Variable", "DM Sans", system-ui'
export const MONOF = '"Cascadia Mono", Consolas, monospace'

export function ground(p: Space, color: string): void {
  p.g.fillStyle = color
  p.g.fillRect(p.left - 4, p.top - 4, p.W + 8, p.H + 8)
}

/** Una mancha de luz: se desvanece hacia fuera. */
export function haze(p: Space, x: number, y: number, rx: number, ry: number, color: string, alpha = 1): void {
  const { g } = p
  if (alpha <= 0 || rx <= 0 || ry <= 0) return
  g.save()
  g.globalAlpha *= clamp(alpha)
  g.translate(x, y)
  g.scale(rx, ry)
  const paint = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  const [r, gg, b] = rgb(color)
  paint.addColorStop(0, `rgba(${r},${gg},${b},1)`)
  paint.addColorStop(0.45, `rgba(${r},${gg},${b},0.42)`)
  paint.addColorStop(1, `rgba(${r},${gg},${b},0)`)
  g.fillStyle = paint
  g.fillRect(-1, -1, 2, 2)
  g.restore()
}

export function rgb(color: string): [number, number, number] {
  const hex = color.replace('#', '')
  const v = parseInt(hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex.slice(0, 6), 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

/** Dibuja con resplandor: la sombra va en píxeles de pantalla. */
export function lit(p: Space, color: string, blur: number, draw: () => void): void {
  const { g } = p
  g.save()
  g.shadowColor = color
  g.shadowBlur = blur * p.s
  draw()
  // Una segunda pasada enciende el centro.
  draw()
  g.restore()
}

export function face(p: Space, size: number, weight: number, family = SANS): void {
  p.g.font = `${weight} ${size}px ${family}`
  p.g.textBaseline = 'middle'
  p.g.textAlign = 'left'
}

export function wide(p: Space, text: string, size: number, weight: number, family = SANS): number {
  face(p, size, weight, family)
  return p.g.measureText(text).width
}

export function say(p: Space, text: string, x: number, y: number, size: number, color: string, weight = 500, family = SANS, align: 'left' | 'center' | 'right' = 'center'): number {
  const w = wide(p, text, size, weight, family)
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x
  p.g.fillStyle = color
  p.g.fillText(text, left, y)
  return w
}

/** Cuántas letras se han escrito ya. */
export const typed = (text: string, t: number, from: number, to: number) => [...text].slice(0, Math.round([...text].length * clamp((t - from) / Math.max(0.01, to - from)))).join('')

/** Letras que se aclaran una tras otra, desenfocadas al llegar. */
export function arrive(p: Space, text: string, x: number, y: number, size: number, color: string, t: number, from: number, weight = 500, family = SANS, step = 0.03, glow = ''): void {
  const { g } = p
  const total = wide(p, text, size, weight, family)
  let before = ''
  ;[...text].forEach((letter, i) => {
    const at = before ? wide(p, before, size, weight, family) : 0
    before += letter
    if (letter === ' ') return
    const k = expoOut(phase(t, from + i * step, 0.32))
    if (k <= 0) return
    g.save()
    g.globalAlpha *= k
    const blur = (1 - k) * size * 0.22 * p.s
    if (blur > 0.6) g.filter = `blur(${blur}px)`
    if (glow) {
      g.shadowColor = glow
      g.shadowBlur = size * 0.45 * p.s
    }
    face(p, size, weight, family)
    g.fillStyle = color
    g.fillText(letter, x - total / 2 + at, y + (1 - k) * size * 0.2)
    g.restore()
  })
}

/** Texto roto en rebanadas, como una señal que falla. */
export function torn(p: Space, draw: () => void, amount: number, seed: number, top: number, height: number): void {
  const { g } = p
  const slices = 7
  for (let i = 0; i < slices; i++) {
    g.save()
    g.beginPath()
    g.rect(p.left, top + (i * height) / slices, p.W, height / slices + 0.5)
    g.clip()
    g.translate((hash(seed + i * 13) - 0.5) * amount, 0)
    draw()
    g.restore()
  }
}

/** La mano que señala (el cursor de los botones). */
export function hand(p: Space, x: number, y: number, size: number): void {
  const { g } = p
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  const shape = new Path2D(
    'M30 8 C30 -2 46 -2 46 8 L46 42 C49 36 60 36 62 44 C66 39 76 40 77 48 C82 44 92 46 92 56 L92 72 C92 92 80 106 60 106 L52 106 C40 106 34 100 28 90 L8 62 C2 52 14 44 22 52 L30 62 Z',
  )
  g.lineJoin = 'round'
  g.strokeStyle = '#000000'
  g.lineWidth = 9
  g.stroke(shape)
  g.fillStyle = '#ffffff'
  g.fill(shape)
  g.strokeStyle = '#000000'
  g.lineWidth = 4
  for (const [lx, ly] of [[48, 70], [62, 70], [76, 70]]) {
    g.beginPath()
    g.moveTo(lx, ly)
    g.lineTo(lx, ly + 20)
    g.stroke()
  }
  g.restore()
}

/** La flecha del ratón. */
export function arrow(p: Space, x: number, y: number, size: number, fill = '#ffffff', edge = '#000000', turn = 0): void {
  const { g } = p
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.scale(size / 20, size / 20)
  const shape = new Path2D('M0 0 L18 7 L10.5 10 L7 18 Z')
  g.lineJoin = 'round'
  g.lineWidth = 2.4
  g.strokeStyle = edge
  g.stroke(shape)
  g.fillStyle = fill
  g.fill(shape)
  g.restore()
}

/** Una píldora con texto centrado. */
export function pill(p: Space, text: string, x: number, y: number, size: number, fill: string, color: string, pad = 0.9): number {
  const w = measure(p, text, size, 500) + size * pad * 2
  box(p.g, x - w / 2, y - size, w, size * 2, size, fill)
  write(p, text, x, y + size * 0.06, size, color, 500)
  return w
}
