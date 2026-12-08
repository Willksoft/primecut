/**
 * Lo común de las piezas de motion graphics: ritmos, desenfoque, reparto de palabras,
 * el cursor con sus clics y las manchas líquidas. Todo en las unidades de `Brush`
 * (un cuadro de 1000 de alto), para que la vista previa y la exportación salgan igual.
 */
import { unit } from './parts'
import { FACES, familyOf } from '../model/looks'
import { familyOf as titleFamily, type Title } from '../model/title'
import { backless, clamp, hash, icon, over, rgba, TAU, type Brush } from './elements'
import { volume } from './volume'

export const FACE = '"Inter Variable", Inter, "Segoe UI", sans-serif'

// ---------- ritmos ----------

/** Casi todo el camino enseguida y luego frena largo. */
export const expoOut = (v: number) => (v >= 1 ? 1 : v <= 0 ? 0 : 1 - 2 ** (-10 * v))
/** Arranca despacio y sale disparado. */
export const expoIn = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : 2 ** (10 * v - 10))
export const expoInOut = (v: number) =>
  v <= 0 ? 0 : v >= 1 ? 1 : v < 0.5 ? 2 ** (20 * v - 10) / 2 : (2 - 2 ** (-20 * v + 10)) / 2
export const overshoot = (v: number) => {
  const p = clamp(v) - 1
  return 1 + 2.7 * p ** 3 + 1.7 * p ** 2
}
export const springy = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.exp(-7 * v) * Math.cos(12 * v))
export const mixed = (a: number, b: number, k: number) => a + (b - a) * k
/** De 0 a 1 mientras `t` va de `from` a `from + span`. */
export const phase = (t: number, from: number, span: number) => clamp((t - from) / Math.max(0.001, span))

/**
 * Cuántas palabras van, de `n`: con los tiempos medidos de la voz si la capa los trae (si
 * sobran o faltan palabras, se reparten entre ellos); si no, lo que diga `fallback`.
 */
export function counted(b: Brush, n: number, fallback: () => number): number {
  const cues = b.title.graphic?.cues
  if (!cues?.length || n < 1) return fallback()
  const when = (i: number) => {
    const at = n === 1 ? 0 : (i * (cues.length - 1)) / (n - 1)
    const k = Math.floor(at)
    return cues[k] + ((cues[k + 1] ?? cues[k]) - cues[k]) * (at - k)
  }
  let said = 0
  while (said < n && b.t >= when(said)) said++
  return said ? said - 1 + clamp((b.t - when(said - 1)) / 0.18) : 0
}

/** En qué paso de una secuencia va: se repite para que nunca se quede quieta. */
export function step(b: Brush, count: number, usual: number): { index: number; age: number; every: number } {
  const every = Math.max(0.3, b.title.graphic?.interval ?? usual)
  const at = Math.floor(b.t / every)
  return { index: count ? at % count : 0, age: b.t - at * every, every }
}

export const blur = (b: Brush, amount: number) => {
  b.g.filter = amount > 0.3 ? `blur(${amount * b.u}px)` : 'none'
}

// ---------- textos ----------

export const rows = (value: string | undefined) => (value ?? '').split('\n').filter((l) => l.trim())

export function font(b: Brush, size: number, weight = 800): void {
  const face = b.title.graphic?.font
  // Las de motion tienen su lista; el resto (Windows, catálogo) se nombran como en los textos.
  const family = !face ? FACE : FACES.some(([id]) => id === face) ? familyOf(face) : titleFamily({ font: face } as Title)
  b.g.font = `${weight} ${size}px ${family}`
}

export const wide = (b: Brush, value: string, size: number, weight = 800) => {
  font(b, size, weight)
  return b.g.measureText(value).width
}

/** El tamaño con el que un texto cabe en `max`. */
export const fitted = (b: Brush, value: string, size: number, max: number, weight = 800) => {
  const w = wide(b, value, size, weight)
  return w > max ? (size * max) / w : size
}

/** Cuánto sitio hay a lo ancho. */
export const room = (b: Brush, most = 1500) => Math.min(b.frame.w * 0.9, most)

export function write(b: Brush, value: string, x: number, y: number, size: number, color: string, weight = 800, align: CanvasTextAlign = 'center'): void {
  const g = b.g
  font(b, size, weight)
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = color
  const graphic = b.title.graphic
  const look = graphic?.kind.startsWith('tx-') ? graphic.style : ''
  if (!look) return g.fillText(value, x, y)
  g.save()
  g.lineJoin = 'round'
  if (look === 'contorno') {
    g.strokeStyle = rgba('#000000', 0.9)
    g.lineWidth = size * 0.16
    g.strokeText(value, x, y)
    g.fillText(value, x, y)
  } else if (look === 'sombra3d') {
    const deep = Math.max(3, size * 0.09)
    g.fillStyle = color === b.accent ? rgba('#000000', 0.75) : b.accent
    for (let i = deep; i > 0; i -= 2) g.fillText(value, x + i, y + i)
    g.fillStyle = color
    g.fillText(value, x, y)
  } else if (look === 'neon') {
    g.shadowColor = b.accent
    g.shadowBlur = size * 0.32 * b.u
    g.strokeStyle = b.accent
    g.lineWidth = size * 0.05
    g.strokeText(value, x, y)
    g.fillStyle = '#ffffff'
    g.fillText(value, x, y)
  } else if (look === 'degradado') {
    const fill = g.createLinearGradient(x, y - size * 0.5, x, y + size * 0.5)
    fill.addColorStop(0, color === b.accent ? '#ffffff' : color)
    fill.addColorStop(1, b.accent)
    g.fillStyle = fill
    g.fillText(value, x, y)
  } else if (look === 'caja') {
    const w = g.measureText(value).width
    const left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2
    g.fillStyle = b.accent
    g.beginPath()
    g.roundRect(left - size * 0.12, y - size * 0.58, w + size * 0.24, size * 1.16, size * 0.14)
    g.fill()
    g.fillStyle = over(b.accent)
    g.fillText(value, x, y)
  } else {
    // Solo borde.
    g.strokeStyle = color
    g.lineWidth = Math.max(2, size * 0.028)
    g.strokeText(value, x, y)
  }
  g.restore()
}

export interface Placed {
  word: string
  x: number
  y: number
  w: number
  i: number
}

/** Reparte las palabras en renglones centrados; devuelve dónde va cada una (por su centro). */
export function layout(b: Brush, value: string, size: number, max: number, weight = 800): Placed[] {
  const words = value.split(/\s+/).filter(Boolean)
  const gap = wide(b, ' ', size, weight) || size * 0.28
  const lines: { word: string; w: number }[][] = [[]]
  let used = 0
  for (const word of words) {
    const w = wide(b, word, size, weight)
    const line = lines.at(-1)!
    if (line.length && used + gap + w > max) {
      lines.push([{ word, w }])
      used = w
    } else {
      line.push({ word, w })
      used += (line.length > 1 ? gap : 0) + w
    }
  }
  const placed: Placed[] = []
  lines.forEach((line, row) => {
    const total = line.reduce((sum, p) => sum + p.w, 0) + gap * (line.length - 1)
    let x = -total / 2
    for (const { word, w } of line) {
      placed.push({ word, x: x + w / 2, y: (row - (lines.length - 1) / 2) * size * 1.18, w, i: placed.length })
      x += w + gap
    }
  })
  return placed
}

// ---------- cursor y clics ----------

export type Pointer = 'flecha' | 'blanca' | 'acento' | 'mano' | 'abierta' | 'puno' | 'toque'
export const POINTERS: [Pointer, string][] = [
  ['flecha', 'Flecha oscura'], ['blanca', 'Flecha blanca'], ['acento', 'Flecha de color'], ['mano', 'Mano que señala'],
  ['abierta', 'Mano abierta'], ['puno', 'Mano que agarra'], ['toque', 'Toque con el dedo'],
]

const ARROW = 'M0 0 L0 66 L17 51 L29 78 L43 72 L31 46 L54 46 Z'

/** La punta queda en (x, y). `press` de 0 a 1: se encoge al pulsar. */
export function pointer(b: Brush, kind: string, x: number, y: number, scale = 1.4, press = 0): void {
  return unit(() => {
    const g = b.g
    g.save()
    g.translate(x, y)
    const s = scale * (1 - 0.16 * clamp(press))
    g.scale(s, s)
    g.shadowColor = 'rgba(0,0,0,0.38)'
    g.shadowBlur = 14 * b.u
    g.shadowOffsetY = 7 * b.u
    g.lineJoin = 'round'
    g.lineCap = 'round'
    const outline = (fill: string, edge: string, path: Path2D) => {
      g.fillStyle = fill
      g.fill(path)
      g.shadowColor = 'transparent'
      g.strokeStyle = edge
      g.lineWidth = 4
      g.stroke(path)
    }
    if (kind === 'flecha') outline('#16181d', '#ffffff', new Path2D(ARROW))
    else if (kind === 'blanca') outline('#ffffff', '#16181d', new Path2D(ARROW))
    else if (kind === 'acento') outline(b.accent, '#ffffff', new Path2D(ARROW))
    // La flecha de ahora, sin cola: un triángulo negro con las puntas redondeadas.
    else if (kind === 'moderna') outline('#111214', '#ffffff', new Path2D('M0 0 L4 62 L21 45 L50 42 Z'))
    else if (kind === 'toque') {
      const dot = new Path2D()
      dot.arc(0, 0, 30, 0, TAU)
      outline('rgba(255,255,255,0.55)', '#ffffff', dot)
    } else {
      const hand = new Path2D()
      if (kind === 'mano') {
        // Índice estirado y los otros recogidos.
        hand.roundRect(-9, 0, 19, 46, 9.5)
        hand.roundRect(10, 24, 17, 30, 8.5)
        hand.roundRect(27, 30, 16, 28, 8)
        hand.roundRect(43, 36, 14, 26, 7)
        hand.roundRect(-9, 38, 66, 38, 17)
        hand.roundRect(-26, 40, 24, 18, 9)
      } else if (kind === 'abierta') {
        hand.roundRect(-30, 2, 15, 42, 7.5)
        hand.roundRect(-13, -8, 15, 50, 7.5)
        hand.roundRect(4, -4, 15, 46, 7.5)
        hand.roundRect(21, 6, 14, 40, 7)
        hand.roundRect(-30, 28, 65, 40, 18)
        hand.roundRect(-46, 30, 24, 16, 8)
      } else {
        // Agarrando: los dedos doblados.
        hand.roundRect(-30, 6, 15, 24, 7.5)
        hand.roundRect(-13, 0, 15, 28, 7.5)
        hand.roundRect(4, 2, 15, 26, 7.5)
        hand.roundRect(21, 8, 14, 24, 7)
        hand.roundRect(-30, 18, 65, 40, 18)
        hand.roundRect(-40, 24, 20, 18, 9)
      }
      // Primero el borde y encima el relleno: así no se ven las uniones.
      g.strokeStyle = '#16181d'
      g.lineWidth = 8
      g.stroke(hand)
      g.shadowColor = 'transparent'
      g.fillStyle = '#ffffff'
      g.fill(hand)
    }
    g.restore()
  })
}

export type Burst = 'ondas' | 'anillos' | 'cuadros' | 'chispas' | 'choque' | 'brillo'
export const BURSTS: [Burst, string][] = [
  ['ondas', 'Ondas'], ['anillos', 'Anillos grandes'], ['cuadros', 'Cuadros que laten'], ['chispas', 'Chispas'], ['choque', 'Onda de choque'], ['brillo', 'Destello'],
]

/** Lo que estalla en (x, y) desde el instante del clic; `p` de 0 a 1. */
export function burst(b: Brush, kind: string, x: number, y: number, p: number, size = 1): void {
  return unit(() => {
    if (p <= 0 || p >= 1) return
    const g = b.g
    const q = expoOut(p)
    const fade = 1 - p
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    if (kind === 'ondas') {
      for (let i = 0; i < 2; i++) {
        const k = expoOut(clamp(p * 1.3 - i * 0.22))
        if (k <= 0) continue
        g.beginPath()
        g.arc(0, 0, 18 + 120 * k, 0, TAU)
        g.strokeStyle = rgba(b.accent, fade * (1 - i * 0.35))
        g.lineWidth = 9 - 4 * k
        g.stroke()
      }
    } else if (kind === 'anillos') {
      for (let i = 3; i >= 1; i--) {
        g.beginPath()
        g.arc(0, 0, (60 + i * 75) * q, 0, TAU)
        g.fillStyle = rgba(b.accent, (0.34 - i * 0.07) * fade ** 0.6)
        g.fill()
      }
    } else if (kind === 'cuadros') {
      for (let i = 0; i < 3; i++) {
        const k = expoOut(clamp(p * 1.4 - i * 0.18))
        if (k <= 0) continue
        const s = 90 + 170 * k + i * 26
        g.beginPath()
        g.roundRect(-s / 2, -s / 2, s, s, 30 + s * 0.08)
        g.strokeStyle = rgba(b.accent, fade * (0.9 - i * 0.25))
        g.lineWidth = 12 - i * 3
        g.stroke()
      }
    } else if (kind === 'chispas') {
      g.strokeStyle = rgba(b.accent, fade)
      g.lineWidth = 8
      g.lineCap = 'round'
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * TAU + hash(i) * 0.4
        const from = 40 + 90 * q
        const to = from + 55 * fade
        g.beginPath()
        g.moveTo(Math.cos(angle) * from, Math.sin(angle) * from)
        g.lineTo(Math.cos(angle) * to, Math.sin(angle) * to)
        g.stroke()
      }
    } else if (kind === 'choque') {
      g.beginPath()
      g.arc(0, 0, 30 + 330 * q, 0, TAU)
      g.strokeStyle = rgba('#ffffff', fade * 0.9)
      g.lineWidth = 46 * fade + 2
      g.stroke()
    } else {
      const radius = 70 + 190 * q
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, radius)
      glow.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`)
      glow.addColorStop(0.4, rgba(b.accent, 0.55 * fade))
      glow.addColorStop(1, rgba(b.accent, 0))
      g.fillStyle = glow
      g.fillRect(-radius, -radius, radius * 2, radius * 2)
    }
    g.restore()
  })
}

/** Un punto de una curva de Bézier cúbica. */
export function curve(a: [number, number], c1: [number, number], c2: [number, number], z: [number, number], p: number): [number, number] {
  const q = 1 - p
  const at = (i: 0 | 1) => q * q * q * a[i] + 3 * q * q * p * c1[i] + 3 * q * p * p * c2[i] + p * p * p * z[i]
  return [at(0), at(1)]
}

/** El camino del cursor de un sitio a otro: arqueado, como la muñeca al moverse. */
export function travel(from: [number, number], to: [number, number], p: number, bend = 0.28): [number, number] {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const normal: [number, number] = [-dy * bend, dx * bend]
  return curve(from, [from[0] + dx * 0.3 + normal[0], from[1] + dy * 0.3 + normal[1]], [from[0] + dx * 0.75 + normal[0] * 0.5, from[1] + dy * 0.75 + normal[1] * 0.5], to, expoInOut(clamp(p)))
}

// ---------- manchas líquidas ----------

/** Una mancha orgánica que cambia de forma. */
export function blob(b: Brush, x: number, y: number, r: number, color: string, seed: number, t: number, wobble = 0.24): void {
  const g = b.g
  const points = 9
  const at = (i: number) => {
    const angle = (i / points) * TAU
    const radius = r * (1 + wobble * Math.sin(t * (0.7 + hash(seed + i) * 0.8) + hash(seed * 3 + i) * TAU))
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const
  }
  g.beginPath()
  const first = at(0)
  const last = at(points - 1)
  g.moveTo((first[0] + last[0]) / 2, (first[1] + last[1]) / 2)
  for (let i = 0; i < points; i++) {
    const now = at(i)
    const next = at((i + 1) % points)
    g.quadraticCurveTo(now[0], now[1], (now[0] + next[0]) / 2, (now[1] + next[1]) / 2)
  }
  g.fillStyle = color
  g.fill()
}

export function pill(b: Brush, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = h / 2): void {
  return unit(() => {
    if (w <= 0 || h <= 0 || backless(b, w, h)) return
    const g = b.g
    const radius = Math.max(0, Math.min(r, w / 2, h / 2))
    g.beginPath()
    g.roundRect(x - w / 2, y - h / 2, w, h, radius)
    g.fillStyle = fill
    g.fill()
    // Lo que tiene sombra es algo levantado: lleva la luz de arriba y su filo.
    if (g.shadowBlur > 0 && h > 40 && w > 40) volume(g, x - w / 2, y - h / 2, w, h, radius)
  })
}


export function lift(b: Brush, amount = 40, color = 'rgba(0,0,0,0.38)'): void {
  b.g.shadowColor = color
  b.g.shadowBlur = amount * b.u
  b.g.shadowOffsetY = amount * 0.35 * b.u
}
export function ground(b: Brush): void {
  b.g.shadowColor = 'transparent'
  b.g.shadowBlur = 0
  b.g.shadowOffsetY = 0
}

export const glyph = icon
