/** El dibujo de los gráficos animados; `t` son sus segundos (ya con la velocidad). */
import type { Size } from '../model/compose'
import { isBackground, typeBox, hasGlass } from '../model/graphics'
import type { Title } from '../model/title'
import { drawElement } from './elements'
import { drop } from './tidy'
// Añaden sus familias al catálogo de dibujos.
import './presets'
import './carousels'
import './products'
import './liquid'
import './calls'
import './motion-extra'
import './social'
import './data'
import './lowers'
import './more'
import './carousels2'
import './liquid2'
import './screens'
import './texts'
import './clicks'
import './morph'
import './curtains'
import './captions'
import './carousels3'
import './screens2'
import './curtains2'
import './maps'
import './notifications'
import './textfx'
import './glow'
import './lists'
import './agenda'
import './agents'
import './speech'
import './nuevos'
import './architect'
import './curtains3'
import './data2'
import './inbox'
import './builder'
import './workflow'
import './coder'
import './promo'
import './swiss'
import { ownLogo } from './brand'
import './glowads'
import './lightui'
import './buttons'
import './particles'
import './emitter'
import './formia'
import './desk'
import './promo2'
import './showreel'
import './onda'
import './widgets'
import './logointros'
import './reelui'
import { nested } from './promoassets'
import { sampleOf, picture } from './samples'
import { BACKGROUNDS2 } from './backgrounds2'
import { BACKGROUNDS3 } from './backgrounds3'
import { BACKGROUNDS4 } from './backgrounds4'
import { BACKGROUNDS } from './backgrounds'
import { drawGlassMask, record, type GlassShape } from './kit'
import { through } from './parts'
import { chooser, collector, parted, scanParts, type Scan } from './pieceparts'
import { pictures, sized } from './pictures'
import { alive } from './alive'
import { backdrop } from './backdrop'
import { applyPose, type Pose } from '../model/poses'
import { drawScene, sceneBackground } from './scenes'
import { PIEZA_PROPIA } from '../model/ownpiece'
import { dibujarPiezaPropia } from './ownpiece'
import { CAPA_HTML } from '../model/htmllayer'
import { dibujarHtml } from './htmllayer'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const FONT = '"Inter Variable", Inter, "Segoe UI", sans-serif'
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const out = (v: number) => 1 - (1 - clamp(v)) ** 3
const back = (v: number) => {
  const p = clamp(v) - 1
  return 1 + 2.7 * p ** 3 + 1.7 * p ** 2
}
/** Número "al azar" repetible, de 0 a 1. */
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${alpha})`
}

function glow(g: G, x: number, y: number, radius: number, color: string, alpha = 1, squash = 1): void {
  g.save()
  g.translate(x, y)
  g.scale(1, squash)
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, radius)
  gradient.addColorStop(0, rgba(color, alpha))
  gradient.addColorStop(0.55, rgba(color, alpha * 0.55))
  gradient.addColorStop(1, rgba(color, 0))
  g.fillStyle = gradient
  g.fillRect(-radius, -radius, radius * 2, radius * 2)
  g.restore()
}

function background(g: G, kind: string, colors: string[], t: number, W: number, H: number): void {
  const [base, a, b, c] = [colors[0], colors[1] ?? colors[0], colors[2] ?? colors[0], colors[3] ?? colors[0]]
  const long = Math.max(W, H)
  g.fillStyle = base
  g.fillRect(0, 0, W, H)
  if (kind === 'mesh') {
    ;[a, b, c, b].forEach((color, i) => {
      const x = W * (0.5 + 0.48 * Math.sin(t * (0.35 + i * 0.11) + i * 2.1))
      const y = H * (0.5 + 0.48 * Math.cos(t * (0.28 + i * 0.09) + i * 1.3))
      glow(g, x, y, long * (0.42 + 0.1 * Math.sin(t * 0.5 + i)), color, 0.95)
    })
  } else if (kind === 'linear') {
    const angle = t * 0.35 - 0.9
    const dx = (Math.cos(angle) * long) / 2
    const dy = (Math.sin(angle) * long) / 2
    const gradient = g.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy)
    gradient.addColorStop(0, a)
    gradient.addColorStop(0.5, base)
    gradient.addColorStop(1, c)
    g.fillStyle = gradient
    g.fillRect(0, 0, W, H)
    glow(g, W * 0.85, H * (0.12 + 0.05 * Math.sin(t)), long * 0.5, b, 0.8)
  } else if (kind === 'radial') {
    const radius = long * (0.55 + 0.08 * Math.sin(t * 1.3))
    glow(g, W * (0.5 + 0.08 * Math.sin(t * 0.6)), H * (0.5 + 0.06 * Math.cos(t * 0.8)), radius, a)
    glow(g, W * 0.5, H * 0.5, radius * 0.45, b, 0.8)
  } else if (kind === 'aurora') {
    ;[a, b, c].forEach((color, i) => {
      const y = H * (0.25 + i * 0.22 + 0.08 * Math.sin(t * 0.7 + i * 2))
      for (let k = 0; k < 3; k++) glow(g, W * (k / 2 + 0.12 * Math.sin(t * 0.5 + i + k)), y + H * 0.05 * Math.sin(t + k * 2 + i), W * 0.55, color, 0.55, 0.38)
    })
  } else if (kind === 'dots') {
    const cx = W * (0.5 + 0.3 * Math.sin(t * 0.5))
    const cy = H * (0.5 + 0.2 * Math.cos(t * 0.7))
    glow(g, W * 0.5, H * 1.05, long * 0.55, a, 0.85, 0.6)
    const step = Math.min(W, H) / 26
    g.fillStyle = a
    for (let y = step / 2; y < H; y += step)
      for (let x = step / 2; x < W; x += step) {
        const near = clamp(1 - Math.hypot(x - cx, y - cy) / (long * 0.55))
        g.globalAlpha = 0.08 + 0.6 * near * (0.6 + 0.4 * Math.sin(t * 3 - Math.hypot(x - cx, y - cy) / step))
        g.beginPath()
        g.arc(x, y, step * 0.14, 0, Math.PI * 2)
        g.fill()
      }
    g.globalAlpha = 1
  } else if (kind === 'grid') {
    glow(g, W * 0.5, H * 0.45, long * 0.5, a, 0.7, 0.6)
    g.strokeStyle = rgba(b, 0.75)
    g.lineWidth = Math.max(1, H / 500)
    const horizon = H * 0.52
    for (let i = 0; i < 14; i++) {
      const p = ((i + (t * 0.8) % 1) / 14) ** 2.2
      const y = horizon + p * (H - horizon)
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(W, y)
      g.stroke()
    }
    for (let i = -12; i <= 12; i++) {
      g.beginPath()
      g.moveTo(W / 2 + (i * W) / 60, horizon)
      g.lineTo(W / 2 + (i * W) / 7, H)
      g.stroke()
    }
  } else {
    for (let i = 0; i < 26; i++) {
      const speed = 0.04 + hash(i) * 0.08
      const y = H * (1.2 - ((t * speed + hash(i + 9)) % 1) * 1.4)
      const x = W * (hash(i + 3) + 0.03 * Math.sin(t + i))
      glow(g, x, y, long * (0.02 + hash(i + 5) * 0.07), [a, b, c][i % 3], 0.8)
    }
  }
}

function box(g: G, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  g.beginPath()
  g.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2))
  g.fillStyle = fill
  g.fill()
}

function write(g: G, text: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = 'center'): number {
  g.font = `${weight} ${size}px ${FONT}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(text, x, y)
  return g.measureText(text).width
}

const shade = (g: G, blur: number, color = 'rgba(0,0,0,0.28)', y = blur * 0.35) => {
  g.shadowColor = color
  g.shadowBlur = blur
  g.shadowOffsetX = 0
  g.shadowOffsetY = y
}
const noShade = (g: G) => {
  g.shadowColor = 'transparent'
  g.shadowBlur = 0
  g.shadowOffsetY = 0
}

export { pictures }

/** Una foto recortada para llenar su tarjeta redondeada; sin foto, un color. */
function card(g: G, id: string | undefined, i: number, x: number, y: number, w: number, h: number, r: number): void {
  const image = id ? picture(id) : sampleOf('car-cascade', i)
  g.save()
  shade(g, w * 0.12)
  box(g, x - w / 2, y - h / 2, w, h, r, ['#ff7a45', '#7b2cff', '#00c2d1', '#ffc247', '#ff3d81', '#4fd484'][i % 6])
  noShade(g)
  if (image) {
    g.beginPath()
    g.roundRect(x - w / 2, y - h / 2, w, h, r)
    g.clip()
    const scale = Math.max(w / image.width, h / image.height)
    const m = g.getTransform()
    g.drawImage(sized(image, image.width * scale * Math.hypot(m.a, m.b)), x - (image.width * scale) / 2, y - (image.height * scale) / 2, image.width * scale, image.height * scale)
  }
  g.restore()
}

function element(g: G, title: Title, t: number, size: Size): void {
  const graphic = title.graphic!
  const [accent = '#c6f432', panel = '#ffffff', ink = '#111312'] = graphic.colors ?? []
  const W = size.width
  const H = size.height
  const u = (Math.min(H, W * 1.2) / 1000) * (graphic.size ?? 1)
  const x = title.x * W
  const y = title.y * H
  const kind = graphic.kind

  if (kind === 'type') {
    const { w, h } = typeBox(title, size)
    const appear = back(t / 0.45)
    g.translate(x, y)
    g.scale(0.92 + 0.08 * appear, 0.92 + 0.08 * appear)
    g.globalAlpha = clamp(t / 0.25)
    shade(g, 40 * u)
    box(g, -w / 2, -h / 2, w, h, 34 * u, panel)
    noShade(g)
    const letters = Array.from(title.text)
    const typed = letters.slice(0, Math.max(0, Math.floor((t - 0.4) * 22))).join('')
    const size2 = 40 * u
    g.save()
    g.beginPath()
    g.rect(-w / 2 + 34 * u, -h / 2, w - h - 50 * u, h)
    g.clip()
    g.font = `500 ${size2}px ${FONT}`
    // Si no cabe, se ve el final, como en una caja de verdad.
    const over = Math.max(0, g.measureText(typed).width - (w - h - 80 * u))
    const wide = write(g, typed, -w / 2 + 40 * u - over, 0, size2, ink, 500, 'left')
    if (Math.floor(t * 2.2) % 2 === 0 || typed.length < letters.length) box(g, -w / 2 + 44 * u - over + wide, -size2 * 0.62, 5 * u, size2 * 1.24, 2 * u, accent)
    g.restore()
    g.beginPath()
    g.arc(w / 2 - h / 2, 0, h * 0.32, 0, Math.PI * 2)
    g.fillStyle = accent
    g.fill()
    g.strokeStyle = ink
    g.lineWidth = 6 * u
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(w / 2 - h / 2, h * 0.14)
    g.lineTo(w / 2 - h / 2, -h * 0.13)
    g.moveTo(w / 2 - h / 2 - h * 0.1, -h * 0.03)
    g.lineTo(w / 2 - h / 2, -h * 0.14)
    g.lineTo(w / 2 - h / 2 + h * 0.1, -h * 0.03)
    g.stroke()
  } else if (kind === 'button') {
    const size2 = 46 * u
    g.font = `700 ${size2}px ${FONT}`
    const w = g.measureText(title.text).width + 110 * u
    const h = 110 * u
    const s = back(t / 0.5)
    g.translate(x, y)
    g.scale(s, s)
    shade(g, (46 + 26 * Math.sin(t * 4)) * u, rgba(accent, 0.9), 0)
    box(g, -w / 2, -h / 2, w, h, h / 2, accent)
    noShade(g)
    write(g, title.text, 0, 2 * u, size2, ink)
  } else if (kind === 'cursor') {
    const go = out(t / 1.1)
    const fromX = x + W * 0.28
    const fromY = y + H * 0.3
    const cx = fromX + (x - fromX) * go
    const cy = fromY + (y - fromY) * go
    const click = clamp((t - 1.2) / 0.6)
    if (click > 0 && click < 1) {
      g.beginPath()
      g.arc(x, y, (20 + 90 * out(click)) * u, 0, Math.PI * 2)
      g.fillStyle = rgba(accent, 0.55 * (1 - click))
      g.fill()
    }
    const press = t > 1.2 && t < 1.4 ? 0.86 : 1
    g.translate(cx, cy)
    g.scale(u * press, u * press)
    shade(g, 18, 'rgba(0,0,0,0.4)', 6)
    const arrow = new Path2D('M0 0 L0 74 L19 57 L32 86 L48 79 L35 51 L60 51 Z')
    g.fillStyle = ink
    g.fill(arrow)
    noShade(g)
    g.strokeStyle = panel
    g.lineWidth = 5
    g.lineJoin = 'round'
    g.stroke(arrow)
  } else if (kind === 'list') {
    const items = (graphic.second ?? '').split('\n').filter((l) => l.trim())
    const w = 520 * u
    const row = 66 * u
    const h = 150 * u + items.length * row
    const appear = back(t / 0.45)
    g.translate(x, y + (1 - out(t / 0.45)) * 80 * u)
    g.globalAlpha = clamp(t / 0.25)
    g.scale(0.9 + 0.1 * appear, 0.9 + 0.1 * appear)
    shade(g, 46 * u)
    box(g, -w / 2, -h / 2, w, h, 40 * u, panel)
    noShade(g)
    box(g, -w / 2 + 30 * u, -h / 2 + 30 * u, w - 60 * u, 70 * u, 35 * u, accent)
    write(g, title.text, 0, -h / 2 + 66 * u, 34 * u, ink)
    items.forEach((item, i) => {
      const p = out((t - 0.45 - i * 0.35) / 0.35)
      if (!p) return
      g.save()
      g.globalAlpha *= p
      const top = -h / 2 + 150 * u + i * row
      box(g, -w / 2 + 40 * u, top - 12 * u, 24 * u, 24 * u, 7 * u, accent)
      write(g, item.trim(), -w / 2 + 86 * u - (1 - p) * 40 * u, top, 38 * u, ink, 700, 'left')
      g.restore()
    })
  } else if (kind === 'lower') {
    g.font = `700 ${50 * u}px ${FONT}`
    const first = g.measureText(title.text).width
    g.font = `500 ${32 * u}px ${FONT}`
    const w = Math.max(first, g.measureText(graphic.second ?? '').width) + 70 * u
    const left = x - w / 2
    const bar = out(t / 0.4)
    box(g, left, y - 62 * u, 10 * u, 124 * u * bar, 5 * u, accent)
    g.save()
    g.beginPath()
    g.rect(left + 10 * u, y - 80 * u, w * out((t - 0.2) / 0.6), 160 * u)
    g.clip()
    shade(g, 30 * u)
    box(g, left + 20 * u, y - 62 * u, w, 124 * u, 14 * u, panel)
    noShade(g)
    write(g, title.text, left + 46 * u, y - 22 * u, 50 * u, ink, 700, 'left')
    g.globalAlpha = out((t - 0.7) / 0.5)
    write(g, graphic.second ?? '', left + 46 * u, y + 32 * u, 32 * u, ink, 500, 'left')
    g.restore()
  } else if (kind === 'counter') {
    const now = Math.round((graphic.value ?? 100) * out(t / 2))
    shade(g, 24 * u)
    write(g, `${graphic.second ?? ''}${now.toLocaleString('es-ES')}`, x, y - 20 * u, 190 * u, panel, 800)
    g.globalAlpha = out((t - 0.3) / 0.5)
    write(g, title.text, x, y + 110 * u, 52 * u, accent, 700)
  } else if (kind === 'progress') {
    const w = Math.min(W * 0.7, 900 * u)
    const done = clamp(((graphic.value ?? 100) / 100) * out((t - 0.2) / 2.2))
    g.globalAlpha = out(t / 0.3)
    shade(g, 20 * u)
    write(g, title.text, x - w / 2, y - 55 * u, 38 * u, panel, 700, 'left')
    write(g, `${Math.round(done * 100)} %`, x + w / 2, y - 55 * u, 38 * u, panel, 700, 'right')
    box(g, x - w / 2, y - 18 * u, w, 36 * u, 18 * u, rgba(panel, 0.28))
    noShade(g)
    if (done > 0) box(g, x - w / 2, y - 18 * u, Math.max(36 * u, w * done), 36 * u, 18 * u, accent)
  } else if (kind === 'bars') {
    const values = (graphic.second ?? '').split(/[,;\n]/).map(Number).filter((v) => Number.isFinite(v) && v >= 0).slice(0, 12)
    const top = Math.max(1, ...values)
    const w = 780 * u
    const h = 520 * u
    shade(g, 46 * u)
    box(g, x - w / 2, y - h / 2, w, h, 36 * u, panel)
    noShade(g)
    write(g, title.text, x - w / 2 + 46 * u, y - h / 2 + 62 * u, 44 * u, ink, 800, 'left')
    const gap = (w - 92 * u) / Math.max(1, values.length)
    values.forEach((value, i) => {
      const p = back((t - 0.2 - i * 0.12) / 0.6)
      const tall = Math.max(0, (value / top) * (h - 220 * u) * p)
      const bx = x - w / 2 + 46 * u + i * gap + gap * 0.18
      box(g, bx, y + h / 2 - 70 * u - tall, gap * 0.64, tall, 12 * u, i === values.indexOf(top) ? accent : rgba(ink, 0.82))
      g.globalAlpha = clamp((t - 0.6 - i * 0.12) / 0.4)
      write(g, value.toLocaleString('es-ES'), bx + gap * 0.32, y + h / 2 - 38 * u, 28 * u, ink, 700)
      g.globalAlpha = 1
    })
  } else if (kind === 'donut') {
    const radius = 220 * u
    const done = clamp((graphic.value ?? 75) / 100) * out(t / 1.6)
    g.lineWidth = 62 * u
    g.lineCap = 'round'
    shade(g, 28 * u)
    g.strokeStyle = rgba(panel, 0.28)
    g.beginPath()
    g.arc(x, y, radius, 0, Math.PI * 2)
    g.stroke()
    noShade(g)
    if (done > 0) {
      g.strokeStyle = accent
      g.beginPath()
      g.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2)
      g.stroke()
    }
    shade(g, 20 * u)
    write(g, `${Math.round(done * 100)} %`, x, y - 14 * u, 110 * u, panel, 800)
    write(g, title.text, x, y + 72 * u, 36 * u, panel, 500)
  } else if (kind === 'cascade') {
    // Una escalera de fotos que entra desde abajo y sigue subiendo en diagonal.
    const list = graphic.images?.length ? graphic.images : []
    const side = 250 * u
    for (let i = 8; i >= 0; i--) {
      const enter = out((t - i * 0.07) / 0.5)
      if (!enter) continue
      const place = i - 4 - t * 0.35
      const slot = ((((place + 5) % 9) + 9) % 9) - 5
      g.save()
      g.globalAlpha = enter
      g.translate(x - slot * side * 0.36, y + slot * side * 0.62 + (1 - enter) * 500 * u)
      g.rotate(-0.07)
      g.transform(1, 0.06, 0, 1, 0, 0)
      card(g, list.length ? list[i % list.length] : undefined, i, 0, 0, side * (1 - slot * 0.03), side * 0.78 * (1 - slot * 0.03), 20 * u)
      g.restore()
    }
  } else if (kind === 'ring') {
    const list = graphic.images ?? []
    const radius = Math.min(W, H) * 0.34 * (graphic.size ?? 1)
    const count = 9
    for (let i = 0; i < count; i++) {
      const enter = back((t - i * 0.05) / 0.55)
      if (enter <= 0) continue
      const angle = (i / count) * Math.PI * 2 + t * 0.7 - Math.PI / 2
      g.save()
      g.translate(x + Math.cos(angle) * radius * 1.25 * enter, y + Math.sin(angle) * radius * enter)
      g.rotate(Math.cos(angle) * 0.1)
      g.scale(enter, enter)
      card(g, list.length ? list[i % list.length] : undefined, i, 0, 0, 190 * u, 150 * u, 18 * u)
      g.restore()
    }
    g.globalAlpha = out(t / 0.35)
    write(g, title.text, x, y, 80 * u * (0.85 + 0.15 * back(t / 0.5)), ink, 800)
  } else if (kind === 'cards') {
    // Nueve tarjetas; a los 1,4 s la del medio viene al frente y las demás se apagan.
    const list = graphic.images ?? []
    const side = 220 * u
    const focus = out((t - 1.4) / 0.6)
    g.translate(x, y)
    g.globalAlpha = out(t / 0.2)
    shade(g, 50 * u)
    box(g, -side * 1.72, -side * 1.72, side * 3.44, side * 3.44, 40 * u, '#20252a')
    noShade(g)
    const order = [0, 1, 2, 3, 5, 6, 7, 8, 4]
    for (const i of order) {
      const enter = back((t - 0.1 - i * 0.06) / 0.45)
      if (enter <= 0) continue
      const chosen = i === 4
      const grow = chosen ? 1 + 0.9 * focus : 1
      g.save()
      g.globalAlpha = chosen ? 1 : 1 - 0.65 * focus
      g.translate((i % 3 - 1) * side * 1.08, (Math.floor(i / 3) - 1) * side * 1.08)
      g.scale(enter * grow, enter * grow)
      card(g, list.length ? list[i % list.length] : undefined, i, 0, 0, side, side, 26 * u)
      g.restore()
    }
  } else if (kind === 'logo') {
    const pop = back(t / 0.55)
    const move = out((t - 0.7) / 0.6)
    g.font = `800 ${130 * u}px ${FONT}`
    const wide = g.measureText(title.text).width
    const radius = 105 * u
    // El círculo empieza en el centro y se aparta para dejar sitio al nombre.
    const cx = x - (move * (wide + 40 * u)) / 2
    g.fillStyle = accent
    for (let ring = 0; ring < 3; ring++) {
      const p = clamp((t - ring * 0.18) / 1.4)
      if (p <= 0 || p >= 1) continue
      const far = radius * (1.2 + p * 4.5)
      g.globalAlpha = (1 - p) * 0.8
      for (let k = 0; k < 90; k++) {
        g.beginPath()
        g.arc(cx + Math.cos((k / 90) * Math.PI * 2) * far, y + Math.sin((k / 90) * Math.PI * 2) * far, 4 * u, 0, Math.PI * 2)
        g.fill()
      }
    }
    g.globalAlpha = 1
    if (move > 0) {
      g.save()
      g.beginPath()
      g.rect(cx + radius, y - 120 * u, W, 240 * u)
      g.clip()
      write(g, title.text, cx + radius + 40 * u - (1 - move) * 260 * u, y + 4 * u, 130 * u, accent, 800, 'left')
      g.restore()
    }
    g.save()
    g.translate(cx, y)
    g.scale(pop, pop)
    shade(g, 60 * u, rgba(accent, 0.8), 0)
    g.beginPath()
    g.arc(0, 0, radius, 0, Math.PI * 2)
    g.fillStyle = accent
    g.fill()
    noShade(g)
    const image = graphic.images?.[0] ? picture(graphic.images[0]) : undefined
    if (ownLogo(g, graphic, 0, 0, radius * 1.15, 1.2)) {
      // Tu logo, entero y sin recortar.
    } else if (image) {
      g.beginPath()
      g.arc(0, 0, radius * 0.86, 0, Math.PI * 2)
      g.clip()
      const scale = Math.max((radius * 1.72) / image.width, (radius * 1.72) / image.height)
      const m = g.getTransform()
      g.drawImage(sized(image, image.width * scale * Math.hypot(m.a, m.b)), (-image.width * scale) / 2, (-image.height * scale) / 2, image.width * scale, image.height * scale)
    } else write(g, (title.text.trim()[0] ?? '').toUpperCase(), 0, 6 * u, 130 * u, ink, 800)
    g.restore()
  } else if (kind === 'highlight') {
    const size2 = 96 * u
    g.font = `800 ${size2}px ${FONT}`
    const w = g.measureText(title.text).width
    const sweep = out((t - 0.25) / 0.6)
    box(g, x - w / 2 - 20 * u, y - size2 * 0.62, (w + 40 * u) * sweep, size2 * 1.24, 14 * u, accent)
    g.globalAlpha = out(t / 0.3)
    shade(g, 14 * u, 'rgba(0,0,0,0.35)')
    // Sobre el resaltado va la tinta; fuera de él, el color del panel.
    write(g, title.text, x, y, size2, sweep > 0.5 ? ink : panel, 800)
  } else if (kind === 'callout') {
    const p = out(t / 0.35)
    const reach = out((t - 0.25) / 0.45)
    const ex = x + 190 * u
    const ey = y - 150 * u
    g.beginPath()
    g.arc(x, y, (14 + 22 * ((t * 1.4) % 1)) * u, 0, Math.PI * 2)
    g.fillStyle = rgba(accent, 0.45 * (1 - ((t * 1.4) % 1)) * p)
    g.fill()
    g.beginPath()
    g.arc(x, y, 14 * u * p, 0, Math.PI * 2)
    g.fillStyle = accent
    g.fill()
    g.strokeStyle = accent
    g.lineWidth = 7 * u
    g.lineCap = 'round'
    shade(g, 14 * u)
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (ex - x) * reach, y + (ey - y) * reach)
    g.stroke()
    noShade(g)
    const label = back((t - 0.65) / 0.45)
    if (t > 0.65) {
      g.font = `700 ${44 * u}px ${FONT}`
      const w = g.measureText(title.text).width + 60 * u
      g.translate(ex, ey)
      g.scale(label, label)
      shade(g, 30 * u)
      box(g, -20 * u, -48 * u, w, 90 * u, 45 * u, panel)
      noShade(g)
      write(g, title.text, -20 * u + w / 2, -2 * u, 44 * u, ink)
    }
  }
}

export function drawGraphic(g: G, title: Title, size: Size, t: number, duracion = 4): void {
  const graphic = title.graphic!
  if (!collector && !parted(graphic)) return paintGraphic(g, title, size, t, true, duracion)
  // Por partes: el fondo propio va aparte y la pieza no flota, para que cada capa cuadre con las demás.
  const handler = collector ?? chooser(title, drawGraphic)
  if (graphic.back && !isBackground(graphic.kind)) {
    g.save()
    backdrop(g, title, size, t)
    g.restore()
  }
  const still: Title = { ...title, graphic: { ...graphic, loop: 'quieto' } }
  through(g, handler, () => paintGraphic(g, still, size, t, false, duracion))
}

/**
 * Dentro de otra composición (una tarjeta, una pantalla) no hay visor que desenfoque lo que queda
 * detrás del cristal: se hace aquí, sobre lo que ya está pintado en ese lienzo.
 */
function frostBehind(g: G, title: Title, size: Size, t: number): void {
  if (!title.graphic || !usesGlass(title)) return
  const amount = frostOf(title.graphic) / 1000
  if (amount <= 0) return
  const shapes = glassShapes(title, size, t)
  if (!shapes.length) return
  const mask = new OffscreenCanvas(size.width, size.height)
  drawGlassMask(mask.getContext('2d')!, shapes, size)
  const board = g.canvas
  const layer = new OffscreenCanvas(board.width, board.height)
  const soft = layer.getContext('2d')!
  const place = g.getTransform()
  soft.filter = `blur(${(amount * size.height * Math.hypot(place.a, place.b)).toFixed(2)}px) saturate(1.5) brightness(1.04)`
  soft.drawImage(board, 0, 0)
  soft.filter = 'none'
  soft.globalCompositeOperation = 'destination-in'
  soft.setTransform(place)
  soft.drawImage(mask, 0, 0)
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.drawImage(layer, 0, 0)
  g.restore()
  drop(mask)
  drop(layer)
}

nested.draw = (g, title, size, t, duracion) => {
  frostBehind(g, title, size, t)
  // Sus siluetas están en las medidas de este lienzo: no deben llegar a la composición de fuera.
  record(() => drawGraphic(g, title, size, t, duracion))
}

const glassy = new Map<string, boolean>()

/** ¿La pieza pinta cristal? Las de su familia siempre; las demás, según el acabado: se mira una vez. */
export function usesGlass(title: Title): boolean {
  const graphic = title.graphic!
  if (hasGlass(graphic.kind)) return true
  const key = `${graphic.kind}|${graphic.style ?? ''}|${graphic.bare ? 1 : 0}`
  let known = glassy.get(key)
  if (known === undefined) {
    known = [0.8, 2.5, 4].some((time) => glassShapes(title, { width: 320, height: 180 }, time).length > 0)
    if (glassy.size > 300) glassy.clear()
    glassy.set(key, known)
  }
  return known
}

/** Cuánto se desenfoca lo de debajo (en milésimas del alto) según el acabado. */
export function frostOf(graphic: NonNullable<Title['graphic']>): number {
  const finish = graphic.style ?? ''
  // El cristal líquido también desenfoca lo de detrás (con poco, parece un plástico transparente).
  return graphic.frost ?? (/velo/.test(finish) ? 38 : /liquido/.test(finish) ? 16 : 18)
}

/** Las partes que tiene una pieza, para enseñarlas. */
export const partsOf = (title: Title): Scan => scanParts(title, drawGraphic)

/** La trama de puntos de encima de un fondo: se va apagando hacia abajo. */
function dots(g: G, { width, height }: Size): void {
  const step = Math.min(width, height) / 42
  for (let y = step / 2; y < height; y += step) {
    g.fillStyle = `rgba(255,255,255,${(0.2 * Math.max(0, 1 - y / height)).toFixed(3)})`
    g.beginPath()
    for (let x = step / 2; x < width; x += step) {
      g.moveTo(x + step * 0.08, y)
      g.arc(x, y, step * 0.08, 0, Math.PI * 2)
    }
    g.fill()
  }
}

function paintGraphic(g: G, title: Title, size: Size, t: number, behind: boolean, duracion: number): void {
  const graphic = title.graphic!
  g.save()
  if (isBackground(graphic.kind)) {
    const extra = BACKGROUNDS[graphic.kind] ?? BACKGROUNDS2[graphic.kind] ?? BACKGROUNDS3[graphic.kind] ?? BACKGROUNDS4[graphic.kind]
    if (extra) {
      const [base = '#000000', a = base, b = base, c = base] = graphic.colors ?? []
      extra(g, [base, a, b, c], t, size.width, size.height)
    } else if (!sceneBackground(g, graphic.kind, graphic.colors ?? [], graphic.value ?? 0, t, size.width, size.height))
      background(g, graphic.kind, graphic.colors ?? ['#000000'], t, size.width, size.height)
    if (graphic.style === 'puntos') dots(g, size)
  } else {
    // El fondo propio va detrás y fuera de la cámara: así hay profundidad.
    if (behind) backdrop(g, title, size, t)
    // Una pieza propia se dibuja tal cual la escribe su guion: ni movimiento «vivo» ni brillo.
    if (graphic.kind === PIEZA_PROPIA) {
      dibujarPiezaPropia(g, title, size, t, duracion)
      g.restore()
      return
    }
    // Una capa HTML también: su CSS ya dice cómo se mueve.
    if (graphic.kind === CAPA_HTML) {
      dibujarHtml(g, title, size, t)
      g.restore()
      return
    }
    alive(g, title, size, t, (target) => {
      if (!drawScene(target as G, title, size, t) && !drawElement(target as G, title, size, t)) element(target as G, title, t, size)
    })
  }
  g.restore()
}

/** Las siluetas de cristal que tiene un gráfico en ese instante, a ese tamaño. */
export function glassShapes(title: Title, size: Size, t: number, moved: Pose | null = null): GlassShape[] {
  const scratch = new OffscreenCanvas(size.width, size.height).getContext('2d')!
  if (moved) applyPose(scratch, title, size, moved)
  const found = record(() => drawGraphic(scratch, title, size, t))
  drop(scratch.canvas)
  return moved ? found.map((shape) => ({ ...shape, alpha: shape.alpha * moved.alpha })) : found
}
