/**
 * Las piezas de «Nuevos» (model/kit-agents.ts). Se dibujan en las medidas del video de
 * referencia: un cuadro de 720×1280 con el origen en su centro, ajustado al de cada video.
 */
import { ownLogo } from './brand'
import { unit } from './parts'
import { clamp, DRAW, hash, icon, rgba, TAU, type Brush } from './elements'
import { glass } from './kit'
import { counted, curve, expoIn, expoInOut, expoOut, font, mixed, overshoot, phase, rows } from './stage'
import { chosenSize, framesItself } from '../model/graphics.ts'

type G = Brush['g']
export interface Space {
  g: G
  b: Brush
  t: number
  /** Píxeles reales por unidad: las sombras y los desenfoques no siguen la escala del lienzo. */
  s: number
  /** El cuadro entero, en estas unidades. */
  left: number
  top: number
  W: number
  H: number
}

export const piece = (draw: (p: Space) => void) => (b: Brush) => {
  const graphic = b.title.graphic
  const k = Math.min(b.frame.w / 720, b.frame.h / 900) * (graphic && framesItself(graphic.kind) ? chosenSize(graphic) : 1)
  b.g.save()
  b.g.scale(k, k)
  const m = b.g.getTransform()
  draw({ g: b.g, b, t: b.t, s: Math.hypot(m.a, m.b), left: b.frame.x / k, top: b.frame.y / k, W: b.frame.w / k, H: b.frame.h / k })
  b.g.restore()
}

export const pair = (value: string) => value.split('|').map((v) => v.trim())

export function write(p: Space, value: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'center'): number {
  font(p.b, size, weight)
  p.g.textAlign = align
  p.g.textBaseline = 'middle'
  p.g.fillStyle = color
  p.g.fillText(value, x, y)
  return p.g.measureText(value).width
}
export const measure = (p: Space, value: string, size: number, weight = 500) => {
  font(p.b, size, weight)
  return p.g.measureText(value).width
}
/** El tamaño con el que un texto cabe en `max`. */
export const fit = (p: Space, value: string, size: number, max: number, weight = 500) => size * Math.min(1, max / Math.max(1, measure(p, value, size, weight)))

export function wrap(p: Space, value: string, size: number, max: number, weight = 500): string[] {
  const out: string[] = []
  let line = ''
  for (const word of value.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word
    if (line && measure(p, longer, size, weight) > max) {
      out.push(line)
      line = word
    } else line = longer
  }
  if (line) out.push(line)
  return out
}

export function box(g: G, x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient, stroke?: string, width = 1.5): void {
  if (w <= 0 || h <= 0) return
  g.beginPath()
  g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
export function circle(g: G, x: number, y: number, r: number, fill?: string | CanvasGradient, stroke?: string, width = 1.5): void {
  if (r <= 0) return
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
export function line(g: G, points: [number, number][], color: string, width = 1.5): void {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.strokeStyle = color
  g.lineWidth = width
  g.stroke()
}
export function soft(p: Space, blur: number, color = 'rgba(30,40,45,0.14)', down = blur * 0.3): void {
  p.g.shadowColor = color
  p.g.shadowBlur = blur * p.s
  p.g.shadowOffsetY = down * p.s
}
export const flat = (g: G) => {
  g.shadowColor = 'transparent'
  g.shadowBlur = 0
  g.shadowOffsetY = 0
}

/** Mancha de luz redonda. */
export function glow(g: G, x: number, y: number, r: number, color: string, alpha = 1): void {
  return unit(() => {
    if (r <= 0) return
    const fill = g.createRadialGradient(x, y, 0, x, y, r)
    fill.addColorStop(0, rgba(color, alpha))
    fill.addColorStop(0.5, rgba(color, alpha * 0.6))
    fill.addColorStop(1, rgba(color, 0))
    g.fillStyle = fill
    g.fillRect(x - r, y - r, r * 2, r * 2)
  })
}

/** Esfera veteada: manchas de color que se mueven por dentro, como un planeta. */
function marble(p: Space, x: number, y: number, r: number, main: string, second: string, seed = 0): void {
  return unit(() => {
    const { g, t } = p
    if (r <= 1) return
    g.save()
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.clip()
    g.fillStyle = main
    g.fillRect(x - r, y - r, r * 2, r * 2)
    const paints = [second, '#7fe0ff', '#0b4f6c', second, '#bdf0ff', '#1f6b3c', '#0a63c9', '#7fe0ff', '#06304f']
    paints.forEach((color, i) => {
      const a = hash(seed + i) * TAU + t * (0.18 + hash(seed + i * 3) * 0.25) * (i % 2 ? 1 : -1)
      const far = r * (0.25 + 0.6 * hash(seed + i * 7))
      glow(g, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.8, r * (0.35 + 0.4 * hash(seed + i * 11)), color, 0.92)
    })
    const shade = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.2, x, y, r)
    shade.addColorStop(0, 'rgba(255,255,255,0.12)')
    shade.addColorStop(0.72, 'rgba(0,0,0,0)')
    shade.addColorStop(1, 'rgba(0,10,30,0.38)')
    g.fillStyle = shade
    g.fillRect(x - r, y - r, r * 2, r * 2)
    g.restore()
  })
}

/** Esfera lisa y mate, con su luz a un lado. */
function ball(p: Space, x: number, y: number, r: number, color: string, from = -0.45, alpha = 1): void {
  return unit(() => {
    const { g } = p
    if (r <= 1) return
    g.save()
    g.globalAlpha *= alpha
    circle(g, x, y, r, '#0c1a20')
    const lit = g.createRadialGradient(x + r * from, y - r * 0.2, 0, x + r * from * 0.4, y, r * 1.35)
    lit.addColorStop(0, color)
    lit.addColorStop(0.55, rgba(color, 0.62))
    lit.addColorStop(1, rgba(color, 0.06))
    circle(g, x, y, r, lit, 'rgba(255,255,255,0.28)', 1.2)
    g.restore()
  })
}

// ---------- 1 · el planeta y el punto ----------

DRAW['ag-planet'] = piece((p) => {
  const { g, t, b } = p
  const r = 165 * (0.92 + 0.08 * expoOut(phase(t, 0, 1)))
  const y = -3
  const close = expoInOut(phase(t, 0.7, 1.5))
  const rings: [number, number][] = [[0, -1], [0, 1], [-1, 0], [1, 0]]
  const R = 330
  const far = mixed(900, R + 112, close)
  g.save()
  // Los círculos que llegan tapan el planeta donde lo pisan.
  for (const [dx, dy] of rings) {
    g.beginPath()
    g.rect(p.left, p.top, p.W, p.H)
    g.arc(dx * far, y + dy * far, R, 0, TAU)
    g.clip('evenodd')
  }
  marble(p, 0, y, r, b.accent, b.panel, 3)
  // La sombra que lo va descubriendo.
  const lit = expoInOut(phase(t, 0, 0.9))
  const edge = mixed(-0.15, 2.4, lit)
  if (lit < 1) {
    g.beginPath()
    g.arc(0, y, r - 1, 0, TAU)
    g.clip()
    const cover = g.createRadialGradient(-r * edge * 0.7, y + r * edge * 0.35, r * 0.55, -r * edge * 0.7, y + r * edge * 0.35, r * 1.1)
    cover.addColorStop(0, 'rgba(0,0,0,0.99)')
    cover.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = cover
    g.fillRect(-r, y - r, r * 2, r * 2)
  }
  g.restore()
  if (t > 0.5) for (const [dx, dy] of rings) circle(g, dx * far, y + dy * far, R, undefined, rgba(b.ink, 0.17 * phase(t, 0.5, 0.4)), 4)
})

DRAW['ag-target'] = piece((p) => {
  const { g, t, b } = p
  const open = expoOut(phase(t, 0, 0.7))
  const y = -3
  const inner = mixed(250, 138, open)
  const face = g.createRadialGradient(-40, y - 40, 0, 0, y, inner)
  face.addColorStop(0, rgba('#1d4a44', 0.55))
  face.addColorStop(1, rgba('#0b2430', 0.75))
  circle(g, 0, y, inner, face)
  g.setLineDash([3, 9])
  circle(g, 0, y, inner, undefined, rgba(b.ink, 0.4), 3)
  const outer = mixed(330, 330 + 220 * phase(t, 0.7, 1.7), 1)
  g.globalAlpha = phase(t, 0.4, 0.4) * (1 - 0.6 * phase(t, 1.4, 1))
  circle(g, 0, y, mixed(220, outer, expoOut(phase(t, 0.4, 0.8))), undefined, rgba(b.ink, 0.3), 5)
  g.globalAlpha = 1
  g.setLineDash([])
  circle(g, 0, y, mixed(165, 52, expoOut(phase(t, 0, 0.55))), '#fdfdfd')
  // Los satélites que asoman desde fuera.
  const come = expoOut(phase(t, 0.8, 1.1))
  const orbit: [number, number, number, string, string][] = [[300, -620, 130, b.accent, '#e8e3b0'], [-385, 70, 78, b.accent, b.panel], [60, 640, 140, b.panel, '#4f8a3a']]
  orbit.forEach(([x, oy, size, main, other], i) => {
    const away = mixed(1.55, 1, come)
    marble(p, x * away + Math.sin(t + i) * 8, y + oy * away + Math.cos(t * 0.8 + i) * 8, size, main, other, 20 + i)
  })
})

DRAW['ag-portal'] = piece((p) => {
  const { g, t, b } = p
  const wide = expoOut(phase(t, 0.05, 0.5))
  const frame = expoOut(phase(t, 0.3, 0.5))
  const fw = mixed(100, 300, frame)
  const fh = mixed(100, 220, frame)
  g.globalAlpha = frame
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(g, [[(x * fw) / 2, (y * fh) / 2], [x * (p.W / 2), y * 330]], rgba(b.ink, 0.28), 1.6)
  const back = g.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2)
  back.addColorStop(0, b.accent)
  back.addColorStop(1, '#16301f')
  box(g, -fw / 2, -fh / 2, fw, fh, 4, back)
  g.globalAlpha = 1
  const w = mixed(104, 243, wide)
  const h = mixed(104, 168, wide)
  box(g, -w / 2, -h / 2, w, h, mixed(52, 84, wide), '#fdfdfd')
})

// ---------- 2 · el código y los nodos ----------

const WORDS = /(import|from|async|function|const|new|await|return|export|let|if|else)\b|('[^']*'|"[^"]*")|(\/\/.*$)|(\w+(?=\())/g

DRAW['ag-code'] = piece((p) => {
  const { g, t, b } = p
  const lines = b.second.split('\n')
  const open = expoOut(phase(t, 0, 0.45))
  const band = 456 * open
  const back = g.createLinearGradient(-p.W / 2, -band / 2, p.W / 2, band / 2)
  back.addColorStop(0, '#3a6f68')
  back.addColorStop(0.5, b.accent)
  back.addColorStop(1, '#1f3d2c')
  box(g, p.left, -band / 2, p.W, band, 0, back)
  line(g, [[p.left, -band / 2], [p.left + p.W, -band / 2]], 'rgba(255,255,255,0.25)')
  line(g, [[p.left, band / 2], [p.left + p.W, band / 2]], 'rgba(255,255,255,0.25)')
  if (open < 0.4) return
  const tall = Math.max(345, lines.length * 25 + 50)
  const pop = overshoot(phase(t, 0.15, 0.45))
  g.save()
  g.scale(mixed(0.92, 1, pop), mixed(0.92, 1, pop))
  g.globalAlpha = phase(t, 0.15, 0.2)
  soft(p, 30, 'rgba(0,0,0,0.25)')
  box(g, -332, -tall / 2, 664, tall, 14, b.panel, '#d9c58a', 1.5)
  flat(g)
  g.globalAlpha *= 1
  box(g, 290, -tall / 2 + 20, 14, 16, 3, undefined, rgba(b.ink, 0.4))
  box(g, 296, -tall / 2 + 26, 14, 16, 3, b.panel, rgba(b.ink, 0.4))
  // Se escribe de arriba abajo, repartido en casi toda su duración.
  let left = Math.max(0, t - 0.35) * 190
  const mono = '"Cascadia Mono", Consolas, monospace'
  g.font = `500 17px ${mono}`
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  const size = Math.min(17, ...lines.map((l) => (560 / Math.max(1, g.measureText(l).width)) * 17))
  g.font = `500 ${size}px ${mono}`
  lines.forEach((text, i) => {
    const y = -tall / 2 + 38 + i * 25
    g.fillStyle = rgba(b.ink, 0.3)
    g.fillText(String(i + 1).padStart(2, '0'), -310, y)
    const shown = text.slice(0, Math.max(0, Math.floor(left)))
    left -= text.length + 3
    let x = -262
    let from = 0
    const part = (value: string, color: string) => {
      g.fillStyle = color
      g.fillText(value, x, y)
      x += g.measureText(value).width
    }
    for (const m of shown.matchAll(WORDS)) {
      part(shown.slice(from, m.index), b.ink)
      part(m[0], m[1] ? b.accent : m[2] ? '#3f6b57' : m[3] ? '#9aa0a6' : '#1f7fa8')
      from = m.index + m[0].length
    }
    part(shown.slice(from), b.ink)
    if (left <= 0 && left > -(text.length + 3) && Math.floor(t * 4) % 2 === 0) box(g, x + 2, y - size * 0.6, 8, size * 1.2, 1, b.accent)
  })
  g.restore()
})

DRAW['ag-nodes'] = piece((p) => {
  const { g, t, b } = p
  const come = expoOut(phase(t, 0, 0.7))
  g.rotate(-0.35 * expoInOut(phase(t, 1.8, 1.2)))
  const far = mixed(480, 232, come)
  const half = mixed(130, 28, expoOut(phase(t, 0, 0.9)))
  const halo = Math.max(1, 150 * overshoot(phase(t, 0.35, 0.7)))
  const veil = g.createRadialGradient(0, -halo, 0, 0, 0, halo * 1.6)
  veil.addColorStop(0, rgba('#02070a', 0.9))
  veil.addColorStop(1, rgba(b.accent, 0.3))
  circle(g, 0, 0, halo, veil, rgba(b.ink, 0.12))
  for (const side of [-1, 1])
    for (const up of [-1, 1]) {
      line(g, [[side * far, up * 72], [side * half, up * half]], rgba(b.ink, 0.3 * come), 1.4)
      circle(g, side * mixed(half, far, 0.42), up * mixed(half, 72, 0.42), 2.2, rgba(b.ink, 0.8 * come))
    }
  const square = g.createLinearGradient(-half, -half, half, half)
  square.addColorStop(0, b.accent)
  square.addColorStop(1, '#173a32')
  box(g, -half, -half, half * 2, half * 2, 3, square, rgba(b.ink, 0.3))
  ball(p, -far, 0, 76, b.panel, 0.3)
  ball(p, far, 0, 76, b.accent, -0.5)
})

DRAW['ag-link'] = piece((p) => {
  const { g, t, b } = p
  const turn = mixed(1.05, -1.25, expoInOut(phase(t, 0.2, 1.7)))
  const zoom = mixed(1, 3.4, expoInOut(phase(t, 1.1, 1)))
  g.scale(zoom, zoom)
  g.rotate(turn)
  const far = mixed(300, 175, expoOut(phase(t, 0, 0.5)))
  line(g, [[-far, 0], [far, 0]], rgba(b.ink, 0.5), 2 / zoom)
  ball(p, -far, 0, 125, b.accent, -0.55)
  ball(p, far, 0, 105, b.panel, 0.35)
})

// ---------- 3 · la marca ----------

/** El tamaño con el que caben las barras y el nombre, y dónde empiezan. */
export function wordmarkBox(p: Space, text: string, width: number): { bold: string; light: string; gap: number; size: number; left: number } {
  const [bold, light = ''] = pair(text)
  const gap = light ? 0.22 : 0
  const need = (size: number) => size * 0.62 + measure(p, bold, size, 800) + measure(p, light, size, 300) + size * gap
  const size = Math.min(66, (66 * width) / Math.max(1, need(66)))
  return { bold, light, gap, size, left: -need(size) / 2 }
}

/** Las dos barras y el nombre, entrando letra a letra desde una rendija. */
export function wordmark(p: Space, text: string, color: string, y: number, from: number, width: number): void {
  const { g, t } = p
  const { bold, light, gap, size, left } = wordmarkBox(p, text, width)
  let x = left
  const mark = expoOut(phase(t, from, 0.35))
  const h = size * 0.72 * mark
  g.fillStyle = color
  if (!ownLogo(g, p.b.title.graphic, x + size * 0.2, y, size * 0.9 * mark, 1)) {
    g.fillRect(x, y - h / 2, size * 0.14, h)
    g.fillRect(x + size * 0.26, y - h / 2, size * 0.14, h)
  }
  x += size * 0.55
  let n = 0
  const spell = (value: string, weight: number) => {
    for (const letter of value) {
      const w = measure(p, letter, size, weight)
      const k = expoOut(phase(t, from + 0.18 + n * 0.035, 0.45))
      n++
      if (k > 0) {
        g.save()
        g.beginPath()
        g.rect(x - 2, y - size * 0.62, w + 4, size * 1.24)
        g.clip()
        g.globalAlpha *= clamp(k * 1.4)
        write(p, letter, x, y + (1 - k) * size * (n % 2 ? 1 : -1), size, color, weight, 'left')
        g.restore()
      }
      x += w
    }
  }
  spell(bold, 800)
  x += size * gap
  spell(light, 300)
}

DRAW['ag-wordmark'] = piece((p) => {
  const { g, t, b } = p
  // Al final se va de lado creciendo, como si la cámara pasara a través.
  const leave = expoInOut(phase(t, 2.7, 0.7))
  const zoom = mixed(1, 5, leave)
  g.scale(zoom, zoom)
  g.translate(-260 * leave, 0)
  g.globalAlpha = 1 - phase(t, 3.2, 0.25)
  wordmark(p, b.title.text, b.ink, 0, 0, 620)
})

DRAW['ag-closing'] = piece((p) => {
  const { g, t, b } = p
  const [tagline = '', button = ''] = rows(b.second)
  const shrink = expoInOut(phase(t, 0.5, 0.75))
  if (shrink < 1) {
    // Las barras acaban justo donde quedan las del logo.
    const mark = wordmarkBox(p, b.title.text, 640)
    const w = mixed(140, mark.size * 0.14, shrink)
    const h = mixed(675, mark.size * 0.72, shrink)
    const gap = mixed(232, mark.size * 0.12, shrink)
    const middle = mixed(0, mark.left + mark.size * 0.2, shrink)
    const grow = expoOut(phase(t, 0, 0.45))
    for (const side of [-1, 1]) {
      const x = middle + side * (gap / 2 + w / 2) - w / 2 - side * (1 - grow) * 200
      const fill = g.createLinearGradient(x, -h / 2, x + w, h / 2)
      fill.addColorStop(0, side < 0 ? '#3b6a62' : '#43684a')
      fill.addColorStop(1, '#17301f')
      g.fillStyle = fill
      g.fillRect(x, -h / 2, w, h)
      g.globalAlpha = phase(t, 0.8, 0.4)
      g.fillStyle = b.ink
      g.fillRect(x, -h / 2, w, h)
      g.globalAlpha = 1
    }
    return
  }
  const lift = -30 * expoOut(phase(t, 1.8, 0.6))
  wordmark(p, b.title.text, b.ink, lift, 1.15, 640)
  const typed = tagline.slice(0, Math.floor(Math.max(0, t - 1.9) * 55))
  const size = fit(p, tagline, 29, 620, 500)
  write(p, typed, -measure(p, tagline, size, 500) / 2, lift + 62, size, b.ink, 500, 'left')
  if (!button || t < 2.4) return
  const dot = overshoot(phase(t, 2.4, 0.35))
  const open = expoInOut(phase(t, 2.9, 0.45))
  const w = mixed(34, Math.max(220, measure(p, button, 25, 600) + 80), open) * dot
  const h = mixed(34, 62, open) * dot
  box(g, -w / 2, 160 - h / 2, w, h, h / 2, b.accent)
  g.globalAlpha = phase(t, 3.2, 0.3)
  write(p, button, 0, 161, 25, b.panel, 600)
})

// ---------- 4 · escribir, pasos, flujo ----------

DRAW['ag-prompt'] = piece((p) => {
  const { g, t, b } = p
  const text = b.title.text.replace(/\n/g, ' ')
  const count = Math.floor(clamp(t / 2.7) * text.length + (t > 0 ? 1 : 0))
  const shown = text.slice(0, count)
  const small = expoInOut(phase(t, 1.15, 0.45))
  const target = fit(p, text, 31, 520, 500)
  const size = mixed(84, target, small)
  const wide = measure(p, shown, size, 500)
  // Grande: la cámara sigue al cursor. En la caja: pegado a la izquierda.
  const x = mixed(Math.min(-wide / 2, 150 - wide), -300, small)
  if (small > 0) {
    const w = mixed(900, 668, small)
    g.globalAlpha = small
    soft(p, 26)
    box(g, -w / 2, -42, w, 84, 42, b.panel)
    flat(g)
    const send = overshoot(phase(t, 1.4, 0.35))
    circle(g, 290, 0, 28 * send, '#050505')
    if (send > 0.5) icon(p.b, 'arrow-up', 290, 0, 28, '#ffffff', 2.4)
    g.globalAlpha = 1
  }
  // Lo recién escrito sale en color y se va oscureciendo.
  const fresh = measure(p, shown.slice(0, Math.max(0, count - 6)), size, 500)
  const paint = g.createLinearGradient(x + fresh, 0, x + wide + 1, 0)
  paint.addColorStop(0, b.ink)
  paint.addColorStop(0.5, b.accent)
  paint.addColorStop(1, '#6fc4d6')
  font(p.b, size, 500)
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillStyle = count < text.length ? paint : b.ink
  g.fillText(shown, x, 0)
  if (count < text.length || Math.floor(t * 3) % 2 === 0) box(g, x + wide + size * 0.08, -size * 0.55, Math.max(2, size * 0.07), size * 1.1, 2, b.accent)
})

const TAGS = ['#2b8fd6', '#e0782a', '#d6455f', '#8a4fd6', '#2f9c6a']

DRAW['ag-steps'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).map((row) => {
    const deep = row.startsWith('>')
    const [tag, text = ''] = pair(deep ? row.slice(1) : row)
    return { deep, tag: text ? tag : '', text: text || tag }
  })
  const labels = [...new Set(list.map((l) => l.tag).filter(Boolean))]
  const step = 46
  const h = 330
  g.globalAlpha = phase(t, 0, 0.25)
  g.translate(0, 60 * (1 - expoOut(phase(t, 0, 0.5))))
  soft(p, 30)
  box(g, -330, -h / 2, 660, h, 12, b.panel)
  flat(g)
  g.beginPath()
  g.rect(-330, -h / 2 + 8, 660, h - 16)
  g.clip()
  const over = Math.max(0, list.length * step - h + 50)
  const scroll = over * expoInOut(phase(t, 1.2, Math.max(0.6, list.length * 0.25)))
  let number = 0
  list.forEach((row, i) => {
    if (!row.deep) number++
    const appear = expoOut(phase(t, 0.2 + i * 0.22, 0.4))
    if (appear <= 0) return
    const y = -h / 2 + 40 + i * step - scroll + (1 - appear) * 18
    g.globalAlpha = appear
    let x = row.deep ? -230 : -285
    if (!row.deep) write(p, `${number}.`, x - 22, y, 20, b.ink, 500, 'left')
    x += 18
    if (row.tag) {
      const color = TAGS[labels.indexOf(row.tag) % TAGS.length]
      const w = measure(p, row.tag, 18, 600) + 34
      box(g, x, y - 16, w, 32, 8, rgba(color, 0.16))
      circle(g, x + 14, y, 4.5, undefined, color, 2)
      write(p, row.tag, x + 25, y + 1, 18, color, 600, 'left')
      x += w + 12
    }
    write(p, row.text, x, y + 1, fit(p, row.text, 19, 312 - x, 500), b.ink, 500, 'left')
  })
})

DRAW['ag-flow'] = piece((p) => {
  const { g, t, b } = p
  const lines = rows(b.second)
  const branches = lines.slice(0, 3)
  const question = lines[3] ?? ''
  // Empieza muy cerca del primer nodo y se aleja.
  const out = expoInOut(phase(t, 0.7, 0.9))
  const zoom = mixed(2.4, 1, out)
  g.translate(0, mixed(190 * 2.4, 0, out) - 170 * expoInOut(phase(t, 3, 1)))
  g.scale(zoom, zoom)
  const node = (x: number, y: number, label: string, name: string, at: number, size = 23) => {
    const k = overshoot(phase(t, at, 0.4))
    if (k <= 0) return
    const w = measure(p, label, size, 500) + 76
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    soft(p, 22)
    box(g, -w / 2, -31, w, 62, 14, b.panel)
    flat(g)
    icon(p.b, name, -w / 2 + 30, 0, 22, b.ink, 1.8)
    write(p, label, -w / 2 + 52, 1, size, b.ink, 500, 'left')
    // Al llegar la cubre un velo de color que enseguida se va.
    g.globalAlpha = 0.4 * (1 - phase(t, at + 0.15, 0.4))
    box(g, -w / 2, -31, w, 62, 14, b.accent)
    g.restore()
  }
  const grow = expoOut(phase(t, 1, 0.8))
  const xs = [-232, 0, 232]
  const wire = rgba(b.ink, 0.16)
  xs.forEach((x, i) => {
    if (i >= branches.length) return
    g.beginPath()
    g.moveTo(0, -160)
    for (let n = 1; n <= 30; n++) {
      const [cx, cy] = curve([0, -160], [0, -80], [x, -125], [x, -50], (n / 30) * grow)
      g.lineTo(cx, cy)
    }
    g.strokeStyle = wire
    g.lineWidth = 1.5
    g.stroke()
  })
  if (question) {
    const down = expoOut(phase(t, 1.9, 0.9))
    line(g, [[0, 20], [0, 20 + 480 * down]], wire)
  }
  node(0, -190, b.title.text, 'flag', 0)
  branches.forEach((name, i) => node(xs[i], -20, name, 'circle-user-round', 1.1 + i * 0.12, 21))
  if (question) node(0, 100, question, 'message-circle', 2.1, 18)
})

DRAW['ag-actions'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 4).map(pair)
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1)
  line(g, [[0, p.top], [0, p.top + p.H]], rgba(b.accent, 0.16))
  const at = Math.min(list.length - 1, Math.floor(t / every))
  const move = expoInOut(phase(t - at * every, 0, 0.45))
  list.forEach(([name, label = ''], i) => {
    if (i > at) return
    const k = overshoot(phase(t, i * every, 0.4))
    const back = at - i
    const y = back === 0 ? mixed(i ? 140 : 40, 0, i ? move : 1) : -170 * (back - 1 + move)
    const full = Math.max(300, measure(p, label, 40, 500) + 150)
    // El que ya pasó se encoge hasta ser un círculo.
    const done = back === 0 ? 0 : back === 1 ? move : 1
    const w = mixed(full, 118, done) * k
    const h = mixed(116, 118, done) * k
    g.save()
    box(g, -w / 2, y - h / 2, w, h, mixed(30, 59, done), b.accent)
    g.beginPath()
    g.roundRect(-w / 2, y - h / 2, w, h, mixed(30, 59, done))
    g.clip()
    g.globalAlpha = phase(t, i * every + 0.1, 0.3) * (1 - 0.55 * done)
    icon(p.b, name, -full / 2 + 62, y, 44, b.ink, 1.7)
    write(p, label, -full / 2 + 104, y + 2, fit(p, label, 40, 560, 500), b.ink, 500, 'left')
    g.restore()
  })
})

// ---------- 5 · respuesta, canales, teléfono ----------

DRAW['ag-stream'] = piece((p) => {
  const { g, t, b } = p
  const words = b.title.text.split(/\s+/).filter(Boolean)
  const count = counted(b, words.length, () => clamp(t / 4) * words.length)
  const lines = wrap(p, words.join(' '), 28, 420)
  const seen = Math.max(1, wrap(p, words.slice(0, Math.max(1, Math.ceil(count))).join(' '), 28, 420).length)
  const h = 42 + seen * 36
  const w = 484 * mixed(0.85, 1, overshoot(phase(t, 0, 0.45)))
  g.globalAlpha = phase(t, 0, 0.25)
  glass(p.b, -w / 2, -h / 2, w, h, 26, '#ffffff', 1, 'esmerilado')
  let n = 0
  lines.slice(0, seen).forEach((text, row) => {
    let x = -214
    const y = -h / 2 + 39 + row * 36
    for (const word of text.split(' ')) {
      // La palabra que viene se ve apagada.
      const lit = clamp(count - n + 1)
      g.globalAlpha = n < count + 1 ? 0.28 + 0.72 * lit : 0
      write(p, word, x, y, 28, b.ink, 500, 'left')
      x += measure(p, `${word} `, 28, 500)
      n++
    }
  })
})

DRAW['ag-channels'] = piece((p) => {
  const { g, t, b } = p
  const names = rows(b.second).slice(0, 6)
  const step = Math.min(135, 640 / Math.max(1, names.length))
  const grow = expoOut(phase(t, 0.1, 0.8))
  const y = 45
  const start: [number, number] = [0, -150]
  line(g, [[0, p.top], [0, mixed(p.top, start[1], expoOut(phase(t, 0, 0.35)))]], rgba(b.ink, 0.14))
  names.forEach((name, i) => {
    const x = (i - (names.length - 1) / 2) * step
    const fade = 1 - phase(t, 2.2, 0.5)
    g.beginPath()
    g.moveTo(...start)
    for (let n = 1; n <= 30; n++) {
      const [cx, cy] = curve(start, [0, -55], [x, -100], [x, -5], (n / 30) * grow)
      g.lineTo(cx, cy)
    }
    g.strokeStyle = rgba(b.ink, 0.15 * fade)
    g.lineWidth = 1.5
    g.stroke()
    const k = overshoot(phase(t, 0.45 + i * 0.07, 0.45))
    if (k <= 0) return
    // Primero círculos blancos; después se voltean a cuadros negros, uno a uno.
    const flip = phase(t, 1.2 + Math.abs(i - (names.length - 1) / 2) * 0.18, 0.4)
    const dark = flip > 0.5
    const squeeze = Math.abs(Math.cos(flip * Math.PI))
    const size = Math.min(84, step - 22)
    g.save()
    g.translate(x, y)
    g.scale(k * Math.max(0.05, squeeze), k)
    soft(p, 22)
    box(g, -size / 2, -size / 2, size, size, dark ? size * 0.24 : size / 2, dark ? b.accent : b.panel)
    flat(g)
    icon(p.b, name, 0, 0, size * 0.44, dark ? b.panel : b.ink, 1.8)
    g.restore()
  })
})

DRAW['ag-pill'] = piece((p) => {
  const { g, t, b } = p
  const text = b.title.text.replace(/\n/g, ' ')
  const size = fit(p, text, 29, 560, 500)
  const full = measure(p, text, size, 500) + 96
  const open = expoOut(phase(t, 0.1, 0.55))
  const w = mixed(92, full, open)
  const k = overshoot(phase(t, 0, 0.35))
  g.scale(k, k)
  soft(p, 30)
  box(g, -w / 2, -46, w, 92, 46, b.panel, rgba(b.ink, 0.08))
  flat(g)
  g.beginPath()
  g.roundRect(-w / 2, -46, w, 92, 46)
  g.clip()
  g.globalAlpha = phase(t, 0.3, 0.4)
  write(p, text, 0, 2, size, b.ink)
})

DRAW['ag-phone'] = piece((p) => {
  const { g, t, b } = p
  const k = mixed(0.8, 1, overshoot(phase(t, 0, 0.55)))
  g.globalAlpha = phase(t, 0, 0.25)
  g.scale(k, k)
  glass(p.b, -240, -332, 480, 664, 46, '#ffffff', 1, 'cristal')
  const white = 'rgba(255,255,255,0.85)'
  icon(p.b, 'chevron-left', -200, -280, 30, white, 2)
  icon(p.b, 'phone', 198, -280, 28, white, 1.8)
  circle(g, -190, 280, 24, undefined, white, 1.8)
  icon(p.b, 'plus', -190, 280, 24, white, 1.8)
  box(g, -150, 257, 360, 46, 23, undefined, white, 1.8)
  icon(p.b, 'send', 180, 280, 22, white, 1.8)
  const lines = wrap(p, b.title.text, 30, 360)
  const h = 44 + lines.length * 38
  const pop = overshoot(phase(t, 0.6, 0.45))
  if (pop <= 0) return
  g.translate(0, -35)
  g.scale(pop, pop)
  g.globalAlpha = phase(t, 0.6, 0.2)
  soft(p, 20)
  box(g, -208, -h / 2, 416, h, 24, rgba(b.panel, 0.92))
  flat(g)
  lines.forEach((text, i) => write(p, text, -182, -h / 2 + 41 + i * 38, 30, b.ink, 500, 'left'))
})

// ---------- 6 · pruebas y reglas ----------

DRAW['ag-abtest'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 2).map(pair)
  const grow = expoOut(phase(t, 0, 0.9))
  const wire = rgba(b.ink, 0.2)
  // La cámara se va con las esferas.
  g.translate(-90 * expoInOut(phase(t, 2.2, 1.2)), 0)
  ;[-1, 1].forEach((side, i) => {
    const [name = '', score = '0'] = list[i] ?? []
    const at = (v: number): [number, number] => {
      if (v < 0.25) return [mixed(-700, -200, v / 0.25), 0]
      if (v < 0.65) return curve([-200, 0], [-70, 0], [-70, side * 150], [60, side * 150], (v - 0.25) / 0.4)
      return [mixed(60, 700, (v - 0.65) / 0.35), side * 150]
    }
    line(g, Array.from({ length: 80 }, (_, n) => at((n / 79) * grow)), wire)
    g.globalAlpha = phase(t, 0.8, 0.4)
    write(p, name, -285, side * 150 - 16, 18, b.ink, 500, 'left')
    line(g, [[-160, side * 150], [10, side * 150]], rgba(b.ink, 0.07))
    g.globalAlpha = 1
    const v = mixed(0.2, 0.72 + i * 0.05, expoInOut(phase(t, 0.15 + i * 0.1, 1.5))) + 0.05 * phase(t, 2, 1.5)
    const [x, y] = at(v)
    const k = overshoot(phase(t, 0.2, 0.4))
    marble(p, x, y, 40 * k, i ? '#1a6fd0' : '#4d6b1f', i ? '#37c5e8' : '#d9c52e', 30 + i * 9)
    g.globalAlpha = phase(t, 1.2, 0.3) * (1 - phase(t, 2.6, 0.5))
    write(p, `CSAT ${Math.round(Number(score) * expoOut(phase(t, 1.2, 1)))}%`, x, y + 66, 18, b.ink, 500)
    g.globalAlpha = 1
  })
})

DRAW['ag-path'] = piece((p) => {
  const { g, t, b } = p
  // La línea viene de la izquierda, dobla hacia arriba y la esfera la recorre; la cámara la sigue.
  const at = (v: number): [number, number] => {
    if (v < 0.35) return [mixed(-900, -120, v / 0.35), 150]
    if (v < 0.65) return curve([-120, 150], [110, 150], [175, 60], [175, -140], (v - 0.35) / 0.3)
    return [175, mixed(-140, -1500, (v - 0.65) / 0.35)]
  }
  const v = mixed(0.2, 0.9, expoInOut(phase(t, 0, 2.2)))
  const [x, y] = at(v)
  const follow = expoInOut(phase(t, 0.5, 1.4))
  g.translate(-x * follow, -y * follow * 0.85)
  line(g, Array.from({ length: 120 }, (_, n) => at(n / 119)), rgba('#101113', 0.2))
  marble(p, x, y, 44, b.accent, b.panel, 41)
})

function toggle(p: Space, x: number, y: number, on: number, ink: string): void {
  box(p.g, x, y - 15, 54, 30, 15, rgba(ink, mixed(0.25, 1, on)))
  circle(p.g, x + mixed(15, 39, on), y, 11, '#ffffff')
}

DRAW['ag-toggles'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).map(pair)
  const n = list.length
  if (!n) return
  const every = Math.max(0.5, b.title.graphic?.interval ?? 1)
  const turn = Math.floor(t / every)
  const move = expoInOut(phase(t - turn * every, every - 0.4, 0.4))
  const spread = expoOut(phase(t, every * 0.6, 0.5))
  // De atrás adelante: la del centro es la que manda.
  const cards = list.map(([name, text = ''], i) => {
    const place = (((i - turn - move) % n) + n) % n
    const slot = place > n - 1 ? mixed(-1, 0, place - (n - 1)) : place
    const y = slot <= 1 ? slot * 40 * spread : mixed(40, -40, slot - 1) * spread
    return { name, text, i, y, front: 1 - Math.min(1, Math.abs(y) / 40) }
  })
  for (const card of cards.sort((a, c) => a.front - c.front)) {
    const k = mixed(0.92, 1, card.front) * overshoot(phase(t, 0, 0.4))
    if (card.front < 0.5 && spread <= 0) continue
    g.save()
    g.translate(0, card.y)
    g.scale(k, k)
    soft(p, 30, 'rgba(30,40,45,0.16)')
    box(g, -310, -43, 620, 86, 14, b.panel)
    flat(g)
    toggle(p, -282, -4, card.front > 0.6 ? phase(t - turn * every, 0.1, 0.35) || (turn > 0 ? 1 : 0) : 0.9, b.ink)
    write(p, card.name, -208, -13, 22, b.ink, 700, 'left')
    write(p, card.text, -208, 17, fit(p, card.text, 20, 490), rgba(b.ink, 0.6), 500, 'left')
    g.restore()
  }
})

function stars(g: G, x: number, y: number, r: number, color: string): void {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2
    const cx = x + Math.cos(a) * r
    const cy = y + Math.sin(a) * r
    g.beginPath()
    for (let n = 0; n < 10; n++) {
      const turn = (n / 10) * TAU - Math.PI / 2
      const far = n % 2 ? 2.4 : 5.6
      g.lineTo(cx + Math.cos(turn) * far, cy + Math.sin(turn) * far)
    }
    g.fillStyle = color
    g.fill()
  }
}

DRAW['ag-badges'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 8).map(pair)
  const high = list.length > 4 ? 300 : 160
  g.globalAlpha = phase(t, 0, 0.25)
  const k = mixed(0.94, 1, expoOut(phase(t, 0, 0.5)))
  g.scale(k, k)
  soft(p, 30)
  box(g, -325, -high / 2, 650, high, 18, b.panel)
  flat(g)
  list.forEach(([name, label = ''], i) => {
    const x = -232 + (i % 4) * 155
    const y = (list.length > 4 ? -62 : 0) + Math.floor(i / 4) * 140
    const appear = expoOut(phase(t, 0.2 + i * 0.1, 0.4))
    g.globalAlpha = appear
    const lit = rgba(b.ink, mixed(0.35, 0.9, phase(t, 0.8 + i * 0.06, 0.4)))
    // El sello se dibuja: primero su aro.
    g.beginPath()
    g.arc(x, y - 14, 38, -Math.PI / 2, -Math.PI / 2 + TAU * expoOut(phase(t, 0.25 + i * 0.1, 0.8)))
    g.strokeStyle = rgba(b.ink, 0.22)
    g.lineWidth = 1.5
    g.stroke()
    if (name === 'stars') stars(g, x, y - 14, 28, lit)
    else icon(p.b, name, x, y - 14, 44, lit, 1.2)
    write(p, label, x, y + 46, fit(p, label, 15, 145), b.ink)
  })
})

// ---------- 7 · candado, globo ----------

DRAW['ag-lock'] = piece((p) => {
  const { g, t, b } = p
  const grow = expoOut(phase(t, 0.35, 0.9))
  const R = 270 * mixed(0.6, 1, grow)
  circle(g, 0, 0, R, undefined, rgba(b.ink, 0.12 * grow))
  // Pistas de circuito que salen del centro, y su pulso.
  const fade = grow * (1 - phase(t, 1.5, 0.7))
  for (let i = 0; i < 28 && fade > 0; i++) {
    const a = (i / 28) * TAU
    const bend = (i % 2 ? 1 : -1) * 0.12
    const point = (far: number, off: number): [number, number] => [Math.cos(a + off) * far, Math.sin(a + off) * far]
    const path: [number, number][] = [point(112, 0), point(155, 0), point(180, bend), point(225, bend), point(245, 0), point(mixed(250, R, grow), 0)]
    line(g, path, rgba(b.ink, 0.17 * fade))
    const along = (t * 1.3 + hash(i)) % 1
    const [x, y] = point(mixed(112, R, along), along > 0.4 && along < 0.75 ? bend : 0)
    circle(g, x, y, 2.4, rgba(b.ink, 0.45 * fade * (1 - along)))
  }
  const white = expoOut(phase(t, 0, 0.4))
  const r = 108 * overshoot(phase(t, 0.15, 0.5))
  g.globalAlpha = 1 - phase(t, 0.15, 0.2)
  circle(g, 0, 0, 160 * white, b.panel)
  g.globalAlpha = 1
  circle(g, 0, 0, r, b.accent)
  if (r < 20) return
  g.save()
  g.scale(r / 108, r / 108)
  g.fillStyle = b.panel
  g.beginPath()
  g.arc(-34, 14, 34, 0, TAU)
  g.arc(0, -12, 44, 0, TAU)
  g.arc(36, 14, 32, 0, TAU)
  g.rect(-36, 12, 74, 36)
  g.fill()
  g.strokeStyle = b.accent
  g.lineWidth = 7
  g.beginPath()
  g.arc(0, 4, 13, Math.PI, 0)
  g.lineTo(13, 16)
  g.moveTo(-13, 4)
  g.lineTo(-13, 16)
  g.stroke()
  box(g, -22, 12, 44, 32, 6, b.accent)
  circle(g, 0, 27, 4.5, b.panel)
  g.restore()
})

DRAW['ag-globe'] = piece((p) => {
  const { g, t, b } = p
  const grow = overshoot(phase(t, 0, 0.7))
  const R = Math.max(0, 135 * grow)
  const wire = (alpha: number) => rgba(b.accent, alpha)
  circle(g, 0, 0, R, undefined, wire(0.35))
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI + t * 0.35
    g.beginPath()
    g.ellipse(0, 0, Math.abs(Math.cos(a)) * R, R, 0, 0, TAU)
    g.strokeStyle = wire(0.4)
    g.lineWidth = 1.4
    g.stroke()
  }
  for (let i = 1; i < 8; i++) {
    const y = -R + (i / 8) * R * 2
    const w = Math.sqrt(Math.max(0, R * R - y * y))
    g.beginPath()
    g.ellipse(0, y, w, w * 0.1, 0, 0, Math.PI)
    g.strokeStyle = wire(0.45)
    g.stroke()
  }
  // El candado, en el centro.
  g.strokeStyle = b.panel
  g.lineWidth = 6
  g.beginPath()
  g.arc(0, -8, 10, Math.PI, 0)
  g.lineTo(10, 2)
  g.moveTo(-10, -8)
  g.lineTo(-10, 2)
  g.stroke()
  box(g, -18, -1, 36, 28, 5, b.panel)
  const rings: [number, number, number][] = [[190, 6, 0.55], [345, 5, -0.22]]
  rings.forEach(([r, dots, speed], k) => {
    const open = expoOut(phase(t, 0.2 + k * 0.2, 0.8))
    circle(g, 0, 0, r * open, undefined, wire(0.18))
    for (let i = 0; i < dots; i++) {
      const a = (i / dots) * TAU + t * speed + k
      const pop = overshoot(phase(t, 0.6 + i * 0.08 + k * 0.2, 0.4))
      circle(g, Math.cos(a) * r * open, Math.sin(a) * r * open, (k ? 3 : 8.5) * pop, b.panel)
    }
  })
})

// ---------- 8 · círculos ----------

/** Las dos tangentes que unen dos círculos. */
function tangents(g: G, a: [number, number], ra: number, z: [number, number], rz: number, color: string): void {
  const dx = z[0] - a[0]
  const dy = z[1] - a[1]
  const far = Math.hypot(dx, dy)
  if (far <= Math.abs(ra - rz)) return
  const base = Math.atan2(dy, dx)
  const open = Math.acos((ra - rz) / far)
  for (const side of [-1, 1]) {
    const angle = base + side * open
    line(g, [[a[0] + Math.cos(angle) * ra, a[1] + Math.sin(angle) * ra], [z[0] + Math.cos(angle) * rz, z[1] + Math.sin(angle) * rz]], color, 1.4)
  }
}

DRAW['ag-belt'] = piece((p) => {
  const { g, t, b } = p
  const turn = t * 1.6 - 0.2
  const join = expoInOut(phase(t, 1.5, 0.85))
  const far = mixed(105, 44, join) * expoOut(phase(t, 0, 0.5))
  const angle = mixed(turn, TAU, expoInOut(phase(t, 1.2, 0.9)))
  const a: [number, number] = [-Math.cos(angle) * far, -Math.sin(angle) * far]
  const z: [number, number] = [Math.cos(angle) * far, Math.sin(angle) * far]
  const ra = mixed(48, 55, join)
  const rz = mixed(96, 52, expoInOut(phase(t, 0.8, 1.2)))
  tangents(g, a, ra, z, rz, rgba(b.ink, 0.25))
  const fill = phase(t, 1.2, 0.8)
  for (const [at, r, color] of [[a, ra, b.panel], [z, rz, b.accent]] as const) {
    g.save()
    g.globalAlpha = fill * 0.5
    g.beginPath()
    g.arc(at[0], at[1], r, 0, TAU)
    g.clip()
    glow(g, at[0], at[1] + r * 0.5, r * 1.3, color, 0.9)
    g.restore()
    circle(g, at[0], at[1], r, undefined, rgba(b.ink, 0.75), 1.3)
  }
})

DRAW['ag-strategy'] = piece((p) => {
  const { g, t, b } = p
  const open = expoOut(phase(t, 0, 0.6))
  const r = 96 * mixed(0.4, 1, open)
  const far = mixed(60, 285, open) + 90 * expoIn(phase(t, 1.5, 0.5))
  tangents(g, [-far, 0], r, [far, 0], r, rgba(b.ink, 0.2))
  for (const x of [-140, 0, 140]) for (const y of [-r, r]) circle(g, x + ((t * 40) % 140), y, 2.4, rgba(b.ink, 0.5 * open))
  for (const [side, color] of [[-1, b.accent], [1, b.panel]] as const) {
    const x = side * far
    g.save()
    g.beginPath()
    g.arc(x, 0, r, 0, TAU)
    g.clip()
    glow(g, x + side * r * 0.45, r * 0.25, r * 1.5, color, 0.95)
    g.restore()
    circle(g, x, 0, r, undefined, rgba(b.ink, 0.18))
  }
  g.globalAlpha = phase(t, 0.3, 0.35) * (1 - phase(t, 1.6, 0.35))
  write(p, b.title.text, 0, 0, fit(p, b.title.text, 28, 360), b.ink)
})

DRAW['ag-lens'] = piece((p) => {
  const { g, t, b } = p
  const R = 245
  const meet = expoInOut(phase(t, 0.15, 1))
  g.rotate(-0.62 * expoInOut(phase(t, 0.5, 1.4)))
  const far = mixed(430, mixed(150, 18, expoInOut(phase(t, 1.35, 0.65))), meet)
  // Lo que comparten se llena de color.
  g.save()
  g.beginPath()
  g.arc(-far, 0, R, 0, TAU)
  g.clip()
  g.beginPath()
  g.arc(far, 0, R, 0, TAU)
  g.clip()
  marble(p, 0, 0, R * 1.15, b.accent, b.panel, 55)
  g.restore()
  for (const side of [-1, 1]) {
    circle(g, side * far, 0, R, undefined, rgba(b.ink, 0.55), 1.4)
  }
})

DRAW['ag-field'] = piece((p) => {
  const { g, t, b } = p
  const grow = expoOut(phase(t, 0, 0.8))
  const leave = expoIn(phase(t, 2.5, 0.5))
  g.globalAlpha = 1 - leave
  const orbits: [number, number, number][] = [[-95, 65, 190], [95, 65, 190], [-110, 135, 100], [110, 135, 100], [-170, 170, 75], [170, 170, 75]]
  orbits.forEach(([x, rx, ry], i) => {
    const w = rx * grow
    const h = ry * grow * mixed(1, 1 - 0.1 * Math.sin(t * 1.6 + i), 1)
    g.setLineDash(i > 1 && i < 4 ? [] : [3, 6])
    g.beginPath()
    g.ellipse(x * grow, 0, w, h, 0, 0, TAU)
    g.strokeStyle = rgba(b.ink, i > 1 ? 0.24 : 0.14)
    g.lineWidth = 1.3
    g.stroke()
    g.setLineDash([])
    for (let n = 0; n < 4; n++) {
      const a = (n / 4) * TAU + t * (i % 2 ? 0.5 : -0.5) + i
      circle(g, x * grow + Math.cos(a) * w, Math.sin(a) * h, 2.6, rgba(b.ink, 0.65))
    }
  })
  marble(p, 0, 0, 118 * overshoot(phase(t, 0, 0.6)) * (1 - 0.6 * leave), b.accent, b.panel, 60 + Math.floor(t / 100))
})
