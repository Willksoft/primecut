/**
 * El video del escritorio para independientes (piezas «dk-» de model/kit-reels.ts): palabras de
 * píxeles, cajas sobre cuadrícula, órbitas, conectores y cierre naranja. Marca genérica.
 */
import { box, circle, line, type Space } from './agents'
import { wide as stage } from './architect'
import { ownLogo } from './brand'
import { clamp, DRAW, hash } from './elements'
import { alVolverGrafica } from './grafica.ts'
import { face, ground, H, MONOF, SANS, say, W, wide } from './reelkit'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

const ORANGE = '#fa5a00'
const INK = '#141116'
const PAPER = '#f6f4f8'
const CREAM = '#f6ede7'
const PEACH = '#f5c7ae'

const accent = (p: Space) => p.b.title.graphic?.colors?.[0] ?? ORANGE

/** Texto hecho de cuadros, como una pantalla de pocos puntos. */
const small = new Map<string, OffscreenCanvas>()
alVolverGrafica(() => small.clear())
function blocky(p: Space, text: string, x: number, y: number, size: number, color: string, cells = 9): void {
  const { g } = p
  const w = wide(p, text, size, 700)
  const unit = size / cells
  const cw = Math.max(1, Math.ceil(w / unit))
  const ch = Math.ceil((size * 1.3) / unit)
  const key = `${text}|${cw}|${color}`
  let canvas = small.get(key)
  if (!canvas) {
    canvas = new OffscreenCanvas(cw, ch)
    const c = canvas.getContext('2d')!
    c.font = `700 ${cells}px ${SANS}`
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(text, 0, ch / 2, cw)
    // Sin medias tintas: cada cuadro, encendido o apagado.
    const data = c.getImageData(0, 0, cw, ch)
    for (let i = 3; i < data.data.length; i += 4) data.data[i] = data.data[i] > 110 ? 255 : 0
    c.putImageData(data, 0, 0)
    small.set(key, canvas)
  }
  g.save()
  g.imageSmoothingEnabled = false
  g.drawImage(canvas, x - w / 2, y - (ch * unit) / 2, cw * unit, ch * unit)
  g.restore()
}

function grid(p: Space, x: number, y: number, w: number, h: number, step: number, color: string): void {
  for (let u = x; u <= x + w + 0.5; u += step) line(p.g, [[u, y], [u, y + h]], color, 1)
  for (let v = y; v <= y + h + 0.5; v += step) line(p.g, [[x, v], [x + w, v]], color, 1)
}

/** Las dos frases diminutas de arriba y abajo. */
function sides(p: Space, left: string, right: string, slide: number): void {
  say(p, left, mixed(-470, -320, slide), -190, 14, '#a9a6ad', 400, MONOF)
  say(p, right, mixed(330, 490, slide), 192, 14, '#a9a6ad', 400, MONOF)
}

function cube(p: Space, x: number, y: number, s: number, color: string, width = 2.4): void {
  const { g } = p
  if (ownLogo(g, p.b.title.graphic, x, y, s * 2.1, 1.3)) return
  const pt = (a: number): [number, number] => [x + Math.cos(a) * s, y + Math.sin(a) * s]
  const hex = [-90, -30, 30, 90, 150, 210].map((d) => pt((d * Math.PI) / 180))
  line(g, [...hex, hex[0]], color, width)
  line(g, [hex[5], [x, y], hex[1]], color, width)
  line(g, [[x, y], hex[3]], color, width)
}

function bracket(p: Space, x: number, y: number, s: number, color: string): void {
  if (ownLogo(p.g, p.b.title.graphic, x, y, s * 1.1, 1.1)) return
  box(p.g, x - s * 0.45, y - s / 2, s * 0.25, s, 1, color)
  box(p.g, x - s * 0.08, y - s / 2, s * 0.52, s * 0.25, 1, color)
  box(p.g, x - s * 0.08, y + s * 0.25, s * 0.52, s * 0.25, 1, color)
}

// ---------- 1. Lleva tu ... ----------
DRAW['dk-run'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const [first = '', second = ''] = b.title.text.split(' ')
  const [left = '', right = ''] = rows(b.second)
  if (t > 0.2) sides(p, left, right, expoInOut(phase(t, 0.8, 1.2)) * (1 - expoInOut(phase(t, 2, 0.25))))
  const size = mixed(84, 52, expoInOut(phase(t, 0.82, 0.35)))
  const gap = size * 0.32
  const w1 = wide(p, first, size, 500)
  const w2 = wide(p, second, size, 500)
  const shapes = expoOut(phase(t, 1.05, 0.5))
  const total = w1 + gap + w2 + shapes * 190
  const x1 = -total / 2 + w1 / 2
  const x2 = -total / 2 + w1 + gap + w2 / 2
  // Cada palabra llega hecha de cuadros naranjas y se afina.
  if (t < 0.22) blocky(p, first, mixed(-130, -90, t / 0.22), mixed(60, 12, expoOut(t / 0.22)), 76, accent(p), 11)
  else say(p, first, x1, -4, size, '#ffffff', 500)
  if (t >= 0.18 && t < 0.42) blocky(p, second, 90, mixed(-110, -14, expoOut(phase(t, 0.18, 0.24))), 76, accent(p), 11)
  else if (t >= 0.42) say(p, second, x2, -4, size, '#ffffff', 500)
  if (shapes > 0) {
    // Raya, cuarto de círculo y barra: las piezas del icono.
    const x = x2 + w2 / 2 + 40
    const near = expoInOut(phase(t, 1.85, 0.35))
    box(g, x, -8, 40, 13, 1, '#ffffff')
    g.save()
    g.translate(x + mixed(84, 62, near), mixed(-34, 5, expoOut(phase(t, 1.4, 0.45))) + 8)
    g.beginPath()
    g.arc(0, 0, 25, Math.PI, Math.PI * 1.5)
    g.lineWidth = 13
    g.strokeStyle = '#ffffff'
    g.stroke()
    g.restore()
    box(g, x + mixed(215, 90, shapes) - near * 4, -10, 13, 40, 1, '#ffffff')
  }
})

DRAW['dk-icon'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const [left = '', right = ''] = rows(b.second)
  const out = expoInOut(phase(t, 1.12, 0.3))
  sides(p, left, right, 0.5 * (1 - out) + expoOut(phase(t, 0.1, 0.8)) * 0.5 * (1 - out))
  const w = wide(p, b.title.text, 50, 500)
  const open = expoOut(phase(t, 0.15, 0.45)) * (1 - out)
  const total = 40 + 24 + w
  const x = mixed(0, -total / 2 + 20, open)
  if (t < 1.4) {
    const born = t < 0.15
    bracket(p, x, 8, 42, born ? '#ffffff' : accent(p))
    if (open > 0.05) {
      g.save()
      g.beginPath()
      g.rect(x + 28, -50, (w + 20) * open, 110)
      g.clip()
      say(p, b.title.text, -total / 2 + 64 + (1 - open) * 40, 8, 50, '#ffffff', 500, SANS, 'left')
      g.restore()
    }
    return
  }
  const burst = phase(t, 1.9, 0.3)
  if (burst > 0) {
    // El cubo se enciende y suelta cuadros hacia los cuatro lados.
    const side = 112 + burst * 40
    box(g, -side / 2, 8 - side / 2, side, side, 2, PAPER)
    const far = 60 + expoOut(burst) * 130
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) box(g, dx * far - 20, 8 + dy * far - 20, 40, 40, 2, PAPER)
    cube(p, 0, 8, 29, INK)
    return
  }
  cube(p, 0, 8, 29 * overshoot(phase(t, 1.4, 0.25)), accent(p))
})

// ---------- 3. Tus clientes, tus facturas ----------
function frame(p: Space, w: number, h: number, step: number): void {
  const { g } = p
  const line1 = 'rgba(40,30,70,0.16)'
  grid(p, -w / 2, -h / 2 - step * 2, w, step * 2, step, line1)
  grid(p, -w / 2, h / 2, w, step * 2, step, line1)
  grid(p, -w / 2 - step * 3, -h / 2, step * 3, h, h / 3, line1)
  grid(p, w / 2, -h / 2, step * 3, h, h / 3, line1)
  box(g, -w / 2, -h / 2, w, h, 0, '#f9f7fb')
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    line(g, [[(x * w) / 2 - 6, (y * h) / 2], [(x * w) / 2 + 6, (y * h) / 2]], '#6a647a', 1.4)
    line(g, [[(x * w) / 2, (y * h) / 2 - 6], [(x * w) / 2, (y * h) / 2 + 6]], '#6a647a', 1.4)
  }
}

DRAW['dk-boxes'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#efecf2')
  const [first = '', second = ''] = rows(b.second)
  const grow = expoOut(phase(t, 0, 0.4))
  const w = mixed(560, 900, grow) - t * 14
  const h = mixed(330, 376, grow) - t * 20
  frame(p, w, h, 112)
  const fade = 1 - phase(t, 1.55, 0.25) * 0.5
  g.globalAlpha = fade
  // Cada concepto a un lado del cubo, sin tocarlo.
  const far = 62 + (w - 546) * 0.03
  say(p, first, -far, 0, 55, INK, 500, SANS, 'right')
  say(p, second, far, 0, 55, INK, 500, SANS, 'left')
  cube(p, 0, 2, 30, INK)
  g.globalAlpha = 1
  // Entra desde negro por las esquinas.
  const dark = 1 - phase(t, 0, 0.3)
  if (dark > 0) {
    g.fillStyle = '#000000'
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(x < 0 ? -W / 2 : W / 2 - 280 * dark, y < 0 ? -H / 2 : H / 2 - 250 * dark, 280 * dark, 250 * dark)
  }
})

// ---------- 4. Todo en una pestaña ----------
const SPOTS: [number, number, number][] = [
  // [ángulo en grados, radio, cuándo]
  [-112, 288, 0.65], [-52, 262, 0.75], [8, 300, 0.85], [58, 268, 0.5], [108, 306, 0.55], [152, 278, 0.7], [198, 292, 0.72],
]

function glyph(p: Space, i: number, x: number, y: number): void {
  const { g } = p
  circle(g, x, y, 17, INK)
  const c = '#ffffff'
  if (i % 3 === 0) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, x + a * 4 - 3, y + b * 4 - 3, 6, 6, 1, undefined, c, 1.4)
  else if (i % 3 === 1) {
    box(g, x - 6, y - 8, 12, 16, 2, undefined, c, 1.5)
    line(g, [[x - 3, y - 3], [x + 3, y - 3]], c, 1.3)
    line(g, [[x - 3, y + 2], [x + 3, y + 2]], c, 1.3)
  } else {
    circle(g, x, y, 8, undefined, c, 1.5)
    line(g, [[x, y - 4], [x, y], [x + 4, y]], c, 1.4)
  }
}

DRAW['dk-orbit'] = stage((p) => {
  const { g, t, b } = p
  ground(p, PAPER)
  const pan = expoInOut(phase(t, 1.3, 0.8))
  g.save()
  g.translate(-pan * 70, 0)
  for (let i = 1; i <= 6; i++) {
    const k = expoOut(phase(t, 0.08 + i * 0.03, 0.5))
    if (k > 0) circle(g, 0, 8, 110 * i * (0.6 + 0.4 * k) * (i > 4 ? 1 : 0.98), undefined, `rgba(40,30,60,${0.15 * k})`, 1.3)
  }
  say(p, b.title.text, 0, 6, 52, INK, 500)
  const names = rows(b.second)
  SPOTS.forEach(([deg, r, from], i) => {
    const k = overshoot(phase(t, from - 0.12, 0.3))
    if (k <= 0 || !names[i]) return
    const a = ((deg + t * 5) * Math.PI) / 180
    const x = Math.cos(a) * r * 1.18
    const y = 8 + Math.sin(a) * r * 0.98
    const w = wide(p, names[i], 19, 500) + 62
    // Entra naranja y se queda blanca.
    const hot = 1 - phase(t, from + 0.12, 0.3)
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    box(g, -w / 2, -24, w, 48, 24, hot > 0.5 ? PEACH : '#fbfafc', 'rgba(40,30,60,0.07)', 1)
    glyph(p, i, -w / 2 + 25, 0)
    say(p, names[i], -w / 2 + 48, 1, 19, INK, 500, SANS, 'left')
    g.restore()
  })
  g.restore()
  // La cortina de cuadros que entra por la derecha.
  const wipe = phase(t, 1.25, 0.85)
  if (wipe > 0) {
    const cell = 52
    const front = W / 2 + 200 - expoIn(wipe) * (W + 700)
    for (let i = 0; i < 30; i++)
      for (let j = 0; j < 12; j++) {
        const x = -W / 2 + i * cell
        const y = -312 + j * cell
        const k = clamp((x - front) / 420)
        if (k <= 0) continue
        const side = cell * Math.min(1.04, k * 1.35)
        box(g, x + (cell - side) / 2, y + (cell - side) / 2, side, side, 0, '#000000')
      }
  }
})

// ---------- 5. Todo en un solo escritorio ----------
DRAW['dk-desk'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const words = b.title.text.split(' ')
  const size = 232
  const gap = 74
  const widths = words.map((w) => wide(p, w, size, 400))
  const lefts = widths.map((_, i) => widths.slice(0, i).reduce((a, v) => a + v + gap, 0))
  // Una palabra cada tercio de segundo; la cámara avanza para que quepa la que llega.
  const when = words.map((_, i) => 0.05 + i * (1.55 / Math.max(1, words.length)))
  let cam = -440
  words.forEach((_, i) => {
    const need = Math.max(-440, lefts[i] + widths[i] - 520)
    cam = mixed(cam, Math.max(cam, need), expoInOut(phase(t, when[i], 0.4)))
  })
  words.forEach((word, i) => {
    const at = when[i]
    if (t < at) return
    const x = lefts[i] - cam
    if (t < at + 0.22) {
      const k = expoOut(phase(t, at, 0.22))
      blocky(p, word, x + widths[i] / 2 + (1 - k) * 160, 14 - (1 - k) * 330, size * 0.9, accent(p), 7)
      g.globalAlpha = 0.28 * (1 - k)
      box(g, x + widths[i] * 0.2, -H / 2, widths[i] * 0.75, 190, 0, accent(p))
      g.globalAlpha = 1
    } else say(p, word, x, 14, size, '#ffffff', 400, SANS, 'left')
  })
  // Los cuadros claros que lo van cubriendo para pasar a la cuadrícula.
  const out = phase(t, 1.9, 0.45)
  if (out > 0) {
    const cell = 108
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 7; j++) if (hash(i * 13 + j * 29) < out * 1.15) box(g, -W / 2 + i * cell, -H / 2 + j * cell, cell + 1, cell + 1, 0, PAPER)
  }
})

// ---------- 6. Del primer correo a la última factura ----------
function corners(p: Space, x: number, y: number, w: number, h: number, color: string): void {
  line(p.g, [[x + w - 12, y + 6], [x + w - 6, y + 6], [x + w - 6, y + 12]], color, 1.8)
  line(p.g, [[x + 6, y + h - 12], [x + 6, y + h - 6], [x + 12, y + h - 6]], color, 1.8)
}

function rocket(p: Space, x: number, y: number, s: number): void {
  const { g } = p
  g.save()
  g.translate(x, y)
  g.scale(s / 40, s / 40)
  g.strokeStyle = INK
  g.lineWidth = 2.4
  g.lineJoin = 'round'
  g.stroke(new Path2D('M0 -19 C10 -10 10 4 6 12 L-6 12 C-10 4 -10 -10 0 -19 Z M-6 6 L-13 16 L-6 13 M6 6 L13 16 L6 13 M-3 16 L-3 20 M3 16 L3 20'))
  circle(g, 0, -4, 3.4, undefined, INK, 2)
  g.restore()
}

DRAW['dk-flow'] = stage((p) => {
  const { g, t, b } = p
  ground(p, PAPER)
  const [first = '', second = '', third = ''] = rows(b.second)
  const away = expoIn(phase(t, 3.25, 0.35))
  g.save()
  g.translate(-away * 900 - t * 8, 0)
  grid(p, -660, -325, 2400, 650, 118, 'rgba(40,30,60,0.07)')
  // La caja naranja de arriba y su conector.
  const w = wide(p, first, 44, 500) + 76
  const bx = 20
  const by = -70
  if (t > 0.2 && t < 1.05) {
    box(g, -200, -250, 108, 108, 0, 'rgba(250,90,0,0.42)')
    box(g, -92, -250, 108, 108, 0, accent(p))
  }
  const reach = expoOut(phase(t, 0.25, 0.8))
  g.save()
  g.beginPath()
  g.rect(-660, -330, 1300, 330 * reach + 4)
  g.clip()
  g.beginPath()
  g.moveTo(-180, -330)
  g.lineTo(-180, -220)
  g.quadraticCurveTo(-180, -196, -156, -196)
  g.lineTo(bx + w / 2 - 24, -196)
  g.quadraticCurveTo(bx + w / 2, -196, bx + w / 2, -172)
  g.lineTo(bx + w / 2, by)
  g.strokeStyle = INK
  g.lineWidth = 1.6
  g.stroke()
  g.restore()
  const born = expoOut(phase(t, 0.05, 0.35))
  g.globalAlpha = born
  box(g, bx, by, w, 108, 2, PEACH)
  corners(p, bx, by, w, 108, '#8a4a28')
  say(p, first, bx + w / 2, by + 56, 44, INK, 500)
  g.globalAlpha = 1
  // La segunda frase, palabra a palabra, con un cohete en medio.
  const words = `${second} ✦ ${third}`.split(' ')
  let x = -470
  const y = 178
  words.forEach((word, i) => {
    const k = expoOut(phase(t, 1.5 + i * 0.22, 0.3))
    const ww = word === '✦' ? 40 : wide(p, word, 44, 500)
    if (k > 0) {
      g.globalAlpha = k
      if (word === '✦') rocket(p, x + 20, y - 2, 40)
      else say(p, word, x, y, 44, INK, 500, SANS, 'left')
      g.globalAlpha = 1
    }
    x += ww + 14
  })
  if (t > 1) corners(p, -500, y - 54, Math.max(90, x + 490), 108, '#6a647a')
  g.restore()
  // Entra por cuadros desde negro.
  const dark = 1 - phase(t, 0, 0.45)
  if (dark > 0)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 7; j++) if (hash(i * 7 + j * 41) < dark * 0.75) box(g, -W / 2 + i * 108, -H / 2 + j * 108, 109, 109, 0, '#000000')
})

DRAW['dk-built'] = stage((p) => {
  const { g, t, b } = p
  ground(p, PAPER)
  grid(p, -660 - t * 10, -325, 1400, 650, 106, 'rgba(40,30,60,0.07)')
  const words = b.title.text.split(' ')
  const size = 42
  const space = wide(p, ' ', size, 500)
  const total = wide(p, b.title.text, size, 500)
  let x = -total / 2
  let shown = 0
  words.forEach((word, i) => {
    const k = expoOut(phase(t, 0.1 + i * 0.24, 0.3))
    const w = wide(p, word, size, 500)
    if (k > 0) {
      g.globalAlpha = k
      say(p, word, x, 0, size, INK, 500, SANS, 'left')
      g.globalAlpha = 1
      shown = x + w + total / 2
    }
    x += w + space
  })
  corners(p, -total / 2 - 24, -46, Math.max(80, shown + 48), 92, '#4a4458')
})

DRAW['dk-orange'] = stage((p) => {
  const { g, t, b } = p
  ground(p, accent(p))
  const [first = '', second = ''] = rows(b.second)
  const size = 100
  const up = expoInOut(phase(t, 0.7, 0.35))
  const left = -wide(p, second, size, 400) / 2
  const line1 = (text: string, y: number, from: number, step: number, alpha: number) => {
    let x = left
    text.split(' ').forEach((word, i) => {
      const k = expoOut(phase(t, from + i * step, 0.3))
      if (k > 0) {
        g.globalAlpha = k * alpha
        say(p, word, x, y + (1 - k) * 18, size, '#ffffff', 400, SANS, 'left')
        g.globalAlpha = 1
      }
      x += wide(p, `${word} `, size, 400)
    })
  }
  line1(first, mixed(0, -50, up), 0, 0.2, 1 - 0.62 * up)
  line1(second, 52, 0.8, 0.12, 1)
})

DRAW['dk-sign'] = stage((p) => {
  const { g, t, b } = p
  ground(p, CREAM)
  const k = expoOut(phase(t, 0, 0.8))
  g.globalAlpha = 0.25 + 0.75 * k
  face(p, 62, 600)
  g.letterSpacing = '-3px'
  // Con tu logo, el nombre queda debajo.
  const own = ownLogo(g, b.title.graphic, 0, b.title.text.trim() ? -62 : 0, 120 * (0.9 + 0.1 * k), 3)
  say(p, b.title.text, 0, own ? 54 : 8, 56 + 8 * k, INK, 600)
  g.letterSpacing = '0px'
})
