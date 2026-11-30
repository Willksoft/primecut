/** Más cortinas: tapan el cuadro a los 0,6 s y lo destapan antes de 1,2 s. */
import { DRAW, hash, over, rgba, TAU, type Brush } from './elements'
import { expoInOut, expoOut, glyph, mixed, phase, write } from './stage'

const LONG = 1.2
const HALF = 0.6
const live = (b: Brush) => b.t >= 0 && b.t <= LONG
/** Sube a 1 mientras tapa y vuelve a 0 al destapar. */
const cover = (b: Brush, delay = 0) => (b.t < HALF ? expoInOut(phase(b.t, delay, HALF - delay)) : 1 - expoInOut(phase(b.t, HALF + delay, HALF - delay)))
const whole = (b: Brush) => {
  const { x, y, w, h } = b.frame
  return { x: x - 4, y: y - 4, w: w + 8, h: h + 8, cx: x + w / 2, cy: y + h / 2, far: Math.hypot(w, h) / 2 + 40 }
}

/** Una figura que crece desde el centro hasta tapar todo y luego se abre por dentro. */
function grow(b: Brush, shape: (size: number) => [number, number][], reach: number): void {
  const { cx, cy, far } = whole(b)
  const into = expoInOut(phase(b.t, 0, HALF))
  const away = expoInOut(phase(b.t, HALF, HALF))
  const trace = (size: number, backwards: boolean) => {
    const points = shape(size)
    if (backwards) points.reverse()
    points.forEach(([x, y], i) => (i ? b.g.lineTo(cx + x, cy + y) : b.g.moveTo(cx + x, cy + y)))
    b.g.closePath()
  }
  b.g.beginPath()
  trace(far * reach * into, false)
  if (away > 0.001) trace(far * reach * away, true)
  b.g.fillStyle = b.accent
  b.g.fill()
}

const star = (r: number): [number, number][] =>
  Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = (i / 10) * TAU - Math.PI / 2
    const radius = i % 2 ? r * 0.5 : r
    return [Math.cos(a) * radius, Math.sin(a) * radius]
  })
const heart = (r: number): [number, number][] =>
  Array.from({ length: 48 }, (_, i): [number, number] => {
    const t = (i / 48) * TAU
    return [(r / 16) * 16 * Math.sin(t) ** 3, (-r / 16) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]
  })
const polygon = (sides: number) => (r: number): [number, number][] =>
  Array.from({ length: sides }, (_, i): [number, number] => {
    const a = (i / sides) * TAU - Math.PI / 2
    return [Math.cos(a) * r, Math.sin(a) * r]
  })

DRAW['ct-star'] = (b) => {
  if (live(b)) grow(b, star, 2.1)
}
DRAW['ct-heart'] = (b) => {
  if (live(b)) grow(b, heart, 1.9)
}
DRAW['ct-hexagon'] = (b) => {
  if (live(b)) grow(b, polygon(6), 1.2)
}
DRAW['ct-triangle'] = (b) => {
  if (live(b)) grow(b, polygon(3), 2.1)
}
DRAW['ct-diamond'] = (b) => {
  if (live(b)) grow(b, polygon(4), 1.5)
}

DRAW['ct-clock'] = (b) => {
  if (!live(b)) return
  const { cx, cy, far } = whole(b)
  const into = expoInOut(phase(b.t, 0, HALF))
  const away = expoInOut(phase(b.t, HALF, HALF))
  b.g.beginPath()
  b.g.moveTo(cx, cy)
  b.g.arc(cx, cy, far, -Math.PI / 2 + away * TAU, -Math.PI / 2 + into * TAU)
  b.g.closePath()
  b.g.fillStyle = b.accent
  b.g.fill()
}

DRAW['ct-pixels'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h } = whole(b)
  const size = 110
  for (let row = 0; row * size < h; row++) {
    for (let col = 0; col * size < w; col++) {
      const delay = hash(row * 57 + col) * 0.3
      const on = b.t < HALF ? b.t > delay + 0.05 : b.t < HALF + 0.25 + delay
      if (!on) continue
      b.g.fillStyle = hash(row * 13 + col * 7) > 0.8 ? b.panel : b.accent
      b.g.fillRect(x + col * size - 0.5, y + row * size - 0.5, size + 1, size + 1)
    }
  }
}

DRAW['ct-drops'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h } = whole(b)
  const k = cover(b)
  b.g.fillStyle = b.accent
  for (let i = 0; i < 34; i++) {
    const px = x + w * hash(i)
    const py = y + h * hash(i + 99)
    const r = Math.max(w, h) * (0.1 + 0.12 * hash(i + 7)) * expoOut(Math.max(0, Math.min(1, k * 1.6 - hash(i + 3) * 0.6)))
    if (r <= 0) continue
    b.g.beginPath()
    b.g.arc(px, py, r, 0, TAU)
    b.g.fill()
  }
  if (k > 0.96) b.g.fillRect(x, y, w, h)
}

DRAW['ct-film'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h } = whole(b)
  const p = expoInOut(phase(b.t, 0, LONG))
  const top = mixed(y + h, y - h * 1.3, p)
  b.g.fillStyle = b.ink
  b.g.fillRect(x, top, w, h * 1.3)
  b.g.fillStyle = b.panel
  for (let i = 0; i < 16; i++) {
    const py = top + (i * h * 1.3) / 16
    b.g.fillRect(x + 40, py + 14, 56, (h * 1.3) / 16 - 28)
    b.g.fillRect(x + w - 96, py + 14, 56, (h * 1.3) / 16 - 28)
  }
  b.g.fillStyle = b.accent
  for (let i = 0; i < 3; i++) b.g.fillRect(x + 140, top + h * (0.08 + i * 0.4), w - 280, h * 0.34)
}

DRAW['ct-halves'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h } = whole(b)
  const k = cover(b)
  b.g.fillStyle = b.accent
  b.g.fillRect(x, y, w, (h / 2) * k + 1)
  b.g.fillRect(x, y + h - (h / 2) * k - 1, w, (h / 2) * k + 1)
  b.g.fillStyle = b.panel
  b.g.fillRect(x, y + (h / 2) * k - 5, w, k > 0.02 ? 10 : 0)
}

DRAW['ct-spiral'] = (b) => {
  if (!live(b)) return
  const { cx, cy, far } = whole(b)
  const k = cover(b)
  b.g.lineCap = 'round'
  b.g.strokeStyle = b.accent
  b.g.lineWidth = far * 0.34 * (0.3 + k * 0.9)
  b.g.beginPath()
  const turns = 4.2 * k
  for (let i = 0; i <= 220; i++) {
    const t = (i / 220) * turns
    const r = (t / 4.2) * far * 1.15
    const a = t * TAU + b.t * 2
    if (i) b.g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
    else b.g.moveTo(cx, cy)
  }
  b.g.stroke()
}

DRAW['ct-zigzag'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h } = whole(b)
  const p = expoInOut(phase(b.t, 0, LONG))
  const left = mixed(x - w * 1.5, x + w * 1.2, p)
  const teeth = 10
  const edge = (start: number, bite: number) => {
    for (let i = 0; i <= teeth; i++) b.g.lineTo(start + (i % 2 ? bite : 0), y + (h * i) / teeth)
  }
  b.g.beginPath()
  edge(left, 90)
  for (let i = teeth; i >= 0; i--) b.g.lineTo(left + w * 1.3 + (i % 2 ? 90 : 0), y + (h * i) / teeth)
  b.g.closePath()
  b.g.fillStyle = b.accent
  b.g.fill()
}

DRAW['ct-leak'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h } = whole(b)
  const k = 1 - Math.abs(b.t - HALF) / HALF
  b.g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 4; i++) {
    const px = x + w * (0.1 + 0.3 * i + 0.25 * Math.sin(b.t * 3 + i))
    const py = y + h * (0.3 + 0.4 * hash(i))
    const r = w * 0.55 * k
    if (r <= 0) continue
    const glow = b.g.createRadialGradient(px, py, 0, px, py, r)
    glow.addColorStop(0, rgba(i % 2 ? '#ffb347' : b.accent, 0.95 * k))
    glow.addColorStop(1, rgba(b.accent, 0))
    b.g.fillStyle = glow
    b.g.fillRect(x, y, w, h)
  }
  b.g.globalAlpha *= Math.max(0, k * k * 1.4 - 0.5)
  b.g.fillStyle = '#ffffff'
  b.g.fillRect(x, y, w, h)
}

DRAW['ct-word'] = (b) => {
  if (!live(b)) return
  const { x, y, w, h, cx, cy } = whole(b)
  const p = expoInOut(phase(b.t, 0, LONG))
  // El panel es más ancho que el cuadro para que lo tape también un poco antes y después del corte.
  const left = mixed(x + w, x - w * 1.3, p)
  const drift = (left - x + w * 0.15) * 0.4
  b.g.fillStyle = b.accent
  b.g.fillRect(left, y, w * 1.3, h)
  b.g.save()
  b.g.beginPath()
  b.g.rect(left, y, w * 1.3, h)
  b.g.clip()
  glyph(b, b.title.graphic?.icon ?? 'zap', cx - drift, cy - 120, 150, over(b.accent), 2.4)
  write(b, b.title.text, cx - drift, cy + 60, 130, over(b.accent))
  b.g.restore()
}
