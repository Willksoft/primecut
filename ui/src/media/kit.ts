/**
 * Lo que comparten los carruseles, productos, cristal y llamadas: fotos con su encuadre,
 * formas de aparecer y el cristal líquido.
 */
import { faceOf, sampleOf, faceId, noteSample, picture } from './samples'
import { inParts, paintCount, unit } from './parts'
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import { backless, clamp, icon, out, rgba, smooth, TAU, type Brush } from './elements'
import { pictures, sized } from './pictures'

// ---------- movimiento ----------

export function bounce(v: number): number {
  const p = clamp(v)
  const n = 7.5625
  const d = 2.75
  if (p < 1 / d) return n * p * p
  if (p < 2 / d) return n * (p - 1.5 / d) ** 2 + 0.75
  if (p < 2.5 / d) return n * (p - 2.25 / d) ** 2 + 0.9375
  return n * (p - 2.625 / d) ** 2 + 0.984375
}
export const elastic = (v: number) => {
  const p = clamp(v)
  return p === 0 || p === 1 ? p : 2 ** (-9 * p) * Math.sin(((p * 10 - 0.75) * TAU) / 3) + 1
}
export const spring = (v: number) => {
  const p = clamp(v)
  return 1 - Math.exp(-6 * p) * Math.cos(11 * p)
}

/**
 * Mete en escena la pieza `i` como se haya elegido, alrededor del origen actual. false: aún no
 * ha salido. Se usa entre save() y restore().
 */
export function appear(b: Brush, i = 0, from = 0, stagger = 0.12, usual = 'rebote'): boolean {
  const style = b.title.graphic?.appear ?? usual
  const p = (b.t - from - i * stagger) / (style === 'rebote' || style === 'elastico' ? 0.85 : 0.55)
  if (style === 'ninguno') return true
  if (p <= 0) return false
  const g = b.g
  const q = out(p)
  g.globalAlpha *= clamp(p * 3)
  if (style === 'rebote') g.translate(0, -(1 - bounce(p)) * 260)
  else if (style === 'elastico') g.scale(Math.max(0.01, elastic(p)), Math.max(0.01, elastic(p)))
  else if (style === 'resorte') g.scale(0.4 + 0.6 * spring(p), 0.4 + 0.6 * spring(p))
  else if (style === 'subir') g.translate(0, (1 - q) * 180)
  else if (style === 'bajar') g.translate(0, -(1 - q) * 180)
  else if (style === 'izquierda') g.translate(-(1 - q) * 360, 0)
  else if (style === 'derecha') g.translate((1 - q) * 360, 0)
  else if (style === 'zoom') g.scale(0.35 + 0.65 * q, 0.35 + 0.65 * q)
  else if (style === 'giro') {
    g.rotate((1 - q) * -1.4)
    g.scale(Math.max(0.01, q), Math.max(0.01, q))
  } else if (style === 'voltear') g.scale(Math.max(0.01, q), 1)
  else if (style === 'desenfoque' && p < 1) g.filter = `blur(${(1 - q) * 26 * b.u}px)`
  return true
}

/** Movimiento suave mientras está en pantalla (se puede apagar). */
export function idle(b: Brush, i = 0, amount = 8): void {
  const loop = b.title.graphic?.loop ?? 'flotar'
  if (loop === 'flotar') b.g.translate(0, Math.sin(b.t * 1.6 + i * 1.7) * amount)
  else if (loop === 'latir') {
    const s = 1 + Math.sin(b.t * 3 + i) * 0.015
    b.g.scale(s, s)
  }
}

/**
 * En qué diapositiva va un carrusel: `at` es la posición (2,5 = a medio camino de la tercera a
 * la cuarta). Cada `interval` segundos pasa a la siguiente en `move`.
 */
export function slide(b: Brush, usual = 1.6, move = 0.6): { at: number; index: number; progress: number } {
  const interval = Math.max(0.3, b.title.graphic?.interval ?? usual)
  const travel = Math.min(move, interval * 0.8)
  const index = Math.floor(b.t / interval)
  const progress = smooth((b.t - index * interval - (interval - travel)) / travel)
  return { at: index + progress, index, progress }
}

export const rounded = (b: Brush, radius: number) => radius * (b.title.graphic?.round ?? 1)
export const spaced = (b: Brush, space: number) => space * (b.title.graphic?.gap ?? 1)
export const wrapIndex = (i: number, n: number) => ((i % n) + n) % n
export const lines = (value: string | undefined) => (value ?? '').split('\n').filter((l) => l.trim())

// ---------- fotos ----------

export const photoCount = (b: Brush, usual = 5) => b.title.graphic?.images?.length || usual

const FALLBACK = [
  ['#ff9a6b', '#ff3d81'], ['#7b8bff', '#7b2cff'], ['#4fe3c1', '#0a84ff'], ['#ffd36b', '#ff7a45'],
  ['#ff8ad1', '#8b5cf6'], ['#9be15d', '#00b894'],
]

/**
 * La foto `index` llenando el rectángulo (centrado en x, y), con el acercamiento y el punto que
 * se le hayan puesto. Sin foto, un degradado con un icono.
 */
export function photo(b: Brush, index: number, x: number, y: number, w: number, h: number, r = 0, extra = 1): void {
  const g = b.g
  const list = b.title.graphic?.images ?? []
  const at = list.length ? wrapIndex(index, list.length) : wrapIndex(index, FALLBACK.length)
  // En los carruseles, `style` es el marco que lleva cada foto.
  const kind = b.title.graphic?.kind ?? ''
  const image = list.length ? picture(list[at]) : sampleOf(kind, index, b.title.text)
  if (w <= 0 || h <= 0) return
  const frame = kind.startsWith('car-') && !kind.startsWith('car-glass') ? (b.title.graphic?.style ?? '') : ''
  const radius = Math.max(0, Math.min(corner(b, r, w, h), w / 2, h / 2))
  if (frame === 'sombra') {
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.6)'
    g.shadowBlur = 55 * b.u
    g.shadowOffsetY = 28 * b.u
    g.beginPath()
    g.roundRect(x - w / 2, y - h / 2, w, h, radius)
    g.fillStyle = '#000000'
    g.fill()
    g.restore()
  }
  g.save()
  g.beginPath()
  g.roundRect(x - w / 2, y - h / 2, w, h, radius)
  g.clip()
  if (image) {
    const [zoom = 1, ox = 0, oy = 0] = b.title.graphic?.fit?.[at] ?? []
    const scale = Math.max(w / image.width, h / image.height) * zoom * extra
    const wide = image.width * scale
    const tall = image.height * scale
    const m = g.getTransform()
    g.drawImage(sized(image, wide * Math.hypot(m.a, m.b)), x - wide / 2 + (ox * Math.max(0, wide - w)) / 2, y - tall / 2 + (oy * Math.max(0, tall - h)) / 2, wide, tall)
  } else {
    const [a, c] = FALLBACK[wrapIndex(at, FALLBACK.length)]
    const gradient = g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    gradient.addColorStop(0, a)
    gradient.addColorStop(1, c)
    g.fillStyle = gradient
    g.fillRect(x - w / 2, y - h / 2, w, h)
    icon(b, 'image', x, y, Math.min(w, h) * 0.28, 'rgba(255,255,255,0.75)', 1.6)
  }
  g.restore()
  if (w > 60 && h > 60) {
    g.save()
    g.beginPath()
    g.roundRect(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, Math.max(0, radius - 1))
    const rim = g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    rim.addColorStop(0, 'rgba(255,255,255,0.65)')
    rim.addColorStop(0.35, 'rgba(255,255,255,0.08)')
    rim.addColorStop(0.7, 'rgba(255,255,255,0.05)')
    rim.addColorStop(1, 'rgba(255,255,255,0.4)')
    g.strokeStyle = rim
    g.lineWidth = 2
    g.stroke()
    g.restore()
  }
  if (frame && frame !== 'sombra') border(b, frame, x, y, w, h, radius)
}

/** El marco, por dentro del borde de la foto para que no cambie el tamaño de nada. */
function border(b: Brush, frame: string, x: number, y: number, w: number, h: number, r: number): void {
  const g = b.g
  const thick = Math.max(3, Math.min(w, h) * 0.035)
  const line = (inset: number, width: number, style: string | CanvasGradient) => {
    if (w <= inset * 2 || h <= inset * 2) return
    g.beginPath()
    g.roundRect(x - w / 2 + inset, y - h / 2 + inset, w - inset * 2, h - inset * 2, Math.max(0, r - inset))
    g.lineWidth = width
    g.strokeStyle = style
    g.stroke()
  }
  g.save()
  if (frame === 'blanco') line(thick / 2, thick, '#ffffff')
  else if (frame === 'negro') line(thick / 2, thick, '#111216')
  else if (frame === 'color' || frame === 'capsula') line(thick / 2, thick, b.accent)
  else if (frame === 'doble') {
    line(thick, Math.max(1.5, thick * 0.28), '#ffffff')
    line(thick * 1.9, Math.max(1, thick * 0.16), 'rgba(255,255,255,0.7)')
  } else if (frame === 'neon') {
    g.shadowColor = b.accent
    g.shadowBlur = 36 * b.u
    line(0, thick * 0.55, b.accent)
    line(0, thick * 0.2, '#ffffff')
  } else if (frame === 'cristal') {
    const light = g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    light.addColorStop(0, 'rgba(255,255,255,0.95)')
    light.addColorStop(0.35, 'rgba(255,255,255,0.25)')
    light.addColorStop(0.7, 'rgba(255,255,255,0.18)')
    light.addColorStop(1, 'rgba(255,255,255,0.85)')
    line(thick, thick * 2, 'rgba(255,255,255,0.22)')
    line(1.2, 2.4, light)
    line(thick * 2, 1.4, 'rgba(255,255,255,0.55)')
  }
  g.restore()
}

/** Las esquinas de una foto de carrusel: el marco «cápsula» las redondea del todo. */
export const corner = (b: Brush, r: number, w: number, h: number) => (b.title.graphic?.style === 'capsula' && !b.title.graphic.kind.startsWith('car-glass') ? Math.min(w, h) / 2 : r)

/** Una foto redonda (avatar); sin fotos, la inicial. */
export function face(b: Brush, index: number, x: number, y: number, r: number, name = ''): void {
  if (b.title.graphic?.images?.length) {
    photo(b, index, x, y, r * 2, r * 2, r)
    return
  }
  const g = b.g
  const portrait = faceOf(b.title.graphic?.kind ?? '', index, name.trim())
  noteSample(index, faceId(b.title.graphic?.kind ?? '', index, name.trim()))
  if (portrait && r > 0) {
    g.save()
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.clip()
    g.drawImage(portrait, x - r, y - r, r * 2, r * 2)
    g.restore()
    return
  }
  // Mientras llega la cara: la inicial.
  const [a, c] = FALLBACK[wrapIndex(index, FALLBACK.length)]
  const gradient = g.createLinearGradient(x - r, y - r, x + r, y + r)
  gradient.addColorStop(0, a)
  gradient.addColorStop(1, c)
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.fillStyle = gradient
  g.fill()
  if (name.trim()) {
    g.font = `800 ${r * 0.9}px "DM Sans Variable", "DM Sans", sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#ffffff'
    g.fillText(name.trim()[0].toUpperCase(), x, y + r * 0.05)
  } else icon(b, 'user', x, y, r, '#ffffff', 2)
}

// ---------- cristal líquido ----------

export interface GlassShape {
  x: number
  y: number
  w: number
  h: number
  r: number
  matrix: DOMMatrix
  alpha: number
  /** Una figura que no es un rectángulo redondeado: sus vértices. */
  points?: [number, number][]
}

/** Mientras se apuntan las formas de cristal de un dibujo (para desenfocar lo de debajo). */
let recorder: GlassShape[] | null = null

export function record(draw: () => void): GlassShape[] {
  const before = recorder
  const found: GlassShape[] = []
  recorder = found
  try {
    draw()
  } finally {
    recorder = before
  }
  return found
}

/** Para un cristal pintado a mano (no con `glass`): por aquí también se desenfoca lo de debajo. */
export function markGlass(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 0, points?: [number, number][]): void {
  if (w > 1 && h > 1) recorder?.push({ x, y, w, h, r, matrix: g.getTransform(), alpha: g.globalAlpha, ...(points ? { points } : {}) })
}

/** La silueta de las piezas de cristal: lo que hay que desenfocar por detrás. */
export function drawGlassMask(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, shapes: GlassShape[], size: Size): void {
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, size.width, size.height)
  g.fillStyle = '#fff'
  for (const s of shapes) {
    g.setTransform(s.matrix)
    g.globalAlpha = s.alpha
    g.beginPath()
    if (s.points) s.points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    else g.roundRect(s.x, s.y, s.w, s.h, Math.max(0, Math.min(s.r, s.w / 2, s.h / 2)))
    g.fill()
  }
  g.restore()
}

/**
 * Una pieza de cristal: cuerpo que deja pasar la luz, borde que la recoge arriba a la izquierda y
 * abajo a la derecha, y un brillo que lo recorre. `tone`: color con el que se tiñe.
 */
export function glass(b: Brush, x: number, y: number, w: number, h: number, r: number, tone = '#ffffff', strength = 1, as?: string): void {
  return unit(() => {
    if (w <= 1 || h <= 1 || backless(b, w, h)) return
    const g = b.g
    const radius = Math.max(0, Math.min(rounded(b, r), w / 2, h / 2))
    const shape = { x, y, w, h, r: radius, matrix: g.getTransform(), alpha: g.globalAlpha }
    const before = paintCount()
    const tint = (b.title.graphic?.tint ?? 16) / 100
    const path = () => {
      g.beginPath()
      g.roundRect(x, y, w, h, radius)
    }
    g.save()
    // Sombra solo por fuera: el cuerpo es transparente. Una ancha y suave (la del aire) y otra
    // corta y más oscura (la del contacto): juntas despegan la pieza del fondo.
    g.save()
    const far = 4000
    g.beginPath()
    g.rect(x - far, y - far, w + far * 2, h + far * 2)
    g.roundRect(x, y, w, h, radius)
    g.clip('evenodd')
    for (const [alpha, blur, down] of [[0.28, 60, 28], [0.3, 14, 6]]) {
      g.shadowColor = `rgba(0,0,0,${alpha})`
      g.shadowBlur = blur * b.u
      g.shadowOffsetY = down * b.u
      path()
      g.fillStyle = '#000'
      g.fill()
    }
    g.restore()
  
    // Cuerpo, según el acabado. En los acabados con color propio, lo que esté activado se sigue tiñendo.
    const finish = as ?? b.title.graphic?.style ?? 'cristal'
    if (finish === 'velo' || finish === 'oscvelo') {
      // Sin borde, brillos ni grosor: solo un velo sobre lo desenfocado.
      const veil = g.createLinearGradient(x, y, x, y + h)
      const [color, top, bottom] = finish === 'velo' ? ['#ffffff', 0.2, 0.12] : ['#05070d', 0.42, 0.34]
      veil.addColorStop(0, rgba(color as string, top as number))
      veil.addColorStop(1, rgba(color as string, bottom as number))
      path()
      g.fillStyle = veil
      g.fill()
      if (tone !== '#ffffff') {
        path()
        g.fillStyle = rgba(tone, 0.18)
        g.fill()
      }
      g.restore()
      if (!inParts() || paintCount() > before) recorder?.push(shape)
      return
    }
    /** En los oscuros la luz de encima va mucho más suave: si no, se aclaran. */
    const dim = finish.startsWith('osc') ? 0.35 : 1
    const mix = (stops: [string, number][]) => {
      const body = g.createLinearGradient(x, y, x + w * 0.35, y + h)
      stops.forEach(([color, alpha], i) => body.addColorStop(i / (stops.length - 1), rgba(color, alpha)))
      path()
      g.fillStyle = body
      g.fill()
    }
    const own: Record<string, [string, number][]> = {
      esmerilado: [['#ffffff', 0.38], ['#ffffff', 0.24], ['#ffffff', 0.32]],
      humo: [['#10131c', 0.62], ['#10131c', 0.46], ['#10131c', 0.56]],
      noche: [['#0b2152', 0.66], ['#101a44', 0.5], ['#1c1150', 0.62]],
      tinte: [[b.accent, 0.58], [b.accent, 0.4], [b.accent, 0.52]],
      degradado: [[b.accent, 0.62], ['#6b5cff', 0.48], ['#ff3d81', 0.58]],
      aurora: [[b.accent, 0.38], ['#ff3d81', 0.24], ['#37e8de', 0.36]],
      atardecer: [['#ffb347', 0.5], ['#ff3d81', 0.4], ['#8b5cf6', 0.52]],
      neon: [['#05060c', 0.5], ['#05060c', 0.36], ['#05060c', 0.46]],
      hielo: [['#d8f0ff', 0.44], ['#8fcbff', 0.24], ['#e6f6ff', 0.4]],
      filo: [['#ffffff', 0.05], ['#ffffff', 0.01], ['#ffffff', 0.04]],
      osc: [['#171a22', 0.8], ['#0c0e13', 0.7], ['#141720', 0.78]],
      oscgrafito: [['#3a3e48', 0.82], ['#22252d', 0.76], ['#2e323b', 0.8]],
      oscnegro: [['#050506', 0.9], ['#000000', 0.85], ['#08080a', 0.88]],
      oscazul: [['#10204a', 0.84], ['#080f28', 0.76], ['#141a44', 0.82]],
      oscvino: [['#3a0d22', 0.84], ['#1d0711', 0.76], ['#2e0a2a', 0.82]],
      oscverde: [['#0c3024', 0.84], ['#061711', 0.76], ['#0a2a2a', 0.82]],
      oscfilo: [['#0b0c10', 0.86], ['#07080b', 0.8], ['#0b0c10', 0.84]],
      // Líquido: casi transparente por el centro; el volumen lo dan los bordes.
      liquido: [['#ffffff', 0.09], ['#ffffff', 0.01], ['#ffffff', 0.05]],
      oscliquido: [['#0a0c12', 0.5], ['#0a0c12', 0.28], ['#0a0c12', 0.46]],
    }
    if (own[finish]) {
      mix(own[finish])
      if (tone !== '#ffffff') mix([[tone, 0.34], [tone, 0.2], [tone, 0.3]])
    } else mix([[tone, (tint + 0.12) * strength], [tone, tint * 0.55 * strength], [tone, (tint + 0.04) * strength]])
  
    g.save()
    path()
    g.clip()
    // Grosor del cristal: un resplandor por dentro del borde.
    path()
    g.lineWidth = Math.min(22, h * 0.18)
    g.strokeStyle = `rgba(255,255,255,${0.16 * dim})`
    g.filter = `blur(${8 * b.u}px)`
    g.stroke()
    g.filter = 'none'
    // Brillo que pasa de vez en cuando.
    const sweep = ((b.t * 0.32) % 1.6) - 0.3
    const sx = x + w * sweep
    const shine = g.createLinearGradient(sx - w * 0.22, y, sx + w * 0.22, y + h * 0.4)
    shine.addColorStop(0, 'rgba(255,255,255,0)')
    shine.addColorStop(0.5, 'rgba(255,255,255,0.14)')
    shine.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = shine
    g.fillRect(x, y, w, h)
    if (finish === 'gota') {
      // El brillo grande de una gota arriba y su reflejo abajo.
      const gloss = g.createLinearGradient(0, y, 0, y + h * 0.5)
      gloss.addColorStop(0, 'rgba(255,255,255,0.5)')
      gloss.addColorStop(1, 'rgba(255,255,255,0.02)')
      g.beginPath()
      g.roundRect(x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.4, Math.min(radius, h * 0.2))
      g.fillStyle = gloss
      g.fill()
      g.beginPath()
      g.roundRect(x + w * 0.2, y + h * 0.84, w * 0.6, h * 0.09, h * 0.05)
      g.fillStyle = 'rgba(255,255,255,0.34)'
      g.fill()
    } else if (finish === 'hielo') {
      const flakes = Math.min(110, Math.round((w * h) / 2400))
      for (let i = 0; i < flakes; i++) {
        const a = Math.sin(i * 127.1) * 43758.5453
        const c = Math.sin(i * 311.7) * 24634.6345
        g.beginPath()
        g.arc(x + (a - Math.floor(a)) * w, y + (c - Math.floor(c)) * h, 1 + (i % 3), 0, TAU)
        g.fillStyle = 'rgba(255,255,255,0.4)'
        g.fill()
      }
    } else if (finish === 'liquido' || finish === 'oscliquido') {
      // Un menisco grueso: el borde recoge la luz arriba y abajo y la dobla hacia dentro.
      const lip = Math.min(34, h * 0.24)
      for (const [width, alpha, blur] of [[lip * 1.2, 0.08, 12], [lip * 0.45, 0.14, 4]]) {
        const edge = g.createLinearGradient(x, y, x + w * 0.25, y + h)
        edge.addColorStop(0, `rgba(255,255,255,${alpha * 1.6 * (dim < 1 ? 0.6 : 1)})`)
        edge.addColorStop(0.45, 'rgba(255,255,255,0.02)')
        edge.addColorStop(1, `rgba(255,255,255,${alpha * (dim < 1 ? 0.6 : 1)})`)
        path()
        g.lineWidth = width
        g.strokeStyle = edge
        g.filter = `blur(${blur * b.u}px)`
        g.stroke()
        g.filter = 'none'
      }
      // Dos manchas de luz que se deslizan, como en una gota.
      for (const [px, py, size] of [[0.18, 0.12, 0.7], [0.82, 0.92, 0.55]]) {
        const cx = x + w * (px + 0.03 * Math.sin(b.t * 1.3 + px * 7))
        const glow = g.createRadialGradient(cx, y + h * py, 0, cx, y + h * py, h * size)
        glow.addColorStop(0, `rgba(255,255,255,${dim < 1 ? 0.1 : 0.16})`)
        glow.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = glow
        g.fillRect(x, y, w, h)
      }
    } else if (finish === 'bisel') {
      const edge = g.createLinearGradient(0, y, 0, y + h)
      edge.addColorStop(0, 'rgba(255,255,255,0.75)')
      edge.addColorStop(0.5, 'rgba(255,255,255,0.04)')
      edge.addColorStop(1, 'rgba(0,0,0,0.5)')
      path()
      g.lineWidth = Math.min(26, h * 0.16)
      g.strokeStyle = edge
      g.stroke()
    }
    g.restore()
  
    // El canto: un cristal grueso dobla la luz en los bordes. Dentro quedan dos filos de color
    // separados (como un prisma), un reflejo curvo arriba y luz recogida abajo.
    if (finish !== 'filo' && w > 40 && h > 30) {
      const soft = finish === 'liquido' || finish === 'oscliquido' ? 0.4 : 1
      const lip = Math.min(18, h * 0.14, w * 0.1)
      const ring = (inset: number, width: number, color: string | CanvasGradient, dx = 0, dy = 0) => {
        g.beginPath()
        g.roundRect(x + inset + dx, y + inset + dy, w - inset * 2, h - inset * 2, Math.max(0, radius - inset))
        g.lineWidth = width
        g.strokeStyle = color
        g.stroke()
      }
      g.save()
      path()
      g.clip()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha *= dim * soft
      ring(lip * 0.45, lip * 0.5, 'rgba(255,70,110,0.10)', -lip * 0.18, -lip * 0.1)
      ring(lip * 0.45, lip * 0.5, 'rgba(60,160,255,0.12)', lip * 0.18, lip * 0.1)
      // El reflejo de arriba, que se mueve despacio con el tiempo.
      const glide = Math.sin(b.t * 0.7) * w * 0.06
      const sky = g.createLinearGradient(0, y, 0, y + h * 0.55)
      sky.addColorStop(0, 'rgba(255,255,255,0.30)')
      sky.addColorStop(0.4, 'rgba(255,255,255,0.07)')
      sky.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = sky
      g.beginPath()
      g.ellipse(x + w / 2 + glide, y - h * 0.08, w * 0.62, h * 0.52, 0, 0, TAU)
      g.fill()
      // La luz que atraviesa se junta en el borde de abajo.
      const pool = g.createLinearGradient(0, y + h * 0.62, 0, y + h)
      pool.addColorStop(0, 'rgba(255,255,255,0)')
      pool.addColorStop(1, rgba(finish === 'tinte' || finish === 'degradado' ? b.accent : '#ffffff', 0.24))
      g.fillStyle = pool
      g.fillRect(x, y + h * 0.62, w, h * 0.38)
      g.restore()
      // Un punto de brillo donde pega la luz.
      const spark = g.createRadialGradient(x + radius * 0.7 + 8, y + radius * 0.5 + 5, 0, x + radius * 0.7 + 8, y + radius * 0.5 + 5, lip * 2.4)
      spark.addColorStop(0, 'rgba(255,255,255,0.75)')
      spark.addColorStop(1, 'rgba(255,255,255,0)')
      g.save()
      path()
      g.clip()
      g.globalAlpha *= dim
      g.fillStyle = spark
      g.fillRect(x, y, lip * 8 + radius, lip * 6 + radius)
      g.restore()
    }
  
    // Borde: luz en dos esquinas opuestas.
    path()
    const rim = g.createLinearGradient(x, y, x + w, y + h)
    rim.addColorStop(0, 'rgba(255,255,255,0.95)')
    rim.addColorStop(0.28, 'rgba(255,255,255,0.22)')
    rim.addColorStop(0.72, 'rgba(255,255,255,0.14)')
    rim.addColorStop(1, 'rgba(255,255,255,0.75)')
    g.lineWidth = 2.4
    g.strokeStyle = rim
    if (dim < 1) g.globalAlpha *= 0.5
    if (finish === 'oscfilo') {
      g.globalAlpha = Math.min(1, g.globalAlpha * 2)
      g.shadowColor = b.accent
      g.shadowBlur = 16 * b.u
      g.strokeStyle = b.accent
      g.lineWidth = 3.2
      g.stroke()
    } else if (finish === 'neon') {
      g.shadowColor = b.accent
      g.shadowBlur = 30 * b.u
      g.strokeStyle = b.accent
      g.lineWidth = 4.4
      g.stroke()
      g.stroke()
    } else if (finish === 'aurora' || finish === 'atardecer') {
      const colors = g.createLinearGradient(x, y, x + w, y + h)
      ;[b.accent, '#37e8de', '#8b5cf6', '#ff3d81', '#ffc247'].forEach((color, i) => colors.addColorStop(i / 4, color))
      g.strokeStyle = colors
      g.lineWidth = 3.6
      g.stroke()
    } else if (finish === 'filo') {
      g.strokeStyle = 'rgba(255,255,255,0.95)'
      g.lineWidth = 3.2
      g.stroke()
    } else g.stroke()
    if (finish === 'doble' && w > 26 && h > 26) {
      g.beginPath()
      g.roundRect(x + 10, y + 10, w - 20, h - 20, Math.max(0, radius - 10))
      g.lineWidth = 1.8
      g.strokeStyle = 'rgba(255,255,255,0.6)'
      g.stroke()
    }
    g.restore()
    // Con partes, solo cuenta si este cristal ha salido.
    if (!inParts() || paintCount() > before) recorder?.push(shape)
  })
}

/** Texto o icono sobre cristal: claro, con una sombra leve para leerse sobre cualquier fondo. */
export function onGlass(b: Brush, draw: () => void): void {
  b.g.save()
  b.g.shadowColor = 'rgba(0,0,0,0.38)'
  b.g.shadowBlur = 8 * b.u
  b.g.shadowOffsetY = 2 * b.u
  draw()
  b.g.restore()
}
