/**
 * Lo que comparten las escenas de la promo (diseñadas en 1280×720): papel, letras que entran una
 * a una, la ventana de la aplicación con su cámara, el cursor y contenido vivo dentro de ella.
 */
import { graphicClock, graphicTitle, GRAPHICS } from '../model/graphics'
import type { Title } from '../model/title'
import { box, circle, flat, measure, soft, write, type Space } from './agents'
import { clamp } from './elements'
import { alVolverGrafica } from './grafica.ts'
import { nested, shot, warm } from './promoassets'
import { expoIn, expoInOut, expoOut, mixed, phase } from './stage'

export const PAPER = '#f4f3f0'
export const INK = '#101012'
export const MUTED = '#77767d'
export const BLUE = '#0a84ff'
/** Las fotos de la interfaz miden 1440×810 en medidas de la página. */
export const PAGE_W = 1440
export const PAGE_H = 810
/** La ventana sin acercar ocupa 1120×630 del cuadro. */
const BASE = 1120 / PAGE_W

export function paper(p: Space): void {
  warm(p)
  const { g, t } = p
  g.fillStyle = PAPER
  g.fillRect(p.left, p.top, p.W, p.H)
  // Dos manchas muy suaves que se mueven despacio: el fondo nunca está muerto.
  const wash = (x: number, y: number, r: number, color: string) => {
    const paint = g.createRadialGradient(x, y, 0, x, y, r)
    paint.addColorStop(0, color)
    paint.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = paint
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  wash(-420 + Math.sin(t * 0.4) * 60, -220, 620, 'rgba(255,255,255,0.9)')
  wash(470 + Math.cos(t * 0.3) * 70, 300, 560, 'rgba(206,214,236,0.55)')
}

interface Type {
  weight?: number
  /** Segundos entre una letra y la siguiente. */
  step?: number
  align?: 'center' | 'left' | 'right'
  /** Segundo en que se van. */
  out?: number
  tracking?: number
}

/** Texto que entra letra por letra: sube, se enfoca y aparece. Devuelve su ancho. */
export function letters(p: Space, text: string, x: number, y: number, size: number, color: string, from: number, how: Type = {}): number {
  const { g, t } = p
  const { weight = 600, step = 0.028, align = 'center', out, tracking = -0.022 } = how
  g.save()
  g.letterSpacing = `${size * tracking}px`
  const total = measure(p, text, size, weight)
  const left = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  let before = ''
  ;[...text].forEach((letter, i) => {
    const at = before ? measure(p, before, size, weight) : 0
    before += letter
    if (letter === ' ') return
    const k = expoOut(phase(t, from + i * step, 0.55))
    const gone = out === undefined ? 0 : expoIn(phase(t, out + i * step * 0.4, 0.28))
    if (k <= 0 || gone >= 1) return
    g.save()
    g.globalAlpha *= k * (1 - gone)
    const blur = (1 - k + gone) * size * 0.14 * p.s
    if (blur > 0.5) g.filter = `blur(${blur}px)`
    write(p, letter, left + at, y + (1 - k) * size * 0.42 - gone * size * 0.3, size, color, weight, 'left')
    g.restore()
  })
  g.restore()
  return total
}

/** Una frase que entra palabra a palabra, `every` segundos entre una y otra, alineada como la frase entera. Devuelve su ancho. */
export function wordByWord(p: Space, text: string, x: number, y: number, size: number, color: string, from: number, every: number, how: Type = {}): number {
  const { g } = p
  const { weight = 600, align = 'center', tracking = -0.022 } = how
  const words = text.split(' ')
  g.save()
  g.letterSpacing = `${size * tracking}px`
  const total = measure(p, text, size, weight)
  const starts = words.map((_, i) => (i ? measure(p, `${words.slice(0, i).join(' ')} `, size, weight) : 0))
  g.restore()
  const left = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  words.forEach((word, i) => letters(p, word, left + starts[i], y, size, color, from + i * every, { ...how, align: 'left' }))
  return total
}

/** Una píldora blanca abajo con una frase corta. */
export function caption(p: Space, text: string, from: number, to: number, y = 312): void {
  const { g, t } = p
  const k = expoOut(phase(t, from, 0.45)) * (1 - expoIn(phase(t, to, 0.3)))
  if (k <= 0) return
  g.save()
  g.letterSpacing = '-0.3px'
  const w = measure(p, text, 23, 600) + 52
  g.letterSpacing = '0px'
  g.globalAlpha = Math.min(1, k)
  g.translate(0, (1 - k) * 26)
  soft(p, 30, 'rgba(10,10,20,0.28)', 10)
  box(g, -w / 2, y - 25, w, 50, 25, '#ffffff')
  flat(g)
  letters(p, text, 0, y + 1, 23, INK, from + 0.08, { step: 0.012 })
  g.restore()
}

export interface Cam {
  z: number
  x: number
  y: number
}

/** Claves de cámara: [segundo, acercamiento, x, y] en medidas de la página. */
export function camera(t: number, keys: [number, number, number, number][]): Cam {
  let i = 0
  while (i < keys.length - 1 && t >= keys[i + 1][0]) i++
  const [at, z, x, y] = keys[i]
  const next = keys[i + 1]
  if (!next || t <= at) return { z, x, y }
  const u = expoInOut(phase(t, at, next[0] - at))
  return { z: mixed(z, next[1], u), x: mixed(x, next[2], u), y: mixed(y, next[3], u) }
}

export const WHOLE: [number, number, number] = [1, PAGE_W / 2, PAGE_H / 2]

/** La ventana de la aplicación vista por la cámara. `over` pinta en medidas de la página. */
export function appWindow(p: Space, name: string, cam: Cam, over?: () => void, lift = 0, alpha = 1): void {
  const { g } = p
  if (alpha <= 0) return
  // Un latido casi imperceptible al empezar cada compás (uno cada dos segundos).
  const k = BASE * cam.z * (1 + 0.011 * Math.max(0, 1 - (p.t % 2) / 0.28))
  const w = PAGE_W * k
  const h = PAGE_H * k
  const left = -cam.x * k
  const top = -cam.y * k
  const r = 13 * cam.z
  g.save()
  g.globalAlpha *= alpha
  g.translate(0, lift)
  soft(p, 70, 'rgba(16,18,40,0.30)', 28)
  box(g, left, top, w, h, r, '#0f0f0f')
  flat(g)
  g.beginPath()
  g.roundRect(left, top, w, h, r)
  g.clip()
  const image = shot(name, w * p.s)
  g.imageSmoothingQuality = 'high'
  if (image) g.drawImage(image, left, top, w, h)
  g.translate(left, top)
  g.scale(k, k)
  over?.()
  g.restore()
}

export type Rect = [number, number, number, number]

const slots = new Map<string, OffscreenCanvas>()
/** Lo que ya está pintado en cada hueco pequeño. */
const painted = new Map<string, string>()
alVolverGrafica(() => {
  slots.clear()
  painted.clear()
})

function slot(name: string, width: number, height: number): OffscreenCanvasRenderingContext2D {
  let canvas = slots.get(name)
  if (!canvas || canvas.width !== width || canvas.height !== height) {
    canvas = new OffscreenCanvas(width, height)
    slots.set(name, canvas)
  }
  const c = canvas.getContext('2d')!
  c.reset()
  c.imageSmoothingQuality = 'high'
  return c
}

/**
 * Pinta algo en un lienzo aparte, con los píxeles que de verdad se verán, y lo coloca en el hueco.
 * `scale` es cuántas unidades del cuadro mide una de la página (la de la ventana). Con `stamp`,
 * solo se vuelve a pintar cuando cambia: en los huecos pequeños basta con unas veces por segundo.
 */
export function live(p: Space, name: string, rect: Rect, scale: number, paint: (c: OffscreenCanvasRenderingContext2D, w: number, h: number) => void, radius = 8, stamp?: string): void {
  warm(p)
  const [x, y, w, h] = rect
  let wide = Math.max(8, Math.min(1920, Math.round(w * scale * p.s)))
  // De 32 en 32: un acercamiento lento no obliga a repintar a cada cuadro.
  if (stamp !== undefined) wide = Math.ceil(wide / 32) * 32
  const high = Math.max(8, Math.round((wide * h) / w))
  const key = stamp === undefined ? '' : `${stamp}:${wide}`
  let canvas = slots.get(name)
  if (!key || painted.get(name) !== key || !canvas) {
    const c = slot(name, wide, high)
    paint(c, wide, high)
    canvas = c.canvas
    painted.set(name, key)
  }
  const { g } = p
  g.save()
  g.beginPath()
  g.roundRect(x, y, w, h, radius)
  g.clip()
  g.drawImage(canvas, x, y, w, h)
  g.restore()
}

export const windowScale = (cam: Cam) => BASE * cam.z

/** Una foto llenando el hueco, con un acercamiento lento. */
export function cover(c: OffscreenCanvasRenderingContext2D, image: ImageBitmap | undefined, w: number, h: number, zoom = 1, dx = 0, dy = 0): void {
  if (!image) {
    c.fillStyle = '#2a2a30'
    c.fillRect(0, 0, w, h)
    return
  }
  const k = Math.max(w / image.width, h / image.height) * zoom
  c.drawImage(image, (w - image.width * k) / 2 + dx * w, (h - image.height * k) / 2 + dy * h, image.width * k, image.height * k)
}

const made = new Map<string, Title>()

export interface Piece {
  text?: string
  second?: string
  /** Fotos de ejemplo, por nombre. */
  photos?: string[]
  size?: number
  x?: number
  y?: number
  colors?: string[]
  /** Aplicación de un aviso (model/apps.ts). */
  app?: string
}

/** Una pieza del catálogo, con lo que se le quiera cambiar. */
export function pieceTitle(kind: string, change: Piece = {}): Title {
  const key = kind + JSON.stringify(change)
  let title = made.get(key)
  if (!title) {
    const base = graphicTitle(kind, 'own')
    title = {
      ...base,
      x: change.x ?? 0.5,
      y: change.y ?? 0.5,
      ...(change.text !== undefined ? { text: change.text } : {}),
      graphic: {
        ...base.graphic!,
        ...(change.second !== undefined ? { second: change.second } : {}),
        ...(change.photos ? { images: change.photos.map((n) => `muestra:${n}`) } : {}),
        ...(change.size !== undefined ? { size: change.size } : {}),
        ...(change.colors ? { colors: change.colors } : {}),
        ...(change.app ? { app: change.app } : {}),
      },
    }
    made.set(key, title)
  }
  return title
}

export function piece(c: OffscreenCanvasRenderingContext2D, title: Title, w: number, h: number, t: number): void {
  c.save()
  try {
    nested.draw?.(c, title, { width: w, height: h }, graphicClock(title, t))
  } catch {
    // Una pieza que no se pueda dibujar no tumba la escena.
  }
  c.restore()
}

let names: Map<string, string> | null = null
/** El identificador de una pieza por el nombre que se lee en su ficha. */
export function kindNamed(name: string): string | undefined {
  names ??= new Map(GRAPHICS.map((g) => [g.name, g.kind]))
  return names.get(name)
}

/** El cursor, siempre del mismo tamaño en pantalla. Recorre [segundo, x, y] y marca sus clics. */
export function cursor(p: Space, cam: Cam, path: [number, number, number][], clicks: number[] = []): [number, number] {
  const { g, t } = p
  let i = 0
  while (i < path.length - 1 && t >= path[i + 1][0]) i++
  const [at, x0, y0] = path[i]
  const next = path[i + 1]
  const u = next && t > at ? expoInOut(phase(t, at, next[0] - at)) : 0
  const x = next ? mixed(x0, next[1], u) : x0
  // Un recorrido algo curvo, como una mano.
  const y = (next ? mixed(y0, next[2], u) : y0) - Math.sin(u * Math.PI) * 18
  if (t < path[0][0]) return [x, y]
  const unit = 1 / (BASE * cam.z)
  for (const click of clicks) {
    const k = phase(t, click, 0.5)
    if (k > 0 && k < 1) {
      g.globalAlpha = 1 - k
      circle(g, x, y, (8 + 30 * expoOut(k)) * unit, undefined, BLUE, 3 * unit)
      g.globalAlpha = 1
    }
  }
  const press = clicks.reduce((most, c) => Math.max(most, t >= c && t < c + 0.18 ? Math.sin(((t - c) / 0.18) * Math.PI) : 0), 0)
  g.save()
  g.translate(x, y)
  g.scale(unit * 1.55 * (1 - 0.16 * clamp(press)), unit * 1.55 * (1 - 0.16 * clamp(press)))
  const shape = new Path2D('M0 0 L0 17 L4.4 13.2 L7.4 20 L10.6 18.6 L7.7 12.2 L13.4 12.2 Z')
  g.lineJoin = 'round'
  g.shadowColor = 'rgba(0,0,0,0.45)'
  g.shadowBlur = 7 * p.s
  g.strokeStyle = '#000000'
  g.lineWidth = 2.2
  g.stroke(shape)
  g.shadowColor = 'transparent'
  g.fillStyle = '#ffffff'
  g.fill(shape)
  g.restore()
  return [x, y]
}

/**
 * Cómo empieza cada escena: la frase sola en el papel y luego deja sitio a la ventana, que sube.
 * Devuelve cuánto le falta por subir y cuánto se ve.
 */
export function opening(p: Space, title: string, hold = 1.05): { lift: number; alpha: number } {
  // La frase se va antes de que la ventana llegue arriba: no se pisan.
  letters(p, title, 0, 0, 54, INK, 0.05, { out: hold - 0.2, step: 0.022 })
  const k = expoOut(phase(p.t, hold + 0.2, 0.75))
  return { lift: (1 - k) * 560, alpha: Math.min(1, k * 1.6) }
}
