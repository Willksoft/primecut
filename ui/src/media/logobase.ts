/**
 * La base de las intros de logo en 2D moderno (model/kit-logointros.ts; los efectos, en logointros.ts). Fondo plano, colores vivos y formas que entran con
 * rebote. Parten de hojas hechas una vez: el logo con el nombre, el logo solo (o la inicial del nombre, para la
 * ficha) y el nombre solo. El acento da también sus dos vecinos de color, para el confeti, los círculos y las píldoras.
 * Nada es al azar de verdad: cada cuadro sale del tiempo, así que la vista previa y la exportación coinciden.
 */
import { clamp, DRAW, hash, TAU, type Brush } from './elements'
import { unit } from './parts'
import { pictures } from './pictures'
import { expoOut, font, phase, write } from './stage'
import { FINISHES } from '../model/kit-logointros'

export type G = Brush['g']
export type Ctx = OffscreenCanvasRenderingContext2D
export interface Paper {
  canvas: OffscreenCanvas
  x: Ctx
}

export function paper(w: number, h: number): Paper {
  const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)))
  return { canvas, x: canvas.getContext('2d')! }
}

/** Alto del logo en la hoja, en píxeles, y el margen que lo rodea (para el contorno). */
export const ART = 300
export const PAD = 26

/** Una hoja: `w` y `h` son sus píxeles, margen incluido. */
export interface Art {
  key: string
  canvas: OffscreenCanvas
  w: number
  h: number
}

export const made = new Map<string, unknown>()
/** Lo que se hace una vez por logo, nombre y acabado. */
export function kept<T>(key: string, make: () => T): T {
  if (made.has(key)) return made.get(key) as T
  if (made.size > 80) made.clear()
  const value = make()
  made.set(key, value)
  return value
}

export function finishOf(b: Brush): string {
  const style = b.title.graphic?.style
  return style && FINISHES.some(([id]) => id === style) ? style : 'original'
}

/** «todo»: el logo con el nombre al lado; «marca»: el logo solo o, sin logo, la inicial; «nombre»: el nombre solo. */
export type Part = 'todo' | 'marca' | 'nombre'

/**
 * Una hoja. El acabado pinta el logo (blanco o del acento); sin logo, el nombre hace de logo y se pinta él. Con logo,
 * el nombre va de `color`. Null si no hay nada que dibujar.
 */
export function sheet(b: Brush, part: Part, color = b.ink): Art | null {
  const graphic = b.title.graphic
  const image = part !== 'nombre' && graphic?.logo ? pictures.get(graphic.logo) : undefined
  const full = b.title.text.trim()
  const text = part === 'nombre' ? full : part === 'todo' ? full : image ? '' : (Array.from(full)[0] ?? '').toUpperCase()
  if (!image && !text) return null
  const look = finishOf(b)
  const tone = look === 'blanco' ? '#ffffff' : look === 'color' ? b.accent : ''
  const key = ['hoja', part, graphic?.logo ?? '', image?.width ?? 0, text, look, b.accent, color, graphic?.logoColor ?? '', graphic?.font ?? ''].join('|')
  return kept(key, () => {
    const markW = image ? Math.min(ART * 2.4, (image.width * ART) / image.height) : 0
    const markH = image ? (markW * image.height) / image.width : 0
    // Con logo, el nombre va a su lado y más pequeño; sin él, el nombre es el logo (y la inicial llena la ficha).
    const size = image ? ART * 0.46 : part === 'marca' ? ART * 0.92 : ART * 0.78
    const probe = paper(1, 1)
    font({ ...b, g: probe.x }, size, 800)
    const textW = text ? probe.x.measureText(text).width : 0
    const gap = image && text ? ART * 0.2 : 0
    const { canvas, x } = paper(markW + gap + textW + PAD * 2, ART + PAD * 2)
    if (image) {
      const own = paper(markW, markH)
      own.x.imageSmoothingQuality = 'high'
      own.x.drawImage(image, 0, 0, markW, markH)
      const paint = tone || graphic?.logoColor
      if (paint) {
        own.x.globalCompositeOperation = 'source-in'
        own.x.fillStyle = paint
        own.x.fillRect(0, 0, markW, markH)
      }
      x.drawImage(own.canvas, PAD, PAD + (ART - markH) / 2)
    }
    if (text) {
      font({ ...b, g: x }, size, 800)
      x.textAlign = 'left'
      x.textBaseline = 'middle'
      // El acabado pinta el nombre solo cuando hace de logo (sin logo y no es la hoja del nombre suelto).
      x.fillStyle = image || part === 'nombre' ? color : tone || color
      x.fillText(text, PAD + markW + gap, PAD + ART / 2)
    }
    return { key, canvas, w: canvas.width, h: canvas.height }
  })
}

/** La hoja entera de un solo color. */
export function tinted(a: Art, color: string): OffscreenCanvas {
  return kept(`tint|${a.key}|${color}`, () => {
    const { canvas, x } = paper(a.w, a.h)
    x.drawImage(a.canvas, 0, 0)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = color
    x.fillRect(0, 0, a.w, a.h)
    return canvas
  })
}

/** El contorno del logo, de `width` píxeles de la hoja hacia fuera. */
export function outline(a: Art, color: string, width: number): OffscreenCanvas {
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

/** Puntos del logo (en píxeles de la hoja, respecto a su centro), `most` como mucho, y lo que mide cada uno. */
export function dotsOf(a: Art, most: number): { dots: { x: number; y: number }[]; step: number } {
  return kept(`dots|${a.key}|${most}`, () => {
    const s = Math.min(1, 170 / a.h)
    const w = Math.max(1, Math.round(a.w * s))
    const h = Math.max(1, Math.round(a.h * s))
    const { x } = paper(w, h)
    x.drawImage(a.canvas, 0, 0, w, h)
    const data = x.getImageData(0, 0, w, h).data
    const all: { x: number; y: number }[] = []
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (data[(j * w + i) * 4 + 3] > 110) all.push({ x: (i + 0.5) / s - a.w / 2, y: (j + 0.5) / s - a.h / 2 })
    const share = Math.min(1, most / Math.max(1, all.length))
    const dots = share >= 1 ? all : all.filter((_, i) => hash(i * 1.37 + 0.5) < share)
    return { dots, step: (1 / s) * Math.sqrt(all.length / Math.max(1, dots.length)) }
  })
}

/** Cuántas unidades mide cada píxel de la hoja: el logo de unos 250 de alto, sin pasar del 80 % del ancho del cuadro. */
export const fit = (b: Brush, a: Art, tall = 250) => Math.min(tall / ART, (b.frame.w * 0.8) / a.w, (b.frame.h * 0.5) / a.h)

/** Dibuja una hoja (o algo de su tamaño) centrada en (x, y). */
export function put(g: G, source: CanvasImageSource, a: Art, k: number, x = 0, y = 0): void {
  g.drawImage(source, x - (a.w * k) / 2, y - (a.h * k) / 2, a.w * k, a.h * k)
}

// ---------- Color y movimiento ----------

export function luma(hex: string): number {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255
  return /^#[0-9a-f]{6}$/i.test(hex) ? 0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5) : 0
}
export const darkPanel = (b: Brush) => luma(b.panel) < 0.4

/** Mezcla un color #rrggbb con otro (0 = el primero, 1 = el segundo). */
export function blend(hex: string, other: string, k: number): string {
  const ok = (c: string) => /^#[0-9a-f]{6}$/i.test(c)
  if (!ok(hex) || !ok(other)) return hex
  const part = (c: string, at: number) => parseInt(c.slice(at, at + 2), 16)
  return `#${[1, 3, 5].map((at) => Math.round(part(hex, at) + (part(other, at) - part(hex, at)) * k).toString(16).padStart(2, '0')).join('')}`
}

/**
 * El acento, su tono claro y su tono oscuro: una paleta de un solo color, que siempre combina (girar el tono daba
 * verdes chillones al lado del coral o del azul).
 */
export function palette(b: Brush): [string, string, string] {
  return [b.accent, blend(b.accent, '#ffffff', 0.5), blend(b.accent, '#000000', 0.38)]
}

/** Sale de 0 y se pasa un poco antes de quedarse en 1. */
export const backOut = (v: number) => {
  const x = clamp(v) - 1
  return 1 + 2.70158 * x ** 3 + 1.70158 * x ** 2
}
/** Cae y bota dos veces. */
export function bounceOut(v: number): number {
  const x = clamp(v)
  if (x < 1 / 2.75) return 7.5625 * x * x
  if (x < 2 / 2.75) return 7.5625 * (x - 1.5 / 2.75) ** 2 + 0.75
  if (x < 2.5 / 2.75) return 7.5625 * (x - 2.25 / 2.75) ** 2 + 0.9375
  return 7.5625 * (x - 2.625 / 2.75) ** 2 + 0.984375
}

/** El lema sube desde detrás de una línea invisible. Si su color no se lee sobre el fondo, va en blanco o casi negro. */
export function tagline(b: Brush, y: number, from: number): void {
  const text = b.second.trim()
  if (!text) return
  const p = expoOut(phase(b.t, from, 0.8))
  if (p <= 0) return
  const { g } = b
  const reads = b.title.graphic?.bare || Math.abs(luma(b.ink) - luma(b.panel)) > 0.35
  g.save()
  g.beginPath()
  g.rect(b.frame.x, y - 40, b.frame.w, 80)
  g.clip()
  g.letterSpacing = '3px'
  write(b, text, 0, y + 60 * (1 - p), 44, reads ? b.ink : darkPanel(b) ? '#ffffff' : '#16161a', 500)
  g.restore()
}

/**
 * Registra una intro: el fondo plano, el logo con su efecto (centrado en `y`) y el lema debajo, que entra en `tagAt`.
 * `below` dice hasta dónde baja el efecto desde el centro cuando pasa del logo (una mancha, una sombra): el lema va
 * debajo de eso y no encima, y el conjunto sube la mitad para seguir centrado.
 */
export function intro(kind: string, draw: (b: Brush, a: Art, k: number, y: number) => void, tagAt: number, below?: (a: Art, k: number) => number): void {
  DRAW[kind] = (b) =>
    unit(() => {
      if (!b.title.graphic?.bare) {
        b.g.fillStyle = b.panel
        b.g.fillRect(b.frame.x, b.frame.y, b.frame.w, b.frame.h)
      }
      const a = sheet(b, 'todo')
      if (!a) return
      const k = fit(b, a)
      const has = b.second.trim() !== ''
      const low = Math.max((ART * k) / 2, below?.(a, k) ?? 0)
      const y = has ? -34 - (low - (ART * k) / 2) / 2 : 0
      b.g.save()
      draw(b, a, k, y)
      b.g.restore()
      tagline(b, y + low + 74, tagAt)
    })
}

/** Lo lejos que está la esquina más lejana del cuadro. */
export const reach = (b: Brush) => Math.max(...[b.frame.x, b.frame.x + b.frame.w].flatMap((x) => [b.frame.y, b.frame.y + b.frame.h].map((y) => Math.hypot(x, y))))

/**
 * La ficha (o el anillo) con el logo y el nombre a su lado: dónde va cada uno cuando ya están juntos. Sin nombre, la
 * ficha se queda en el centro.
 */
export function lockup(b: Brush, side: number): { mark: Art | null; word: Art | null; km: number; kw: number; markX: number; wordX: number } {
  const mark = sheet(b, 'marca')
  const word = sheet(b, 'nombre')
  const km = mark ? Math.min((side * 0.6) / ART, (side * 0.78) / mark.w) : 0
  let kw = word ? 150 / ART : 0
  const gap = 48
  const room = b.frame.w * 0.86
  if (word && side + gap + word.w * kw > room) kw = Math.max(0.05, (room - side - gap) / word.w)
  const wordW = word ? word.w * kw : 0
  const total = side + (word ? gap + wordW : 0)
  const markX = -total / 2 + side / 2
  return { mark, word, km, kw, markX, wordX: markX + side / 2 + gap + wordW / 2 }
}

/** El nombre entra deslizándose desde detrás de la ficha. */
export function slideWord(b: Brush, l: ReturnType<typeof lockup>, side: number, markX: number, y: number, p: number): void {
  if (!l.word || p <= 0) return
  const { g } = b
  g.save()
  g.beginPath()
  g.rect(markX + side / 2 + 6, y - 300, b.frame.w, 600)
  g.clip()
  put(g, l.word.canvas, l.word, l.kw, l.wordX - (1 - p) * l.word.w * l.kw * 0.7, y)
  g.restore()
}

