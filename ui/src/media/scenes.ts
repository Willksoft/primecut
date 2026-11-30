/**
 * Escenas de interfaz animadas (tarjetas, formulario, orbe, chat, calendario, reloj,
 * código…) y los iconos y emojis. Las escenas están pensadas en un cuadro de 720×1280
 * y se ajustan al de cada video. `t` son sus segundos.
 */
import type { Size } from '../model/compose'
import { iconPaths } from '../model/icons'
import type { Title } from '../model/title'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const FONT = '"DM Sans Variable", "DM Sans", "Segoe UI", sans-serif'
const MONO = '"Cascadia Mono", Consolas, monospace'
const TAU = Math.PI * 2
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const out = (v: number) => 1 - (1 - clamp(v)) ** 3
const smooth = (v: number) => clamp(v) * clamp(v) * (3 - 2 * clamp(v))
const back = (v: number) => {
  const p = clamp(v) - 1
  return 1 + 2.7 * p ** 3 + 1.7 * p ** 2
}
const lerp = (a: number, b: number, p: number) => a + (b - a) * p
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${clamp(alpha)})`
}
const linesOf = (value: string | undefined) => (value ?? '').split('\n').filter((l) => l.trim())

interface Look {
  accent: string
  panel: string
  ink: string
  /** Píxeles reales por unidad: las sombras no siguen la escala del lienzo. */
  s: number
}

function halo(g: G, look: Look, blur: number, color: string): void {
  g.shadowColor = color
  g.shadowBlur = blur * look.s
  g.shadowOffsetX = 0
  g.shadowOffsetY = 0
}
const noHalo = (g: G) => {
  g.shadowColor = 'transparent'
  g.shadowBlur = 0
}

function path(g: G, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath()
  g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
}

/** La caja de cristal oscuro con borde de luz, la pieza que más se repite. */
function pane(g: G, look: Look, x: number, y: number, w: number, h: number, r: number, lit = 0): void {
  const fill = g.createLinearGradient(x, y, x, y + h)
  fill.addColorStop(0, rgba(look.panel, 0.55))
  fill.addColorStop(1, rgba(look.panel, 0.95))
  path(g, x, y, w, h, r)
  g.fillStyle = fill
  if (lit) halo(g, look, 34 * lit, rgba(look.accent, 0.55 * lit))
  g.fill()
  noHalo(g)
  g.lineWidth = 1.5
  g.strokeStyle = rgba(look.accent, 0.22 + 0.55 * lit)
  g.stroke()
}

function write(g: G, text: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'left', family = FONT): number {
  g.font = `${weight} ${size}px ${family}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(text, x, y)
  return g.measureText(text).width
}

/** Escribe letra a letra: las `count` primeras, con la última a medio aparecer. */
function typed(g: G, text: string, x: number, y: number, size: number, color: string, count: number, weight = 500, align: CanvasTextAlign = 'left', family = FONT): number {
  if (count <= 0) return 0
  g.font = `${weight} ${size}px ${family}`
  const letters = Array.from(text)
  const full = g.measureText(text).width
  const left = align === 'center' ? x - full / 2 : x
  const whole = letters.slice(0, Math.floor(count)).join('')
  const wide = write(g, whole, left, y, size, color, weight, 'left', family)
  const next = letters[Math.floor(count)]
  if (next) {
    const before = g.globalAlpha
    g.globalAlpha = before * (count % 1)
    write(g, next, left + wide, y, size, color, weight, 'left', family)
    g.globalAlpha = before
  }
  return wide
}

/** Corta en líneas que quepan en `max`. */
function wrap(g: G, text: string, size: number, max: number, weight = 500): string[] {
  g.font = `${weight} ${size}px ${FONT}`
  const result: string[] = []
  for (const part of text.split('\n')) {
    let line = ''
    for (const word of part.split(' ')) {
      const longer = line ? `${line} ${word}` : word
      if (line && g.measureText(longer).width > max) {
        result.push(line)
        line = word
      } else line = longer
    }
    result.push(line)
  }
  return result
}

/** El orbe: un degradado en abanico que gira, con luz en el borde. */
function orb(g: G, look: Look, x: number, y: number, r: number, t: number, bright = 1): void {
  if (r <= 0.5) return
  g.save()
  g.translate(x, y)
  halo(g, look, r * 0.5, rgba('#cfe9ff', 0.45 * bright))
  g.beginPath()
  g.arc(0, 0, r, 0, TAU)
  g.fillStyle = '#0a4f86'
  g.fill()
  noHalo(g)
  const fan = g.createConicGradient(t * 0.9, 0, 0)
  const stops = [look.accent, '#1ea6b8', '#0b5c8c', '#052a5e', '#0f7fb0', look.accent, '#0a4a7a', '#041b45', '#1673a5', '#39d9d6', look.accent]
  stops.forEach((color, i) => fan.addColorStop(i / (stops.length - 1), color))
  g.fillStyle = fan
  g.beginPath()
  g.arc(0, 0, r * 0.985, 0, TAU)
  g.fill()
  const rim = g.createLinearGradient(-r, -r, r, r)
  rim.addColorStop(0, rgba('#ffffff', 0.9))
  rim.addColorStop(0.5, rgba('#ffffff', 0.05))
  rim.addColorStop(1, rgba('#bfe8ff', 0.6))
  g.strokeStyle = rim
  g.lineWidth = Math.max(1, r * 0.025)
  g.beginPath()
  g.arc(0, 0, r * 0.975, 0, TAU)
  g.stroke()
  g.restore()
}

/** El puntero grande de color, con su brillo. */
function pointer(g: G, look: Look, x: number, y: number, size: number): void {
  g.save()
  g.translate(x, y)
  g.scale(size / 60, size / 60)
  halo(g, look, 22, rgba(look.accent, 0.9))
  g.fillStyle = look.accent
  g.fill(new Path2D('M0 0 L58 30 L32 37 L22 62 Z'))
  noHalo(g)
  g.restore()
}

function iconAt(g: G, name: string, x: number, y: number, size: number, color: string, thick = 2): void {
  g.save()
  g.translate(x - size / 2, y - size / 2)
  g.scale(size / 24, size / 24)
  g.strokeStyle = color
  g.lineWidth = thick
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const d of iconPaths(name)) g.stroke(new Path2D(d))
  g.restore()
}

type Scene = (g: G, title: Title, look: Look, t: number) => void

/** Cuadrícula de opciones: una se agranda y el puntero la pulsa. */
const picker: Scene = (g, title, look, t) => {
  const others = linesOf(title.graphic!.second)
  const icons = ['shopping-cart', 'landmark', 'plane', 'user-round-cog', 'house', 'car', 'heart-pulse', 'graduation-cap', 'file-text']
  const zoom = smooth((t - 0.5) / 0.35)
  const leaving = clamp((t - 1.35) / 0.2)
  const cells: [number, number, number][] = [
    [64, 582, 0], [64, 746, 1], [64, 900, 2],
    [354, 582, 3], [354, 746, 4], [354, 900, 5],
    [640, 582, 6], [640, 746, 7], [640, 900, 8],
  ]
  g.globalAlpha = (1 - leaving)
  for (const [x, y, i] of cells) {
    if (i === 3) continue
    const appear = out((t - 0.05 - hash(i) * 0.25) / 0.3)
    const cx = 354 + (x - 354) * (1 + zoom * 1.1)
    const cy = 634 + (y - 634) * (1 + zoom * 0.7)
    const w = 258 * (1 + zoom * 0.7)
    const h = 132 * (1 + zoom * 0.4)
    g.save()
    g.globalAlpha *= appear * (0.55 - zoom * 0.3)
    pane(g, look, cx - w / 2, cy - h / 2, w, h, 26)
    iconAt(g, icons[i], cx, cy - h * 0.16, 30, rgba(look.ink, 0.6))
    write(g, others[i > 3 ? i - 1 : i] ?? '', cx, cy + h * 0.2, 22, rgba(look.ink, 0.65), 500, 'center')
    g.restore()
  }
  const appear = out((t - 0.12) / 0.25)
  const w = lerp(240, 488, zoom) * (1 + 0.04 * smooth((t - 0.85) / 0.6))
  const h = lerp(122, 244, zoom) * (1 + 0.04 * smooth((t - 0.85) / 0.6))
  const y = lerp(582, 634, zoom)
  g.globalAlpha = (1 - leaving) * appear
  pane(g, look, 354 - w / 2, y - h / 2, w, h, lerp(22, 44, zoom), 1)
  iconAt(g, 'user-round-cog', 354, y - h * 0.16, lerp(28, 46, zoom), look.ink, 1.8)
  g.globalAlpha *= zoom
  write(g, title.text, 354, y + h * 0.17, 40, look.ink, 500, 'center')
  g.globalAlpha = (1 - leaving) * out((t - 0.2) / 0.2)
  const go = out((t - 0.25) / 0.6)
  const press = t > 1.0 && t < 1.14 ? 0.84 : 1
  pointer(g, look, lerp(660, 392, go), lerp(960, 704, go), 66 * press)
}

/** Formulario que se rellena solo; la cámara se aleja. */
const form: Scene = (g, title, look, t) => {
  const [first = '', web = '', goal = ''] = linesOf(title.graphic!.second)
  const [labelA = 'Nombre', labelB = 'Web (opcional)', labelC = 'Objetivo', no = 'Atrás', yes = 'Crear agente'] = title.text.split('|')
  const camera = lerp(1.65, 1, smooth(t / 0.55)) * (1 + 0.025 * smooth((t - 0.6) / 0.8))
  g.translate(360, 600)
  g.scale(camera, camera)
  g.translate(-360 + lerp(70, 0, smooth(t / 0.55)), -600)
  g.globalAlpha = out(t / 0.18)
  const field = (label: string, value: string, y: number, h: number, from: number, lit: boolean) => {
    write(g, label, 76, y - 17, 14, rgba(look.ink, 0.6))
    pane(g, look, 68, y, 582, h, 14, lit ? 0.35 : 0)
    const count = (t - from) * 52
    const wide = typed(g, value, 96, y + (h > 60 ? 36 : h / 2), 14, look.ink, count, 700)
    if (count > 0 && count < value.length) {
      g.fillStyle = look.accent
      g.fillRect(98 + wide, y + (h > 60 ? 27 : h / 2 - 9), 2, 18)
    }
  }
  field(labelA, first, 410, 44, 0, t < 0.2)
  field(labelB, web, 506, 44, 0.05, t >= 0.2 && t < 0.45)
  field(labelC, goal, 620, 98, 0.12, t >= 0.45)
  pane(g, look, 68, 758, 76, 38, 10)
  write(g, no, 106, 778, 13, rgba(look.ink, 0.7), 700, 'center')
  const press = t > 1.15 ? out((t - 1.15) / 0.2) : 0
  pane(g, look, 544, 758, 106, 38, 10, 0.4 + 0.6 * press)
  write(g, yes, 597, 778, 13, look.ink, 700, 'center')
}

/** La conversación que se forma, saluda y se encoge hasta quedar en el orbe. */
const chatcard: Scene = (g, title, look, t) => {
  const [role = '', message = ''] = [linesOf(title.graphic!.second)[0], linesOf(title.graphic!.second).slice(1).join(' ')]
  const form = smooth(t / 0.5)
  const shrink = smooth((t - 1.3) / 0.75)
  const scale = lerp(1, 0.1, shrink ** 1.6)
  g.translate(360, lerp(651, 625, shrink))
  g.scale(scale, scale)
  g.translate(-360, -651)
  const w = lerp(250, 410, back(form))
  const h = lerp(200, 530, form)
  // Antes de juntarse hay trozos sueltos que llegan de fuera.
  if (form < 1)
    for (const [x, y, bw, bh] of [[360, 440, 56, 30], [160, 770, 20, 28], [556, 768, 24, 32]] as const) {
      g.globalAlpha = 1 - form
      pane(g, look, lerp(x, 360, form) - bw / 2, lerp(y, 651, form) - bh / 2, bw, bh, 8, 0.4)
    }
  g.globalAlpha = out(t / 0.15) * (1 - smooth((shrink - 0.75) / 0.25))
  pane(g, look, 360 - w / 2, 651 - h / 2, w, h, 40, 0.75)
  const body = out((t - 0.3) / 0.25)
  g.globalAlpha *= body
  write(g, title.text, 258, 432, 15, rgba(look.ink, 0.55), 700)
  write(g, role, 258, 455, 14, rgba(look.ink, 0.4))
  const bubble = back((t - 0.4) / 0.35)
  g.save()
  g.translate(200, 526)
  g.scale(bubble, bubble)
  const rows = wrap(g, message, 21, 225)
  const gradient = g.createLinearGradient(0, 0, 256, 0)
  gradient.addColorStop(0, rgba(look.accent, 0.38))
  gradient.addColorStop(1, rgba(look.panel, 0.6))
  path(g, 0, 0, 256, 30 + rows.length * 26, 14)
  g.fillStyle = gradient
  halo(g, look, 24, rgba(look.accent, 0.35))
  g.fill()
  noHalo(g)
  rows.forEach((row, i) => typed(g, row, 20, 28 + i * 26, 21, look.ink, (t - 0.45) * 100 - i * 22))
  g.restore()
  g.globalAlpha = out((t - 0.25) / 0.2)
  orb(g, look, 210, 442, 30, t)
}

/** El orbe crece desde un punto y debajo se escribe la marca; al final se retira. */
const orbScene: Scene = (g, title, look, t) => {
  const grow = out(t / 0.75)
  const leave = smooth((t - 1.85) / 0.35)
  const r = lerp(14, 188, grow) * (1 + 0.02 * Math.sin(t * 3)) * (1 - 0.35 * leave)
  g.globalAlpha = 1 - leave * 0.85
  orb(g, look, 360, lerp(620, 612, grow), r, t + 1, 0.4 + 0.6 * grow)
  typed(g, title.text, 360, lerp(840, 872, grow), 46 * (1 - 0.2 * leave), look.ink, (t - 0.3) * 26, 800, 'center')
}

/** Una franja de luz de lado a lado con palabras que se relevan. */
const band: Scene = (g, title, look, t) => {
  const words = linesOf(title.text)
  const open = out(t / 0.22)
  const leave = smooth((t - 1.75) / 0.25)
  g.translate(-leave * 900, 0)
  const h = 142 * open
  const sweep = g.createLinearGradient(-200, 0, 920, 0)
  sweep.addColorStop(0, rgba('#0b7fb8', 0.55))
  sweep.addColorStop(0.5, '#46e2fb')
  sweep.addColorStop(1, rgba('#0b7fb8', 0.55))
  g.fillStyle = sweep
  halo(g, look, 70, rgba('#20c8ff', 0.85))
  g.beginPath()
  g.moveTo(-60, 640 - h * 0.56)
  g.quadraticCurveTo(360, 640 - h * 0.38, 780, 640 - h * 0.56)
  g.lineTo(780, 640 + h * 0.56)
  g.quadraticCurveTo(360, 640 + h * 0.38, -60, 640 + h * 0.56)
  g.closePath()
  g.fill()
  noHalo(g)
  const each = 1.75 / Math.max(1, words.length)
  words.forEach((word, i) => {
    const p = (t - i * each) / each
    if (p < 0 || (p >= 1 && i < words.length - 1)) return
    g.globalAlpha = out(p / 0.2) * (i < words.length - 1 ? 1 - smooth((p - 0.8) / 0.2) : 1) * open
    write(g, word, 360 + lerp(70, 0, out(p / 0.25)) - (i < words.length - 1 ? 70 * smooth((p - 0.75) / 0.25) : 0), 642, 66, '#ffffff', 500, 'center')
  })
}

/** Un reloj cuyas agujas giran y que acaba cerrándose en un aro pequeño. */
const clock: Scene = (g, _title, look, t) => {
  const arrive = out(t / 0.45)
  const close = smooth((t - 1.15) / 0.4)
  const scale = lerp(1, 0.09, close)
  g.translate(lerp(lerp(700, 450, arrive), 280, close), lerp(643, 618, close))
  g.scale(scale, scale)
  g.globalAlpha = arrive
  g.strokeStyle = rgba(look.accent, 0.12 + 0.6 * close)
  g.lineWidth = 3 + close * 26
  g.beginPath()
  g.arc(0, 0, 393, 0, TAU)
  g.stroke()
  g.strokeStyle = rgba('#2aa7d8', 0.55 * (1 - close))
  g.lineWidth = 4
  g.beginPath()
  g.arc(0, 0, 393, -1.9 + t * 0.8, -0.8 + t * 0.8)
  g.stroke()
  g.globalAlpha = arrive * (1 - close)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU - Math.PI / 2
    g.fillStyle = rgba('#8fd8d0', i < 12 ? 0.1 : 0.15 + ((i - 12) / 12) * 0.45)
    g.beginPath()
    g.arc(Math.cos(a) * 250, Math.sin(a) * 250, 4, 0, TAU)
    g.fill()
  }
  const face = g.createRadialGradient(90, -120, 10, 0, 0, 230)
  face.addColorStop(0, rgba('#173f66', 0.5))
  face.addColorStop(1, rgba('#02060c', 0.25))
  g.fillStyle = face
  g.beginPath()
  g.arc(0, 0, 222, 0, TAU)
  g.fill()
  const angle = -0.92 + out(t / 1.1) * TAU * 2
  const speed = 1 - out(t / 1.1)
  g.lineCap = 'round'
  for (let k = 8; k >= 0; k--) {
    const a = angle - k * 0.13 * Math.min(1, 0.45 + speed * 2)
    g.strokeStyle = rgba(look.accent, k ? 0.2 - k * 0.019 : 1)
    g.lineWidth = k ? 5 : 8
    if (!k) halo(g, look, 26, look.accent)
    g.beginPath()
    g.moveTo(-Math.cos(a) * 20, -Math.sin(a) * 20)
    g.lineTo(Math.cos(a) * 185, Math.sin(a) * 185)
    g.stroke()
    noHalo(g)
  }
}

/** Pregunta y respuesta que se escriben, con el orbe contestando. */
const chat: Scene = (g, title, look, t) => {
  const leave = smooth((t - 1.75) / 0.35)
  g.translate(-leave * 420, 0)
  g.globalAlpha = 1 - leave
  const ask = wrap(g, title.text, 22, 300)
  const answer = wrap(g, title.graphic!.second ?? '', 22, 360)
  const first = back((t - 0.1) / 0.35)
  if (first > 0) {
    g.save()
    g.translate(644, 466 + (1 - out((t - 0.1) / 0.5)) * 40)
    g.scale(first, first)
    pane(g, look, -404, 0, 404, 50 + ask.length * 32, 20)
    ask.forEach((row, i) => typed(g, row, -366, 42 + i * 32, 22, look.ink, (t - 0.2) * 75 - i * 26))
    g.restore()
  }
  const second = back((t - 0.55) / 0.35)
  const wait = smooth((t - 0.2) / 0.3)
  if (second > 0) {
    g.save()
    g.translate(96, 636 + (1 - out((t - 0.55) / 0.5)) * 40)
    g.scale(second, second)
    pane(g, look, 0, 0, 430, 50 + answer.length * 32, 20, 1)
    answer.forEach((row, i) => typed(g, row, 36, 42 + i * 32, 22, look.ink, (t - 0.55) * 100 - i * 30))
    g.restore()
  } else if (wait > 0) {
    g.strokeStyle = rgba(look.accent, 0.6 * wait)
    g.lineWidth = 4
    g.beginPath()
    g.arc(150, 650, 24 + 4 * Math.sin(t * 9), 0, TAU)
    g.stroke()
  }
  orb(g, look, 88, 612, 21 * out((t - 0.55) / 0.3), t * 2)
}

/** Una frase grande en degradado que entra de borrosa a nítida, letra a letra. */
const shine: Scene = (g, title, look, t) => {
  const size = 72
  g.font = `600 ${size}px ${FONT}`
  const letters = Array.from(title.text)
  const wide = g.measureText(title.text).width
  const fit = Math.min(1, 640 / wide)
  g.translate(360, 640)
  g.scale(fit * (1 + 0.03 * smooth(t / 2)), fit * (1 + 0.03 * smooth(t / 2)))
  const gradient = g.createLinearGradient(-wide / 2, 0, wide / 2, 0)
  const sweep = clamp(0.15 + t * 0.45)
  gradient.addColorStop(0, '#bfeef7')
  gradient.addColorStop(sweep, look.accent)
  gradient.addColorStop(1, '#a9e6ff')
  let x = -wide / 2
  const leaving = (g as OffscreenCanvasRenderingContext2D).globalAlpha
  letters.forEach((letter, i) => {
    const p = out((t - i * 0.022) / 0.28)
    g.globalAlpha = leaving * p
    g.filter = p < 0.98 ? `blur(${((1 - p) * 9 * look.s).toFixed(2)}px)` : 'none'
    g.fillStyle = gradient
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillText(letter, x + (1 - p) * 26, 0)
    x += g.measureText(letter).width
  })
  g.filter = 'none'
}

/** Qué parte de la respuesta lleva dicha en cada segundo, medida en el original. */
const SPOKEN: [number, number][] = [[1.3, 0], [2, 0.14], [2.3, 0.33], [3, 0.43], [3.65, 0.6], [4.65, 0.76], [5, 0.86], [5.65, 1]]
function spoken(t: number): number {
  const next = SPOKEN.findIndex(([at]) => at > t)
  if (next <= 0) return next ? 1 : 0
  const [a, from] = SPOKEN[next - 1]
  const [b, to] = SPOKEN[next]
  return lerp(from, to, (t - a) / (b - a))
}

/** El calendario: aparece la semana, el orbe contesta y la cámara se acerca. */
const calendar: Scene = (g, title, look, t) => {
  const data = linesOf(title.graphic!.second)
  const days = (data[0] ?? '').split('|')
  const events = data.slice(1, 4).map((e) => e.split('|'))
  const open = out(t / 0.6)
  const near = smooth((t - 3.3) / 1.4)
  const zoom = lerp(1, 1.42, near) * lerp(0.9, 1, open) * (1 + 0.02 * smooth(t / 3))
  g.translate(360, 640)
  g.scale(zoom, zoom)
  g.translate(-360 - near * 46, -640 - near * 14)
  const w = 620 * lerp(0.55, 1, open)
  const left = 360 - w / 2
  const board = g.createLinearGradient(left, 437, left + w, 842)
  board.addColorStop(0, rgba('#041019', 0.9))
  board.addColorStop(0.6, rgba('#10385c', 0.75))
  board.addColorStop(1, rgba('#06141f', 0.9))
  g.globalAlpha = open
  g.fillStyle = board
  g.fillRect(left, 437, w, 405)
  g.setLineDash([2, 5])
  g.strokeStyle = rgba(look.accent, 0.6)
  g.lineWidth = 2
  g.strokeRect(left, 437, w, 405)
  g.setLineDash([])
  g.fillStyle = look.accent
  halo(g, look, 18, look.accent)
  for (const x of [left, left + w]) for (const y of [437, 842]) g.fillRect(x - 3.5, y - 4, 7, 8)
  noHalo(g)
  g.save()
  g.beginPath()
  g.rect(left, 437, w, 405)
  g.clip()
  g.strokeStyle = rgba(look.ink, 0.12)
  g.lineWidth = 1.5
  for (const x of [188, 301, 438, 551]) {
    g.beginPath()
    g.moveTo(x, 573)
    g.lineTo(x, lerp(573, 842, out((t - 0.2) / 0.6)))
    g.stroke()
  }
  for (const y of [485, 573]) {
    g.beginPath()
    g.moveTo(78, y)
    g.lineTo(lerp(78, 657, out((t - 0.1) / 0.5)), y)
    g.stroke()
  }
  g.strokeStyle = rgba(look.ink, 0.75)
  g.beginPath()
  g.moveTo(302, 485)
  g.lineTo(437, 485)
  g.stroke()
  days.forEach((day, i) => {
    g.globalAlpha = out((t - 0.15 - i * 0.05) / 0.3)
    write(g, day, [133, 248, 369, 489, 602][i] ?? 133, 471, 11.5, look.ink, 600, 'center')
  })
  events.forEach(([name = '', when = ''], i) => {
    const p = out((t - 0.45 - i * 0.14) / 0.35)
    // Al contestar, las demás citas se apagan y queda la primera.
    const dim = i ? 1 - 0.8 * smooth((t - 1.1) / 0.5) : 1
    const y = [494, 577, 618][i] + (1 - p) * 24
    const h = i ? 33 : 75
    g.globalAlpha = p * dim
    const fill = g.createLinearGradient(308, y, 415, y)
    fill.addColorStop(0, rgba('#1fb7c4', i ? 0.45 : 0.6))
    fill.addColorStop(1, rgba('#1fb7c4', 0.12))
    path(g, 308, y, 108, h, 10)
    g.fillStyle = fill
    g.fill()
    if (!i) {
      const head = g.createLinearGradient(308, y, 416, y)
      head.addColorStop(0, look.accent)
      head.addColorStop(1, rgba('#1b4f9a', 0.2))
      path(g, 308, y, 108, 23, 8)
      g.fillStyle = head
      halo(g, look, 18, rgba(look.accent, 0.7))
      g.fill()
      noHalo(g)
      write(g, 'Event', 317, y + 12, 9, '#06343a', 700)
    }
    write(g, name, 317, y + (i ? 12 : 49), 9.5, look.ink, 600)
    write(g, when, 317, y + (i ? 22 : 59), 9.5, look.ink)
  })
  g.restore()
  g.globalAlpha = out((t - 1.0) / 0.25)
  orb(g, look, 168, 730, 27 * back((t - 1.0) / 0.35), t * 1.6)
  // La respuesta: dos líneas a la vista; las que siguen empujan a las primeras.
  const rows = wrap(g, title.text, 18.5, 305)
  let count = spoken(t) * Array.from(title.text).length
  let current = 0
  for (let i = 0; i < rows.length && count > rows[i].length; i++) {
    count -= rows[i].length
    current = i + 1
  }
  const last = Math.min(rows.length - 1, current)
  const firstShown = Math.max(0, last - 1)
  g.globalAlpha = 1
  for (let i = firstShown; i <= last; i++) {
    const letters = i < current ? rows[i].length : Math.max(0, count)
    typed(g, rows[i], 216, 718 + (i - firstShown) * 30, 18.5, look.ink, letters)
  }
}

/** Un mundo de líneas que se dibuja y se convierte en la tarjeta del agente. */
const wire: Scene = (g, title, look, t) => {
  const [language = '', hint = '', box = ''] = linesOf(title.graphic!.second)
  const solid = smooth((t - 1.6) / 0.3)
  const grow = out(t / 0.9)
  if (solid < 1) {
    g.save()
    g.globalAlpha = (1 - solid) * out(t / 0.2)
    const w = lerp(180, 294, grow)
    const h = lerp(220, 380, grow)
    const x = 360 - w / 2
    const y = 640 - h / 2
    g.strokeStyle = rgba('#2c8c9c', 0.14)
    g.lineWidth = 1
    for (let k = 1; k < 14; k++) {
      g.beginPath()
      g.moveTo(x + (w * k) / 14, y)
      g.lineTo(x + (w * k) / 14, y + h)
      g.moveTo(x, y + (h * k) / 14)
      g.lineTo(x + w, y + (h * k) / 14)
      g.stroke()
    }
    halo(g, look, 14, look.accent)
    g.strokeStyle = rgba(look.accent, 0.9)
    g.lineWidth = 1.6
    path(g, x, y, w, h, 22)
    g.setLineDash([out(t / 1.1) * 1500, 2000])
    g.stroke()
    g.setLineDash([])
    // El mundo: aro y meridianos girando.
    const r = lerp(34, 60, grow)
    const cy = y + h * 0.4
    g.lineWidth = 2.6
    g.beginPath()
    g.arc(360, cy, r, 0, TAU * out(t / 0.7))
    g.stroke()
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + t * 0.7
      g.beginPath()
      g.moveTo(360, cy)
      g.quadraticCurveTo(360 + Math.cos(a + 0.9) * r * 0.85, cy + Math.sin(a + 0.9) * r * 0.85, 360 + Math.cos(a) * r, cy + Math.sin(a) * r)
      g.stroke()
    }
    write(g, language, 360, y + 36, 12, look.accent, 600, 'center')
    const pill = out((t - 0.65) / 0.35)
    if (pill) {
      path(g, 360 - 40 * pill, cy + r + 30, 80 * pill, 22, 11)
      g.stroke()
    }
    const low = out((t - 0.95) / 0.35)
    if (low) {
      path(g, x + 22, y + h - 46, 170 * low, 28, 9)
      g.stroke()
      for (const dx of [212, 248]) {
        g.beginPath()
        g.arc(x + dx, y + h - 32, 13 * low, 0, TAU)
        g.stroke()
      }
    }
    noHalo(g)
    g.restore()
  }
  if (solid > 0) {
    g.globalAlpha = solid * (1 - smooth((t - 2.45) / 0.2))
    const line = out((t - 1.65) / 0.5)
    g.strokeStyle = rgba('#5fb7d8', 0.45)
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(360 - 360 * line, 640)
    g.lineTo(360 + 360 * line, 640)
    g.stroke()
    const fill = g.createLinearGradient(126, 382, 524, 898)
    fill.addColorStop(0, '#0a2630')
    fill.addColorStop(0.5, '#0d3f52')
    fill.addColorStop(1, '#0a2430')
    path(g, 126, 382, 398, 516, 30)
    g.fillStyle = fill
    g.fill()
    write(g, title.text, 325, 422, 17, look.ink, 700, 'center')
    orb(g, look, 324, 592, 94 * lerp(0.7, 1, back((t - 1.65) / 0.45)), t)
    pane(g, look, 249, 710, 150, 36, 18)
    write(g, hint, 324, 729, 13, look.ink, 700, 'center')
    pane(g, look, 154, 834, 228, 42, 10, 0.2)
    write(g, box, 172, 856, 15, look.ink, 600)
    for (const [x, name] of [[422, 'headphones'], [480, 'undo-2']] as const) {
      g.strokeStyle = rgba(look.ink, 0.35)
      g.beginPath()
      g.arc(x, 856, 23, 0, TAU)
      g.stroke()
      iconAt(g, name, x, 856, 22, look.ink)
    }
  }
}

/** Una lista de avisos que sube, con el que importa resaltado en el centro. */
const timeline: Scene = (g, title, look, t) => {
  const rows = linesOf(title.graphic!.second)
  const description = rows[0] ?? ''
  const entries = rows.slice(1).map((r) => r.split('|'))
  const enter = out(t / 0.3)
  const leave = smooth((t - 1.55) / 0.2)
  g.globalAlpha = enter * (1 - leave)
  const scroll = smooth((t - 0.9) / 0.65) * 284
  entries.forEach(([when = '', what = ''], i) => {
    const y = 386 + i * 142 - scroll + (1 - enter) * 120
    const fade = clamp((y - 250) / 130) * clamp((1010 - y) / 120)
    if (fade <= 0) return
    g.globalAlpha = enter * (1 - leave) * fade
    write(g, when, 116, y, 30, rgba(look.ink, 0.75))
    if (what.startsWith('*')) {
      g.font = `700 24px ${FONT}`
      const w = g.measureText(what.slice(1)).width + 40
      path(g, 116, y + 26, w, 46, 23)
      g.fillStyle = rgba('#1c8f92', 0.8)
      g.fill()
      write(g, what.slice(1), 136, y + 50, 24, look.ink, 700)
    } else write(g, what, 116, y + 40, 30, '#4bc3d6')
  })
  const zoom = lerp(0.85, 1, back(t / 0.4))
  const y = 640
  g.globalAlpha = enter * (1 - leave)
  g.translate(360, y)
  g.scale(zoom, zoom)
  path(g, -280, -97, 560, 194, 28)
  g.fillStyle = '#0a2c3c'
  g.fill()
  pane(g, look, -280, -97, 560, 194, 28, 1)
  orb(g, look, -220, -40, 20, t * 2)
  write(g, title.text, -184, -40, 36, look.ink, 700)
  wrap(g, description, 26, 480).slice(0, 2).forEach((row, i) => write(g, row, -244, 16 + i * 38, 26, '#38a8bd'))
}

/** Dos piezas que se separan y se unen con una línea. */
const pair: Scene = (g, title, look, t) => {
  const part = smooth((t - 0.45) / 0.8)
  const link = out((t - 1.45) / 0.35)
  const wider = smooth((t - 1.77) / 0.15)
  const scale = lerp(1.1, 0.92, smooth(t / 1.1))
  g.translate(360, 640)
  g.scale(scale, scale)
  g.translate(-360, -640)
  g.globalAlpha = out(t / 0.15) * (1 - wider)
  const gap = lerp(0, 122, part) + wider * 200
  const width = 232
  if (link > 0) {
    g.strokeStyle = rgba(look.accent, 0.5)
    g.lineWidth = 2
    for (const dy of [-40, 40]) {
      g.beginPath()
      g.moveTo(360 - gap / 2, 640 + dy)
      g.lineTo(360 - gap / 2 + gap * link, 640 + dy)
      g.stroke()
    }
  }
  const [a, b] = [title.text, title.graphic!.second ?? '']
  ;[a, b].forEach((label, i) => {
    const x = i ? 360 + gap / 2 - (1 - part) * 20 : 360 - gap / 2 - width + (1 - part) * 20
    const glow = i === 0 ? smooth((t - 0.9) / 0.4) : 0
    if (glow) {
      halo(g, look, 90 * glow, rgba('#1c9be0', 0.9))
      path(g, x, 594, width, 92, 18)
      g.fillStyle = rgba('#0c4a6a', glow)
      g.fill()
      noHalo(g)
    }
    pane(g, look, x, 594, width, 92, 18, 0.35)
    write(g, label, x + width / 2, 641, 32, look.ink, 700, 'center')
  })
}

const CODE = [
  'const ws = new WebSocket("wss://agent")', 'ws.onopen = () => console.log("ready")', 'ws.onmessage = (e) => play(e.data)',
  '# notes/TODO.md', '- [x] Init project  # pseudo YAML', 'for agent in agents:', '- [x] Health check', '- [ ] Reduce TTS latency < 120ms',
  'package main', 'import ("net/http"; "log")', 'func main() { http.HandleFunc("/", h) }', 'labels: { app: agent }',
  'image: registry.example/agent:1.4', 'def reply(text): return tts(text)', 'let total = rows.reduce(sum, 0)',
]

/** Una cinta de código inclinada que pasa a toda velocidad. */
const code: Scene = (g, _title, look, t) => {
  const open = out(t / 0.2)
  const near = smooth((t - 0.55) / 0.6)
  g.translate(360, 640)
  g.scale(1 + near * 0.55, 1 + near * 0.55)
  g.rotate(-0.035 - near * 0.03)
  const h = lerp(8, 96, out((t - 0.1) / 0.5))
  g.globalAlpha = open * (1 - smooth((t - 1.05) / 0.15))
  g.beginPath()
  g.moveTo(-420, -h / 2 + 4)
  g.quadraticCurveTo(0, -h / 2 - 8, 420, -h / 2 - 10)
  g.lineTo(420, h / 2)
  g.quadraticCurveTo(0, h / 2 - 8, -420, h / 2 + 8)
  g.closePath()
  g.fillStyle = '#041018'
  g.fill()
  halo(g, look, 18, '#2aa6e8')
  g.strokeStyle = rgba('#3cb4f0', 0.85)
  g.lineWidth = 2
  g.stroke()
  noHalo(g)
  g.clip()
  const offset = -t * 330
  for (let column = 0; column < 6; column++)
    for (let row = 0; row < 6; row++) {
      const k = (column * 7 + row) % CODE.length
      write(g, CODE[k], -420 + column * 370 + offset + 300, -54 + row * 22, 16, k % 3 ? '#e9d8f4' : '#d45ad8', 500, 'left', MONO)
    }
}

/** La marca: dos barras, el nombre con la última palabra en color y el lema debajo. */
const brand: Scene = (g, title, look, t) => {
  const words = title.text.trim().split(' ')
  const accentWord = words.length > 1 ? ` ${words.pop()}` : ''
  const name = words.join(' ')
  const size = 60
  g.font = `800 ${size}px ${FONT}`
  const wideName = g.measureText(name).width
  const wideAll = wideName + g.measureText(accentWord).width
  const bars = 40
  const fit = Math.min(1, 600 / (wideAll + bars))
  g.translate(360, 628)
  g.scale(fit, fit)
  const left = -(wideAll + bars) / 2
  const grow = back(t / 0.5)
  // Las dos barras llegan primero, en el centro, y se apartan para dejar sitio.
  const slide = out((t - 0.45) / 0.45)
  const barX = lerp(-bars / 2, left, slide)
  g.fillStyle = look.ink
  for (const dx of [4, 20]) {
    path(g, barX + dx, -23 * grow, 7, 46 * grow, 2)
    g.fill()
  }
  const count = (t - 0.4) * 28
  typed(g, name, left + bars, 2, size, look.ink, count, 800)
  typed(g, accentWord, left + bars + wideName, 2, size, look.accent, count - name.length, 800)
  const under = title.graphic!.second ?? ''
  typed(g, under, 0, 54, 30, look.ink, (t - 1.9) * 28, 600, 'center')
}

const SCENES: Record<string, Scene> = {
  picker, form, chatcard, orb: orbScene, band, clock, chat, shine, calendar, wire, timeline, pair, code, brand,
}

const lengths = new Map<string, number>()
/** Cuánto mide el trazo, para dibujarlo poco a poco. */
function pathLength(d: string): number {
  let known = lengths.get(d)
  if (known === undefined) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    element.setAttribute('d', d)
    known = element.getTotalLength()
    lengths.set(d, known)
  }
  return known
}

/** Un icono o un emoji con su estilo y su movimiento. */
function sticker(g: G, title: Title, size: Size, t: number): void {
  const graphic = title.graphic!
  const [accent = '#c6f432', panel = '#ffffff', ink = '#111312'] = graphic.colors ?? []
  const style = graphic.style ?? 'plano'
  const move = graphic.move ?? 'pop'
  const emoji = graphic.kind === 'emoji'
  const u = (Math.min(size.height, size.width * 1.2) / 1000) * (graphic.size ?? 1)
  const s = 260 * u
  const look: Look = { accent, panel, ink, s: 1 }
  g.translate(title.x * size.width, title.y * size.height)
  let scale = 1
  if (move === 'pop') scale = back(t / 0.5)
  else if (move === 'draw') scale = 0.9 + 0.1 * out(t / 0.6)
  else if (move === 'float') g.translate(0, Math.sin(t * 2.4) * s * 0.07)
  else if (move === 'spin') g.rotate(t * 1.6)
  else if (move === 'pulse') scale = 1 + 0.12 * Math.max(0, Math.sin(t * 6)) ** 3
  else if (move === 'swing') g.rotate(Math.sin(t * 3.2) * 0.22)
  g.scale(scale, scale)
  g.globalAlpha = out(t / 0.18)

  if (style === 'tarjeta' || style === 'circulo' || style === 'cristal') {
    path(g, -s * 0.72, -s * 0.72, s * 1.44, s * 1.44, style === 'circulo' ? s : s * 0.36)
    halo(g, look, 40 * u, 'rgba(0,0,0,0.3)')
    g.fillStyle = style === 'circulo' ? accent : style === 'cristal' ? 'rgba(255,255,255,0.14)' : panel
    g.fill()
    noHalo(g)
    if (style === 'cristal') {
      g.strokeStyle = 'rgba(255,255,255,0.5)'
      g.lineWidth = 3 * u
      g.stroke()
    }
  }

  if (emoji) {
    if (style === 'neon') halo(g, look, 70 * u, accent)
    if (style === 'pegatina') halo(g, look, 14 * u, '#ffffff')
    const passes = style === 'pegatina' ? 4 : style === 'neon' ? 2 : 1
    for (let i = 0; i < passes; i++) write(g, title.text, 0, s * 0.06, s * (style === 'plano' || style === 'neon' || style === 'pegatina' ? 1 : 0.9), '#ffffff', 400, 'center', '"Segoe UI Emoji", sans-serif')
    noHalo(g)
    return
  }

  const color = style === 'circulo' ? ink : style === 'tarjeta' ? ink : style === 'cristal' ? '#ffffff' : style === 'neon' ? accent : style === 'pegatina' ? ink : accent
  const paths = iconPaths(graphic.icon ?? 'sparkles')
  const drawn = move === 'draw' ? smooth(t / 1.1) : 1
  g.scale(s / 24, s / 24)
  g.translate(-12, -12)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const stroke = (width: number, tint: string) => {
    g.lineWidth = width
    g.strokeStyle = tint
    for (const d of paths) {
      if (drawn < 1) {
        const long = pathLength(d)
        g.setLineDash([long * drawn, long + 2])
      }
      g.stroke(new Path2D(d))
    }
    g.setLineDash([])
  }
  if (style === 'neon') {
    halo(g, look, 50 * u, accent)
    stroke(1.8, accent)
    stroke(0.7, '#ffffff')
    noHalo(g)
  } else if (style === 'pegatina') {
    halo(g, look, 24 * u, 'rgba(0,0,0,0.35)')
    stroke(5.4, '#ffffff')
    noHalo(g)
    stroke(2, color)
  } else {
    if (style === 'plano') halo(g, look, 16 * u, 'rgba(0,0,0,0.3)')
    stroke(2, color)
    noHalo(g)
  }
}

/** Dibuja una escena, un icono o un emoji; false si ese gráfico no es de aquí. */
export function drawScene(g: G, title: Title, size: Size, t: number): boolean {
  const graphic = title.graphic!
  if (graphic.kind === 'icon' || graphic.kind === 'emoji') {
    sticker(g, title, size, t)
    return true
  }
  const scene = SCENES[graphic.kind]
  if (!scene) return false
  const [accent = '#37e8de', panel = '#0a2c3a', ink = '#ffffff'] = graphic.colors ?? []
  const s = Math.min(size.width / 720, size.height / 1280) * (graphic.size ?? 1)
  // En horizontal la escena se queda en su proporción, centrada donde diga la capa.
  const look: Look = { accent, panel, ink, s }
  g.translate(title.x * size.width, title.y * size.height)
  g.scale(s, s)
  g.translate(-360, -640)
  scene(g, title, look, t)
  return true
}

/** Fondos propios de esas escenas: luces suaves sobre negro y curvas de nivel. */
export function sceneBackground(g: G, kind: string, colors: string[], variant: number, t: number, W: number, H: number): boolean {
  const [base = '#000000', a = '#1d4f74', b = '#0d3a55', c = '#07303a'] = colors
  const light = (x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
    g.save()
    g.translate(x * W, y * H)
    g.scale(rx * W, ry * H)
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, rgba(color, alpha))
    gradient.addColorStop(0.5, rgba(color, alpha * 0.55))
    gradient.addColorStop(1, rgba(color, 0))
    g.fillStyle = gradient
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  const drift = (k: number) => 0.06 * Math.sin(t * 0.7 + k)
  if (kind === 'haze') {
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    if (variant === 0) {
      light(0.55 + drift(1), -0.02, 0.75, 0.3, a, 0.95)
      light(0.35 + drift(3), 0.04, 0.55, 0.2, b, 0.8)
    } else if (variant === 1) {
      light(0.25 + drift(1), 1.0, 0.7, 0.2, a, 0.6)
      light(0.8 + drift(2), 0.98, 0.7, 0.22, b, 0.75)
      light(0.05, 0.82 + drift(4), 0.45, 0.2, c, 0.7)
    } else if (variant === 2) {
      light(0.92 + drift(1), 0.52, 0.45, 0.2, a, 0.8)
      light(0.8, 0.62 + drift(2), 0.35, 0.14, b, 0.7)
    } else if (variant === 3) {
      light(0.0, 0.08, 0.9, 0.45, b, 0.95)
      light(1.0 + drift(2), 0.2, 0.8, 0.4, a, 0.75)
      light(0.05 + drift(3), 0.95, 0.9, 0.4, a, 0.8)
      light(1.0, 0.9, 0.8, 0.4, b, 0.85)
    } else if (variant === 4) {
      light(0.5 + drift(1), 0.45, 0.8, 0.4, b, 0.3)
      light(0.8, 0.5 + drift(2), 0.5, 0.3, c, 0.35)
    } else {
      light(0.2 + drift(1), 0.05, 1.0, 0.45, a, 1)
      light(0.8 + drift(2), 0.2, 0.9, 0.4, b, 0.9)
    }
    return true
  }
  if (kind === 'contours') {
    g.fillStyle = base
    g.fillRect(0, 0, W, H)
    const u = Math.min(W / 720, H / 1280)
    light(0.5, 0.5 + drift(1) * 0.4, 0.62, 0.34, a, 0.95)
    light(0.5, 0.62 + drift(2), 0.4, 0.2, b, 0.6)
    g.save()
    g.translate(W / 2, H / 2)
    g.scale(u, u)
    g.lineWidth = 2
    for (let i = 0; i < 6; i++) {
      const p = i + ((t * 0.28) % 1)
      const halfW = 62 + p * 62
      const halfH = 92 + p * 94
      const corner = 20 + p * 17
      g.strokeStyle = rgba('#9fd4ea', 0.2 * clamp(1 - p / 7) * clamp(p * 2))
      // Una cruz de esquinas redondas: ancha en el medio y alta en el centro.
      const points: [number, number][] = [
        [-halfW * 0.56, -halfH], [halfW * 0.56, -halfH], [halfW * 0.64, -halfH * 0.56], [halfW, -halfH * 0.46],
        [halfW, halfH * 0.46], [halfW * 0.64, halfH * 0.56], [halfW * 0.56, halfH], [-halfW * 0.56, halfH],
        [-halfW * 0.64, halfH * 0.56], [-halfW, halfH * 0.46], [-halfW, -halfH * 0.46], [-halfW * 0.64, -halfH * 0.56],
      ]
      g.beginPath()
      g.moveTo(0, -halfH)
      for (let k = 1; k <= points.length; k++) {
        const here = points[k % points.length]
        const next = points[(k + 1) % points.length]
        g.arcTo(here[0], here[1], next[0], next[1], corner)
      }
      g.closePath()
      g.stroke()
    }
    g.restore()
    return true
  }
  return false
}
