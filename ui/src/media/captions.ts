/**
 * Subtítulos palabra por palabra. `text` es la frase y `second` dice cuándo suena cada
 * palabra («desde|hasta» en segundos de la capa, una línea por palabra).
 */
import { clamp, DRAW, over, plain, rgba, shadow, type Brush } from './elements'
import { CAPTION_LOOKS, captionKind, type CaptionLook } from '../model/captionlooks.ts'
import { expoOut, fitted, font, layout, overshoot, phase, pill, write } from './stage'

interface Timed {
  text: string
  from: number
  to: number
}

function timed(b: Brush): Timed[] {
  const words = b.title.text.split(/\s+/).filter(Boolean)
  const times = b.second.split('\n').map((l) => l.split('|').map(Number))
  const end = times.at(-1)?.[1] || words.length * 0.35
  // Si se corrigió el texto y ya no cuadran, se reparten parejas.
  return words.map((text, i) =>
    times.length === words.length ? { text, from: times[i][0], to: times[i][1] } : { text, from: (end / words.length) * i, to: (end / words.length) * (i + 1) },
  )
}

const current = (words: Timed[], t: number) => {
  let i = 0
  while (i + 1 < words.length && t >= words[i + 1].from) i++
  return i
}

const edge = (b: Brush, value: string, x: number, y: number, size: number, color: string) => {
  b.g.save()
  b.g.lineJoin = 'round'
  font(b, size)
  b.g.textAlign = 'center'
  b.g.textBaseline = 'middle'
  b.g.lineWidth = size * 0.16
  b.g.strokeStyle = rgba('#000000', 0.78)
  b.g.strokeText(value, x, y)
  b.g.restore()
  write(b, value, x, y, size, color)
}

const SIZE = 84
const max = (b: Brush) => Math.min(b.frame.w * 0.86, 1500)

DRAW['sub-karaoke'] = (b) => {
  const words = timed(b)
  if (!words.length) return
  const placed = layout(b, words.map((w) => w.text).join(' '), SIZE, max(b))
  const i = current(words, b.t)
  const now = placed[i]
  const k = expoOut(phase(b.t, words[i].from, 0.18))
  const before = placed[Math.max(0, i - 1)]
  const slide = before.y === now.y
  pill(b, slide ? before.x + (now.x - before.x) * k : now.x, now.y, (slide ? before.w + (now.w - before.w) * k : now.w) + 20, SIZE * 1.18, b.accent, 20)
  placed.forEach((p, n) => {
    if (n === i) write(b, p.word, p.x, p.y, SIZE, over(b.accent))
    else edge(b, p.word, p.x, p.y, SIZE, b.panel)
  })
}

DRAW['sub-one'] = (b) => {
  const words = timed(b)
  if (!words.length) return
  const i = current(words, b.t)
  const word = words[i].text.toUpperCase().replace(/[.,;:]+$/, '')
  const size = fitted(b, word, 150, max(b))
  const s = 0.6 + 0.4 * overshoot(phase(b.t, words[i].from, 0.22))
  b.g.save()
  b.g.scale(s, s)
  edge(b, word, 0, 0, size, i % 3 === 2 ? b.accent : b.panel)
  b.g.restore()
}

DRAW['sub-build'] = (b) => {
  const words = timed(b)
  if (!words.length) return
  const placed = layout(b, words.map((w) => w.text).join(' '), SIZE, max(b))
  const i = current(words, b.t)
  placed.forEach((p, n) => {
    const k = expoOut(phase(b.t, words[n].from, 0.22))
    if (b.t < words[n].from) return
    b.g.save()
    b.g.globalAlpha *= clamp(k * 1.5)
    edge(b, p.word, p.x, p.y + (1 - k) * 40, SIZE, n === i ? b.accent : b.panel)
    b.g.restore()
  })
}

// ---------- Las plantillas (ver model/captionlooks.ts) ----------

/** El fondo de la caja de una frase. */
function frameFill(b: Brush, look: CaptionLook): string {
  return look.frame === 'light' ? rgba('#ffffff', 0.94) : look.frame === 'accent' ? b.accent : look.frame === 'glass' ? rgba('#ffffff', 0.18) : rgba(b.ink, look.frame === 'bar' ? 0.72 : 0.78)
}

/** Una palabra con su contorno y su sombra, según la plantilla. */
function inked(b: Brush, look: CaptionLook, value: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center'): void {
  const weight = look.weight ?? 800
  const edgeWidth = (look.stroke ?? 0.16) * size
  // Con caja detrás no hace falta contorno.
  if (edgeWidth > 0 && !look.frame) {
    b.g.save()
    b.g.lineJoin = 'round'
    font(b, size, weight)
    b.g.textAlign = align
    b.g.textBaseline = 'middle'
    b.g.lineWidth = edgeWidth
    b.g.strokeStyle = rgba('#000000', 0.78)
    b.g.strokeText(value, x, y)
    b.g.restore()
  }
  if (look.shadow) shadow(b, size * 0.14, 'rgba(0,0,0,0.6)')
  write(b, value, x, y, size, color, weight, align)
  if (look.shadow) plain(b)
}

function drawLook(b: Brush, look: CaptionLook): void {
  const words = timed(b)
  if (!words.length) return
  const i = current(words, b.t)
  const size = SIZE * (look.size ?? 1)
  const weight = look.weight ?? 800
  const cased = (value: string) => (look.upper ? value.toUpperCase() : value)
  const dark = look.frame === 'light' || look.frame === 'accent'
  const base = look.tint ? b.accent : dark ? b.ink : b.panel
  const enter = look.enter ?? 'none'

  if (look.mode === 'one') {
    const raw = cased(words[i].text).replace(/[.,;:]+$/, '')
    const fit = fitted(b, raw, size * 1.8, max(b), weight)
    const k = expoOut(phase(b.t, words[i].from, 0.22))
    const color = look.alternate && i % look.alternate === look.alternate - 1 ? b.accent : base
    b.g.save()
    if (enter === 'pop') {
      const s = 0.6 + 0.4 * overshoot(phase(b.t, words[i].from, 0.22))
      b.g.scale(s, s)
    } else if (enter === 'rise') b.g.translate(0, (1 - k) * 40)
    if (enter === 'fade' || enter === 'rise') b.g.globalAlpha *= clamp(k * 1.4)
    inked(b, look, raw, 0, 0, fit, color)
    b.g.restore()
    return
  }

  const placed = layout(b, words.map((w) => cased(w.text)).join(' '), size, max(b), weight)
  const rows = new Set(placed.map((p) => Math.round(p.y))).size
  const left = Math.min(...placed.map((p) => p.x - p.w / 2))
  const right = Math.max(...placed.map((p) => p.x + p.w / 2))

  // La caja de la frase; en «build» entra con la primera palabra.
  if (look.frame) {
    const appear = look.mode === 'build' ? expoOut(phase(b.t, words[0].from, 0.2)) : 1
    if (appear > 0) {
      b.g.save()
      b.g.globalAlpha *= clamp(appear * 1.5)
      const w = look.frame === 'bar' ? b.frame.w : right - left + size * 0.7
      const h = rows * size * 1.18 + size * 0.34
      pill(b, (left + right) / 2, 0, w, h, frameFill(b, look), look.frame === 'bar' ? 0 : size * 0.3)
      if (look.frame === 'glass') {
        b.g.beginPath()
        b.g.roundRect((left + right) / 2 - w / 2, -h / 2, w, h, size * 0.3)
        b.g.lineWidth = 2
        b.g.strokeStyle = rgba('#ffffff', 0.4)
        b.g.stroke()
      }
      b.g.restore()
    }
  }

  // La píldora que se desliza de palabra en palabra.
  if (look.mark === 'pill') {
    const now = placed[i]
    const k = expoOut(phase(b.t, words[i].from, 0.18))
    const before = placed[Math.max(0, i - 1)]
    const slide = before.y === now.y
    pill(b, slide ? before.x + (now.x - before.x) * k : now.x, now.y, (slide ? before.w + (now.w - before.w) * k : now.w) + 20, size * 1.18, b.accent, 20)
  }

  placed.forEach((p, n) => {
    const word = words[n]
    const active = n === i
    const spoken = n < i
    const future = n > i
    if (look.mode === 'build' && b.t < word.from) return
    if (look.mode === 'line' && future && look.future === 'hide') return
    const k = expoOut(phase(b.t, word.from, 0.2))
    let color = base
    if (active && (look.mark === 'color' || look.mark === 'scale' || look.mark === 'glow')) color = b.accent
    if (active && (look.mark === 'pill' || look.mark === 'box' || look.mark === 'marker')) color = over(b.accent)
    if (look.stay && spoken) color = b.accent
    b.g.save()
    if (look.mode === 'line' && future && look.future === 'dim') b.g.globalAlpha *= 0.42
    if (look.mode === 'build') {
      if (enter === 'rise') {
        b.g.translate(0, (1 - k) * 40)
        b.g.globalAlpha *= clamp(k * 1.5)
      } else if (enter === 'fade') b.g.globalAlpha *= clamp(k * 1.2)
      else if (enter === 'pop') {
        const s = 0.5 + 0.5 * overshoot(phase(b.t, word.from, 0.24))
        b.g.translate(p.x, p.y)
        b.g.scale(s, s)
        b.g.translate(-p.x, -p.y)
      }
    }
    // Detrás de la palabra que suena.
    if (active && look.mark === 'box') pill(b, p.x, p.y, p.w + size * 0.34, size * 1.1, b.accent, size * 0.24)
    if (active && look.mark === 'marker') {
      const wipe = expoOut(phase(b.t, word.from, 0.16))
      b.g.save()
      b.g.translate(p.x - p.w / 2 - size * 0.12, p.y + size * 0.08)
      b.g.transform(1, 0, -0.22, 1, 0, 0)
      b.g.fillStyle = rgba(b.accent, 0.95)
      b.g.fillRect(0, -size * 0.44, (p.w + size * 0.24) * wipe, size * 0.88)
      b.g.restore()
    }
    if (active && look.mark === 'scale') {
      const s = 1 + 0.2 * overshoot(phase(b.t, word.from, 0.18))
      b.g.translate(p.x, p.y)
      b.g.scale(s, s)
      b.g.translate(-p.x, -p.y)
    }
    if (active && look.mark === 'glow') {
      b.g.shadowColor = b.accent
      b.g.shadowBlur = size * 0.55 * b.u
    }
    const shown = look.typed ? p.word.slice(0, Math.ceil(p.word.length * phase(b.t, word.from, Math.max(0.12, Math.min(0.45, word.to - word.from))))) : p.word
    if (look.typed) inked(b, look, shown, p.x - p.w / 2, p.y, size, color, 'left')
    else inked(b, look, shown, p.x, p.y, size, color)
    if (active && look.mark === 'underline') {
      const grow = expoOut(phase(b.t, word.from, 0.2))
      b.g.fillStyle = b.accent
      b.g.beginPath()
      b.g.roundRect(p.x - p.w / 2, p.y + size * 0.5, p.w * grow, size * 0.09, size * 0.045)
      b.g.fill()
    }
    b.g.restore()
  })
}

for (const look of CAPTION_LOOKS) DRAW[captionKind(look.id)] = (b) => drawLook(b, look)
