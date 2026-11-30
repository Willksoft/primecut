/**
 * Efectos de texto: rebote suave, degradados en marcha, crecer, parpadeo y revelado. Colores:
 * acento, segundo y letra; la pintura es `style` (liso, degradado, neón…).
 */
import { clamp, DRAW, hash, rgba, type Brush } from './elements'
import { expoInOut, expoOut, font, overshoot, phase, rows, springy, wide } from './stage'

interface Unit {
  text: string
  /** Centro del trozo. */
  x: number
  y: number
  w: number
  line: number
}
interface Block {
  units: Unit[]
  size: number
  width: number
  height: number
}
type By = 'char' | 'word' | 'line'

/** El texto partido en trozos, del tamaño más grande que quepa. */
function block(b: Brush, by: By, grow = false): Block {
  const lines = rows(b.title.text)
  if (!lines.length) lines.push('Texto')
  let size = 190
  const widest = Math.max(...lines.map((l) => wide(b, l, size, 800)))
  size = Math.min(size, (size * b.frame.w * 0.84) / Math.max(1, widest), (b.frame.h * 0.7) / (lines.length * 1.15))
  const units: Unit[] = []
  const sizes = lines.map((_, i) => (grow ? size * (0.5 + (0.5 * (i + 1)) / lines.length) : size))
  const height = sizes.reduce((sum, s) => sum + s * 1.15, 0)
  let top = -height / 2
  let width = 0
  lines.forEach((line, row) => {
    const own = sizes[row]
    const total = wide(b, line, own, 800)
    width = Math.max(width, total)
    const y = top + own * 0.575
    top += own * 1.15
    const parts = by === 'line' ? [line] : by === 'word' ? line.split(/(\s+)/) : [...line]
    let before = ''
    for (const part of parts) {
      const x = wide(b, before, own, 800) - total / 2
      before += part
      if (!part.trim()) continue
      const w = wide(b, part, own, 800)
      units.push({ text: part, x: x + w / 2, y, w, line: row })
    }
  })
  return { units, size, width, height }
}

interface State {
  dx?: number
  dy?: number
  sx?: number
  sy?: number
  turn?: number
  alpha?: number
  /** Tamaño de letra propio. */
  size?: number
}

/** Con qué se rellena un trozo que está centrado en (x, y). */
function ink(b: Brush, paint: string, block: Block, u: Unit, i: number): string | CanvasGradient {
  const [a, second, plain] = [b.accent, b.panel, b.ink]
  if (paint === 'arcoiris') return `hsl(${(i * 24 + b.t * 90) % 360} 95% 62%)`
  if (paint === 'dos') return u.line % 2 || (i % 2 && block.units.length > 2) ? a : plain
  if (paint !== 'degradado') return plain
  // El degradado cruza todo el bloque y se desplaza: se ve como una sola luz.
  const w = Math.max(200, block.width)
  const shift = ((b.t * 0.35) % 1) * w
  const gradient = b.g.createLinearGradient(-u.x - w * 1.5 + shift, -u.y - 40, -u.x + w * 1.5 + shift, -u.y + 40)
  const stops = [a, second, plain, a, second, plain, a]
  stops.forEach((color, k) => gradient.addColorStop(k / (stops.length - 1), color))
  return gradient
}

/** Pinta un trozo en su sitio, ya movido. */
function put(b: Brush, paint: string, whole: Block, u: Unit, i: number, state: State, fill?: string | CanvasGradient): void {
  const alpha = state.alpha ?? 1
  const sx = state.sx ?? 1
  const sy = state.sy ?? 1
  if (alpha <= 0.004 || Math.abs(sx) < 0.004 || Math.abs(sy) < 0.004) return
  const g = b.g
  const size = state.size ?? whole.size
  g.save()
  g.translate(u.x + (state.dx ?? 0), u.y + (state.dy ?? 0))
  g.rotate(state.turn ?? 0)
  g.scale(sx, sy)
  g.globalAlpha *= clamp(alpha)
  font(b, size, 800)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const color = fill ?? ink(b, paint, whole, u, i)
  if (paint === 'relieve') {
    g.fillStyle = b.panel
    for (let k = 10; k > 0; k--) g.fillText(u.text, k * 1.3, k * 1.6)
  }
  if (paint === 'neon') {
    g.shadowColor = b.accent
    g.shadowBlur = size * 0.32 * b.u
    g.fillStyle = b.accent
    g.fillText(u.text, 0, 0)
    g.shadowBlur = size * 0.12 * b.u
  }
  if (paint === 'contorno') {
    g.lineJoin = 'round'
    g.lineWidth = size * 0.03
    g.strokeStyle = color
    g.strokeText(u.text, 0, 0)
  } else {
    g.fillStyle = paint === 'neon' ? '#ffffff' : color
    g.fillText(u.text, 0, 0)
  }
  g.restore()
}

type Move = (b: Brush, i: number, n: number, u: Unit, whole: Block) => State

/** Efectos que solo mueven cada trozo. */
function moving(kind: string, by: By, move: Move, grow = false): void {
  DRAW[kind] = (b) => {
    const whole = block(b, by, grow)
    const paint = b.title.graphic?.style || 'liso'
    const sizes = new Map<number, number>()
    if (grow) {
      const lines = Math.max(...whole.units.map((u) => u.line)) + 1
      for (let k = 0; k < lines; k++) sizes.set(k, whole.size * (0.5 + (0.5 * (k + 1)) / lines))
    }
    whole.units.forEach((u, i) => put(b, paint, whole, u, i, { ...(grow ? { size: sizes.get(u.line) } : {}), ...move(b, i, whole.units.length, u, whole) }))
  }
}

/** Entrada escalonada: de 0 a 1, repartiendo `all` segundos entre los trozos. */
const step = (b: Brush, i: number, n: number, span = 0.9, all = 0.8) => phase(b.t, 0.15 + (i * all) / Math.max(1, n), span)
const bounce = (p: number) => {
  if (p >= 1) return 1
  const n = 7.5625
  if (p < 1 / 2.75) return n * p * p
  if (p < 2 / 2.75) return n * (p - 1.5 / 2.75) ** 2 + 0.75
  if (p < 2.5 / 2.75) return n * (p - 2.25 / 2.75) ** 2 + 0.9375
  return n * (p - 2.625 / 2.75) ** 2 + 0.984375
}

// ---------- Rebote suave ----------
moving('tf-bounce-up', 'char', (b, i, n, _u, w) => {
  const k = springy(step(b, i, n))
  return { dy: (1 - k) * w.size * 0.9, alpha: step(b, i, n) * 4 }
})
moving('tf-bounce-drop', 'char', (b, i, n) => ({ dy: -(1 - bounce(step(b, i, n, 1))) * 360, alpha: step(b, i, n) * 8 }))
moving('tf-bounce-squash', 'char', (b, i, n, _u, w) => {
  const p = step(b, i, n, 1.1)
  const fall = Math.min(1, p / 0.45)
  const after = clamp((p - 0.45) / 0.55)
  const squash = p < 0.45 ? -0.25 * fall : 0.45 * Math.exp(-5 * after) * Math.cos(14 * after)
  return { dy: -(1 - fall * fall) * 380 + squash * w.size * 0.35, sx: 1 + squash, sy: 1 - squash, alpha: p * 8 }
})
moving('tf-bounce-wave', 'char', (b, i, n, _u, w) => ({ dy: -Math.sin(b.t * 4 - i * 0.55) * w.size * 0.14 * phase(b.t, 0.8, 0.8), alpha: step(b, i, n, 0.5) }))
moving('tf-bounce-elastic', 'char', (b, i, n) => {
  const p = step(b, i, n, 1.2)
  const k = p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-8 * p) * Math.sin((p * 10 - 0.75) * ((Math.PI * 2) / 3)) + 1
  return { sx: k, sy: k }
})
moving('tf-bounce-side', 'word', (b, i, n) => {
  const k = springy(step(b, i, n, 1, 1))
  return { dx: (1 - k) * (i % 2 ? 1 : -1) * 700, alpha: step(b, i, n, 0.4, 1) }
})
moving('tf-bounce-spin', 'char', (b, i, n) => {
  const k = overshoot(step(b, i, n, 0.7))
  return { turn: (1 - k) * -2.4, sx: Math.max(0, k), sy: Math.max(0, k) }
})
moving('tf-bounce-words', 'word', (b, i, n) => {
  const k = springy(step(b, i, n, 0.9, 1.4))
  return { sx: k, sy: k, alpha: step(b, i, n, 0.2, 1.4) }
})
moving('tf-bounce-jelly', 'char', (b, i, n) => {
  const k = overshoot(step(b, i, n, 0.6))
  const wobble = 0.14 * Math.sin(b.t * 7 - i * 0.7) * phase(b.t, 0.9, 0.4)
  return { sx: k * (1 + wobble), sy: Math.max(0, k * (1 - wobble)) }
})

// ---------- Degradados ----------
moving('tf-grad-flow', 'line', (b, i, n, _u, w) => ({ dy: (1 - expoOut(step(b, i, n, 0.8))) * w.size * 0.6, alpha: step(b, i, n, 0.5) }))
moving('tf-grad-rainbow', 'char', (b, i, n, _u, w) => ({
  dy: Math.sin(b.t * 3 - i * 0.4) * w.size * 0.05,
  sx: overshoot(step(b, i, n, 0.6)),
  sy: overshoot(step(b, i, n, 0.6)),
}))
moving('tf-grad-pulse', 'line', (b, i, n) => {
  const beat = 1 + 0.07 * Math.max(0, Math.sin(b.t * 4.2)) ** 4
  const k = expoOut(step(b, i, n, 0.8)) * beat
  return { sx: k, sy: k }
})

/** Una capa de color que solo se ve donde `region` la deja. */
function clipped(b: Brush, region: () => void, draw: () => void): void {
  b.g.save()
  b.g.beginPath()
  region()
  b.g.clip()
  draw()
  b.g.restore()
}
const plainly = (b: Brush, whole: Block, paint: string, state: (u: Unit, i: number) => State = () => ({}), fill?: string) =>
  whole.units.forEach((u, i) => put(b, paint, whole, u, i, state(u, i), fill))

DRAW['tf-grad-sweep'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'degradado'
  const w = whole.width + 80
  const p = expoInOut(phase(b.t, 0.7, 1.4))
  plainly(b, whole, 'liso', () => ({ alpha: phase(b.t, 0, 0.5) }), rgba(b.ink, 0.35))
  clipped(b, () => b.g.rect(-w / 2, -whole.height, w * p, whole.height * 2), () => plainly(b, whole, paint))
  if (p > 0.01 && p < 0.99) {
    b.g.fillStyle = b.accent
    b.g.fillRect(-w / 2 + w * p - 4, -whole.height / 2, 8, whole.height)
  }
}

DRAW['tf-grad-fill'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'degradado'
  const p = expoInOut(phase(b.t, 0.4, 2.2))
  plainly(b, whole, 'contorno', () => ({ alpha: phase(b.t, 0, 0.4) }))
  const level = whole.height / 2 - whole.height * p
  clipped(
    b,
    () => {
      // La superficie del líquido ondea mientras sube.
      b.g.moveTo(-whole.width, level)
      for (let x = -whole.width; x <= whole.width; x += 30) b.g.lineTo(x, level + Math.sin(x * 0.02 + b.t * 5) * 12 * (1 - p))
      b.g.lineTo(whole.width, whole.height)
      b.g.lineTo(-whole.width, whole.height)
    },
    () => plainly(b, whole, paint),
  )
}

DRAW['tf-grad-stripes'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'degradado'
  const k = overshoot(phase(b.t, 0.1, 0.7))
  b.g.save()
  b.g.scale(Math.max(0.001, k), Math.max(0.001, k))
  plainly(b, whole, paint)
  clipped(
    b,
    () => {
      const step = 70
      const shift = (b.t * 90) % step
      for (let x = -whole.width; x < whole.width; x += step) {
        b.g.moveTo(x + shift, -whole.height)
        b.g.lineTo(x + shift + step / 2, -whole.height)
        b.g.lineTo(x + shift + step / 2 - whole.height, whole.height)
        b.g.lineTo(x + shift - whole.height, whole.height)
        b.g.closePath()
      }
    },
    () => plainly(b, whole, 'liso', () => ({}), rgba('#ffffff', 0.55)),
  )
  b.g.restore()
}

// ---------- Crecer ----------
moving('tf-grow-center', 'line', (b) => {
  const k = 0.3 + 0.7 * expoOut(phase(b.t, 0, 1)) + 0.035 * b.t
  return { sx: k, sy: k, alpha: phase(b.t, 0, 0.4) }
})
moving('tf-grow-letters', 'char', (b, i, n, _u, w) => {
  const k = Math.max(0, overshoot(step(b, i, n, 0.7, 1)))
  // Crecen apoyadas en su base.
  return { sy: k, dy: ((1 - k) * w.size) / 2 }
})
moving('tf-grow-words', 'word', (b, i, n) => {
  const p = expoOut(step(b, i, n, 0.7, 1.6))
  const k = 2.2 - 1.2 * p
  return { sx: k, sy: k, alpha: step(b, i, n, 0.3, 1.6) }
})
moving('tf-grow-giant', 'line', (b) => {
  const p = (b.t % 2.4) / 2.4
  const k = p < 0.3 ? expoOut(p / 0.3) : 1 + 2.4 * ((p - 0.3) / 0.7) ** 3
  return { sx: k, sy: k, alpha: p > 0.7 ? 1 - (p - 0.7) / 0.3 : p * 5 }
})
moving(
  'tf-grow-stack',
  'line',
  (b, i, n) => {
    const k = springy(step(b, i, n, 0.9, 1.4))
    return { sx: k, sy: k, alpha: step(b, i, n, 0.2, 1.4) }
  },
  true,
)
moving('tf-grow-tracking', 'char', (b, _i, _n, u) => {
  const p = expoOut(phase(b.t, 0.1, 2))
  const k = 0.7 + 0.3 * p
  return { dx: u.x * (p - 1) * 0.55 + u.x * 0.012 * b.t, sx: k, sy: k, alpha: phase(b.t, 0.1, 0.6) }
})
moving('tf-grow-tall', 'char', (b, i, n, _u, w) => {
  const p = step(b, i, n, 1.2)
  const k = p <= 0 ? 0 : p >= 1 ? 1 : 1 + Math.sin(p * Math.PI * 2.5) * (1 - p) * 0.9 - (1 - expoOut(p * 2.5))
  return { sy: Math.max(0, k * (1 + 0.08 * Math.sin(b.t * 3 - i * 0.5) * phase(b.t, 1.4, 0.5))), dy: ((1 - k) * w.size) / 2 }
})
moving('tf-grow-breathe', 'char', (b, i, n) => {
  const k = expoOut(step(b, i, n, 0.6)) * (1 + 0.12 * Math.sin(b.t * 2.6 - i * 0.32))
  return { sx: k, sy: k }
})

// ---------- Parpadeo ----------
const flicker = (t: number, seed: number) => (hash(Math.floor(t * 18) * 7 + seed) > 0.45 ? 1 : 0.12)
moving('tf-flick-neon', 'char', (b, i) => {
  const on = 0.25 + hash(i) * 0.9
  return { alpha: b.t < on ? 0.08 : b.t < on + 0.5 ? flicker(b.t, i * 31) : 1 }
})
moving('tf-flick-bulb', 'line', (b) => ({ alpha: b.t < 1.4 ? flicker(b.t, 5) : b.t % 2.2 < 0.25 ? flicker(b.t, 9) : 1 }))
moving('tf-flick-broken', 'char', (b, i, n) => ({
  alpha: i === Math.floor(n / 2) && b.t % 1.7 < 0.55 ? flicker(b.t, 13) : phase(b.t, 0.1, 0.3),
}))
moving('tf-flick-strobe', 'word', (b, i) => {
  const beat = Math.floor(b.t * 8)
  const k = 1 + (beat % 2 ? 0.06 : 0)
  return { sx: k, sy: k, alpha: b.t < 2 && (beat + i) % 3 === 0 ? 0.25 : 1 }
})

DRAW['tf-flick-glitch'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'liso'
  const bad = b.t < 0.9 || b.t % 1.8 < 0.35
  const tick = Math.floor(b.t * 24)
  const jump = bad ? (hash(tick) - 0.5) * 50 : 0
  if (bad) {
    b.g.globalCompositeOperation = 'lighter'
    plainly(b, whole, 'liso', () => ({ dx: jump - 12, alpha: 0.8 }), '#ff0055')
    plainly(b, whole, 'liso', () => ({ dx: -jump + 12, alpha: 0.8 }), '#00e5ff')
    b.g.globalCompositeOperation = 'source-over'
  }
  const bands = 7
  const h = whole.height / bands
  for (let i = 0; i < bands; i++) {
    const shift = bad && hash(tick * 3 + i) > 0.6 ? (hash(tick + i * 9) - 0.5) * 90 : 0
    clipped(b, () => b.g.rect(-b.frame.w, -whole.height / 2 + i * h, b.frame.w * 2, h + 1), () => plainly(b, whole, paint, () => ({ dx: shift, alpha: phase(b.t, 0, 0.2) })))
  }
}

DRAW['tf-flick-scan'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'degradado'
  const p = phase(b.t, 0.2, 1.6)
  const edge = -whole.height / 2 + whole.height * p
  clipped(b, () => b.g.rect(-b.frame.w, -whole.height, b.frame.w * 2, edge + whole.height), () =>
    plainly(b, whole, paint, (_u, i) => ({ alpha: p >= 1 ? 1 : 0.6 + 0.4 * flicker(b.t, i) })),
  )
  if (p > 0 && p < 1) {
    b.g.fillStyle = b.accent
    b.g.shadowColor = b.accent
    b.g.shadowBlur = 30 * b.u
    b.g.fillRect(-whole.width / 2 - 30, edge - 3, whole.width + 60, 6)
  }
}

// ---------- Revelar con rebote ----------
DRAW['tf-reveal-up'] = (b) => {
  const whole = block(b, 'char')
  const paint = b.title.graphic?.style || 'liso'
  const lines = Math.max(...whole.units.map((u) => u.line)) + 1
  const h = whole.height / lines
  for (let line = 0; line < lines; line++) {
    const top = -whole.height / 2 + line * h
    clipped(b, () => b.g.rect(-b.frame.w, top - h * 0.1, b.frame.w * 2, h * 1.02), () =>
      whole.units.forEach((u, i) => {
        if (u.line !== line) return
        const k = overshoot(step(b, i, whole.units.length, 0.65))
        put(b, paint, whole, u, i, { dy: (1 - k) * h })
      }),
    )
  }
}

DRAW['tf-reveal-box'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'liso'
  const w = whole.width + 90
  const h = whole.height + 20
  const into = expoInOut(phase(b.t, 0.1, 0.55))
  const away = expoInOut(phase(b.t, 0.65, 0.55))
  if (away > 0) {
    const k = overshoot(phase(b.t, 0.7, 0.7))
    plainly(b, whole, paint, () => ({ dx: (1 - k) * -90 }))
  }
  b.g.fillStyle = b.accent
  b.g.fillRect(-w / 2 + w * away, -h / 2, w * (into - away), h)
}

DRAW['tf-reveal-split'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'liso'
  const k = overshoot(phase(b.t, 0.15, 0.8))
  const far = (1 - k) * 420
  clipped(b, () => b.g.rect(-b.frame.w, -b.frame.h, b.frame.w * 2, b.frame.h), () => plainly(b, whole, paint, () => ({ dx: -far, alpha: phase(b.t, 0.1, 0.3) })))
  clipped(b, () => b.g.rect(-b.frame.w, 0, b.frame.w * 2, b.frame.h), () => plainly(b, whole, paint, () => ({ dx: far, alpha: phase(b.t, 0.1, 0.3) })))
}

DRAW['tf-reveal-circle'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'degradado'
  const far = Math.hypot(whole.width, whole.height) / 2 + 40
  const k = Math.max(0, overshoot(phase(b.t, 0.2, 1)))
  clipped(b, () => b.g.arc(0, 0, far * k, 0, Math.PI * 2), () => plainly(b, whole, paint, () => ({ sx: 1.25 - 0.25 * k, sy: 1.25 - 0.25 * k })))
  if (k < 0.99) {
    b.g.beginPath()
    b.g.arc(0, 0, far * k, 0, Math.PI * 2)
    b.g.lineWidth = 10
    b.g.strokeStyle = b.accent
    b.g.stroke()
  }
}

DRAW['tf-reveal-slices'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'liso'
  const bands = 6
  const h = whole.height / bands
  for (let i = 0; i < bands; i++) {
    const k = springy(phase(b.t, 0.15 + i * 0.07, 1))
    clipped(b, () => b.g.rect(-b.frame.w, -whole.height / 2 + i * h, b.frame.w * 2, h + 1), () =>
      plainly(b, whole, paint, () => ({ dx: (1 - k) * (i % 2 ? 600 : -600), alpha: phase(b.t, 0.15 + i * 0.07, 0.3) })),
    )
  }
}

moving('tf-reveal-flip', 'char', (b, i, n) => {
  const p = step(b, i, n, 0.8, 1)
  return { sx: p <= 0 ? 0 : Math.cos((1 - overshoot(p)) * Math.PI), alpha: p * 6 }
})

DRAW['tf-reveal-door'] = (b) => {
  const whole = block(b, 'line')
  const paint = b.title.graphic?.style || 'relieve'
  const k = Math.max(0, overshoot(phase(b.t, 0.2, 0.8)))
  const w = (whole.width / 2 + 60) * k
  clipped(b, () => b.g.rect(-w, -whole.height, w * 2, whole.height * 2), () => plainly(b, whole, paint))
  if (k < 0.99) {
    b.g.fillStyle = b.accent
    for (const side of [-1, 1]) b.g.fillRect(side * w - 5, -whole.height / 2, 10, whole.height)
  }
}
