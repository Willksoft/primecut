/**
 * «Escuchando juntos» (piezas «on-» de model/kit-reels.ts): una app de música que enseña lo que
 * oyen tus amigos. Marca genérica; caras de ejemplo y nombres inventados.
 */
import { box, circle, line, type Space } from './agents'
import { wide as stage } from './architect'
import { ownLogo } from './brand'
import { clamp, DRAW } from './elements'
import { ground, haze, lit, SANS, say, wide } from './reelkit'
import { sample } from './samples'
import { expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

const BLACK = '#050807'
const GREEN = '#1ed760'
const SOFT = '#8f9a94'

const green = (p: Space) => p.b.title.graphic?.colors?.[0] ?? GREEN

/** La marca: un disco con tres barras de sonido. */
function mark(p: Space, x: number, y: number, side: number, t = 0): void {
  const { g } = p
  if (side <= 1 || ownLogo(g, p.b.title.graphic, x, y, side, 1.2)) return
  circle(g, x, y, side / 2, green(p))
  ;[0.42, 0.62, 0.34].forEach((h, i) => {
    const high = side * h * (0.82 + 0.18 * Math.sin(t * 9 + i * 2))
    box(g, x - side * 0.22 + i * side * 0.17, y - high / 2, side * 0.1, high, side * 0.05, '#041208')
  })
}

function avatar(p: Space, i: number, x: number, y: number, r: number, ring = true): void {
  const { g } = p
  const image = sample(`cara:c${String((i % 13) + 1).padStart(2, '0')}`)
  g.save()
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = '#2a332e'
  g.fillRect(x - r, y - r, r * 2, r * 2)
  if (image) g.drawImage(image, x - r, y - r, r * 2, r * 2)
  g.restore()
  if (ring) circle(g, x, y, r + 3, undefined, green(p), 2.6)
}

function glow(p: Space): void {
  ground(p, BLACK)
  haze(p, -420, -150, 620, 420, '#0f3d22', 0.55)
}

function chips(p: Space, labels: string[], selected: number, x: number, y: number, press: number): void {
  const { g } = p
  let at = x
  labels.forEach((label, i) => {
    const w = wide(p, label, 26, 500) + 56
    const on = i === selected
    const pulse = i === 1 ? press : 0
    if (pulse > 0) haze(p, at + w / 2, y, w, 70, green(p), pulse)
    box(g, at, y - 30, w, 60, 30, on ? green(p) : '#1b211e', i === 1 && pulse > 0 && !on ? '#bfe8ff' : undefined, 2)
    say(p, label, at + w / 2, y + 1, 26, on ? '#03140a' : '#eef4f0', 500)
    at += w + 20
  })
}

// ---------- 1. Los filtros ----------
DRAW['on-tabs'] = stage((p) => {
  const { g, t, b } = p
  glow(p)
  const [all = '', friends = '', pods = '', liked = '', episodes = ''] = rows(b.second)
  const shown = t < 0.3 ? [all, pods] : [all, friends, pods]
  const zoom = mixed(1, 1.4, expoInOut(phase(t, 0.55, 0.4)))
  g.save()
  g.scale(zoom, zoom)
  g.translate(mixed(0, -20, phase(t, 0.55, 0.4)), 0)
  mark(p, -270, -40, 52, t)
  const press = Math.max(0, 1 - Math.abs(t - 1.02) / 0.22)
  chips(p, shown, t >= 1.08 ? shown.indexOf(friends) : 0, -216, -40, press)
  const away = expoInOut(phase(t, 0.55, 0.45))
  ;[liked, episodes].forEach((label, i) => {
    const x = -270 + i * 300
    const y = 60 + away * 190
    box(g, x, y, 280, 86, 12, '#161c19')
    box(g, x, y, 86, 86, 12, i ? '#0a7a55' : '#3a4ad8')
    say(p, i ? '▮' : '♥', x + 43, y + 45, 34, '#ffffff', 700)
    say(p, label, x + 104, y + 45, 24, '#eef4f0', 600, SANS, 'left')
  })
  g.restore()
})

// ---------- 2. Los amigos en directo ----------
/** Qué cara de ejemplo lleva cada fila: la que le pega al nombre. */
const FACE = [1, 4, 5, 12]

function row(p: Space, i: number, y: number, text: string, open = 0): void {
  const { g } = p
  const [name = '', song = '', artist = ''] = text.split('|')
  avatar(p, i, -290, y, 38)
  circle(g, -262, y + 28, 9, green(p), BLACK, 3)
  say(p, name, -232, y - 24, 27, '#f2f7f4', 600, SANS, 'left')
  say(p, song, -232, y + 4, 22, '#d5ded9', 400, SANS, 'left')
  say(p, artist, -232, y + 30, 18, SOFT, 400, SANS, 'left')
  const up = open > 0.5 ? -1 : 1
  line(g, [[262, y - 4 * up], [272, y + 5 * up], [282, y - 4 * up]], '#d5ded9', 2.6)
}

DRAW['on-friends'] = stage((p) => {
  const { g, t, b } = p
  glow(p)
  const [all = '', friends = '', pods = '', live = '', online = '', listening = '', recently = '', ...people] = rows(b.second)
  const scroll = expoInOut(phase(t, 0.55, 0.9)) * 560
  g.save()
  g.translate(0, -scroll + mixed(60, 0, expoOut(phase(t, 0, 0.4))))
  g.scale(1.12, 1.12)
  mark(p, -310, -190, 48, t)
  chips(p, [all, friends, pods], 1, -262, -190, 0)
  const card = expoOut(phase(t, 0.05, 0.4))
  g.globalAlpha = card
  box(g, -330, -130, 660, 130, 16, '#0d2417', '#17442a', 1.4)
  circle(g, -300, -98, 6, green(p))
  say(p, live, -284, -97, 20, green(p), 700, SANS, 'left')
  for (let i = 0; i < 4; i++) {
    const k = overshoot(phase(t, 0.15 + i * 0.07, 0.3))
    if (k > 0) avatar(p, i + 1, -284 + i * 40, -48, 24 * k)
  }
  say(p, '+3', -106, -47, 20, '#d5ded9', 500, SANS, 'left')
  box(g, 190, -66, 112, 36, 18, '#0a170f')
  circle(g, 208, -48, 5, green(p))
  say(p, online, 252, -47, 18, '#d5ded9', 500)
  g.globalAlpha = 1
  say(p, listening, -330, 44, 34, '#f2f7f4', 500, SANS, 'left')
  people.forEach((person, i) => row(p, FACE[i % FACE.length], 128 + i * 118, person))
  say(p, recently, -330, 128 + people.length * 118, 30, '#d5ded9', 500, SANS, 'left')
  g.restore()
})

// ---------- 3. Reacciones y comentarios ----------
DRAW['on-react'] = stage((p) => {
  const { g, t, b } = p
  glow(p)
  const [person = '', reactions = '', comments = '', ...lines] = rows(b.second)
  const open = expoOut(phase(t, 0.05, 0.45))
  g.save()
  g.translate(0, mixed(60, -40, open))
  g.scale(1.2, 1.2)
  box(g, -350, -188, 700, 150 + open * 250, 28, '#0b120e')
  row(p, FACE[3], -130, person, open)
  g.globalAlpha = open
  say(p, reactions, -330, -50, 22, '#d5ded9', 500, SANS, 'left')
  ;[['♥ 9', '#ff4a6a'], ['🔥 7', '#ff9a2a'], ['💯 3', '#ff5a5a']].forEach(([label, color], i) => {
    const k = overshoot(phase(t, 0.2 + i * 0.1, 0.3))
    if (k <= 0) return
    g.save()
    g.translate(-292 + i * 92, -6)
    g.scale(k, k)
    box(g, -38, -20, 76, 40, 20, i ? '#151c18' : '#0f3a22', i ? undefined : green(p), 1.6)
    say(p, label, 0, 1, 20, color, 600)
    g.restore()
  })
  say(p, comments, -330, 48, 22, '#d5ded9', 500, SANS, 'left')
  lines.forEach((entry, i) => {
    const [name = '', words = ''] = entry.split('|')
    const k = expoOut(phase(t, 0.4 + i * 0.18, 0.35))
    g.globalAlpha = k
    avatar(p, FACE[(i + 1) % 2], -308, 94 + i * 62, 20, false)
    say(p, name, -276, 82 + i * 62, 18, SOFT, 500, SANS, 'left')
    say(p, words, -276, 106 + i * 62, 22, '#f2f7f4', 400, SANS, 'left')
  })
  g.restore()
})

// ---------- 4. Escribir y enviar ----------
DRAW['on-send'] = stage((p) => {
  const { g, t, b } = p
  ground(p, BLACK)
  const text = b.title.text
  const said = [...text].slice(0, Math.round([...text].length * clamp((t + 0.15) / 0.65))).join('')
  const w = wide(p, said, 44, 400)
  const pop = Math.max(0, 1 - Math.abs(t - 0.82) / 0.18)
  const end = mixed(250, 180, expoInOut(phase(t, 0.5, 0.35)))
  box(g, -700, -46, end + 650, 92, 46, '#101613')
  say(p, said, end - 108, 2, 44, '#c3cdc8', 400, SANS, 'right')
  if (Math.floor(t * 4) % 2 === 0 && said.length < text.length) line(g, [[end - 100, -26], [end - 100, 26]], green(p), 3)
  const side = mixed(120, 86, expoOut(phase(t, 0.55, 0.2))) + pop * 34
  haze(p, end + 70, 0, side * 1.7, side * 1.7, green(p), 0.22 + pop * 0.5)
  lit(p, green(p), 10 + pop * 40, () => circle(g, end + 70, 0, side / 2, green(p)))
  const s = side * 0.22
  g.beginPath()
  g.moveTo(end + 70, -s)
  g.lineTo(end + 70 + s * 0.8, s * 0.8)
  g.lineTo(end + 70, s * 0.35)
  g.lineTo(end + 70 - s * 0.8, s * 0.8)
  g.closePath()
  g.fillStyle = '#041208'
  g.fill()
  if (w < 0) g.fill()
})

// ---------- 5. Las frases ----------
/** Palabra a palabra; la que lleva asteriscos va en verde y «@» pone las caras. */
function phrase(p: Space, source: string, size: number, step: number): void {
  const { g, t } = p
  const words = source.split(' ')
  const space = wide(p, ' ', size, 500)
  const measureWord = (word: string) => (word === '@' ? size * 2.6 : wide(p, word.replaceAll('*', ''), size, 500))
  const total = words.reduce((sum, word) => sum + measureWord(word), 0) + space * (words.length - 1)
  const fit = Math.min(1, 1160 / total)
  g.save()
  g.scale(fit, fit)
  let x = -total / 2
  words.forEach((word, i) => {
    const w = measureWord(word)
    const k = expoOut(phase(t, i * step, 0.35))
    if (k > 0) {
      g.globalAlpha = k
      if (word === '@') for (let n = 0; n < 4; n++) avatar(p, n + 1, x + size * 0.45 + n * size * 0.55, 0, size * 0.42 * k)
      else {
        // La verde entra con las letras separadas y se junta.
        const tone = word.includes('*')
        g.letterSpacing = tone ? `${(1 - k) * size * 0.3}px` : '0px'
        say(p, word.replaceAll('*', ''), x, (1 - k) * 12, size, tone ? green(p) : '#f2f7f4', 500, SANS, 'left')
        g.letterSpacing = '0px'
      }
      g.globalAlpha = 1
    }
    x += w + space
  })
  g.restore()
}

DRAW['on-say'] = stage((p) => {
  const { t, b } = p
  ground(p, BLACK)
  haze(p, 0, 40, 520, 300, '#0f3d22', 0.28)
  const z = mixed(1.14, 1, expoOut(phase(t, 0, 0.7)))
  p.g.scale(z, z)
  const count = b.title.text.split(' ').length
  phrase(p, b.title.text, 62, Math.min(0.2, 0.9 / Math.max(1, count)))
})

// ---------- 6. La marca ----------
DRAW['on-sign'] = stage((p) => {
  const { g, t, b } = p
  ground(p, BLACK)
  const name = b.title.text
  const extra = rows(b.second)[0] ?? ''
  const born = overshoot(phase(t, 0, 0.35))
  const side = mixed(190, 108, expoInOut(phase(t, 0.3, 0.4))) * born
  const open = expoInOut(phase(t, 0.75, 0.45))
  const w = wide(p, name, 100, 800)
  const tail = wide(p, extra, 52, 700)
  const total = 108 + 24 + w + 20 + tail
  const x = mixed(0, -total / 2 + 54, open)
  haze(p, x, 0, side * 2, side * 2, green(p), 0.32 * (1 - phase(t, 0.3, 0.5)) + 0.1)
  if (open > 0) {
    g.save()
    g.beginPath()
    g.rect(x + 40, -120, (w + 120) * open + 30, 240)
    g.clip()
    say(p, name, -total / 2 + 132 - (1 - open) * 90, 4, 100, '#f4f8f6', 800, SANS, 'left')
    g.restore()
    g.globalAlpha = expoOut(phase(t, 1.2, 0.35))
    say(p, extra, -total / 2 + 152 + w, 18, 52, green(p), 700, SANS, 'left')
    g.globalAlpha = 1
  }
  mark(p, x, 0, side, t)
})
