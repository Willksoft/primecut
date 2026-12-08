/**
 * Las intros de logo (model/kit-logointros.ts). Todas parten del mismo dibujo: tu logo al lado del nombre (o el
 * nombre solo, que hace de logo) con su acabado, hecho una vez en una hoja aparte. De esa hoja salen los puntos de las
 * partículas, el contorno del trazo y del neón, las franjas, los cristales y los píxeles. Nada es al azar de verdad:
 * cada cuadro sale del tiempo, así que la vista previa y la exportación coinciden y cualquier momento se dibuja solo.
 */
import { clamp, DRAW, hash, rgba, TAU, type Brush } from './elements'
import { unit } from './parts'
import { pictures } from './pictures'
import { expoInOut, expoOut, font, mixed, phase, springy, write } from './stage'
import { FINISHES } from '../model/kit-logointros'

type G = Brush['g']
type Ctx = OffscreenCanvasRenderingContext2D
interface Paper {
  canvas: OffscreenCanvas
  x: Ctx
}

function paper(w: number, h: number): Paper {
  const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)))
  return { canvas, x: canvas.getContext('2d')! }
}

/** Alto del logo en la hoja, en píxeles, y el margen que lo rodea (para el contorno y el resplandor). */
const ART = 300
const PAD = 26

/** La hoja con el logo y el nombre: `w` y `h` son sus píxeles, margen incluido. */
interface Art {
  key: string
  canvas: OffscreenCanvas
  w: number
  h: number
}

const made = new Map<string, unknown>()
/** Lo que se hace una vez por logo, nombre y acabado. */
function kept<T>(key: string, make: () => T): T {
  if (made.has(key)) return made.get(key) as T
  if (made.size > 80) made.clear()
  const value = make()
  made.set(key, value)
  return value
}

const GOLD: [number, string][] = [[0, '#6b4a12'], [0.3, '#f6dc8a'], [0.5, '#b07d26'], [0.72, '#fff1bf'], [1, '#7c5715']]
const CHROME: [number, string][] = [[0, '#4b525c'], [0.32, '#f5f7fa'], [0.5, '#8a93a0'], [0.53, '#3c434c'], [0.76, '#dfe4ea'], [1, '#6e7782']]

export function finishOf(b: Brush): string {
  const style = b.title.graphic?.style
  return style && FINISHES.some(([id]) => id === style) ? style : 'original'
}

/** Pinta lo dibujado en la hoja con el acabado: un color, oro o cromo. */
function finish(x: Ctx, w: number, h: number, look: string, accent: string): void {
  if (look === 'original') return
  x.globalCompositeOperation = 'source-in'
  if (look === 'color') x.fillStyle = accent
  else {
    const metal = x.createLinearGradient(0, PAD, 0, h - PAD)
    for (const [at, color] of look === 'oro' ? GOLD : CHROME) metal.addColorStop(at, color)
    x.fillStyle = metal
  }
  x.fillRect(0, 0, w, h)
  x.globalCompositeOperation = 'source-over'
}

/** La hoja del logo. Null si no hay logo ni nombre. */
function art(b: Brush): Art | null {
  const graphic = b.title.graphic
  const image = graphic?.logo ? pictures.get(graphic.logo) : undefined
  const name = b.title.text.trim()
  if (!image && !name) return null
  const look = finishOf(b)
  const key = ['art', graphic?.logo ?? '', image?.width ?? 0, name, look, b.accent, b.ink, graphic?.logoColor ?? '', graphic?.font ?? ''].join('|')
  return kept(key, () => {
    const markW = image ? Math.min(ART * 2.4, (image.width * ART) / image.height) : 0
    const markH = image ? (markW * image.height) / image.width : 0
    // Con logo, el nombre va a su lado y más pequeño; sin él, el nombre es el logo.
    const size = image ? ART * 0.46 : ART * 0.78
    const probe = paper(1, 1)
    font({ ...b, g: probe.x }, size, 800)
    const nameW = name ? probe.x.measureText(name).width : 0
    const gap = image && name ? ART * 0.2 : 0
    const { canvas, x } = paper(markW + gap + nameW + PAD * 2, ART + PAD * 2)
    if (image) {
      const top = PAD + (ART - markH) / 2
      x.imageSmoothingQuality = 'high'
      if (graphic?.logoColor) {
        const own = paper(markW, markH)
        own.x.drawImage(image, 0, 0, markW, markH)
        own.x.globalCompositeOperation = 'source-in'
        own.x.fillStyle = graphic.logoColor
        own.x.fillRect(0, 0, markW, markH)
        x.drawImage(own.canvas, PAD, top)
      } else x.drawImage(image, PAD, top, markW, markH)
    }
    if (name) {
      font({ ...b, g: x }, size, 800)
      x.textAlign = 'left'
      x.textBaseline = 'middle'
      x.fillStyle = b.ink
      x.fillText(name, PAD + markW + gap, PAD + ART / 2)
    }
    finish(x, canvas.width, canvas.height, look, b.accent)
    return { key, canvas, w: canvas.width, h: canvas.height }
  })
}

/** La hoja entera de un solo color (para el glitch y las caras del volumen). */
function tinted(a: Art, color: string): OffscreenCanvas {
  return kept(`tint|${a.key}|${color}`, () => {
    const { canvas, x } = paper(a.w, a.h)
    x.drawImage(a.canvas, 0, 0)
    x.globalCompositeOperation = 'source-atop'
    x.fillStyle = color
    x.fillRect(0, 0, a.w, a.h)
    return canvas
  })
}

/** El contorno del logo, de `width` píxeles de la hoja hacia fuera. */
function outline(a: Art, color: string, width: number): OffscreenCanvas {
  return kept(`line|${a.key}|${color}|${width}`, () => {
    const { canvas, x } = paper(a.w, a.h)
    for (let i = 0; i < 16; i++) x.drawImage(a.canvas, Math.cos((i / 16) * TAU) * width, Math.sin((i / 16) * TAU) * width)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = color
    x.fillRect(0, 0, a.w, a.h)
    x.globalCompositeOperation = 'destination-out'
    x.drawImage(a.canvas, 0, 0)
    return canvas
  })
}

interface Dot {
  x: number
  y: number
  color: string
}
/** Puntos del logo (en píxeles de la hoja, respecto a su centro) con su color, `most` como mucho, y lo que mide cada uno. */
function dotsOf(a: Art, most: number): { dots: Dot[]; step: number } {
  return kept(`dots|${a.key}|${most}`, () => {
    const s = Math.min(1, 170 / a.h)
    const w = Math.max(1, Math.round(a.w * s))
    const h = Math.max(1, Math.round(a.h * s))
    const { x } = paper(w, h)
    x.drawImage(a.canvas, 0, 0, w, h)
    const data = x.getImageData(0, 0, w, h).data
    const all: Dot[] = []
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const o = (j * w + i) * 4
        if (data[o + 3] > 110) all.push({ x: (i + 0.5) / s - a.w / 2, y: (j + 0.5) / s - a.h / 2, color: `rgb(${data[o]},${data[o + 1]},${data[o + 2]})` })
      }
    const share = Math.min(1, most / Math.max(1, all.length))
    const dots = share >= 1 ? all : all.filter((_, i) => hash(i * 1.37 + 0.5) < share)
    return { dots, step: (1 / s) * Math.sqrt(all.length / Math.max(1, dots.length)) }
  })
}

/** Cuántas unidades mide cada píxel de la hoja: el logo de unos 250 de alto, sin pasar del 80 % del ancho del cuadro. */
const fit = (b: Brush, a: Art) => Math.min(250 / ART, (b.frame.w * 0.8) / a.w, (b.frame.h * 0.5) / a.h)

/** Dibuja una hoja (o algo de su tamaño) centrada en (x, y). */
function put(g: G, source: CanvasImageSource, a: Art, k: number, x = 0, y = 0): void {
  g.drawImage(source, x - (a.w * k) / 2, y - (a.h * k) / 2, a.w * k, a.h * k)
}

function luma(hex: string): number {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255
  return /^#[0-9a-f]{6}$/i.test(hex) ? 0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5) : 0
}
const darkPanel = (b: Brush) => luma(b.panel) < 0.4

/** El color hacia el negro en `k` (0 = igual, 1 = negro). */
function deeper(hex: string, k: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 'rgb(30,30,40)'
  const part = (at: number) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - k))
  return `rgb(${part(1)},${part(3)},${part(5)})`
}

/** El fondo: su color con un halo del acento en el centro y las esquinas más oscuras. Con el fondo quitado, nada. */
function backdrop(b: Brush, glow: number): void {
  if (b.title.graphic?.bare) return
  const { g } = b
  const { x, y, w, h } = b.frame
  g.fillStyle = b.panel
  g.fillRect(x, y, w, h)
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(w, h) / 2)
  halo.addColorStop(0, rgba(b.accent, 0.22 * glow))
  halo.addColorStop(0.55, rgba(b.accent, 0))
  halo.addColorStop(1, darkPanel(b) ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.05)')
  g.fillStyle = halo
  g.fillRect(x, y, w, h)
}

/** El lema entra abriendo sus letras. Si su color no se lee sobre el fondo, va en blanco o casi negro. */
function tagline(b: Brush, y: number, from: number): void {
  const text = b.second.trim()
  if (!text) return
  const p = expoOut(phase(b.t, from, 0.9))
  if (p <= 0) return
  const { g } = b
  const reads = b.title.graphic?.bare || Math.abs(luma(b.ink) - luma(b.panel)) > 0.35
  g.save()
  g.globalAlpha *= p
  g.letterSpacing = `${48 * (0.1 + 0.4 * (1 - p))}px`
  write(b, text, 0, y + 14 * (1 - p), 48, reads ? b.ink : darkPanel(b) ? '#ffffff' : '#16161a', 600)
  g.restore()
}

/** Registra una intro: el fondo, el logo con su efecto (centrado en `y`) y el lema debajo, que entra en `tagAt`. */
function intro(kind: string, draw: (b: Brush, a: Art, k: number, y: number) => void, glow: number, tagAt: number): void {
  DRAW[kind] = (b) =>
    unit(() => {
      backdrop(b, glow)
      const a = art(b)
      if (!a) return
      const k = fit(b, a)
      const y = b.second.trim() ? -30 : 0
      b.g.save()
      draw(b, a, k, y)
      b.g.restore()
      tagline(b, y + (ART * k) / 2 + 72, tagAt)
    })
}

// ---------- Partículas y arena ----------

intro(
  'li-particulas',
  (b, a, k, y) => {
    const { g, t } = b
    const { dots, step } = dotsOf(a, 1500)
    const real = phase(t, 1.7, 0.5)
    const r = Math.max(1.1, step * k * 0.55)
    const reach = Math.hypot(b.frame.w, b.frame.h) * 0.6
    const base = g.globalAlpha
    if (real < 1)
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i]
        // Cada punto llega en espiral desde lejos, a su tiempo.
        const p = expoInOut(phase(t, 0.05 + hash(i * 3.1) * 0.75, 1.05))
        const angle = hash(i * 7.3) * TAU + (1 - p) * 2.4
        const far = reach * (0.35 + 0.65 * hash(i * 1.9)) * (1 - p)
        g.globalAlpha = base * (1 - real) * (0.2 + 0.8 * p)
        g.fillStyle = d.color
        g.fillRect(d.x * k + Math.cos(angle) * far - r, y + d.y * k + Math.sin(angle) * far - r, r * 2, r * 2)
      }
    g.globalAlpha = base * real
    if (real > 0) put(g, a.canvas, a, k, 0, y)
    // Un destello al juntarse.
    const flash = phase(t, 1.55, 0.25) * (1 - phase(t, 1.8, 0.7))
    if (flash > 0) {
      g.globalAlpha = base * flash * 0.7
      g.globalCompositeOperation = 'lighter'
      g.filter = `blur(${16 * b.u}px)`
      put(g, a.canvas, a, k, 0, y)
    }
  },
  1,
  1.9,
)

intro(
  'li-polvo',
  (b, a, k, y) => {
    const { g, t } = b
    const { dots, step } = dotsOf(a, 1800)
    const W = a.w * k
    // La arena se asienta de izquierda a derecha; lo asentado ya es el logo.
    const front = mixed(-0.2, 1.2, expoInOut(phase(t, 0.1, 1.9)))
    g.save()
    g.beginPath()
    g.rect(-W, y - a.h * k, W / 2 + front * W, a.h * k * 2)
    g.clip()
    put(g, a.canvas, a, k, 0, y)
    g.restore()
    const r = Math.max(1, step * k * 0.5)
    const base = g.globalAlpha
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i]
      const lag = ((d.x * k + W / 2) / W - front) / 0.4
      if (lag <= 0 || lag >= 1) continue
      const drift = lag * lag
      g.globalAlpha = base * (1 - lag)
      g.fillStyle = d.color
      const x = d.x * k - drift * W * (0.5 + 0.9 * hash(i * 2.3))
      const yy = y + d.y * k + Math.sin(lag * 6 + i) * 20 * lag - drift * 160 * (hash(i * 5.1) - 0.35)
      g.fillRect(x - r, yy - r, r * 2, r * 2)
    }
    g.globalAlpha = base
  },
  0.8,
  1.7,
)

// ---------- Luz ----------

let sheet: Paper | null = null
/** Una hoja de trabajo del tamaño del logo, limpia. */
function scratch(a: Art): Paper {
  if (!sheet || sheet.canvas.width < a.w || sheet.canvas.height < a.h) sheet = paper(Math.max(a.w, sheet?.canvas.width ?? 0), Math.max(a.h, sheet?.canvas.height ?? 0))
  sheet.x.globalCompositeOperation = 'source-over'
  sheet.x.clearRect(0, 0, sheet.canvas.width, sheet.canvas.height)
  return sheet
}

/** Una estrella de cuatro puntas. */
function star(g: G, x: number, y: number, r: number, color: string): void {
  g.beginPath()
  g.moveTo(x, y - r)
  g.quadraticCurveTo(x, y, x + r, y)
  g.quadraticCurveTo(x, y, x, y + r)
  g.quadraticCurveTo(x, y, x - r, y)
  g.quadraticCurveTo(x, y, x, y - r)
  g.fillStyle = color
  g.fill()
}

/** Destello de lente: el centro, la raya larga y la estrella. */
function flare(b: Brush, x: number, y: number, power: number, width: number): void {
  const { g } = b
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.globalAlpha *= power
  const core = g.createRadialGradient(x, y, 0, x, y, 90)
  core.addColorStop(0, 'rgba(255,255,255,0.95)')
  core.addColorStop(0.25, rgba(b.accent, 0.5))
  core.addColorStop(1, rgba(b.accent, 0))
  g.fillStyle = core
  g.fillRect(x - 90, y - 90, 180, 180)
  g.translate(x, y)
  g.scale(1, 0.03)
  const streak = g.createRadialGradient(0, 0, 0, 0, 0, width)
  streak.addColorStop(0, 'rgba(255,255,255,0.8)')
  streak.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = streak
  g.fillRect(-width, -width, width * 2, width * 2)
  g.restore()
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.globalAlpha *= power
  star(g, x, y, 46 * power, 'rgba(255,255,255,0.9)')
  g.restore()
}

intro(
  'li-brillo',
  (b, a, k, y) => {
    const { g, t } = b
    const born = expoOut(phase(t, 0, 1))
    g.translate(0, y)
    g.save()
    g.globalAlpha *= phase(t, 0, 0.35)
    g.scale(1.1 - 0.1 * born, 1.1 - 0.1 * born)
    // El brillo pasa solo por dentro del logo: se pinta en una hoja aparte.
    const p = scratch(a)
    p.x.drawImage(a.canvas, 0, 0)
    p.x.globalCompositeOperation = 'source-atop'
    for (const v of [phase(t, 0.5, 1.3), phase(t, 2.7, 1.1)]) {
      if (v <= 0 || v >= 1) continue
      const at = mixed(-0.3, 1.3, expoInOut(v)) * a.w
      const band = p.x.createLinearGradient(at - a.h * 0.45, 0, at + a.h * 0.45, a.h)
      band.addColorStop(0, 'rgba(255,255,255,0)')
      band.addColorStop(0.5, 'rgba(255,255,255,0.85)')
      band.addColorStop(1, 'rgba(255,255,255,0)')
      p.x.fillStyle = band
      p.x.fillRect(0, 0, a.w, a.h)
    }
    g.drawImage(p.canvas, 0, 0, a.w, a.h, (-a.w * k) / 2, (-a.h * k) / 2, a.w * k, a.h * k)
    g.restore()
    const W = a.w * k
    const H = a.h * k
    const shine = Math.sin(clamp((t - 1.15) / 0.6) * Math.PI)
    if (shine > 0) flare(b, W * 0.3, -H * 0.22, shine, W * 0.9)
    // Chispas que titilan alrededor.
    for (let i = 0; i < 14; i++) {
      const twinkle = Math.max(0, Math.sin((t * 0.9 + hash(i * 4.1)) * TAU)) ** 10 * phase(t, 0.8, 0.5)
      if (twinkle < 0.02) continue
      star(g, (hash(i * 2.9) - 0.5) * W * 1.2, (hash(i * 6.7) - 0.5) * H * 1.3, 14 * twinkle, rgba('#ffffff', twinkle))
    }
  },
  0.9,
  1.5,
)

intro(
  'li-rayos',
  (b, a, k, y) => {
    const { g, t } = b
    const on = expoOut(phase(t, 0.1, 1.3))
    const reach = Math.hypot(b.frame.w, b.frame.h) * 0.62
    g.save()
    g.translate(0, y)
    g.rotate(t * 0.12)
    const light = g.createRadialGradient(0, 0, 0, 0, 0, reach)
    light.addColorStop(0, rgba(b.accent, 0.55 * on))
    light.addColorStop(1, rgba(b.accent, 0))
    g.fillStyle = light
    const n = 18
    for (let i = 0; i < n; i++) {
      const from = (i / n) * TAU
      const span = (TAU / n) * 0.42 * (0.6 + 0.8 * hash(i * 3.3))
      g.beginPath()
      g.moveTo(0, 0)
      g.arc(0, 0, reach * (0.7 + 0.3 * hash(i * 5.7)) * on, from, from + span)
      g.closePath()
      g.fill()
    }
    g.restore()
    const ring = phase(t, 0.4, 0.9)
    if (ring > 0 && ring < 1) {
      g.beginPath()
      g.arc(0, y, mixed(0.3, 1.5, expoOut(ring)) * a.w * k * 0.5, 0, TAU)
      g.strokeStyle = rgba(b.accent, 1 - ring)
      g.lineWidth = 7 * (1 - ring)
      g.stroke()
    }
    const pop = springy(phase(t, 0.35, 1))
    if (pop <= 0) return
    g.translate(0, y)
    g.globalAlpha *= phase(t, 0.35, 0.2)
    g.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop)
    g.save()
    g.filter = `blur(${22 * b.u}px)`
    g.globalAlpha *= 0.6
    put(g, a.canvas, a, k)
    g.restore()
    put(g, a.canvas, a, k)
  },
  0.6,
  1.3,
)

// ---------- Glitch, cristales y tinta ----------

intro(
  'li-glitch',
  (b, a, k, y) => {
    const { g, t } = b
    const beat = Math.floor(t * 24)
    const calm = phase(t, 0.3, 1.5)
    // Se calma, y luego da un tirón de vez en cuando.
    let amount = 1 - expoOut(calm)
    if (calm >= 1 && hash(Math.floor(t * 6) * 1.7) > 0.86) amount = 0.35
    if (t < 0.45 && hash(beat * 2.3) < 0.4) return
    const W = a.w * k
    const H = a.h * k
    if (amount > 0.01) {
      g.save()
      g.globalAlpha *= 0.85
      put(g, tinted(a, '#ff2d55'), a, k, amount * 26, y)
      put(g, tinted(a, '#18e0ff'), a, k, -amount * 26, y)
      g.restore()
    }
    const bands = 9
    for (let i = 0; i < bands; i++) {
      const top = (a.h / bands) * i
      const jolt = hash(beat * 0.37 + i * 3.1) > 0.55 ? (hash(beat * 1.3 + i) - 0.5) * W * 0.35 * amount : 0
      g.drawImage(a.canvas, 0, top, a.w, a.h / bands, -W / 2 + jolt, y - H / 2 + top * k, W, (a.h / bands) * k + 0.5)
    }
    if (amount > 0.05)
      for (let i = 0; i < 6; i++) {
        if (hash(beat * 0.71 + i * 5.3) < 0.5) continue
        g.fillStyle = i % 2 ? rgba(b.accent, 0.75 * amount) : rgba('#ffffff', 0.5 * amount)
        g.fillRect((hash(i * 9 + beat) - 0.6) * W, y + (hash(i * 4 + beat * 2) - 0.5) * H, W * (0.05 + 0.3 * hash(i + beat * 3)), H * 0.05)
      }
    if (!b.title.graphic?.bare) {
      g.fillStyle = 'rgba(0,0,0,0.12)'
      for (let line = b.frame.y; line < b.frame.y + b.frame.h; line += 6) g.fillRect(b.frame.x, line, b.frame.w, 2)
    }
  },
  0.5,
  1.5,
)

interface Shard {
  points: [number, number][]
  cx: number
  cy: number
}
/** El logo partido en triángulos, con los vértices de dentro movidos para que no parezca una cuadrícula. */
function shardsOf(a: Art): Shard[] {
  return kept(`shards|${a.w}|${a.h}`, () => {
    const cols = 8
    const rows = 4
    const at = (i: number, j: number): [number, number] => {
      const inside = i > 0 && i < cols && j > 0 && j < rows
      const jx = inside ? (hash(i * 7.1 + j * 3.3) - 0.5) * 0.7 : 0
      const jy = inside ? (hash(i * 2.9 + j * 8.7) - 0.5) * 0.7 : 0
      return [((i + jx) / cols) * a.w, ((j + jy) / rows) * a.h]
    }
    const shards: Shard[] = []
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
        const pairs = (i + j) % 2 ? [[p, q, r], [p, r, s]] : [[p, q, s], [q, r, s]]
        for (const points of pairs) shards.push({ points, cx: (points[0][0] + points[1][0] + points[2][0]) / 3, cy: (points[0][1] + points[1][1] + points[2][1]) / 3 })
      }
    return shards
  })
}

intro(
  'li-cristales',
  (b, a, k, y) => {
    const { g, t } = b
    const whole = phase(t, 1.7, 0.3)
    const reach = Math.hypot(b.frame.w, b.frame.h) * 0.5
    if (whole < 1)
      shardsOf(a).forEach((s, i) => {
        const p = expoOut(phase(t, 0.1 + hash(i * 2.7) * 0.55, 1))
        if (p <= 0) return
        const away = Math.atan2(s.cy - a.h / 2, s.cx - a.w / 2) + (hash(i * 5.1) - 0.5) * 1.2
        const far = (1 - p) * reach * (0.6 + 0.6 * hash(i * 8.3))
        const shape = new Path2D()
        shape.moveTo(s.points[0][0] - s.cx, s.points[0][1] - s.cy)
        shape.lineTo(s.points[1][0] - s.cx, s.points[1][1] - s.cy)
        shape.lineTo(s.points[2][0] - s.cx, s.points[2][1] - s.cy)
        shape.closePath()
        g.save()
        g.translate((s.cx - a.w / 2) * k + Math.cos(away) * far, y + (s.cy - a.h / 2) * k + Math.sin(away) * far)
        g.rotate((1 - p) * (hash(i * 4.4) - 0.5) * 6)
        g.scale(k, k)
        g.globalAlpha *= clamp(p * 2) * (1 - whole)
        // El canto del cristal, que se apaga al encajar.
        g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p)})`
        g.lineWidth = 2 / k
        g.stroke(shape)
        g.clip(shape)
        g.drawImage(a.canvas, -s.cx, -s.cy)
        g.restore()
      })
    if (whole <= 0) return
    g.save()
    g.globalAlpha *= whole
    put(g, a.canvas, a, k, 0, y)
    g.restore()
    const shine = phase(t, 1.75, 0.6)
    if (shine > 0 && shine < 1) flare(b, mixed(-0.5, 0.5, shine) * a.w * k, y - a.h * k * 0.15, Math.sin(shine * Math.PI) * 0.8, a.w * k * 0.6)
  },
  0.8,
  1.6,
)

/** Una mancha que tiembla: un círculo con la orilla ondulada. */
function inkPath(r: number, seed: number, t: number, wobble: number): Path2D {
  const path = new Path2D()
  const n = 56
  for (let i = 0; i <= n; i++) {
    const angle = (i / n) * TAU
    const edge = 1 + wobble * (Math.sin(angle * 3 + seed + t * 0.8) * 0.5 + Math.sin(angle * 7 + seed * 2.1 - t * 1.3) * 0.3 + Math.sin(angle * 13 + seed * 3.7) * 0.2)
    if (i === 0) path.moveTo(Math.cos(angle) * r * edge, Math.sin(angle) * r * edge)
    else path.lineTo(Math.cos(angle) * r * edge, Math.sin(angle) * r * edge)
  }
  path.closePath()
  return path
}

intro(
  'li-tinta',
  (b, a, k, y) => {
    const { g, t } = b
    const W = a.w * k
    const H = a.h * k
    const R = Math.max(W * 0.62, H * 0.9)
    g.translate(0, y)
    g.fillStyle = b.accent
    g.save()
    g.scale(1, Math.min(1, (H * 1.05) / R))
    g.fill(inkPath(R * expoOut(phase(t, 0.05, 1.4)), 1.3, t, 0.16))
    // Las gotas que salpican alrededor.
    for (let i = 0; i < 10; i++) {
      const p = expoOut(phase(t, 0.2 + hash(i) * 0.35, 0.9))
      if (p <= 0) continue
      const angle = hash(i * 3.3) * TAU
      const far = R * (1.05 + 0.45 * hash(i * 7)) * p
      g.save()
      g.translate(Math.cos(angle) * far, Math.sin(angle) * far)
      g.fill(inkPath(R * 0.06 * (0.4 + hash(i * 11)) * p, i, t, 0.25))
      g.restore()
    }
    g.restore()
    // El logo sale de la tinta con otra mancha, un poco después.
    const show = expoOut(phase(t, 0.55, 1.2))
    if (show <= 0) return
    g.clip(inkPath(Math.max(W, H) * 0.75 * show, 4.2, t, 0.2))
    put(g, a.canvas, a, k)
  },
  0,
  1.6,
)

// ---------- Volumen, trazo, minimal y neón ----------

intro(
  'li-volumen',
  (b, a, k, y) => {
    const { g, t } = b
    // Gira sobre sí mismo, se asienta con un rebote y luego se mece un poco.
    const angle = (1 - springy(phase(t, 0.1, 1.8))) * Math.PI * 0.9 + Math.sin(t * 0.9) * 0.14 * phase(t, 2, 1)
    const cos = Math.cos(angle)
    const facing = Math.sign(cos) || 1
    const flat = Math.max(0.02, Math.abs(cos)) * facing
    // El grosor va del color de acento, más oscuro: con un logo oscuro, una sombra negra no se distinguiría.
    const side = tinted(a, deeper(b.accent, 0.45))
    const edge = tinted(a, deeper(b.accent, 0.15))
    const depth = 40
    const layers = 20
    g.translate(0, y)
    g.globalAlpha *= phase(t, 0, 0.3)
    // La sombra en el suelo, que se estrecha con el giro.
    const floor = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    floor.addColorStop(0, darkPanel(b) ? 'rgba(0,0,0,0.55)' : 'rgba(10,14,30,0.22)')
    floor.addColorStop(1, 'rgba(0,0,0,0)')
    g.save()
    g.translate(depth * 0.4, a.h * k * 0.46 + depth * 0.5)
    g.scale(Math.max(0.1, Math.abs(cos)) * a.w * k * 0.55, 26)
    g.fillStyle = floor
    g.fillRect(-1, -1, 2, 2)
    g.restore()
    // El grosor: copias más oscuras hacia atrás, en diagonal (se ve en 3D también quieto) y con el giro.
    for (let i = layers; i >= 1; i--) {
      const z = (i / layers) * depth
      g.save()
      g.translate(Math.sin(angle) * z * 1.6 + z * 0.35, z * 0.35)
      g.scale(flat, 1)
      // La capa de delante del grosor, más clara: marca el canto.
      put(g, i === 1 ? edge : side, a, k)
      g.restore()
    }
    g.scale(flat, 1)
    put(g, a.canvas, a, k)
    if (facing < 0) put(g, side, a, k)
  },
  0.7,
  1.9,
)

intro(
  'li-trazo',
  (b, a, k, y) => {
    const { g, t } = b
    const line = outline(a, b.accent, 5)
    const drawn = expoInOut(phase(t, 0.1, 1.5))
    const fill = expoOut(phase(t, 1.35, 0.8))
    const W = a.w * k
    const H = a.h * k
    g.translate(0, y)
    if (drawn > 0) {
      g.save()
      g.beginPath()
      // Un logo ancho se dibuja de izquierda a derecha; uno más cuadrado, dando la vuelta.
      if (a.w / a.h > 1.8) g.rect(-W / 2, -H / 2, W * drawn, H)
      else {
        g.moveTo(0, 0)
        g.arc(0, 0, Math.hypot(W, H), -Math.PI / 2, -Math.PI / 2 + TAU * drawn)
        g.closePath()
      }
      g.clip()
      g.globalAlpha *= 1 - 0.7 * fill
      put(g, line, a, k)
      g.restore()
      if (a.w / a.h > 1.8 && drawn < 1) {
        const pen = g.createLinearGradient(0, -H / 2, 0, H / 2)
        pen.addColorStop(0, rgba(b.accent, 0))
        pen.addColorStop(0.5, rgba(b.accent, 0.9))
        pen.addColorStop(1, rgba(b.accent, 0))
        g.fillStyle = pen
        g.fillRect(-W / 2 + W * drawn - 2, -H / 2, 4, H)
      }
    }
    if (fill <= 0) return
    g.globalAlpha *= fill
    g.scale(0.97 + 0.03 * fill, 0.97 + 0.03 * fill)
    put(g, a.canvas, a, k)
  },
  0.4,
  1.8,
)

intro(
  'li-minimal',
  (b, a, k, y) => {
    const { g, t } = b
    const W = a.w * k
    const H = a.h * k
    const span = (W + 90) * expoInOut(phase(t, 0.05, 0.6))
    const gap = (H / 2 + 14) * expoInOut(phase(t, 0.55, 0.7))
    // Las dos líneas se recogen hacia los lados cuando el logo ya está.
    const tuck = expoInOut(phase(t, 1.7, 0.8))
    const piece = mixed(span / 2, 46, tuck)
    g.translate(0, y)
    g.fillStyle = b.accent
    for (const edge of [-gap, gap]) {
      g.fillRect(-span / 2, edge - 2, piece, 4)
      g.fillRect(span / 2 - piece, edge - 2, piece, 4)
    }
    // El logo sube desde detrás de la línea de abajo.
    const rise = expoOut(phase(t, 0.75, 0.9))
    if (rise <= 0) return
    g.beginPath()
    g.rect(-W, -gap, W * 2, gap * 2)
    g.clip()
    put(g, a.canvas, a, k, 0, (1 - rise) * H * 1.05)
  },
  0,
  1.5,
)

/** Cómo de encendido está el neón: parpadea al arrancar y, luego, de vez en cuando. */
function neonOn(t: number): number {
  const starts: [from: number, to: number, level: number][] = [[0.25, 0.32, 1], [0.32, 0.45, 0], [0.45, 0.5, 0.8], [0.5, 0.62, 0.1], [0.62, 0.66, 1], [0.66, 0.72, 0.3]]
  if (t < 0.25) return 0
  for (const [from, to, level] of starts) if (t >= from && t < to) return level
  return hash(Math.floor(t * 10) * 1.3) > 0.95 ? 0.55 : 1
}

intro(
  'li-neon',
  (b, a, k, y) => {
    const { g, t } = b
    const on = neonOn(t)
    const tube = outline(a, b.accent, 6)
    g.translate(0, y)
    // El tubo apagado se ve un poco.
    g.save()
    g.globalAlpha *= 0.16
    put(g, tube, a, k)
    g.restore()
    if (on <= 0) return
    const floor = g.createRadialGradient(0, a.h * k * 0.55, 0, 0, a.h * k * 0.55, a.w * k * 0.7)
    floor.addColorStop(0, rgba(b.accent, 0.22 * on))
    floor.addColorStop(1, rgba(b.accent, 0))
    g.fillStyle = floor
    g.fillRect(-a.w * k, 0, a.w * k * 2, a.h * k * 1.2)
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha *= on * 0.9
    g.filter = `blur(${18 * b.u}px)`
    put(g, tube, a, k)
    g.filter = `blur(${5 * b.u}px)`
    put(g, tube, a, k)
    g.restore()
    g.globalAlpha *= on
    put(g, tube, a, k)
    put(g, outline(a, '#ffffff', 2.2), a, k)
    g.globalAlpha *= 0.14
    put(g, a.canvas, a, k)
  },
  0.25,
  1.4,
)

// ---------- Onda, rebanadas y píxeles ----------

intro(
  'li-onda',
  (b, a, k, y) => {
    const { g, t } = b
    const hit = 0.5
    const fall = phase(t, 0.08, hit - 0.08)
    const after = t - hit
    const shake = after > 0 ? Math.exp(-after * 7) : 0
    const W = a.w * k
    const H = a.h * k
    const reach = Math.hypot(b.frame.w, b.frame.h) * 0.55
    g.save()
    g.translate(Math.sin(t * 83) * 14 * shake, y + Math.cos(t * 71) * 10 * shake)
    if (after > 0) {
      // El humo que levanta el golpe.
      const smoke = darkPanel(b) ? '#d9d9de' : '#5a5a62'
      for (let i = 0; i < 18; i++) {
        const q = expoOut(phase(t, hit + hash(i) * 0.1, 1.6 + hash(i * 3)))
        const angle = hash(i * 7.7) * TAU
        const far = (0.3 + 0.9 * q) * Math.max(W, H) * 0.55 * (0.6 + 0.6 * hash(i * 2))
        const r = (40 + 90 * hash(i * 5)) * (0.5 + q)
        const x = Math.cos(angle) * far
        const yy = Math.sin(angle) * far * 0.6
        const puff = g.createRadialGradient(x, yy, 0, x, yy, r)
        puff.addColorStop(0, rgba(smoke, 0.22 * (1 - q)))
        puff.addColorStop(1, rgba(smoke, 0))
        g.fillStyle = puff
        g.fillRect(x - r, yy - r, r * 2, r * 2)
      }
      for (let i = 0; i < 3; i++) {
        const q = phase(t, hit + i * 0.09, 1.1)
        if (q <= 0 || q >= 1) continue
        const r = expoOut(q) * reach
        g.beginPath()
        g.ellipse(0, 0, r, r * 0.75, 0, 0, TAU)
        g.strokeStyle = rgba(b.accent, (1 - q) * 0.9)
        g.lineWidth = (10 - 3 * i) * (1 - q)
        g.stroke()
      }
    }
    if (fall > 0) {
      const s = mixed(3.4, 1, fall * fall)
      g.globalAlpha *= clamp(fall * 3)
      g.scale(s, s)
      if (s > 1.05) g.filter = `blur(${(s - 1) * 5 * b.u}px)`
      put(g, a.canvas, a, k)
    }
    g.restore()
    const flash = after > 0 ? Math.exp(-after * 9) : 0
    if (flash > 0.01 && !b.title.graphic?.bare) {
      g.fillStyle = `rgba(255,255,255,${0.5 * flash})`
      g.fillRect(b.frame.x, b.frame.y, b.frame.w, b.frame.h)
    }
  },
  0.5,
  1.2,
)

intro(
  'li-rebanadas',
  (b, a, k, y) => {
    const { g, t } = b
    const n = 7
    const W = a.w * k
    const H = a.h * k
    const far = b.frame.w * 0.65
    for (let i = 0; i < n; i++) {
      const from = i % 2 ? 1 : -1
      const top = y - H / 2 + (a.h / n) * i * k
      const tall = (a.h / n) * k + 0.5
      // Primero cruza la franja de color; detrás llega su trozo de logo.
      const grow = expoInOut(phase(t, 0.05 + i * 0.06, 0.6))
      const leave = expoInOut(phase(t, 0.6 + i * 0.06, 0.5))
      const bar = W * 1.1 * (grow - leave)
      if (bar > 0.5) {
        g.fillStyle = i % 2 ? b.accent : rgba(b.accent, 0.7)
        const start = from < 0 ? -W * 0.55 + W * 1.1 * leave : W * 0.55 - W * 1.1 * grow
        g.fillRect(start, top, bar, tall)
      }
      const slide = expoOut(phase(t, 0.3 + i * 0.06, 0.8))
      if (slide > 0) g.drawImage(a.canvas, 0, (a.h / n) * i, a.w, a.h / n, -W / 2 + from * (1 - slide) * far, top, W, tall)
    }
  },
  0.2,
  1.5,
)

/** El logo en bloques de `block` píxeles de la hoja (una hoja pequeña que se dibuja sin suavizar). */
function blocks(a: Art, block: number): Paper {
  return kept(`blocks|${a.key}|${block}`, () => {
    const p = paper(Math.ceil(a.w / block), Math.ceil(a.h / block))
    p.x.drawImage(a.canvas, 0, 0, p.canvas.width, p.canvas.height)
    return p
  })
}

intro(
  'li-pixeles',
  (b, a, k, y) => {
    const { g, t } = b
    const W = a.w * k
    const H = a.h * k
    const sizes = [40, 20, 10, 5]
    const sharp = phase(t, 0.95, 1)
    g.translate(0, y)
    if (sharp >= 1) return put(g, a.canvas, a, k)
    if (sharp > 0) {
      g.imageSmoothingEnabled = false
      g.drawImage(blocks(a, sizes[Math.min(sizes.length - 1, Math.floor(sharp * sizes.length))]).canvas, -W / 2, -H / 2, W, H)
      return
    }
    // Al principio, los bloques grandes aparecen de uno en uno.
    const coarse = blocks(a, sizes[0])
    const { width, height } = coarse.canvas
    const data = kept(`cells|${a.key}`, () => coarse.x.getImageData(0, 0, width, height).data)
    const cell = sizes[0] * k
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) {
        const o = (j * width + i) * 4
        if (data[o + 3] < 40) continue
        const p = expoOut(phase(t, 0.1 + hash(i * 3.7 + j * 9.1) * 0.7, 0.25))
        if (p <= 0) continue
        const side = cell * p
        g.fillStyle = `rgba(${data[o]},${data[o + 1]},${data[o + 2]},${data[o + 3] / 255})`
        g.fillRect(-W / 2 + (i + 0.5) * cell - side / 2, -H / 2 + (j + 0.5) * cell - side / 2, side, side)
      }
  },
  0.3,
  1.8,
)
