/**
 * Subtítulos palabra por palabra. `text` es la frase y `second` dice cuándo suena cada
 * palabra («desde|hasta» en segundos de la capa, una línea por palabra).
 */
import { clamp, DRAW, over, rgba, type Brush } from './elements'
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
