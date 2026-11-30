/**
 * El dibujo de los elementos del catálogo. Se trabaja en unidades de un cuadro de 1000
 * de alto, con el origen donde está la capa; `t` son sus segundos.
 */
import { unit } from './parts'
import type { Size } from '../model/compose'
import { iconPaths } from '../model/icons'
import { volume } from './volume'
import type { Title } from '../model/title'
import { faceOf, sampleOf } from './samples'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const FONT = '"DM Sans Variable", "DM Sans", "Segoe UI", sans-serif'
export const TAU = Math.PI * 2
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const out = (v: number) => 1 - (1 - clamp(v)) ** 3
export const smooth = (v: number) => clamp(v) * clamp(v) * (3 - 2 * clamp(v))
export const back = (v: number) => {
  const p = clamp(v) - 1
  return 1 + 2.7 * p ** 3 + 1.7 * p ** 2
}
export const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
export const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${clamp(alpha)})`
}
/** Blanco o negro, lo que se lea sobre ese color. */
export const over = (hex: string) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return part(1) * 0.299 + part(3) * 0.587 + part(5) * 0.114 > 150 ? '#111312' : '#ffffff'
}
const list = (value: string | undefined) => (value ?? '').split('\n').filter((l) => l.trim())
const numbers = (value: string | undefined) => (value ?? '').split(/[,;]/).map(Number).filter((v) => Number.isFinite(v) && v >= 0).slice(0, 12)
const thousands = (v: number) => Math.round(v).toLocaleString('es-ES')

export interface Brush {
  g: G
  u: number
  accent: string
  panel: string
  ink: string
  title: Title
  second: string
  value: number
  t: number
  /** El cuadro entero, en unidades y respecto al origen. */
  frame: { x: number; y: number; w: number; h: number }
}

export function shadow(b: Brush, blur: number, color = 'rgba(0,0,0,0.3)', y = blur * 0.35): void {
  b.g.shadowColor = color
  b.g.shadowBlur = blur * b.u
  b.g.shadowOffsetX = 0
  b.g.shadowOffsetY = y * b.u
}
export function plain(b: Brush): void {
  b.g.shadowColor = 'transparent'
  b.g.shadowBlur = 0
  b.g.shadowOffsetY = 0
}

/** Con el fondo quitado, las tarjetas grandes no se pintan; botones y detalles sí. */
export const backless = (b: Brush, w: number, h: number): boolean =>
  // En los mapas lo que se quita es el mar y las calles: sus etiquetas se quedan.
  Boolean(b.title.graphic?.bare) && !b.title.graphic!.kind.startsWith('map-') && w * h > 40_000 && h >= 70

export function rect(b: Brush, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  if (w <= 0 || h <= 0 || backless(b, w, h)) return
  b.g.beginPath()
  b.g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
  b.g.fillStyle = fill
  b.g.fill()
}
/** Una tarjeta centrada, con su sombra, su luz de arriba y su filo. */
export function card(b: Brush, w: number, h: number, r = 34, fill = b.panel, y = -h / 2): void {
  return unit(() => {
    if (backless(b, w, h)) return
    // La sombra ancha del aire y la corta del contacto.
    shadow(b, 70, 'rgba(0,0,0,0.26)', 30)
    rect(b, -w / 2, y, w, h, r, fill)
    shadow(b, 14, 'rgba(0,0,0,0.22)', 6)
    rect(b, -w / 2, y, w, h, r, fill)
    plain(b)
    if (w > 40 && h > 40) volume(b.g, -w / 2, y, w, h, Math.min(r, w / 2, h / 2))
  })
}
export function dot(b: Brush, x: number, y: number, r: number, fill: string): void {
  if (r <= 0) return
  b.g.beginPath()
  b.g.arc(x, y, r, 0, TAU)
  b.g.fillStyle = fill
  b.g.fill()
}
export function text(b: Brush, value: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = 'center'): number {
  b.g.font = `${weight} ${size}px ${FONT}`
  b.g.textAlign = align
  b.g.textBaseline = 'middle'
  b.g.fillStyle = color
  b.g.fillText(value, x, y)
  return b.g.measureText(value).width
}
export function measure(b: Brush, value: string, size: number, weight = 700): number {
  b.g.font = `${weight} ${size}px ${FONT}`
  return b.g.measureText(value).width
}
export function wrap(b: Brush, value: string, size: number, max: number, weight = 500): string[] {
  const result: string[] = []
  let line = ''
  for (const word of value.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word
    if (line && measure(b, longer, size, weight) > max) {
      result.push(line)
      line = word
    } else line = longer
  }
  if (line) result.push(line)
  return result
}
export function icon(b: Brush, name: string, x: number, y: number, size: number, color: string, thick = 2, fill?: string): void {
  return unit(() => {
    const g = b.g
    g.save()
    g.translate(x - size / 2, y - size / 2)
    g.scale(size / 24, size / 24)
    g.lineWidth = thick
    g.strokeStyle = color
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const d of iconPaths(name)) {
      const path = new Path2D(d)
      if (fill) {
        g.fillStyle = fill
        g.fill(path)
      }
      g.stroke(path)
    }
    g.restore()
  })
}
export function line(b: Brush, points: [number, number][], color: string, width: number): void {
  if (points.length < 2) return
  const g = b.g
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(...points[0])
  for (const p of points.slice(1)) g.lineTo(...p)
  g.stroke()
}
/** Recorre los puntos hasta la fracción `p` de su largo. */
export function partial(points: [number, number][], p: number): [number, number][] {
  const done = clamp(p) * (points.length - 1)
  const whole = Math.floor(done)
  const result = points.slice(0, whole + 1)
  const next = points[whole + 1]
  if (next) {
    const [a, c] = points[whole]
    result.push([a + (next[0] - a) * (done - whole), c + (next[1] - c) * (done - whole)])
  }
  return result
}
function enter(b: Brush, from = 0, span = 0.45): void {
  const s = 0.7 + 0.3 * back((b.t - from) / span)
  b.g.scale(s, s)
  b.g.globalAlpha *= clamp((b.t - from) / 0.2)
}
/** El puntero que llega y hace clic en `at`. */
function click(b: Brush, x: number, y: number, at: number): number {
  const go = out((b.t - at + 0.7) / 0.6)
  const px = x + 220 * (1 - go)
  const py = y + 200 * (1 - go)
  const press = b.t > at && b.t < at + 0.15 ? 0.85 : 1
  if (b.t > at - 0.7 && b.t < at + 0.8) {
    b.g.save()
    b.g.translate(px, py)
    b.g.scale(press, press)
    shadow(b, 14)
    const arrow = new Path2D('M0 0 L0 62 L16 48 L27 72 L40 66 L29 43 L50 43 Z')
    b.g.fillStyle = '#ffffff'
    b.g.fill(arrow)
    plain(b)
    b.g.strokeStyle = '#111312'
    b.g.lineWidth = 4
    b.g.stroke(arrow)
    b.g.restore()
  }
  const ring = clamp((b.t - at) / 0.5)
  if (ring > 0 && ring < 1) {
    b.g.beginPath()
    b.g.arc(x, y, 20 + 90 * out(ring), 0, TAU)
    b.g.strokeStyle = rgba(b.accent, 1 - ring)
    b.g.lineWidth = 8
    b.g.stroke()
  }
  return b.t > at ? 1 : 0
}
function avatar(b: Brush, x: number, y: number, r: number, name: string): void {
  const portrait = faceOf(b.title.graphic?.kind ?? '', 0, name.replace(/^@/, ''))
  if (portrait && r > 0) {
    b.g.save()
    b.g.beginPath()
    b.g.arc(x, y, r, 0, TAU)
    b.g.clip()
    b.g.drawImage(portrait, x - r, y - r, r * 2, r * 2)
    b.g.restore()
    return
  }
  dot(b, x, y, r, b.accent)
  text(b, (name.replace(/^@/, '')[0] ?? '?').toUpperCase(), x, y + r * 0.04, r, over(b.accent), 800)
}

type Draw = (b: Brush) => void

const button = (b: Brush, label: string, w: number, fill: string, color: string, name?: string) => {
  shadow(b, 36, rgba(fill === b.panel ? '#000000' : fill, 0.55), 10)
  rect(b, -w / 2, -55, w, 110, 55, fill)
  plain(b)
  const wide = measure(b, label, 44)
  if (name) icon(b, name, -wide / 2 - 14, 0, 46, color)
  text(b, label, name ? 22 : 0, 3, 44, color)
}

export const DRAW: Record<string, Draw> = {
  subscribe(b) {
    enter(b)
    const done = b.t > 1.3
    const w = Math.max(measure(b, b.title.text, 44), measure(b, b.second, 44)) + 150
    button(b, done ? b.second : b.title.text, w, done ? b.panel : b.accent, done ? b.ink : over(b.accent), done ? 'bell-ring' : undefined)
    click(b, 40, 10, 1.3)
  },
  like(b) {
    enter(b)
    const done = b.t > 1
    const pop = done ? 1 + 0.35 * Math.max(0, 1 - (b.t - 1) * 3) : 1
    card(b, 330, 120, 60)
    b.g.save()
    b.g.translate(-90, 0)
    b.g.scale(pop, pop)
    icon(b, 'heart', 0, 0, 62, done ? b.accent : b.ink, 2, done ? b.accent : undefined)
    b.g.restore()
    text(b, thousands(b.value + (done ? 1 : 0)), 45, 3, 46, b.ink)
    click(b, -90, 10, 1)
  },
  follow(b) {
    enter(b)
    const done = b.t > 1.1
    const w = Math.max(measure(b, b.title.text, 44), measure(b, b.second, 44)) + 170
    button(b, done ? b.second : b.title.text, w, done ? b.panel : b.accent, done ? b.ink : over(b.accent), done ? 'check' : 'user-plus')
    click(b, 40, 10, 1.1)
  },
  download(b) {
    enter(b)
    const p = smooth((b.t - 0.8) / 1.5)
    const w = 440
    card(b, w, 110, 55)
    if (p > 0) {
      b.g.save()
      b.g.beginPath()
      b.g.roundRect(-w / 2, -55, w, 110, 55)
      b.g.clip()
      rect(b, -w / 2, -55, w * p, 110, 0, b.accent)
      b.g.restore()
    }
    const color = p > 0.5 ? over(b.accent) : b.ink
    icon(b, p >= 1 ? 'check' : 'download', -w / 2 + 70, 0, 48, p > 0.12 ? over(b.accent) : b.ink)
    text(b, p >= 1 ? b.second : p > 0 ? `${Math.round(p * 100)} %` : b.title.text, 30, 3, 42, color)
    click(b, 40, 10, 0.8)
  },
  toggle(b) {
    enter(b)
    const on = smooth((b.t - 0.9) / 0.25)
    const w = measure(b, b.title.text, 40) + 240
    card(b, w, 120, 36)
    text(b, b.title.text, -w / 2 + 40, 3, 40, b.ink, 700, 'left')
    const x = w / 2 - 150
    rect(b, x, -34, 118, 68, 34, rgba(b.ink, 0.2))
    b.g.globalAlpha *= on
    rect(b, x, -34, 118, 68, 34, b.accent)
    b.g.globalAlpha /= on || 1
    shadow(b, 10)
    dot(b, x + 34 + 50 * on, 0, 28, '#ffffff')
    plain(b)
  },
  cta(b) {
    enter(b)
    const w = measure(b, b.title.text, 46) + 200
    const push = Math.max(0, Math.sin(b.t * 5)) * 14
    button(b, '', w, b.accent, over(b.accent))
    text(b, b.title.text, -34, 3, 46, over(b.accent), 800)
    icon(b, 'arrow-right', w / 2 - 70 + push, 0, 56, over(b.accent), 2.6)
  },
  buy(b) {
    enter(b)
    card(b, 520, 150, 40)
    text(b, b.second, -150, 4, 66, b.ink, 800)
    const pop = back((b.t - 0.4) / 0.5)
    b.g.translate(110, 0)
    b.g.scale(pop, pop)
    rect(b, -130, -48, 260, 96, 48, b.accent)
    text(b, b.title.text, 0, 3, 40, over(b.accent))
  },
  play(b) {
    for (let i = 0; i < 3; i++) {
      const p = (b.t * 0.6 + i / 3) % 1
      b.g.beginPath()
      b.g.arc(0, 0, 90 + p * 130, 0, TAU)
      b.g.strokeStyle = rgba(b.accent, (1 - p) * 0.8 * clamp(b.t * 2))
      b.g.lineWidth = 8
      b.g.stroke()
    }
    enter(b)
    shadow(b, 40)
    dot(b, 0, 0, 90, b.accent)
    plain(b)
    icon(b, 'play', 8, 0, 80, over(b.accent), 2, over(b.accent))
  },

  notify(b) {
    b.g.translate(0, -140 * (1 - back(b.t / 0.55)))
    b.g.globalAlpha *= clamp(b.t / 0.2)
    card(b, 640, 150, 40)
    rect(b, -292, -44, 88, 88, 24, b.accent)
    icon(b, 'bell', -248, 0, 48, over(b.accent))
    text(b, b.title.text, -180, -24, 38, b.ink, 800, 'left')
    text(b, wrap(b, b.second, 28, 440)[0] ?? '', -180, 28, 28, rgba(b.ink, 0.65), 500, 'left')
    text(b, 'ahora', 290, -24, 24, rgba(b.ink, 0.45), 500, 'right')
  },
  bubble(b) {
    enter(b)
    const rows = wrap(b, b.title.text, 40, 460)
    const w = Math.max(...rows.map((r) => measure(b, r, 40, 500)), 140) + 80
    const writing = b.t < 1.1
    const h = writing ? 110 : rows.length * 54 + 56
    card(b, writing ? 180 : w, h, 46)
    b.g.beginPath()
    b.g.moveTo(-(writing ? 90 : w / 2) + 20, h / 2 - 30)
    b.g.lineTo(-(writing ? 90 : w / 2) - 24, h / 2 + 22)
    b.g.lineTo(-(writing ? 90 : w / 2) + 66, h / 2 - 4)
    b.g.fillStyle = b.panel
    b.g.fill()
    if (writing) for (let i = 0; i < 3; i++) dot(b, -40 + i * 40, -8 * Math.max(0, Math.sin(b.t * 9 - i)), 12, rgba(b.ink, 0.5))
    else {
      let left = (b.t - 1.1) * 30
      rows.forEach((row, i) => {
        text(b, row.slice(0, Math.max(0, Math.floor(left))), -w / 2 + 40, -h / 2 + 55 + i * 54, 40, b.ink, 500, 'left')
        left -= row.length
      })
    }
  },
  comment(b) {
    b.g.translate((1 - out(b.t / 0.5)) * -120, 0)
    b.g.globalAlpha *= clamp(b.t / 0.25)
    const rows = wrap(b, b.second, 34, 440)
    const h = 120 + rows.length * 46
    card(b, 640, h, 36)
    avatar(b, -240, -h / 2 + 70, 42, b.title.text)
    text(b, b.title.text, -175, -h / 2 + 48, 32, b.ink, 800, 'left')
    rows.forEach((row, i) => text(b, row, -175, -h / 2 + 96 + i * 46, 34, b.ink, 500, 'left'))
    const liked = back((b.t - 1.2) / 0.4)
    if (b.t > 1.2) icon(b, 'heart', 265, 0, 44 * liked, b.accent, 2, b.accent)
  },
  review(b) {
    enter(b)
    const rows = wrap(b, b.title.text, 36, 520)
    const h = 200 + rows.length * 48
    card(b, 620, h, 40)
    for (let i = 0; i < 5; i++) {
      const on = i < b.value
      const p = back((b.t - 0.4 - i * 0.18) / 0.35)
      icon(b, 'star', -140 + i * 70, -h / 2 + 62, 52 * (b.t > 0.4 + i * 0.18 ? p : 1), on && b.t > 0.4 + i * 0.18 ? b.accent : rgba(b.ink, 0.25), 2, on && b.t > 0.4 + i * 0.18 ? b.accent : undefined)
    }
    rows.forEach((row, i) => text(b, row, 0, -h / 2 + 130 + i * 48, 36, b.ink, 500))
    text(b, `— ${b.second}`, 0, h / 2 - 40, 28, rgba(b.ink, 0.6), 700)
  },
  profile(b) {
    enter(b)
    card(b, 460, 440, 44)
    rect(b, -230, -220, 460, 130, 44, rgba(b.accent, 0.35))
    shadow(b, 20)
    dot(b, 0, -90, 80, b.panel)
    plain(b)
    avatar(b, 0, -90, 70, b.title.text)
    text(b, b.title.text, 0, 24, 44, b.ink, 800)
    text(b, b.second, 0, 72, 28, rgba(b.ink, 0.6), 500)
    text(b, `${thousands(b.value * out((b.t - 0.3) / 1.4))} seguidores`, 0, 128, 30, b.ink, 700)
    rect(b, -110, 160, 220, 38, 19, b.accent)
    text(b, 'Seguir', 0, 180, 24, over(b.accent))
  },
  price(b) {
    enter(b)
    const [price = '', ...perks] = list(b.second)
    const h = 290 + perks.length * 64
    card(b, 500, h, 44)
    rect(b, -250, -h / 2, 500, 14, 7, b.accent)
    text(b, b.title.text, 0, -h / 2 + 70, 40, rgba(b.ink, 0.7), 700)
    text(b, price, 0, -h / 2 + 160, 100, b.ink, 800)
    perks.forEach((perk, i) => {
      const p = out((b.t - 0.5 - i * 0.3) / 0.35)
      if (!p) return
      b.g.globalAlpha = p
      icon(b, 'check', -185, -h / 2 + 262 + i * 64, 36, b.accent, 3)
      text(b, perk, -145 + (1 - p) * 30, -h / 2 + 264 + i * 64, 32, b.ink, 500, 'left')
    })
    b.g.globalAlpha = 1
  },
  product(b) {
    enter(b)
    card(b, 440, 520, 40)
    rect(b, -196, -236, 392, 310, 28, rgba(b.accent, 0.25))
    const shot = sampleOf('prod-card', 0, b.title.text)
    if (shot) {
      b.g.save()
      b.g.beginPath()
      b.g.roundRect(-196, -236, 392, 310, 28)
      b.g.clip()
      const k = Math.max(392 / shot.width, 310 / shot.height)
      b.g.drawImage(shot, -(shot.width * k) / 2, -81 - (shot.height * k) / 2, shot.width * k, shot.height * k)
      b.g.restore()
    } else icon(b, 'package', 0, -82, 150, b.accent, 1.4)
    text(b, wrap(b, b.title.text, 34, 380, 700)[0] ?? '', -196, 130, 34, b.ink, 700, 'left')
    text(b, b.second, -196, 196, 52, b.ink, 800, 'left')
    const pop = back((b.t - 0.7) / 0.5)
    dot(b, 150, 190, 46 * pop, b.accent)
    if (pop > 0) icon(b, 'shopping-cart', 150, 190, 44 * pop, over(b.accent))
  },
  quote(b) {
    enter(b)
    const rows = wrap(b, b.title.text, 44, 540)
    const h = 220 + rows.length * 58
    card(b, 660, h, 40)
    text(b, '“', -260, -h / 2 + 90, 170, b.accent, 800)
    rows.forEach((row, i) => {
      b.g.globalAlpha = out((b.t - 0.3 - i * 0.18) / 0.4)
      text(b, row, 0, -h / 2 + 130 + i * 58, 44, b.ink, 500)
    })
    b.g.globalAlpha = out((b.t - 1) / 0.4)
    text(b, b.second, 0, h / 2 - 45, 30, rgba(b.ink, 0.65), 700)
  },
  date(b) {
    enter(b)
    card(b, 300, 340, 40)
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-150, -170, 300, 340, 40)
    b.g.clip()
    rect(b, -150, -170, 300, 100, 0, b.accent)
    b.g.restore()
    text(b, b.title.text, 0, -118, 48, over(b.accent), 800)
    const flip = back((b.t - 0.35) / 0.6)
    b.g.save()
    b.g.translate(0, 30)
    b.g.scale(1, Math.max(0.01, flip))
    text(b, String(b.value), 0, 0, 160, b.ink, 800)
    b.g.restore()
    text(b, b.second, 0, 132, 28, rgba(b.ink, 0.7), 700)
  },
  search(b) {
    enter(b)
    const written = b.title.text.slice(0, Math.max(0, Math.floor((b.t - 0.4) * 16)))
    const options = list(b.second)
    const open = out((b.t - 0.4 - b.title.text.length / 16) / 0.4)
    const h = 100 + options.length * 70 * open
    card(b, 700, h, 50, b.panel, -160)
    icon(b, 'search', -295, -110, 44, rgba(b.ink, 0.6))
    const wide = text(b, written, -250, -108, 36, b.ink, 500, 'left')
    if (Math.floor(b.t * 2.4) % 2 === 0) rect(b, -246 + wide, -132, 4, 46, 2, b.accent)
    options.forEach((option, i) => {
      b.g.globalAlpha = clamp(open * options.length - i)
      icon(b, 'search', -295, -30 + i * 70, 28, rgba(b.ink, 0.4))
      text(b, option, -250, -28 + i * 70, 30, b.ink, 500, 'left')
    })
  },

  linechart(b) {
    chart(b, false)
  },
  area(b) {
    chart(b, true)
  },
  gauge(b) {
    enter(b)
    card(b, 500, 400, 44)
    const p = (clamp(b.value / 100) * out((b.t - 0.2) / 1.6))
    const arc = (to: number, color: string) => {
      b.g.beginPath()
      b.g.arc(0, 40, 170, Math.PI, Math.PI * (1 + to))
      b.g.strokeStyle = color
      b.g.lineWidth = 44
      b.g.lineCap = 'round'
      b.g.stroke()
    }
    arc(1, rgba(b.ink, 0.12))
    if (p > 0) arc(p, b.accent)
    const a = Math.PI * (1 + p)
    line(b, [[0, 40], [Math.cos(a) * 130, 40 + Math.sin(a) * 130]], b.ink, 10)
    dot(b, 0, 40, 18, b.ink)
    text(b, `${Math.round(p * 100)} %`, 0, 108, 62, b.ink, 800)
    text(b, b.title.text, 0, 165, 30, rgba(b.ink, 0.65), 700)
  },
  stat(b) {
    enter(b)
    card(b, 440, 260, 40)
    const p = out((b.t - 0.3) / 1.5)
    text(b, b.title.text, -180, -78, 32, rgba(b.ink, 0.65), 700, 'left')
    text(b, `${b.second}${Math.round(b.value * p)} %`, -180, 12, 94, b.ink, 800, 'left')
    line(b, partial([[-180, 98], [-110, 80], [-40, 90], [40, 60], [110, 68], [180, 28]], p), b.accent, 10)
    dot(b, 160, -72, 36, rgba(b.accent, 0.25))
    icon(b, 'trending-up', 160, -72, 40, b.accent, 2.6)
  },
  versus(b) {
    enter(b)
    const [a = '', c = ''] = b.title.text.split('|')
    card(b, 660, 300, 40)
    ;[[a, b.value, rgba(b.ink, 0.3)], [c, 100, b.accent]].forEach(([label, share, color], i) => {
      const y = -66 + i * 132
      const p = out((b.t - 0.3 - i * 0.4) / 0.9)
      text(b, String(label), -286, y - 34, 30, b.ink, 700, 'left')
      rect(b, -286, y - 8, 572, 42, 21, rgba(b.ink, 0.1))
      rect(b, -286, y - 8, 572 * clamp(Number(share) / 100) * p, 42, 21, String(color))
      text(b, `${Math.round(Number(share) * p)}`, 286, y - 34, 30, b.ink, 800, 'right')
    })
  },
  pie(b) {
    enter(b)
    const values = numbers(b.second)
    const total = values.reduce((sum, v) => sum + v, 0) || 1
    const p = out((b.t - 0.2) / 1.4)
    card(b, 460, 480, 44)
    text(b, b.title.text, 0, -190, 40, b.ink, 800)
    let from = -Math.PI / 2
    values.forEach((v, i) => {
      const span = (v / total) * TAU * p
      b.g.beginPath()
      b.g.moveTo(0, 35)
      b.g.arc(0, 35, 165, from, from + span)
      b.g.closePath()
      b.g.fillStyle = i ? rgba(i % 2 ? b.ink : b.accent, 0.85 - i * 0.2) : b.accent
      b.g.fill()
      from += span
    })
    dot(b, 0, 35, 70, b.panel)
    text(b, `${Math.round((values[0] / total) * 100 * p) || 0}%`, 0, 38, 40, b.ink, 800)
  },
  ranking(b) {
    enter(b)
    const names = b.second.split(',').map((n) => n.trim())
    card(b, 600, 480, 44)
    text(b, b.title.text, 0, -185, 44, b.ink, 800)
    ;[1, 0, 2].forEach((rank, i) => {
      const tall = [230, 160, 120][rank] * back((b.t - 0.3 - (2 - rank) * 0.3) / 0.6)
      const x = -180 + i * 180
      rect(b, x - 75, 200 - tall, 150, tall, 18, rank === 0 ? b.accent : rgba(b.ink, 0.18))
      if (b.t > 0.9 + (2 - rank) * 0.3) {
        text(b, String(rank + 1), x, 232 - tall, 40, rank === 0 ? over(b.accent) : b.ink, 800)
        text(b, names[rank] ?? '', x, 168 - tall, 30, b.ink, 700)
      }
    })
  },

  underline(b) {
    const size = 96
    const w = measure(b, b.title.text, size, 800)
    b.g.globalAlpha *= out(b.t / 0.35)
    shadow(b, 16, 'rgba(0,0,0,0.4)')
    text(b, b.title.text, 0, (1 - out(b.t / 0.45)) * 50, size, b.panel, 800)
    plain(b)
    const p = out((b.t - 0.4) / 0.5)
    if (p) line(b, partial([[-w / 2, 74], [-w / 4, 66], [0, 76], [w / 4, 64], [w / 2, 70]], p), b.accent, 18)
  },
  wordboxes(b) {
    const words = b.title.text.split(/\s+/)
    const widths = words.map((w) => measure(b, w, 66, 800) + 56)
    let x = -(widths.reduce((s, w) => s + w, 0) + (words.length - 1) * 18) / 2
    words.forEach((word, i) => {
      const p = back((b.t - i * 0.4) / 0.4)
      if (b.t > i * 0.4) {
        b.g.save()
        b.g.translate(x + widths[i] / 2, 0)
        b.g.scale(p, p)
        b.g.rotate((i % 2 ? 1 : -1) * 0.04)
        card(b, widths[i], 116, 22, i % 2 ? b.panel : b.accent)
        text(b, word, 0, 4, 66, i % 2 ? b.ink : over(b.accent), 800)
        b.g.restore()
      }
      x += widths[i] + 18
    })
  },
  strike(b) {
    enter(b)
    card(b, 520, 190, 40)
    const old = measure(b, b.title.text, 64, 700)
    text(b, b.title.text, -125, 4, 64, rgba(b.ink, 0.55), 700)
    const p = out((b.t - 0.6) / 0.35)
    if (p) line(b, [[-125 - old / 2 - 8, 16], [-125 - old / 2 - 8 + (old + 16) * p, -12]], b.accent, 10)
    const pop = back((b.t - 1) / 0.5)
    if (b.t > 1) {
      b.g.translate(110, 0)
      b.g.scale(pop, pop)
      text(b, b.second, 0, 4, 100, b.ink, 800)
    }
  },
  badge(b) {
    const s = back(b.t / 0.5)
    b.g.scale(s, s)
    b.g.rotate(-0.15 - (1 - out(b.t / 0.6)) * 1.2)
    shadow(b, 36)
    b.g.beginPath()
    for (let i = 0; i < 28; i++) {
      const r = i % 2 ? 140 : 168
      b.g.lineTo(Math.cos((i / 28) * TAU) * r, Math.sin((i / 28) * TAU) * r)
    }
    b.g.closePath()
    b.g.fillStyle = b.accent
    b.g.fill()
    plain(b)
    const size = Math.min(64, 250 / Math.max(1, b.title.text.length) * 1.7)
    text(b, b.title.text, 0, 4, size, over(b.accent), 800)
  },
  outline(b) {
    const size = 150
    b.g.font = `800 ${size}px ${FONT}`
    b.g.textAlign = 'center'
    b.g.textBaseline = 'middle'
    b.g.lineWidth = 6
    for (let k = 3; k >= 0; k--) {
      const p = out((b.t - (3 - k) * 0.12) / 0.5)
      b.g.globalAlpha = p * (k ? 0.5 - k * 0.1 : 1)
      b.g.strokeStyle = k ? b.accent : b.panel
      b.g.strokeText(b.title.text, 0, k * 26 * p)
    }
    b.g.globalAlpha = out((b.t - 0.8) / 0.5)
    b.g.fillStyle = b.accent
    b.g.fillText(b.title.text, 0, 0)
  },
  gradient(b) {
    enter(b)
    const w = measure(b, b.title.text, 140, 800)
    const shift = Math.sin(b.t * 1.6) * w * 0.4
    const fill = b.g.createLinearGradient(-w / 2 + shift, -70, w / 2 + shift, 70)
    fill.addColorStop(0, b.panel)
    fill.addColorStop(0.5, b.accent)
    fill.addColorStop(1, b.panel)
    shadow(b, 24, rgba(b.accent, 0.5), 0)
    b.g.textAlign = 'center'
    b.g.fillStyle = fill
    b.g.fillText(b.title.text, 0, 0)
  },
  countdown(b) {
    const n = Math.max(1, Math.min(9, Math.round(b.value)))
    const second = Math.floor(b.t)
    const p = b.t % 1
    const done = second >= n
    const s = done ? back((b.t - n) / 0.45) : 1.6 - 0.6 * out(p / 0.35)
    b.g.beginPath()
    b.g.arc(0, 0, 150, -Math.PI / 2, -Math.PI / 2 + TAU * (done ? 1 : p))
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 20
    b.g.lineCap = 'round'
    b.g.stroke()
    b.g.scale(s, s)
    b.g.globalAlpha *= done ? 1 : 1 - clamp((p - 0.8) / 0.2)
    shadow(b, 24)
    text(b, done ? b.title.text : String(n - second), 0, 6, done ? 110 : 170, b.panel, 800)
  },
  steps(b) {
    enter(b)
    const rows = list(b.second)
    const h = 150 + rows.length * 100
    card(b, 620, h, 44)
    text(b, b.title.text, 0, -h / 2 + 70, 44, b.ink, 800)
    rows.forEach((row, i) => {
      const p = back((b.t - 0.4 - i * 0.5) / 0.45)
      if (b.t < 0.4 + i * 0.5) return
      const y = -h / 2 + 170 + i * 100
      if (i) line(b, [[-230, y - 68], [-230, y - 34]], rgba(b.accent, 0.6), 6)
      dot(b, -230, y, 32 * p, b.accent)
      text(b, String(i + 1), -230, y + 2, 32, over(b.accent), 800)
      text(b, row, -175, y + 2, 36, b.ink, 500, 'left')
    })
  },
  typewriter(b) {
    const rows = wrap(b, b.title.text, 70, 700, 700)
    let left = (b.t - 0.2) * 14
    shadow(b, 16, 'rgba(0,0,0,0.45)')
    rows.forEach((row, i) => {
      const shown = row.slice(0, Math.max(0, Math.floor(left)))
      const y = (i - (rows.length - 1) / 2) * 90
      const x = -measure(b, row, 70) / 2
      const wide = text(b, shown, x, y, 70, b.panel, 700, 'left')
      if (left >= 0 && (left < row.length || i === rows.length - 1) && Math.floor(b.t * 3) % 2 === 0) rect(b, x + wide + 6, y - 38, 8, 76, 3, b.accent)
      left -= row.length
    })
  },

  heartburst(b) {
    for (let i = 0; i < 16; i++) {
      const p = (b.t * 0.45 + hash(i)) % 1
      if (b.t * 0.45 + hash(i) < 1) continue
      const x = (hash(i + 3) - 0.5) * 300 + Math.sin(p * 8 + i) * 30
      b.g.globalAlpha = 1 - p
      icon(b, 'heart', x, 220 - p * 460, 40 + hash(i + 7) * 60, b.accent, 1, b.accent)
    }
  },
  views(b) {
    enter(b)
    card(b, 420, 130, 65)
    dot(b, -140, 0, 44, b.accent)
    icon(b, 'eye', -140, 0, 48, over(b.accent))
    text(b, thousands(b.value * out((b.t - 0.3) / 1.7)), -75, -16, 50, b.ink, 800, 'left')
    text(b, b.title.text, -75, 34, 26, rgba(b.ink, 0.6), 500, 'left')
  },
  sharerow(b) {
    enter(b)
    card(b, 600, 240, 44)
    text(b, b.title.text, 0, -62, 40, b.ink, 800)
    ;['send', 'message-circle', 'share-2', 'link', 'bookmark'].forEach((name, i) => {
      const p = back((b.t - 0.3 - i * 0.12) / 0.45)
      if (b.t < 0.3 + i * 0.12) return
      const x = -216 + i * 108
      dot(b, x, 40, 44 * p, i === 0 ? b.accent : rgba(b.ink, 0.12))
      icon(b, name, x, 40, 42 * p, i === 0 ? over(b.accent) : b.ink)
    })
  },
  handle(b) {
    b.g.globalAlpha *= clamp(b.t / 0.2)
    const w = measure(b, b.title.text, 48, 800) + 160
    const open = out((b.t - 0.25) / 0.55)
    const wide = 104 + (w - 104) * open
    card(b, wide, 104, 52)
    dot(b, -wide / 2 + 52, 0, 40, b.accent)
    icon(b, b.second === 'youtube' ? 'play' : b.second === 'web' ? 'globe' : 'at-sign', -wide / 2 + 52, 0, 44, over(b.accent), 2.4)
    b.g.globalAlpha *= clamp((open - 0.6) / 0.4)
    text(b, b.title.text, -wide / 2 + 112, 3, 48, b.ink, 800, 'left')
  },
  live(b) {
    enter(b)
    const w = measure(b, b.title.text, 52, 800) + 140
    card(b, w, 100, 22, b.accent)
    const beat = (b.t * 1.4) % 1
    dot(b, -w / 2 + 52, 0, 14 + beat * 24, rgba(over(b.accent), 0.5 * (1 - beat)))
    dot(b, -w / 2 + 52, 0, 14, over(b.accent))
    text(b, b.title.text, 30, 3, 52, over(b.accent), 800)
  },

  arrow(b) {
    const p = out(b.t / 0.7)
    const path: [number, number][] = Array.from({ length: 24 }, (_, i) => {
      const k = i / 23
      return [-230 + 230 * k + 60 * Math.sin(k * Math.PI), -170 + 170 * k * k]
    })
    shadow(b, 12)
    line(b, partial(path, p), b.accent, 18)
    if (p >= 1) line(b, [[-62, -22], [0, 0], [-8, -66]], b.accent, 18)
    b.g.globalAlpha *= out((b.t - 0.5) / 0.4)
    text(b, b.title.text, -230, -216, 54, b.panel, 800)
  },
  scribble(b) {
    const points: [number, number][] = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 70) * TAU - 2.4
      const r = 1 + 0.05 * Math.sin(i * 0.37) + (i / 90) * 0.07
      return [Math.cos(a) * 220 * r, Math.sin(a) * 130 * r]
    })
    shadow(b, 10)
    line(b, partial(points, smooth(b.t / 1)), b.accent, 16)
  },
  spotlight(b) {
    for (let i = 0; i < 2; i++) {
      const p = (b.t * 0.8 + i / 2) % 1
      b.g.beginPath()
      b.g.arc(0, 0, 40 + p * 150, 0, TAU)
      b.g.strokeStyle = rgba(b.accent, (1 - p) * clamp(b.t * 3))
      b.g.lineWidth = 10
      b.g.stroke()
    }
    shadow(b, 30, rgba(b.accent, 0.8), 0)
    dot(b, 0, 0, 30 * back(b.t / 0.4), b.accent)
  },
  brackets(b) {
    const p = out(b.t / 0.55)
    const w = 240 + (1 - p) * 200
    const h = 170 + (1 - p) * 140
    b.g.globalAlpha *= p
    shadow(b, 10)
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) line(b, [[sx * w, sy * (h - 70)], [sx * w, sy * h], [sx * (w - 70), sy * h]], b.accent, 16)
    b.g.globalAlpha *= out((b.t - 0.5) / 0.4)
    const wide = measure(b, b.title.text, 38) + 60
    rect(b, -wide / 2, h + 30, wide, 70, 35, b.accent)
    text(b, b.title.text, 0, h + 67, 38, over(b.accent))
  },
  tooltip(b) {
    enter(b)
    const w = measure(b, b.title.text, 40) + 80
    b.g.translate(0, Math.sin(b.t * 3) * 6)
    card(b, w, 100, 28, b.panel, -130)
    b.g.beginPath()
    b.g.moveTo(-24, -32)
    b.g.lineTo(0, 0)
    b.g.lineTo(24, -32)
    b.g.fillStyle = b.panel
    b.g.fill()
    text(b, b.title.text, 0, -78, 40, b.ink)
    dot(b, 0, 30, 16, b.accent)
  },
  magnifier(b) {
    const p = out(b.t / 1.1)
    b.g.translate(260 * (1 - p), 200 * (1 - p))
    shadow(b, 36)
    b.g.beginPath()
    b.g.arc(0, 0, 130, 0, TAU)
    b.g.fillStyle = rgba(b.accent, 0.16)
    b.g.fill()
    b.g.strokeStyle = b.panel
    b.g.lineWidth = 28
    b.g.stroke()
    line(b, [[100, 100], [210, 210]], b.accent, 40)
    plain(b)
    line(b, [[-80, -30], [-60, -66], [-26, -86]], 'rgba(255,255,255,0.8)', 14)
  },

  spinner(b) {
    b.g.globalAlpha *= clamp(b.t * 3)
    b.g.beginPath()
    b.g.arc(0, 0, 110, 0, TAU)
    b.g.strokeStyle = rgba(b.accent, 0.2)
    b.g.lineWidth = 28
    b.g.stroke()
    b.g.beginPath()
    const from = b.t * 5
    b.g.arc(0, 0, 110, from, from + 1.4 + Math.sin(b.t * 2.4) * 0.8)
    b.g.strokeStyle = b.accent
    b.g.lineCap = 'round'
    b.g.stroke()
    shadow(b, 14)
    text(b, b.title.text, 0, 190, 48, b.panel, 700)
  },
  loadingdots(b) {
    b.g.globalAlpha *= clamp(b.t * 3)
    card(b, 340, 130, 65)
    for (let i = 0; i < 3; i++) {
      const p = Math.max(0, Math.sin(b.t * 6 - i * 0.9))
      dot(b, -80 + i * 80, -26 * p, 24, p > 0.2 ? b.accent : rgba(b.ink, 0.3))
    }
  },
  stepper(b) {
    enter(b)
    const rows = list(b.second)
    card(b, 700, 250, 44)
    text(b, b.title.text, 0, -72, 40, b.ink, 800)
    const gap = 520 / Math.max(1, rows.length - 1)
    const p = clamp((b.t - 0.5) / 2)
    rect(b, -260, 10, 520, 12, 6, rgba(b.ink, 0.15))
    rect(b, -260, 10, 520 * p, 12, 6, b.accent)
    rows.forEach((row, i) => {
      const x = -260 + i * gap
      const done = p >= i / Math.max(1, rows.length - 1) - 0.001 && b.t > 0.5
      dot(b, x, 16, 28, done ? b.accent : rgba(b.ink, 0.2))
      if (done) icon(b, 'check', x, 16, 30, over(b.accent), 3)
      text(b, row, x, 76, 28, done ? b.ink : rgba(b.ink, 0.5), 700)
    })
  },
  success(b) {
    mark(b, [[-52, 4], [-14, 42], [56, -38]], undefined)
  },
  failure(b) {
    mark(b, [[-40, -40], [40, 40]], [[40, -40], [-40, 40]])
  },

  confetti(b) {
    const { x, y, w, h } = b.frame
    const colors = [b.accent, b.panel, '#ff3d81', '#37e8de', '#ffc247']
    for (let i = 0; i < 110; i++) {
      const delay = hash(i) * 0.5
      const p = b.t - delay
      if (p < 0) continue
      const px = x + hash(i + 1) * w + Math.sin(p * 4 + i) * 30
      const py = y - 40 + p * (h * (0.35 + hash(i + 2) * 0.4)) + p * p * 40
      if (py > y + h + 40) continue
      b.g.save()
      b.g.translate(px, py)
      b.g.rotate(p * 6 * (hash(i + 3) - 0.5) + i)
      rect(b, -10, -5, 20, 10 + 14 * hash(i + 4), 3, colors[i % colors.length])
      b.g.restore()
    }
  },
  sparkles(b) {
    for (let i = 0; i < 12; i++) {
      const p = (b.t * (0.5 + hash(i) * 0.5) + hash(i + 5)) % 1
      const s = Math.sin(p * Math.PI) * (26 + hash(i + 2) * 40) * clamp(b.t * 2)
      const x = (hash(i + 11) - 0.5) * 560
      const y = (hash(i + 17) - 0.5) * 400
      shadow(b, 18, b.accent, 0)
      b.g.beginPath()
      b.g.moveTo(x, y - s)
      b.g.quadraticCurveTo(x, y, x + s, y)
      b.g.quadraticCurveTo(x, y, x, y + s)
      b.g.quadraticCurveTo(x, y, x - s, y)
      b.g.quadraticCurveTo(x, y, x, y - s)
      b.g.fillStyle = i % 3 ? b.accent : b.panel
      b.g.fill()
    }
  },
  sunburst(b) {
    b.g.rotate(b.t * 0.35)
    const grow = out(b.t / 0.6)
    for (let i = 0; i < 18; i++) {
      b.g.beginPath()
      b.g.moveTo(0, 0)
      b.g.arc(0, 0, 360 * grow, (i / 18) * TAU, (i / 18) * TAU + TAU / 40)
      b.g.closePath()
      b.g.fillStyle = rgba(i % 2 ? b.accent : b.panel, 0.55)
      b.g.fill()
    }
  },
  equalizer(b) {
    const grow = out(b.t / 0.5)
    shadow(b, 18, rgba(b.accent, 0.7), 0)
    for (let i = 0; i < 25; i++) {
      const wave = Math.abs(Math.sin(b.t * (3 + hash(i) * 4) + i * 0.7)) * (0.35 + 0.65 * Math.sin((i / 24) * Math.PI))
      const h = (20 + wave * 250) * grow
      rect(b, -310 + i * 26, -h / 2, 16, h, 8, b.accent)
    }
  },
  orbit(b) {
    const grow = out(b.t / 0.6)
    for (let ring = 0; ring < 3; ring++) {
      const r = (90 + ring * 80) * grow
      b.g.beginPath()
      b.g.arc(0, 0, r, 0, TAU)
      b.g.strokeStyle = rgba(b.panel, 0.35)
      b.g.lineWidth = 3
      b.g.stroke()
      const a = b.t * (1.8 - ring * 0.45) + ring * 2
      shadow(b, 20, b.accent, 0)
      dot(b, Math.cos(a) * r, Math.sin(a) * r, 22 - ring * 4, b.accent)
      plain(b)
    }
    dot(b, 0, 0, 34 * grow, b.panel)
  },
  floaters(b) {
    const { x, y, w, h } = b.frame
    for (let i = 0; i < 18; i++) {
      const px = x + hash(i) * w + Math.sin(b.t * 0.8 + i) * 24
      const py = y + hash(i + 9) * h + Math.cos(b.t * 0.6 + i * 2) * 30
      const s = (20 + hash(i + 4) * 44) * back((b.t - hash(i + 2) * 0.5) / 0.5)
      if (s <= 0) continue
      b.g.save()
      b.g.translate(px, py)
      b.g.rotate(b.t * (hash(i + 6) - 0.5) + i)
      b.g.strokeStyle = i % 2 ? b.accent : b.panel
      b.g.lineWidth = 9
      b.g.lineJoin = 'round'
      b.g.beginPath()
      if (i % 3 === 0) b.g.arc(0, 0, s / 2, 0, TAU)
      else if (i % 3 === 1) b.g.rect(-s / 2, -s / 2, s, s)
      else {
        b.g.moveTo(0, -s / 1.7)
        b.g.lineTo(s / 1.7, s / 2)
        b.g.lineTo(-s / 1.7, s / 2)
        b.g.closePath()
      }
      b.g.stroke()
      b.g.restore()
    }
  },
  frame(b) {
    const { x, y, w, h } = b.frame
    const m = 36
    const p = smooth(b.t / 1)
    const corners: [number, number][] = [[x + m, y + m], [x + w - m, y + m], [x + w - m, y + h - m], [x + m, y + h - m], [x + m, y + m]]
    shadow(b, 24, rgba(b.accent, 0.7), 0)
    line(b, partial(corners, p), b.accent, 14)
  },
  divider(b) {
    const p = out(b.t / 0.7)
    shadow(b, 18, rgba(b.accent, 0.7), 0)
    rect(b, -330 * p, -6, 660 * p, 12, 6, b.accent)
    dot(b, -330 * p, 0, 18 * p, b.panel)
    dot(b, 330 * p, 0, 18 * p, b.panel)
  },
}

function chart(b: Brush, filled: boolean): void {
  enter(b)
  const values = numbers(b.second)
  const top = Math.max(1, ...values)
  card(b, 700, 430, 40)
  text(b, b.title.text, -300, -160, 40, b.ink, 800, 'left')
  const points: [number, number][] = values.map((v, i) => [-300 + (600 * i) / Math.max(1, values.length - 1), 150 - (v / top) * 240])
  for (let k = 0; k < 4; k++) line(b, [[-300, 150 - k * 80], [300, 150 - k * 80]], rgba(b.ink, 0.1), 3)
  const shown = partial(points, smooth((b.t - 0.3) / 1.4))
  if (shown.length < 2) return
  if (filled) {
    const fill = b.g.createLinearGradient(0, -90, 0, 150)
    fill.addColorStop(0, rgba(b.accent, 0.75))
    fill.addColorStop(1, rgba(b.accent, 0.04))
    b.g.beginPath()
    b.g.moveTo(shown[0][0], 150)
    for (const p of shown) b.g.lineTo(...p)
    b.g.lineTo(shown.at(-1)![0], 150)
    b.g.fillStyle = fill
    b.g.fill()
  }
  line(b, shown, b.accent, 12)
  const [x, y] = shown.at(-1)!
  dot(b, x, y, 18, b.accent)
  dot(b, x, y, 8, b.panel)
}

/** El círculo con su señal (bien o mal) que se dibuja. */
function mark(b: Brush, first: [number, number][], second: [number, number][] | undefined): void {
  const s = back(b.t / 0.5)
  b.g.save()
  b.g.scale(s, s)
  shadow(b, 44, rgba(b.accent, 0.55), 6)
  dot(b, 0, 0, 120, b.accent)
  plain(b)
  const p = smooth((b.t - 0.35) / 0.4)
  if (p) line(b, partial(first, second ? p * 2 : p), over(b.accent), 26)
  if (second && p > 0.5) line(b, partial(second, (p - 0.5) * 2), over(b.accent), 26)
  b.g.restore()
  b.g.globalAlpha *= out((b.t - 0.7) / 0.4)
  shadow(b, 14)
  text(b, b.title.text, 0, 200, 54, b.panel, 800)
}

/** Dibuja un elemento del catálogo; false si ese gráfico no es de aquí. */
export function drawElement(g: G, title: Title, size: Size, t: number): boolean {
  const graphic = title.graphic!
  const draw = DRAW[graphic.kind]
  if (!draw) return false
  const [accent = '#c6f432', panel = '#ffffff', chosen = '#111312'] = graphic.colors ?? []
  // Sin tarjeta, una letra oscura no se leería sobre el video.
  const ink = graphic.bare && !graphic.kind.startsWith('map-') && over(chosen) === '#ffffff' ? '#ffffff' : chosen
  const u = (Math.min(size.height, size.width * 1.2) / 1000) * (graphic.size ?? 1)
  const x = title.x * size.width
  const y = title.y * size.height
  g.translate(x, y)
  g.scale(u, u)
  draw({ g, u, accent, panel, ink, title, second: graphic.second ?? '', value: graphic.value ?? 0, t, frame: { x: -x / u, y: -y / u, w: size.width / u, h: size.height / u } })
  return true
}
