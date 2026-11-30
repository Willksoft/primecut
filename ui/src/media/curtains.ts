/**
 * Cortinas: van encima de un corte. En 1,2 s tapan todo el cuadro (a los 0,6) y lo
 * destapan; el cambio de escena queda escondido debajo.
 */
import { clamp, DRAW, over, rgba, TAU, type Brush } from './elements'
import { blob, expoIn, expoInOut, expoOut, glyph, ground, lift, mixed, phase, pill, springy, write } from './stage'

export const CURTAIN = 1.2
const HALF = CURTAIN / 2

/** `into` sube de 0 a 1 mientras tapa; `away`, mientras destapa. */
const beats = (b: Brush) => ({ into: expoInOut(phase(b.t, 0, HALF)), away: expoInOut(phase(b.t, HALF, HALF)), t: b.t })
const over_ = (b: Brush) => b.t >= 0 && b.t <= CURTAIN

const whole = (b: Brush) => {
  const { x, y, w, h } = b.frame
  return { x: x - 4, y: y - 4, w: w + 8, h: h + 8, cx: x + w / 2, cy: y + h / 2, far: Math.hypot(w, h) / 2 + 40 }
}

DRAW['ct-liquid'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const { into, away } = beats(b)
  const wave = (top: number, color: string, shift: number) => {
    b.g.beginPath()
    b.g.moveTo(x, y + h + 400)
    for (let i = 0; i <= 24; i++) {
      const px = x + (w * i) / 24
      b.g.lineTo(px, top + Math.sin(i * 0.55 + b.t * 9 + shift) * 90 * (1 - Math.abs(b.t - HALF) / HALF * 0.3))
    }
    b.g.lineTo(x + w, y + h + 400)
    b.g.fillStyle = color
    b.g.fill()
  }
  // Sube por detrás de la primera ola y sigue de largo.
  b.g.save()
  b.g.translate(0, -away * (h + 520))
  wave(y + (h + 200) * (1 - into) - 110, rgba(b.accent, 0.65), 0)
  wave(y + (h + 380) * (1 - into) - 110, b.accent, 2.2)
  b.g.restore()
}

DRAW['ct-iris'] = (b) => {
  if (!over_(b)) return
  const { cx, cy, far } = whole(b)
  const { into, away } = beats(b)
  b.g.beginPath()
  b.g.arc(cx, cy, far * into, 0, TAU)
  // El agujero crece desde el centro al destapar.
  if (away > 0) b.g.arc(cx, cy, far * away, 0, TAU, true)
  b.g.fillStyle = b.accent
  b.g.fill()
}

DRAW['ct-rings'] = (b) => {
  if (!over_(b)) return
  const { cx, cy, far, x, y, w, h } = whole(b)
  const cover = 1 - Math.abs(b.t - HALF) / HALF
  b.g.globalAlpha *= clamp(cover * 3.2)
  b.g.fillStyle = '#05070a'
  b.g.fillRect(x, y, w, h)
  // Anillos hechos de puntos que se abren hacia la cámara.
  const step = 34
  const p = b.t / CURTAIN
  const radii = [p * far * 2.1, p * far * 2.1 - 330, p * far * 2.1 - 660]
  b.g.fillStyle = b.accent
  for (let py = y; py < y + h; py += step) {
    for (let px = x; px < x + w; px += step) {
      const d = Math.hypot(px - cx, py - cy)
      let near = 0
      for (const r of radii) near = Math.max(near, 1 - Math.abs(d - r) / 120)
      if (near <= 0.05) continue
      b.g.beginPath()
      b.g.arc(px, py, step * 0.44 * near, 0, TAU)
      b.g.fill()
    }
  }
}

DRAW['ct-bars'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const count = 6
  for (let i = 0; i < count; i++) {
    const into = expoInOut(phase(b.t, i * 0.035, HALF - 0.2))
    const away = expoInOut(phase(b.t, HALF + i * 0.035, HALF - 0.2))
    const left = x + (w / count) * i
    const from = y + h * (1 - into)
    const top = away > 0 ? y : from
    const bottom = away > 0 ? y + h * (1 - away) : y + h
    b.g.fillStyle = i % 2 ? b.accent : rgba(b.accent, 0.82)
    if (bottom > top) b.g.fillRect(left - 1, top, w / count + 2, bottom - top)
  }
}

DRAW['ct-diagonal'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const span = w + h * 0.6
  ;[b.panel, b.ink, b.accent].forEach((color, i) => {
    const into = expoInOut(phase(b.t, i * 0.07, HALF - 0.12))
    const away = expoInOut(phase(b.t, HALF + (2 - i) * 0.07, HALF - 0.14))
    const a = x - h * 0.6 + span * away
    const z = x - h * 0.6 + span * into
    if (z <= a) return
    b.g.beginPath()
    b.g.moveTo(a + h * 0.6, y)
    b.g.lineTo(z + h * 0.6, y)
    b.g.lineTo(z, y + h)
    b.g.lineTo(a, y + h)
    b.g.fillStyle = color
    b.g.fill()
  })
}

DRAW['ct-blobs'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const cover = b.t < HALF ? expoOut(phase(b.t, 0, HALF)) : 1 - expoIn(phase(b.t, HALF, HALF))
  const r = Math.max(w, h) * 0.52 * cover
  const spots: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]
  spots.forEach(([px, py], i) => blob(b, x + w * px, y + h * py, r, i % 2 ? rgba(b.accent, 0.92) : b.accent, i + 2, b.t * 4, 0.2))
}

DRAW['ct-flash'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h, cx, cy, far } = whole(b)
  const k = 1 - Math.abs(b.t - HALF) / HALF
  const glow = b.g.createRadialGradient(cx, cy, 0, cx, cy, far)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(0.6, rgba(b.accent, 0.9))
  glow.addColorStop(1, rgba(b.accent, 0.55))
  b.g.globalAlpha *= clamp(k * k * 1.35)
  b.g.fillStyle = glow
  b.g.fillRect(x, y, w, h)
}

DRAW['ct-shutter'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const count = 9
  const cover = b.t < HALF ? expoInOut(phase(b.t, 0, HALF)) : 1 - expoInOut(phase(b.t, HALF, HALF))
  b.g.fillStyle = b.ink
  for (let i = 0; i < count; i++) {
    const tall = (h / count) * cover
    b.g.fillRect(x, y + (h / count) * i + (h / count - tall) / 2 - 0.5, w, tall + 1)
  }
  b.g.fillStyle = b.accent
  for (let i = 0; i <= count; i++) b.g.fillRect(x, y + (h / count) * i - 3, w * cover, cover < 0.99 ? 6 : 0)
}

DRAW['ct-dots'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const step = 130
  b.g.fillStyle = b.accent
  for (let py = y; py < y + h + step; py += step) {
    for (let px = x; px < x + w + step; px += step) {
      const delay = ((px - x) / w + (py - y) / h) * 0.12
      const grow = b.t < HALF ? expoInOut(phase(b.t, delay, HALF - 0.25)) : 1 - expoInOut(phase(b.t, HALF + delay, HALF - 0.25))
      if (grow <= 0) continue
      b.g.beginPath()
      b.g.arc(px, py, step * 0.76 * grow, 0, TAU)
      b.g.fill()
    }
  }
}

DRAW['ct-logo'] = (b) => {
  if (!over_(b)) return
  const { cx, cy, far } = whole(b)
  const { into, away } = beats(b)
  b.g.beginPath()
  b.g.arc(cx, cy, far * into, 0, TAU)
  if (away > 0) b.g.arc(cx, cy, far * away, 0, TAU, true)
  b.g.fillStyle = b.accent
  b.g.fill()
  const k = springy(phase(b.t, 0.22, 0.5)) * (1 - expoIn(phase(b.t, HALF + 0.05, 0.25)))
  if (k <= 0.01) return
  b.g.save()
  b.g.translate(cx, cy)
  b.g.scale(k, k)
  lift(b, 50)
  pill(b, 0, -20, 220, 220, b.panel)
  ground(b)
  glyph(b, b.title.graphic?.icon ?? 'sparkles', 0, -20, 130, b.ink, 2.2)
  write(b, b.title.text, 0, 170, 70, over(b.accent))
  b.g.restore()
}

DRAW['ct-curtains'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const closed = b.t < HALF ? expoInOut(phase(b.t, 0, HALF)) : 1 - expoInOut(phase(b.t, HALF, HALF))
  const half = (w / 2) * closed
  b.g.fillStyle = b.accent
  b.g.fillRect(x, y, half + 1, h)
  b.g.fillRect(x + w - half - 1, y, half + 1, h)
  b.g.fillStyle = b.panel
  b.g.fillRect(x + half - 6, y, closed > 0.02 ? 12 : 0, h)
  b.g.fillRect(x + w - half - 6, y, closed > 0.02 ? 12 : 0, h)
}

DRAW['ct-glass'] = (b) => {
  if (!over_(b)) return
  const { x, y, w, h } = whole(b)
  const p = expoInOut(phase(b.t, 0, CURTAIN))
  const at = mixed(x - w * 1.5, x + w * 1.5, p)
  const light = b.g.createLinearGradient(at, y, at + w * 1.15, y + h * 0.4)
  light.addColorStop(0, rgba(b.accent, 0))
  light.addColorStop(0.18, rgba(b.accent, 0.9))
  light.addColorStop(0.5, '#ffffff')
  light.addColorStop(0.82, rgba(b.accent, 0.9))
  light.addColorStop(1, rgba(b.accent, 0))
  b.g.fillStyle = light
  b.g.fillRect(x, y, w, h)
}
