/**
 * Las piezas «ui-» de model/kit-light.ts. Unidades: 1000 = el alto del cuadro (o su ancho × 1,2),
 * con el origen en el centro de la pieza. La luz se mueve despacio y todo entra con un pequeño salto.
 */
import { clamp, DRAW, rgba, TAU, type Brush } from './elements'
import { glass } from './kit'
import { unit } from './parts'
import { sampleOf, picture } from './samples'
import { expoOut, font, mixed, overshoot, phase, rows } from './stage'

type G = Brush['g']
type Radii = number | [number, number, number, number]

const WHITE = '#ffffff'

// ---------- Pinceles ----------

export const box = (x: number, y: number, w: number, h: number, r: Radii = Math.min(w, h) / 2): Path2D => {
  const path = new Path2D()
  path.roundRect(x, y, w, h, r)
  return path
}
export const ring = (x: number, y: number, r: number): Path2D => {
  const path = new Path2D()
  path.arc(x, y, r, 0, TAU)
  return path
}

/** Un degradado a lo largo de un ángulo, de lado a lado de la caja. */
export function slope(g: G, x: number, y: number, w: number, h: number, angle: number, stops: [number, string][]): CanvasGradient {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  const reach = (Math.abs(dx) * w + Math.abs(dy) * h) / 2
  const [cx, cy] = [x + w / 2, y + h / 2]
  const paint = g.createLinearGradient(cx - dx * reach, cy - dy * reach, cx + dx * reach, cy + dy * reach)
  for (const [at, color] of stops) paint.addColorStop(at, color)
  return paint
}

export function fill(g: G, path: Path2D, style: string | CanvasGradient): void {
  g.fillStyle = style
  g.fill(path)
}

/** Luz alrededor de una forma, sin pintar su interior. */
export function halo(b: Brush, path: Path2D, color: string, blur: number, strength = 1, dy = 0): void {
  const g = b.g
  g.save()
  const outside = new Path2D()
  outside.rect(-3000, -3000, 6000, 6000)
  outside.addPath(path)
  g.clip(outside, 'evenodd')
  g.shadowColor = color
  g.shadowBlur = blur * b.u
  g.shadowOffsetY = dy * b.u
  g.fillStyle = '#000'
  for (let i = 0; i < strength; i++) g.fill(path)
  g.restore()
}

/** Luz que entra desde el borde hacia dentro. */
export function inner(b: Brush, path: Path2D, color: string, blur: number, dx = 0, dy = 0, width = 6): void {
  const g = b.g
  g.save()
  g.clip(path)
  const outside = new Path2D()
  outside.rect(-3000, -3000, 6000, 6000)
  outside.addPath(path)
  g.shadowColor = color
  g.shadowBlur = blur * b.u
  g.shadowOffsetX = dx * b.u
  g.shadowOffsetY = dy * b.u
  g.fillStyle = '#000'
  g.fill(outside, 'evenodd')
  g.lineWidth = width
  g.restore()
}

/** Un filo por dentro del borde. */
export function rim(g: G, path: Path2D, style: string | CanvasGradient, width: number, dash: number[] = []): void {
  g.save()
  g.clip(path)
  g.strokeStyle = style
  g.lineWidth = width * 2
  g.setLineDash(dash)
  g.stroke(path)
  g.restore()
}

/** Una mancha de color muy suave, dentro de lo que esté recortado. */
export function blob(g: G, x: number, y: number, rx: number, ry: number, color: string, alpha = 1): void {
  g.save()
  g.translate(x, y)
  g.scale(1, ry / rx)
  const paint = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  paint.addColorStop(0, rgba(color, alpha))
  paint.addColorStop(0.45, rgba(color, alpha * 0.7))
  paint.addColorStop(1, rgba(color, 0))
  g.fillStyle = paint
  g.fillRect(-rx, -rx, rx * 2, rx * 2)
  g.restore()
}

export const clipped = (g: G, path: Path2D, draw: () => void) => {
  g.save()
  g.clip(path)
  draw()
  g.restore()
}

function text(b: Brush, value: string, x: number, y: number, size: number, color: string | CanvasGradient, weight = 500, align: CanvasTextAlign = 'center'): number {
  font(b, size, weight)
  b.g.textAlign = align
  b.g.textBaseline = 'middle'
  b.g.fillStyle = color
  b.g.fillText(value, x, y)
  return b.g.measureText(value).width
}
const measure = (b: Brush, value: string, size: number, weight = 500) => {
  font(b, size, weight)
  return b.g.measureText(value).width
}

/** Entra creciendo un poco; `i` retrasa cada una de una serie. */
function enter(b: Brush, i: number, x: number, y: number, draw: () => void): void {
  return unit(() => {
    const k = phase(b.t, i * 0.07, 0.55)
    if (k <= 0) return
    const g = b.g
    g.save()
    g.globalAlpha *= clamp(k * 2)
    g.translate(x, y + (1 - expoOut(k)) * 26)
    const s = mixed(0.86, 1, overshoot(k))
    g.scale(s, s)
    draw()
    g.restore()
  })
}

/** Lo que mide de ancho cada pieza: en un cuadro estrecho se encoge entera para que quepa. */
const WIDTHS: Record<string, number> = {
  'ui-status': 1120, 'ui-button': 560, 'ui-pill': 560, 'ui-create': 700, 'ui-pearl': 820, 'ui-search': 940, 'ui-ask': 840,
  'ui-metric': 700, 'ui-login': 640, 'ui-music': 840, 'ui-nav': 840, 'ui-controls': 460,
}

function piece(kind: string, draw: (b: Brush) => void): void {
  DRAW[kind] = (b) => {
    const style = b.title.graphic?.style
    const wide = (kind === 'ui-button' || kind === 'ui-pill') && style === 'todos' ? 860 : WIDTHS[kind]
    const k = Math.min(1, (b.frame.w * 0.95) / wide)
    b.g.save()
    b.g.scale(k, k)
    draw(b)
    b.g.restore()
  }
}

// ---------- Iconos ----------

/** Dibujos en una caja de 24; los de trazo van sin relleno. */
const ICONS: Record<string, [d: string, filled?: boolean]> = {
  plane: ['M22 2 L2 10.4 L9.6 13.2 L19 5.6 L11.8 14.6 L11.9 21.6 L15.2 17 L18.4 18.6 Z', true],
  send: ['M21.5 3 L2.5 10.5 L10 14 L13.5 21.5 Z', true],
  search: ['M10.5 3.5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M15.5 15.5L21 21'],
  plus: ['M12 5v14 M5 12h14'],
  up: ['M12 19V5 M5.5 11.5L12 5l6.5 6.5'],
  right: ['M4 12h16 M13.5 5.5L20 12l-6.5 6.5'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  x: ['M7 7l10 10 M17 7L7 17'],
  minus: ['M6 12h12'],
  stop: ['M8 8h8v8H8z', true],
  arrow: ['M8 8l8 8 M16 9v7H9'],
  undo: ['M6.5 6.5A8 8 0 1 1 4 12 M4 4v5h5'],
  clipboard: ['M7 4h2a3 3 0 0 1 6 0h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', true],
  frame: ['M7 5h10 M19 7v10 M17 19H7 M5 17V7 M3 3h4v4H3z M17 3h4v4h-4z M3 17h4v4H3z M17 17h4v4h-4z'],
  home: ['M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z M9.5 20v-6h5v6'],
  chart: ['M11 4a8 8 0 1 0 9 9h-9z M14.5 3.5v6h6a6 6 0 0 0-6-6z'],
  clock: ['M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17z M12 7.5V12l3.5 2'],
  user: ['M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M5 20c0-4 3-6 7-6s7 2 7 6'],
  prev: ['M6 6v12 M19 6l-9 6 9 6z', true],
  play: ['M8 5l11 7-11 7z', true],
  next: ['M18 6v12 M5 6l9 6-9 6z', true],
  note: ['M9 18V6l10-2v12 M9 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z M19 16a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z'],
  unlock: ['M8 11h9a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z M9 11V8a3.5 3.5 0 0 1 6.8-1.2'],
  rotate: ['M20 12a8 8 0 1 1-3-6.2 M20 4v4h-4'],
  moon: ['M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z', true],
  bell: ['M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4', true],
  mirror: ['M4 8h11v9H4z M9 8V5h11v9h-5'],
  stage: ['M3 5h9v6H3z M3 13h9v6H3z M15 5h6v14h-6z'],
  phone: ['M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M11 18h2'],
  mail: ['M4 6h16v12H4z M4 7l8 6 8-6'],
  at: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-4 7.5'],
  smile: ['M20.5 12a8.5 8.5 0 1 1-10-8.4 M8.5 15c2 2 5 2 7 0 M15.5 9.5h.01 M5 3v6 M2 6h6'],
  down: ['M6 9l6 6 6-6'],
}

function sign(b: Brush, name: string, x: number, y: number, size: number, color: string | CanvasGradient, thick = 2): void {
  const [d, solid] = ICONS[name] ?? ICONS.check
  const g = b.g
  g.save()
  g.translate(x - size / 2, y - size / 2)
  g.scale(size / 24, size / 24)
  const path = new Path2D(d)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = color
  g.lineWidth = thick
  if (solid) {
    g.fillStyle = color
    g.fill(path)
    g.lineWidth = thick * 0.8
  }
  g.stroke(path)
  g.restore()
}

// ---------- Etiquetas de estado ----------

piece('ui-status', (b) => {
  const g = b.g
  const list = rows(b.second).map((line) => {
    const [name = '', color = '#4fe0e4', glyph = 'check'] = line.split('|')
    return { name, color, glyph }
  })
  const H = 78
  const gap = 34
  const widths = list.map((item) => measure(b, item.name, 31) + 112)
  // Como en la referencia: tres, cuatro y tres; con otra cantidad, hasta llenar el ancho.
  const counts: number[] = []
  if (list.length === 10) counts.push(3, 4, 3)
  else {
    let used = 0
    let row = 0
    for (const w of widths) {
      if (row && used + w > 1080) {
        counts.push(row)
        used = row = 0
      }
      used += w + gap
      row++
    }
    if (row) counts.push(row)
  }
  const top = -((counts.length - 1) * 108) / 2
  let n = 0
  counts.forEach((count, line) => {
    const mine = list.slice(n, n + count)
    const total = mine.reduce((sum, _, i) => sum + widths[n + i], 0) + gap * (count - 1)
    let x = -total / 2
    mine.forEach((item, i) => {
      const w = widths[n + i]
      const at = n + i
      enter(b, at, x + w / 2, top + line * 108, () => {
        const path = box(-w / 2, -H / 2, w, H)
        const sway = Math.sin(b.t * 1.1 + at) * 0.12
        halo(b, path, rgba(item.color, 0.22), 22)
        fill(g, path, slope(g, -w / 2, -H / 2, w, H, sway * 0.4, [[0, '#0d0d11'], [0.4, '#101016'], [1, rgba(item.color, 0.42)]]))
        inner(b, path, rgba(item.color, 0.5), 22, -8, 0)
        rim(g, path, slope(g, -w / 2, -H / 2, w, H, sway, [[0, rgba(item.color, 0.18)], [0.55, rgba(item.color, 0.32)], [1, rgba(item.color, 0.95)]]), 2.4)
        const ix = -w / 2 + 44
        // Los redondos llevan el signo calado; los demás son el dibujo del color.
        if (['plus', 'check', 'minus', 'x', 'stop', 'arrow'].includes(item.glyph)) {
          fill(g, ring(ix, 0, 17), item.color)
          sign(b, item.glyph, ix, 0, 26, '#111116', 2.8)
        } else if (item.glyph === 'half') {
          g.strokeStyle = item.color
          g.lineWidth = 3.4
          g.stroke(ring(ix, 0, 16))
          const half = new Path2D()
          half.arc(ix, 0, 16, -Math.PI / 2, Math.PI / 2)
          fill(g, half, item.color)
        } else {
          sign(b, item.glyph, ix, 0, 36, item.color, item.glyph === 'clipboard' ? 1 : 2.2)
          if (item.glyph === 'clipboard') sign(b, 'minus', ix, 2, 22, '#1a1606', 2.6)
        }
        text(b, item.name, -w / 2 + 76, 2, 31, rgba(item.color, 0.96), 500, 'left')
      })
      x += w + gap
    })
    n += count
  })
})

// ---------- Botón brillante ----------

interface ButtonLook {
  /** Colores del relleno en diagonal; uno solo es liso; ninguno, oscuro. */
  fill?: string[]
  /** Colores del filo, de izquierda a derecha. */
  edge?: string[]
  dash?: boolean
  /** Luz de fuera y de dentro. */
  glow?: string
  within?: string
  ink?: string
  plane?: string[]
}

const BUTTONS: Record<string, ButtonLook> = {
  degradado: { fill: ['#52d6ff', '#3a5cff', '#4a3cff', '#9a55ff'], glow: '#3f6dff', plane: [WHITE] },
  contorno: { edge: ['#3f9cff', '#7a4dff'], plane: ['#3f9cff', '#8a4dff'] },
  pastel: { fill: ['#ffd9b0', '#ffbfd0', '#c3b8ff', '#6fb8ff'], glow: '#ffb7c9', ink: '#161a2e', plane: ['#161a2e'] },
  neon: { edge: ['#7fd8ff', '#2d4d8f', '#9b5cff'], glow: '#2b6dff', within: '#1d4fb0', plane: ['#4fd0ff', '#9a55ff'] },
  arcoiris: { edge: ['#37e8e0', '#ff5fb0', '#ffb35c'], glow: '#3fbfbf', plane: ['#ff5fb0', '#ff9a7a'] },
  violeta: { fill: ['#8a63ff', '#5b3df5'], glow: '#7a4dff', plane: [WHITE] },
  noche: { fill: ['#0c1638', '#0a1230'], edge: ['#3f86ff', '#26356e'], within: '#12308a', plane: ['#8cc4ff'] },
  perla: { edge: ['#fff1dc', '#5a6a8a', '#d6a8ff'], glow: '#9ab4ff', within: '#c9d6ff', plane: ['#ffd6c2', '#7ab8ff'] },
  claro: { fill: ['#eaf2ff', '#c9dcff'], glow: '#8fb8ff', ink: '#101a3a', plane: ['#2456ff'] },
  'violeta-borde': { edge: ['#c39cff', '#6a3cf0', '#d4b3ff'], glow: '#7a4dff', within: '#4a1fb0', plane: ['#7a5cff', '#5b2ff0'] },
  discontinuo: { edge: ['#5b4dff', '#5b4dff'], dash: true, plane: ['#6a55ff'] },
  rosa: { fill: ['#4fd6ff', '#2f55ff', '#7a45ff', '#ef6fe0'], glow: '#9a55ff', plane: [WHITE] },
  cian: { edge: ['#5fe6ff', '#123a66', '#4fd8ff'], glow: '#1fa8e0', within: '#1ec8ff', plane: ['#4fe0ff'] },
  oro: { edge: ['#ffe3a8', '#9a6a22', '#ffc766'], glow: '#d99a35', within: '#b87a1c', plane: ['#ffcf74', '#d9952e'] },
}

const spread = (colors: string[]): [number, string][] => colors.map((c, i) => [colors.length === 1 ? 0 : i / (colors.length - 1), c])

function button(b: Brush, name: string, label: string, w: number, h: number): void {
  const g = b.g
  const look = BUTTONS[name] ?? BUTTONS.degradado
  const path = box(-w / 2, -h / 2, w, h)
  const sway = Math.sin(b.t * 0.9)
  if (look.glow) halo(b, path, rgba(look.glow, 0.62), 42, 1)
  if (look.fill) {
    fill(g, path, slope(g, -w / 2, -h / 2, w, h, 0.28 + sway * 0.06, spread(look.fill)))
    clipped(g, path, () => {
      blob(g, -w * 0.3 + sway * 30, -h * 0.55, w * 0.34, h * 0.9, WHITE, 0.3)
      blob(g, w * 0.34, h * 0.7, w * 0.3, h * 0.8, look.fill![look.fill!.length - 1], 0.5)
    })
  } else fill(g, path, '#060610')
  if (look.within) {
    inner(b, path, rgba(look.within, 0.85), 30, 0, 0)
    // Dos esquinas donde la luz pega más, que dan la vuelta despacio.
    clipped(g, path, () => {
      blob(g, -w * 0.46, -h * 0.4 + sway * 8, w * 0.2, h * 0.75, look.edge?.[0] ?? look.within!, 0.55)
      blob(g, w * 0.46, h * 0.4 - sway * 8, w * 0.2, h * 0.75, look.edge?.at(-1) ?? look.within!, 0.55)
    })
  }
  if (look.edge) rim(g, path, slope(g, -w / 2, -h / 2, w, h, look.within ? 0.2 + sway * 0.15 : 0, spread(look.edge)), look.dash ? 2.6 : 2.8, look.dash ? [16, 12] : [])
  else rim(g, path, slope(g, -w / 2, -h / 2, w, h, Math.PI / 2, [[0, 'rgba(255,255,255,0.45)'], [0.5, 'rgba(255,255,255,0.04)'], [1, 'rgba(255,255,255,0.18)']]), 1.8)
  const size = h * 0.285
  const tw = measure(b, label, size)
  const side = h * 0.46
  const total = tw + side * 0.65 + side
  text(b, label, -total / 2, 2, size, look.ink ?? WHITE, 500, 'left')
  const px = total / 2 - side / 2
  const colors = look.plane ?? [WHITE]
  sign(b, 'plane', px, 0, side, colors.length > 1 ? slope(g, -12, -12, 24, 24, 0.7, spread(colors)) : colors[0], 0.8)
}

piece('ui-button', (b) => {
  const style = b.title.graphic?.style || 'degradado'
  if (style !== 'todos') return enter(b, 0, 0, 0, () => button(b, style, b.title.text, 520, 164))
  // Los catorce, en dos columnas de siete.
  const names = Object.keys(BUTTONS)
  names.forEach((name, i) => enter(b, i, (i % 2 ? 1 : -1) * 190, (Math.floor(i / 2) - 3) * 132, () => button(b, name, b.title.text, 330, 104)))
})

// ---------- Píldora de colores ----------

interface PillLook {
  base: string
  /** Manchas: [x, y (de -0,5 a 0,5), tamaño, color, fuerza]. */
  blobs?: [number, number, number, string, number][]
  edge: string[]
  ink: string
}

const DARKPILL = '#111115'
const PILLS: Record<string, PillLook> = {
  cielo: { base: '#a9c8ff', blobs: [[-0.46, 0, 0.34, '#1f7bff', 1], [0.47, 0, 0.22, '#f6ddc8', 1], [0, 0.62, 0.24, WHITE, 1]], edge: ['#bfe0ff', '#eaf4ff'], ink: '#0c0f18' },
  aro: { base: DARKPILL, blobs: [[0.05, 0, 0.5, '#2a1c20', 0.8]], edge: ['#5fe6d8', '#e8f08a', '#ff7ad0', '#ff7a7a'], ink: WHITE },
  calido: { base: '#17171a', blobs: [[-0.2, -0.1, 0.3, '#2f4434', 0.9], [0.14, -0.1, 0.26, '#8a4a52', 0.95], [0.02, 0.6, 0.28, '#c88a5a', 0.85], [0.44, 0, 0.22, '#4a3a5a', 0.9]], edge: ['#3a3a40', '#9a86b8'], ink: WHITE },
  menta: { base: '#b4ffd8', blobs: [[-0.46, 0, 0.3, '#6ff0f0', 1], [0.47, 0, 0.28, '#e49af0', 1], [0, 0.62, 0.26, WHITE, 1]], edge: ['#d8fff4', '#ffe6ff'], ink: '#0c1512' },
  celeste: { base: '#93ecff', blobs: [[-0.47, 0, 0.26, '#f4dcd2', 1], [0.42, 0, 0.34, '#2f86ff', 1], [0, 0.62, 0.26, WHITE, 1]], edge: ['#f4fbff', '#9fd4ff'], ink: '#0b1018' },
  nebulosa: { base: '#141a38', blobs: [[-0.36, -0.45, 0.34, '#38e0d8', 1], [-0.02, 0.05, 0.34, '#7a45ff', 1], [0.2, -0.55, 0.2, '#d8d6a0', 0.85], [0.45, -0.2, 0.22, '#3aa8b0', 0.9], [-0.22, 0.2, 0.3, '#4a7aff', 0.8]], edge: ['#e6c8ff', '#ffffff', '#cfd8ff'], ink: WHITE },
  'aro-azul': { base: DARKPILL, blobs: [[0.1, 0, 0.45, '#232236', 0.8]], edge: ['#e9dcff', '#9ac4ff', '#1f8ae0'], ink: WHITE },
  azul: { base: '#8fd4ff', blobs: [[-0.46, 0, 0.36, '#1673ff', 1], [0.46, 0, 0.36, '#1d6cf0', 1], [0, 0.62, 0.28, WHITE, 1]], edge: ['#9fc8ff', '#c8e4ff'], ink: '#0a0e18' },
}

function colorPill(b: Brush, name: string, label: string, w: number, h: number): void {
  const g = b.g
  const look = PILLS[name] ?? PILLS.cielo
  const path = box(-w / 2, -h / 2, w, h)
  fill(g, path, look.base)
  clipped(g, path, () => {
    look.blobs?.forEach(([x, y, size, color, alpha], i) => {
      const k = b.t * 0.8 + i * 1.7
      blob(g, x * w + Math.sin(k) * w * 0.04, y * h + Math.cos(k * 1.3) * h * 0.08, size * w, size * w * 0.6, color, alpha)
    })
  })
  if (look.base !== DARKPILL && look.ink !== WHITE) inner(b, path, 'rgba(255,255,255,0.8)', 20)
  rim(g, path, slope(g, -w / 2, -h / 2, w, h, Math.sin(b.t * 0.6) * 0.15, spread(look.edge)), 2.4)
  const size = h * 0.3
  const tw = measure(b, label, size)
  const side = h * 0.28
  const total = tw + side * 0.9 + side
  text(b, label, -total / 2, 2, size, look.ink, 500, 'left')
  sign(b, 'send', total / 2 - side / 2, 0, side, look.ink, 1.6)
}

piece('ui-pill', (b) => {
  const style = b.title.graphic?.style || 'cielo'
  if (style !== 'todos') return enter(b, 0, 0, 0, () => colorPill(b, style, b.title.text, 520, 130))
  Object.keys(PILLS).forEach((name, i) => enter(b, i, (i % 2 ? 1 : -1) * 215, (Math.floor(i / 2) - 1.5) * 150, () => colorPill(b, name, b.title.text, 400, 100)))
})

// ---------- Botón con resplandor ----------

piece('ui-create', (b) => {
  const g = b.g
  const [w, h] = [640, 262]
  enter(b, 0, 0, 0, () => {
    // Redondo por todas partes menos arriba a la derecha.
    const path = box(-w / 2, -h / 2, w, h, [130, 56, 130, 130])
    const breath = 0.85 + 0.15 * Math.sin(b.t * 1.6)
    halo(b, path, rgba('#b9a6ff', 0.5 * breath), 90, 1, -14)
    halo(b, path, rgba('#ffab7a', 0.34 * breath), 90, 1, 26)
    fill(g, path, slope(g, -w / 2, -h / 2, w, h, Math.PI / 2, [[0, '#e8e6ff'], [0.22, '#bfa6f2'], [0.46, '#c08fe0'], [0.68, '#eea0b0'], [0.84, '#f8c4a8'], [1, '#fff0e4']]))
    inner(b, path, 'rgba(255,255,255,0.9)', 34)
    const ink = slope(g, -200, -40, 400, 80, Math.PI / 2, [[0, b.accent], [1, b.panel]])
    const size = 82
    const tw = measure(b, b.title.text, size)
    const total = 80 + 40 + tw
    sign(b, 'smile', -total / 2 + 40, 4, 84, ink, 1.9)
    text(b, b.title.text, -total / 2 + 118, 6, size, ink, 500, 'left')
  })
})

// ---------- Botón perla ----------

piece('ui-pearl', (b) => {
  const g = b.g
  const [w, h] = [780, 210]
  enter(b, 0, 0, 0, () => {
    const path = box(-w / 2, -h / 2, w, h)
    halo(b, path, 'rgba(30,34,60,0.2)', 60, 1, 30)
    halo(b, path, 'rgba(30,34,60,0.1)', 14, 1, 6)
    fill(g, path, slope(g, -w / 2, -h / 2, w, h, Math.PI / 2, [[0, '#fdfdfe'], [1, '#f2f2f4']]))
    const move = Math.sin(b.t * 0.7)
    clipped(g, path, () => {
      blob(g, w * 0.25 + move * 30, -h * 0.14, w * 0.2, h * 0.62, b.accent, 1)
      blob(g, w * 0.26 + move * 30, -h * 0.08, w * 0.12, h * 0.4, b.accent, 1)
      blob(g, w * 0.06 - move * 30, h * 0.44, w * 0.2, h * 0.5, b.panel, 0.9)
      blob(g, w * 0.42, -h * 0.05 + move * 14, w * 0.14, h * 0.55, '#ffd3a8', 0.85)
    })
    // Sin trazo: solo la luz que se mete por arriba y la sombra suave de abajo.
    inner(b, path, 'rgba(255,255,255,0.95)', 26, 0, 10)
    inner(b, path, 'rgba(30,34,60,0.14)', 18, 0, -8)
    const size = 68
    const tw = measure(b, b.title.text, size)
    const ink = slope(g, -tw / 2, 0, tw, 1, 0, [[0, '#b9a0c0'], [0.16, '#7a7f92'], [0.55, '#5a5f7a'], [0.68, b.ink], [0.78, '#ffffff'], [1, '#fdf6ff']])
    text(b, b.title.text, 0, 3, size, ink, 700)
  })
})

// ---------- Buscadores ----------

piece('ui-search', (b) => {
  const g = b.g
  const big = b.title.graphic?.style === 'grande'
  enter(b, 0, 0, 0, () => {
    const typed = b.title.text.slice(0, Math.max(1, Math.ceil(b.title.text.length * phase(b.t, 0.45, 1.1))))
    const turn = Math.sin(b.t * 0.8) * 0.25
    if (!big) {
      const [w, h] = [900, 150]
      const path = box(-w / 2, -h / 2, w, h)
      const colors = slope(g, -w / 2, -h / 2, w, h, 0.16 + turn * 0.4, [[0, b.accent], [0.2, '#123a2a'], [0.45, '#efe8ff'], [0.7, b.panel], [1, '#2d5cff']])
      halo(b, path, rgba(b.panel, 0.55), 50)
      fill(g, path, '#07070d')
      clipped(g, path, () => {
        blob(g, -w * 0.45, h * 0.2, w * 0.2, h, b.accent, 0.4)
        blob(g, w * 0.2 + turn * 90, -h * 0.62, w * 0.3, h * 0.7, b.panel, 0.75)
        blob(g, w * 0.47, 0, w * 0.14, h, '#2d5cff', 0.5)
      })
      inner(b, path, 'rgba(0,0,0,0.8)', 30)
      rim(g, path, colors, 3.4)
      // El filo encendido: abajo a la izquierda y arriba en medio.
      clipped(g, path, () => {
        blob(g, -w * 0.22 + turn * 100, h / 2, w * 0.22, 7, '#bfffe8', 0.95)
        blob(g, -w * 0.1 - turn * 100, -h / 2, w * 0.2, 6, WHITE, 0.95)
        blob(g, w * 0.22, h / 2, w * 0.16, 5, WHITE, 0.8)
      })
      text(b, typed, -w / 2 + 84, 3, 52, WHITE, 500, 'left')
      sign(b, 'search', w / 2 - 86, 0, 66, WHITE, 2)
      return
    }
    // Gigante: se sale por la derecha.
    const [w, h] = [1500, 500]
    const x = -520
    const path = box(x, -h / 2, w, h)
    const fade = (stops: [number, string][]) => slope(g, x, -h / 2, w * 0.72, h, 0, stops)
    clipped(g, path, () => {
      blob(g, x + 260, -h / 2 - 20, 340, 150, '#3a7cff', 0.55)
      blob(g, x - 20, h * 0.12, 220, 260, '#ff4a3a', 0.45)
      blob(g, x + 200, h / 2 + 40, 300, 170, '#ffd02a', 0.38)
      blob(g, x + 640, h / 2 + 30, 420, 170, '#1fbf5a', 0.45)
    })
    const edge = g.createConicGradient(Math.PI * 0.5 + turn * 0.3, x + h / 2, 0)
    ;['#ffd028', '#ff9a30', '#ff4f48', '#8f6ab8', '#3a86f0', '#2f62b0', '#34a860', '#ffd028'].forEach((c, i, all) => edge.addColorStop(i / (all.length - 1), c))
    rim(g, path, edge, 5)
    clipped(g, path, () => {
      g.globalCompositeOperation = 'destination-out'
      g.fillStyle = fade([[0.62, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']])
      g.fillRect(x, -h / 2, w, h)
    })
    // Un icono de búsqueda de cuatro colores, en lugar de la marca del original.
    const paint = g.createConicGradient(-Math.PI / 2, x + 258, 0)
    ;['#ff4a4a', '#3a86ff', '#22b45a', '#ffc81f', '#ff4a4a'].forEach((c, i) => paint.addColorStop(i / 4, c))
    sign(b, 'search', x + 258, 0, 150, paint, 3.4)
    text(b, typed, x + 420, 5, 82, WHITE, 500, 'left')
  })
})

// ---------- Caja de pregunta ----------

piece('ui-ask', (b) => {
  const g = b.g
  enter(b, 0, 0, -110, () => {
    const w = measure(b, b.title.text, 62)
    const ink = slope(g, -w / 2, 0, w, 1, 0, [[0, WHITE], [1, b.accent]])
    g.shadowColor = rgba(b.accent, 0.7)
    g.shadowBlur = 34 * b.u
    text(b, b.title.text, 0, 0, 62, ink)
  })
  enter(b, 2, 0, 12, () => {
    const [w, h] = [690, 100]
    const left = -(w + 12 + h) / 2
    const field = box(left, -h / 2, w, h)
    const send = ring(left + w + 12 + h / 2, 0, h / 2)
    glass(b, left, -h / 2, w, h, h / 2, WHITE, 1, 'velo')
    glass(b, left + w + 12, -h / 2, h, h, h / 2, WHITE, 1, 'velo')
    // El destello detrás del cursor, que recorre la caja.
    const at = left + 130 + Math.sin(b.t * 1.1) * 12
    blob(g, at + 18, 0, 90, 190, b.accent, 0.6)
    blob(g, at + 2, 0, 34, 70, '#cfe0ff', 0.85)
    for (const path of [field, send]) rim(g, path, slope(g, left, -h / 2, w, h, Math.PI / 2, [[0, 'rgba(255,255,255,0.34)'], [0.5, 'rgba(255,255,255,0.1)'], [1, 'rgba(255,255,255,0.28)']]), 1.8)
    sign(b, 'plus', left + 62, 0, 50, WHITE, 1.8)
    text(b, b.second || 'Ask away...', left + 134, 2, 40, 'rgba(236,240,255,0.78)', 500, 'left')
    if (Math.floor(b.t * 2) % 2 === 0) {
      g.fillStyle = WHITE
      g.fillRect(left + 128, -24, 2.5, 48)
    }
    sign(b, 'up', left + w + 12 + h / 2, 0, 44, WHITE, 2.2)
  })
})

// ---------- Tarjeta de métrica ----------

piece('ui-metric', (b) => {
  const g = b.g
  const [title = 'Conversion rate', foot = 'Increase vs last month', note = 'Data updated 2h ago', period = 'Monthly'] = rows(b.second)
  const [w, h] = [660, 850]
  enter(b, 0, 0, 0, () => {
    const path = box(-w / 2, -h / 2, w, h, 78)
    halo(b, path, rgba(b.accent, 0.3), 90)
    fill(g, path, '#030713')
    clipped(g, path, () => {
      blob(g, w * 0.26, -h * 0.5, w * 0.62, h * 0.3, '#1d5fc0', 0.85)
      blob(g, 0, h * 0.54, w * 0.86, h * 0.17, b.accent, 1)
      blob(g, 0, h * 0.51, w * 0.62, h * 0.055, b.panel, 1)
      // La rejilla de abajo, que se pierde hacia arriba.
      const grid = g.createLinearGradient(0, -h * 0.05, 0, h * 0.4)
      grid.addColorStop(0, rgba(b.accent, 0))
      grid.addColorStop(0.6, rgba(b.accent, 0.2))
      grid.addColorStop(1, rgba(b.accent, 0.05))
      g.strokeStyle = grid
      g.lineWidth = 1.4
      g.beginPath()
      for (let x = -w / 2 + 30; x < w / 2; x += 50) {
        g.moveTo(x, -h * 0.05)
        g.lineTo(x, h / 2)
      }
      for (let y = 20; y < h / 2; y += 50) {
        g.moveTo(-w / 2, y)
        g.lineTo(w / 2, y)
      }
      g.stroke()
    })
    inner(b, path, rgba(b.accent, 0.75), 46)
    rim(g, path, slope(g, -w / 2, -h / 2, w, h, Math.PI / 2, [[0, rgba(b.accent, 0.45)], [0.5, rgba(b.accent, 0.2)], [1, b.panel]]), 2)
    text(b, note, -w / 2 + 54, -h / 2 + 66, 24, 'rgba(255,255,255,0.55)', 500, 'left')
    const chip = box(w / 2 - 212, -h / 2 + 42, 158, 48)
    fill(g, chip, 'rgba(255,255,255,0.14)')
    text(b, period, w / 2 - 188, -h / 2 + 67, 23, 'rgba(255,255,255,0.7)', 500, 'left')
    sign(b, 'down', w / 2 - 78, -h / 2 + 67, 24, 'rgba(255,255,255,0.7)')

    // La curva se dibuja sola; la bolita va en la punta y acaba en lo alto.
    const curve = new Path2D()
    curve.moveTo(-330, 66)
    curve.bezierCurveTo(-270, 8, -210, 30, -176, 46)
    curve.bezierCurveTo(-128, 68, -52, 74, -30, -34)
    curve.bezierCurveTo(-14, -130, -26, -238, 30, -254)
    curve.bezierCurveTo(86, -262, 84, -122, 130, -44)
    curve.bezierCurveTo(176, 44, 250, 14, 330, 2)
    const drawn = expoOut(phase(b.t, 0.4, 1.4))
    clipped(g, box(-w / 2, -h / 2, w * drawn, h, 0), () => {
      const ink = g.createLinearGradient(-w / 2, 0, w / 2, 0)
      ink.addColorStop(0, rgba(b.accent, 0))
      ink.addColorStop(0.4, rgba(b.accent, 0.65))
      ink.addColorStop(0.55, '#7fb2ff')
      ink.addColorStop(1, rgba(b.accent, 0))
      g.strokeStyle = ink
      g.lineWidth = 9
      g.lineCap = 'round'
      g.stroke(curve)
    })
    const pop = overshoot(phase(b.t, 1.2, 0.5))
    if (pop > 0) {
      const beat = 1 + 0.06 * Math.sin(b.t * 4)
      const dot = ring(30, -254, 17 * pop)
      halo(b, dot, b.accent, 36 * beat, 2)
      fill(g, ring(30, -254, 27 * pop * beat), rgba(b.accent, 0.35))
      fill(g, dot, slope(g, 12, -272, 36, 36, Math.PI / 2, [[0, b.accent], [1, '#dcebff']]))
    }
    text(b, title, 0, 108, 29, 'rgba(255,255,255,0.55)')
    // La cifra sube contando.
    const number = /^(\D*)(\d+)(.*)$/.exec(b.title.text)
    const value = number ? `${number[1]}${Math.round(Number(number[2]) * expoOut(phase(b.t, 0.5, 1.6)))}${number[3]}` : b.title.text
    const nw = text(b, value, 0, 200, 122, WHITE, 700)
    sign(b, 'up', nw / 2 + 22, 154, 24, '#5be38c', 2.4)
    text(b, foot, 0, 280, 18, 'rgba(255,255,255,0.42)')
  })
})

// ---------- Acceso ----------

piece('ui-login', (b) => {
  const g = b.g
  const [sub = '', mail = '', address = '', pass = '', hidden = '', forgot = '', or = ''] = rows(b.second)
  const [w, h] = [600, 782]
  enter(b, 0, 0, 0, () => {
    const path = box(-w / 2, -h / 2, w, h, 90)
    halo(b, path, 'rgba(0,10,60,0.6)', 70, 1, 20)
    fill(g, path, '#02041a')
    clipped(g, path, () => {
      const breath = 1 + 0.05 * Math.sin(b.t * 1.4)
      blob(g, 0, -h / 2 - 20, w * 0.74 * breath, h * 0.26, b.panel, 1)
      blob(g, 0, -h / 2 - 12, w * 0.36 * breath, h * 0.1, b.accent, 1)
      blob(g, 0, h / 2 + 60, w * 0.8, h * 0.22, '#06307a', 0.85)
    })
    rim(g, path, slope(g, -w / 2, -h / 2, w, h, Math.PI / 3, [[0, rgba(b.accent, 0.75)], [0.25, rgba(b.panel, 0.25)], [1, rgba(b.panel, 0.35)]]), 2)
    inner(b, path, rgba(b.panel, 0.35), 34)
    text(b, b.title.text, 0, -h / 2 + 130, 62, '#f4f6fb', 700)
    text(b, sub, 0, -h / 2 + 176, 23, 'rgba(180,200,220,0.45)')
  })
  const field = (i: number, y: number, label: string, value: string) =>
    enter(b, i, 0, y, () => {
      const path = box(-246, -41, 512, 82)
      halo(b, path, 'rgba(0,0,0,0.55)', 26, 1, 10)
      fill(g, path, slope(g, -246, -41, 512, 82, Math.PI / 2, [[0, 'rgba(28,30,58,0.94)'], [1, 'rgba(44,46,72,0.94)']]))
      inner(b, path, 'rgba(255,255,255,0.2)', 10, 3, 4)
      rim(g, path, slope(g, -246, -41, 512, 82, 0.2, [[0, 'rgba(255,255,255,0.5)'], [0.4, 'rgba(255,255,255,0.14)'], [1, 'rgba(255,255,255,0.1)']]), 1.8)
      text(b, label, -192, -15, 23, 'rgba(255,255,255,0.45)', 500, 'left')
      const shown = value.slice(0, Math.ceil(value.length * phase(b.t, 0.6 + i * 0.12, 0.8)))
      text(b, shown, -194, 13, 24, '#eef0f8', 500, 'left')
    })
  field(2, -76, mail, address)
  field(3, 78, pass, hidden)
  enter(b, 5, 225, 78, () => {
    const dot = ring(0, 0, 41)
    const press = 1 + 0.04 * Math.sin(b.t * 3)
    halo(b, dot, rgba(b.accent, 0.85), 60 * press, 2)
    fill(g, dot, slope(g, -41, -41, 82, 82, Math.PI / 2.4, [[0, '#7fc8ff'], [0.55, '#0a8ae0'], [1, '#052a6a']]))
    inner(b, dot, 'rgba(255,255,255,0.65)', 14, 4, 6)
    sign(b, 'right', 0, 1, 44, '#04060c', 2.8)
  })
  enter(b, 6, 0, 0, () => {
    text(b, forgot, 118, 158, 27, 'rgba(150,160,190,0.3)')
    for (const side of [-1, 1]) {
      const line = g.createLinearGradient(side * 52, 0, side * 180, 0)
      line.addColorStop(0, 'rgba(160,180,220,0)')
      line.addColorStop(0.5, 'rgba(160,180,220,0.4)')
      line.addColorStop(1, 'rgba(160,180,220,0)')
      g.fillStyle = line
      g.fillRect(Math.min(side * 52, side * 180), 246, 128, 1.6)
    }
    text(b, or, 6, 246, 27, 'rgba(150,160,190,0.35)')
    // Tres accesos con iconos genéricos.
    ;['phone', 'mail', 'at'].forEach((name, i) => {
      const x = -86 + i * 92
      g.strokeStyle = 'rgba(255,255,255,0.7)'
      g.lineWidth = 1.4
      g.stroke(box(x - 38, 290, 76, 36, 16))
      sign(b, name, x, 308, 24, WHITE, 1.8)
    })
  })
})

// ---------- Reproductor ----------

piece('ui-music', (b) => {
  const g = b.g
  const [artist = '', about = '', add = '', tabs = ''] = (b.second || '').split('\n')
  const [w, h] = [800, 434]
  if (tabs.trim())
    enter(b, 1, 0, -520 * 0.86, () => {
      let x = -400
      for (const tab of tabs.split(/\s{2,}/)) x += text(b, tab, x, 0, 24, 'rgba(235,245,250,0.86)', 500, 'left') + 48
      for (let i = 0; i < 3; i++) fill(g, ring(366 + i * 17, 0, 4.4), WHITE)
    })
  enter(b, 0, 0, 0, () => {
    // Solo el fondo desenfocado: sin trazo ni brillos de cristal.
    glass(b, -w / 2, -h / 2, w, h, 96, WHITE, 1, 'velo')
    const path = box(-w / 2, -h / 2, w, h, 96)
    clipped(g, path, () => blob(g, -w * 0.44, h * 0.5, w * 0.4, h * 0.6, '#3aa8c0', 0.16))
    fill(g, path, 'rgba(4,20,30,0.22)')
    // La carátula.
    const cover = box(-w / 2 + 66, -h / 2 + 66, 180, 180, 40)
    const list = b.title.graphic?.images ?? []
    const image = list.length ? picture(list[0]) : sampleOf(b.title.graphic!.kind, 0)
    fill(g, cover, '#0a141c')
    if (image) {
      clipped(g, cover, () => {
        const scale = Math.max(180 / image.width, 180 / image.height)
        g.drawImage(image, -w / 2 + 156 - (image.width * scale) / 2, -h / 2 + 156 - (image.height * scale) / 2, image.width * scale, image.height * scale)
      })
    }
    const left = -w / 2 + 304
    text(b, b.title.text, left, -h / 2 + 106, 32, WHITE, 500, 'left')
    text(b, artist, left, -h / 2 + 148, 25, 'rgba(255,255,255,0.55)', 500, 'left')
    let line = ''
    let y = -h / 2 + 190
    for (const word of about.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word
      if (line && measure(b, longer, 14.5) > 380) {
        text(b, line, left, y, 14.5, 'rgba(255,255,255,0.45)', 500, 'left')
        y += 17
        line = word
      } else line = longer
    }
    text(b, line, left, y, 14.5, 'rgba(255,255,255,0.45)', 500, 'left')
    const badge = overshoot(phase(b.t, 0.8, 0.4))
    if (badge > 0) {
      fill(g, ring(w / 2 - 86, -h / 2 + 106, 23 * badge), b.panel)
      sign(b, 'check', w / 2 - 86, -h / 2 + 106, 30 * badge, '#06241a', 3.4)
    }
    const playing = Math.floor(b.t / 0.9) % 4
    ;['prev', 'play', 'next', 'note'].forEach((name, i) => {
      const x = -w / 2 + 96 + i * 86
      const on = i === (b.t < 1.4 ? 2 : playing)
      fill(g, ring(x, h / 2 - 96, 31), on ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.18)')
      sign(b, name, x, h / 2 - 96, 24, on ? '#6a7a86' : 'rgba(255,255,255,0.9)', 2)
    })
    const pill = box(w / 2 - 300, h / 2 - 128, 236, 64)
    fill(g, pill, b.accent)
    text(b, add, w / 2 - 182, h / 2 - 95, 24, '#06242a')
  })
})

// ---------- Barra y controles liquid glass ----------

piece('ui-nav', (b) => {
  const list = rows(b.second).map((line) => line.split('|') as [string, string])
  const step = 150
  const w = list.length * step + 70
  const h = 206
  enter(b, 0, 0, 0, () => {
    glass(b, -w / 2, -h / 2, w, h, h / 2, WHITE, 1, 'liquido')
  })
  list.forEach(([name, label = ''], i) => {
    enter(b, i + 1, -w / 2 + 35 + step * (i + 0.5), 0, () => {
      b.g.shadowColor = 'rgba(0,0,30,0.35)'
      b.g.shadowBlur = 8 * b.u
      sign(b, name, 0, -24, 50, WHITE, 1.7)
      text(b, label, 0, 38, 24, WHITE)
    })
  })
})

piece('ui-controls', (b) => {
  const g = b.g
  const press = (i: number, x: number, y: number, name: string) =>
    enter(b, i, x, y, () => {
      glass(b, -96, -96, 192, 192, 96, WHITE, 1, 'liquido')
      sign(b, name, 0, 0, 92, WHITE, name === 'moon' || name === 'bell' ? 1.2 : 1.9)
      if (name === 'rotate') sign(b, 'unlock', 0, 4, 46, WHITE, 2.4)
    })
  press(0, -112, -232, 'rotate')
  press(1, 112, -232, 'mirror')
  enter(b, 2, 0, 0, () => {
    glass(b, -208, -96, 416, 192, 96, WHITE, 1, 'liquido')
    fill(g, ring(-110, 0, 58), 'rgba(255,255,255,0.2)')
    sign(b, 'moon', -110, 0, 70, WHITE, 1.2)
    const tw = text(b, b.title.text, -26, 3, 42, WHITE, 500, 'left')
    for (const dy of [-1, 1]) {
      const path = new Path2D()
      path.moveTo(-26 + tw + 16, dy * 5)
      path.lineTo(-26 + tw + 26, dy * 15)
      path.lineTo(-26 + tw + 36, dy * 5)
      g.strokeStyle = 'rgba(255,255,255,0.55)'
      g.lineWidth = 4
      g.lineCap = 'round'
      g.stroke(path)
    }
  })
  press(3, -112, 232, 'bell')
  press(4, 112, 232, 'stage')
})

export const LIGHT_KINDS = ['ui-status', 'ui-button', 'ui-pill', 'ui-create', 'ui-pearl', 'ui-search', 'ui-ask', 'ui-metric', 'ui-login', 'ui-music', 'ui-nav', 'ui-controls']
