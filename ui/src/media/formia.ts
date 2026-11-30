/**
 * El video verde de «crea tu web» (piezas «fm-» de model/kit-reels.ts): lluvia de código, píxeles,
 * cielo con la marca y la caja donde se pide. Marca genérica; fotos propias o de ejemplo.
 */
import { box, circle, line, type Space } from './agents'
import { wide as stage } from './architect'
import { logoSize, ownLogo } from './brand'
import { clamp, DRAW, hash } from './elements'
import { pictures } from './pictures'
import { arrive, arrow, face, ground, H, haze, lit, MONOF, SANS, say, SERIF, typed, W, wide } from './reelkit'
import { sample, picture, noteSample } from './samples'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

const GREEN = '#2fe08a'
const BLUE = '#2f9bff'
const PAGE = '#f3f4f5'
const DEEP = '#0f7a52'

const PHOTOS = ['calle-cafeterias', 'perro-parque', 'sala-moderna', 'lago-montana', 'espacio-trabajo', 'ramo-flores', 'carretera-otono', 'cuidado-piel']

function art(p: Space, i: number): ImageBitmap | undefined {
  const own = p.b.title.graphic?.images ?? []
  if (!own.length) noteSample(i % PHOTOS.length, `muestra:${PHOTOS[i % PHOTOS.length]}`)
  return own.length ? picture(own[i % own.length]) : sample(`muestra:${PHOTOS[i % PHOTOS.length]}`)
}

function fill(p: Space, i: number, x: number, y: number, w: number, h: number, r = 6): void {
  const { g } = p
  const image = art(p, i)
  g.save()
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.clip()
  g.fillStyle = '#c9d4dc'
  g.fillRect(x, y, w, h)
  if (image) {
    const k = Math.max(w / image.width, h / image.height)
    g.drawImage(image, x + (w - image.width * k) / 2, y + (h - image.height * k) / 2, image.width * k, image.height * k)
  }
  g.restore()
}

/** Una página en miniatura: barra, titular y tres fotos. */
function site(p: Space, x: number, y: number, w: number, i: number, title: string, dark = false): void {
  const { g } = p
  const h = w * 0.68
  box(g, x, y, w, h, w * 0.05, dark ? '#17181c' : '#ffffff')
  for (let n = 0; n < 3; n++) circle(g, x + w * (0.06 + n * 0.035), y + w * 0.05, w * 0.01, ['#ff5f57', '#febc2e', '#28c840'][n])
  say(p, title, x + w * 0.07, y + w * 0.14, w * 0.062, dark ? '#ffffff' : '#101214', 700, SANS, 'left')
  say(p, 'Hecho por ti, listo en minutos', x + w * 0.07, y + w * 0.215, w * 0.036, dark ? '#9aa0aa' : '#6a7078', 400, SANS, 'left')
  for (let n = 0; n < 3; n++) fill(p, i + n, x + w * (0.07 + n * 0.295), y + w * 0.28, w * 0.27, w * 0.3, w * 0.02)
}

// ---------- 1. Lluvia de código ----------
DRAW['fm-rain'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const code = (b.second ?? '').split('\n')
  const k = phase(t, 0.08, 0.55)
  const n = Math.round(code.length * clamp(k * 1.3))
  const z = mixed(1.35, 0.82, expoOut(phase(t, 0.1, 0.8)))
  g.save()
  g.scale(z, z)
  face(p, 17, 400, MONOF)
  g.shadowColor = GREEN
  g.shadowBlur = 12 * (1 - phase(t, 0.4, 0.3)) * p.s
  code.slice(0, n).forEach((row, i) => {
    g.fillStyle = i % 5 === 3 ? '#e84a5a' : i % 4 === 1 ? '#7fe8b8' : '#2fbf7f'
    g.globalAlpha = 1 - phase(t, 0.7, 0.3) * 0.6
    g.fillText(typed(row, t, 0.08 + i * 0.03, 0.3 + i * 0.03), -300 + (hash(i) * 40 - 20), -360 + i * 25)
  })
  g.restore()
  // Signos sueltos que caen.
  const marks = ';=+>!?&$2/'
  for (let i = 0; i < 22; i++) {
    if (t < 0.15) break
    g.globalAlpha = 0.25 + hash(i * 3) * 0.55
    say(p, marks[i % marks.length], (hash(i) - 0.5) * 1100, ((hash(i * 7) * 600 + t * 130) % 620) - 310, 17, i % 3 ? '#6f7a78' : GREEN, 400, MONOF)
  }
  g.globalAlpha = 1
  for (let i = 0; i < 3; i++) circle(g, -540 + i * 14, -288, 4.5, ['#ff5f57', '#febc2e', '#28c840'][i])
  // Los dos ángulos de puntos que abren la siguiente escena.
  const open = phase(t, 0.75, 0.25)
  for (let i = 0; i < 30 && open > 0; i++) {
    const u = i / 29
    const y = (u - 0.5) * 600
    const x = 420 + (1 - Math.abs(u - 0.5) * 2) * 190 + (1 - open) * 200
    box(g, x, y, 4, 4, 1, 'rgba(120,160,150,0.5)')
    box(g, -x, y, 4, 4, 1, 'rgba(120,160,150,0.5)')
  }
})

// ---------- 2. ¿También te cansaste? ----------
DRAW['fm-tired'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const [first = '', second = '', third = ''] = b.title.text.split('\n')
  // Cruces tenues de fondo, como una cuadrícula.
  for (let x = -520; x <= 520; x += 208) for (let y = -288; y <= 288; y += 144) say(p, '··', x, y, 18, '#2a3230', 400, MONOF)
  const gone = phase(t, 0.75, 0.35)
  g.globalAlpha = 1 - gone
  const code = (b.second ?? '').split('\n')
  say(p, code[0] ?? '', -580, -250, 14, BLUE, 400, MONOF, 'left')
  say(p, code[1] ?? '', -580, -210, 14, '#e8a23a', 400, MONOF, 'left')
  say(p, typed(code[2] ?? '', t, 0.1, 0.6), 190, 225, 14, '#f0a03a', 400, MONOF, 'left')
  say(p, typed(code[3] ?? '', t, 0.3, 0.6), 470, 278, 14, '#e0309a', 400, MONOF, 'left')
  g.globalAlpha = 1
  const size = 29
  const colored = (text: string, tone: string, which: (word: number, count: number) => boolean, y: number, from: number, to: number) => {
    const shown = typed(text, t, from, to)
    let x = -wide(p, text, size, 500, MONOF) / 2
    const words = text.split(' ')
    let used = 0
    words.forEach((word, i) => {
      const part = shown.slice(used, used + word.length)
      used += word.length + 1
      if (part) say(p, part, x, y, size, which(i, words.length) ? tone : '#e9efec', 500, MONOF, 'left')
      x += wide(p, `${word} `, size, 500, MONOF)
    })
    return x
  }
  const move = expoOut(phase(t, 0, 0.5))
  g.save()
  g.translate(mixed(-70, 0, move), 0)
  colored(first, GREEN, (i, n) => i >= n - 2, -53, 0.02, 0.5)
  const end = colored(second, BLUE, (i) => i === 0, 5, 0.45, 0.9)
  if (t > 0.45 && Math.floor(t * 4) % 2 === 0) say(p, '_', end - 14, 7, size, '#e9efec', 500, MONOF, 'left')
  const parts = third.split(' ')
  parts.forEach((word, i) => {
    const at = 0.75 + i * 0.22
    if (t < at) return
    say(p, typed(word, t, at, at + 0.2), [-330, 0, 360][i] ?? 0, 62, size, i === 1 ? '#5a6460' : '#e9efec', 500, MONOF)
  })
  g.restore()
})

// ---------- 3. Ya no más ----------
/** Un rectángulo que se destapa píxel a píxel en diagonal. */
function pixels(p: Space, x: number, y: number, w: number, h: number, k: number, cell: number, color: (u: number, v: number) => string): void {
  const { g } = p
  for (let i = 0; i < w / cell; i++)
    for (let j = 0; j < h / cell; j++) {
      const u = (i * cell) / w
      const v = (j * cell) / h
      const edge = (u + (1 - v)) / 2 + (hash(i * 31 + j * 7) - 0.5) * 0.22
      if (edge > k * 1.3 - 0.1) continue
      g.fillStyle = color(u, v)
      g.fillRect(x + i * cell, y + j * cell, Math.min(cell, w - i * cell) + 0.6, Math.min(cell, h - j * cell) + 0.6)
    }
}

/** Verde, azul claro y amarillo, mezclados en diagonal. */
const STOPS = [[84, 235, 170], [90, 235, 215], [135, 190, 250], [190, 225, 170], [238, 245, 70]]
function mix3(u: number, v = 0.5): string {
  const at = clamp(u * 0.72 + v * 0.28) * (STOPS.length - 1)
  const i = Math.min(STOPS.length - 2, Math.floor(at))
  const k = at - i
  return `rgb(${STOPS[i].map((c, n) => Math.round(c + (STOPS[i + 1][n] - c) * k)).join(',')})`
}

DRAW['fm-nomore'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  for (let x = -520; x <= 520; x += 130) for (let y = -270; y <= 270; y += 135) box(g, x, y, 3, 3, 1, '#26302d')
  const text = b.title.text
  // Primero grande y de cerca; a los 0,85 s se aleja.
  const far = t >= 0.85
  if (!far) {
    const grow = expoOut(phase(t, 0, 0.45))
    const w = 860 * (0.2 + 0.8 * grow)
    const h = 500 * (0.2 + 0.8 * grow)
    g.strokeStyle = 'rgba(47,224,138,0.7)'
    g.lineWidth = 1.5
    g.strokeRect(-w / 2, -h / 2 - 10, w, h)
    haze(p, 0, 0, w * 0.75, h * 0.75, GREEN, 0.12)
    const dotted = t > 0.62
    pixels(p, -w / 2, -h / 2 - 10, w, h, phase(t, 0, 0.55), 22, (u, v) => (dotted ? '#1c2a14' : mix3(u, v)))
    if (dotted)
      for (let x = -w / 2 + 12; x < w / 2; x += 27)
        for (let y = -h / 2 + 2; y < h / 2 - 10; y += 27) circle(g, x, y, 9.5, x < 0 ? (hash(x + y) > 0.15 ? '#b8f21f' : '#0a1204') : hash(x * y) > 0.4 ? '#2fae72' : '#9aa39a')
    const said = typed(text, t, 0.3, 0.84)
    const size = 215
    const tw = wide(p, said, size, 500, MONOF)
    const x = t < 0.62 ? -tw / 2 : mixed(-tw / 2, -tw / 2 - 220, phase(t, 0.62, 0.23))
    lit(p, t < 0.62 ? GREEN : 'rgba(0,0,0,0)', 18, () => {
      say(p, said.slice(0, 5), x, -12, size, GREEN, 500, MONOF, 'left')
      if (said.length > 5) say(p, said.slice(5), x + wide(p, said.slice(0, 5), size, 500, MONOF), -12, size, '#ffffff', 500, MONOF, 'left')
    })
    if (said) box(g, x + tw + 20, -112, 20, 200, 2, '#ffffff')
    const ax = mixed(-520, -230, grow) + (t > 0.62 ? 200 : 0)
    arrow(p, ax, mixed(280, 130, grow), 130, dotted ? GREEN : '#000000', '#ffffff', -0.55)
    return
  }
  const u = t - 0.85
  const shrink = expoOut(phase(u, 0, 0.2))
  const w = mixed(620, 470, shrink)
  const h = mixed(380, 262, shrink)
  if (u < 0.42) {
    const tone = u < 0.12 ? '#9aa89e' : u < 0.26 ? '#b9bcbb' : '#cde87a'
    box(g, -w / 2, -h / 2, w, h, 2, tone)
    for (let i = 0; i < 46; i++) box(g, -w / 2 + hash(i) * (w - 40), -h / 2 + hash(i * 5) * (h - 20), 4 + hash(i * 3) * 38, 3, 1, 'rgba(10,20,14,0.55)')
    line(g, [[-w * 0.28, 0], [w * 0.28, 0]], 'rgba(10,20,14,0.35)', 1)
  } else {
    // La flor de luz.
    haze(p, 0, 0, 170, 140, '#b9c8ff', 0.55)
    for (let i = 0; i < 9; i++) {
      g.save()
      g.rotate((i / 9) * Math.PI * 2 + u)
      g.beginPath()
      g.ellipse(0, -52, 17, 56, 0, 0, Math.PI * 2)
      g.fillStyle = i % 2 ? 'rgba(190,170,255,0.35)' : 'rgba(170,240,230,0.3)'
      g.fill()
      g.restore()
    }
  }
  for (let i = 0; i < 4; i++) box(g, (i % 2 ? 1 : -1) * (w / 2 + 8), (i < 2 ? -1 : 1) * (h / 2 + 8), 5, 5, 1, '#dfe8e4')
  const said = typed(text, u, 0, 0.35)
  const size = 62
  const x = -wide(p, text, size, 500, MONOF) / 2
  const split = text.lastIndexOf(' ') + 1
  say(p, said.slice(0, split), x, 2, size, '#ffffff', 500, MONOF, 'left')
  if (said.length > split) say(p, said.slice(split), x + wide(p, text.slice(0, split), size, 500, MONOF), 2, size, u < 0.5 ? GREEN : '#ffffff', 500, MONOF, 'left')
  box(g, x + wide(p, said, size, 500, MONOF) + 8, -30, 7, 64, 1, GREEN)
  arrow(p, 300 + Math.sin(u * 3) * 14, 60, 48, '#000000', '#ffffff', -0.5)
  // La esfera verde que se lo traga todo.
  const ball = expoIn(phase(u, 0.6, 0.6))
  if (ball > 0) {
    for (let i = -6; i <= 6; i++) for (let y = -300; y < 300; y += 16) if (Math.hypot(i * 40, y * 0.8) < 270) box(g, i * 20, y, 2, 6, 1, 'rgba(60,220,140,0.5)')
    const r = 60 + ball * 900
    const paint = g.createRadialGradient(0, 0, 0, 0, 0, r)
    paint.addColorStop(0, 'rgba(110,240,190,0.95)')
    paint.addColorStop(0.6, 'rgba(150,250,200,0.85)')
    paint.addColorStop(1, 'rgba(60,200,120,0)')
    g.fillStyle = paint
    g.beginPath()
    g.arc(0, 0, r, 0, Math.PI * 2)
    g.fill()
  }
})

// ---------- 4. La marca en el cielo ----------
DRAW['fm-brand'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#eef4f6')
  haze(p, -230, -40, 760, 520, '#5fd8ff', 0.75)
  haze(p, 340, -170, 620, 460, '#b7a8e8', 0.6)
  haze(p, 330, 220, 620, 380, '#d9f6e4', 0.8)
  for (let i = 0; i < 40; i++) circle(g, (hash(i) - 0.5) * W, ((hash(i * 9) * H - t * 28 * (1 + hash(i))) % H + H) % H - H / 2, 1.4 + hash(i * 3) * 1.6, 'rgba(255,255,255,0.9)')
  const enter = expoOut(phase(t, 0, 0.55))
  const drift = t * 12
  // Páginas hechas con la herramienta, flotando alrededor.
  g.save()
  g.translate(0, (1 - enter) * -80)
  site(p, -470, -362 + drift * 0.8, 200, 0, 'Estudio Norte', true)
  g.restore()
  site(p, -575 - (1 - enter) * 120, 60 - drift * 0.3, 112, 3, 'Tienda Brote')
  site(p, 335 + (1 - enter) * 120, 98 - drift * 0.4, 146, 5, 'Café Aurora')
  const side = expoOut(phase(t, 0.35, 0.8))
  box(g, mixed(720, 340, side), -372, 420, 150, 26, '#ffffff')
  say(p, 'Viaja al cielo sin complicaciones', mixed(740, 360, side), -310, 19, '#101214', 700, SANS, 'left')
  say(p, 'Reserva vuelos en un solo paso', mixed(740, 360, side), -278, 13, '#6a7078', 400, SANS, 'left')
  const card = expoOut(phase(t, 0.4, 0.7))
  const y = mixed(460, 282, card)
  g.save()
  g.beginPath()
  g.roundRect(-370, y, 740, 200, 40)
  g.clip()
  const sky = g.createLinearGradient(0, y, 0, y + 130)
  sky.addColorStop(0, '#2a0606')
  sky.addColorStop(0.45, '#c8310a')
  sky.addColorStop(0.7, '#ffb347')
  sky.addColorStop(1, '#3a1204')
  g.fillStyle = sky
  g.fillRect(-370, y, 740, 200)
  for (let i = 0; i < 18; i++) box(g, -360 + hash(i) * 700, y + 20 + hash(i * 5) * 60, 40 + hash(i * 3) * 190, 3 + hash(i * 7) * 5, 3, 'rgba(255,210,150,0.35)')
  g.restore()
  const size = mixed(58, 82, expoOut(phase(t, 0, 0.9)))
  const w = wide(p, b.title.text, size, 600, SERIF)
  const tone = g.createLinearGradient(-w / 2, 0, w / 2, 0)
  tone.addColorStop(0, '#0c4a22')
  tone.addColorStop(1, '#3a9a48')
  face(p, size, 600, SERIF)
  g.save()
  g.globalAlpha = clamp(t * 4)
  g.fillStyle = tone
  g.fillText(typed(b.title.text, t, 0, 0.35), -w / 2, 0)
  // Tu logo, a la izquierda del nombre (sin nombre, en el centro).
  const own = logoSize(b.title.graphic, size * 1.05)
  if (own) ownLogo(g, b.title.graphic, b.title.text.trim() ? -w / 2 - own.w / 2 - 22 : 0, 0, size * 1.05)
  g.restore()
})

// ---------- 5. Escribiendo la petición ----------
/** El paso de píxeles entre dos escenas. */
function wipe(p: Space, k: number): void {
  if (k <= 0 || k >= 1) return
  pixels(p, -440, -275, 880, 550, 1 - Math.abs(k * 2 - 1) * 0.8, 40, mix3)
}

function tools(p: Space, right: number, y: number, size: number, plan: string): void {
  const { g } = p
  const side = size * 1.9
  box(g, right - side, y - side / 2, side, side, 2, '#050505')
  line(g, [[right - side * 0.7, y], [right - side * 0.3, y]], '#ffffff', size * 0.12)
  line(g, [[right - side * 0.46, y - side * 0.17], [right - side * 0.29, y], [right - side * 0.46, y + side * 0.17]], '#ffffff', size * 0.12)
  const mx = right - side - size * 1.5
  box(g, mx - size * 0.2, y - size * 0.55, size * 0.4, size * 0.75, size * 0.2, undefined, '#15171a', size * 0.1)
  g.strokeStyle = '#15171a'
  g.lineWidth = size * 0.1
  g.beginPath()
  g.arc(mx, y - size * 0.12, size * 0.38, 0.1, Math.PI - 0.1)
  g.stroke()
  line(g, [[mx, y + size * 0.26], [mx, y + size * 0.55]], '#15171a', size * 0.1)
  const cx = mx - size * 1.1
  say(p, plan, cx - size * 0.7, y + 1, size, '#7a7f86', 400, MONOF, 'right')
  line(g, [[cx - size * 0.3, y - size * 0.12], [cx, y + size * 0.18], [cx + size * 0.3, y - size * 0.12]], '#7a7f86', size * 0.1)
}

DRAW['fm-typing'] = stage((p) => {
  const { g, t, b } = p
  ground(p, PAGE)
  const text = b.title.text
  const said = typed(text, t, 0.1, 1.2)
  box(g, -660, -272, 1320, 560, 0, '#fdfdfd')
  const size = 42
  const full = wide(p, said, size, 400, MONOF)
  // La cámara sigue el cursor.
  const x = Math.min(-500, 150 - full)
  say(p, said, x, -138, size, '#0b0c0e', 400, MONOF, 'left')
  if (Math.floor(t * 4) % 2 === 0 || said.length < text.length) box(g, x + full + 6, -164, 3, 52, 1, '#0b0c0e')
  line(g, [[-512, 96], [-480, 96]], '#101214', 3.4)
  line(g, [[-496, 80], [-496, 112]], '#101214', 3.4)
  tools(p, 760 - phase(t, 0.4, 0.8) * 120, 92, 40, rows(b.second)[0] ?? '')
  wipe(p, phase(t, -0.14, 0.28))
})

// ---------- 6. La página completa ----------
const CARDS: [number, number, number, number, number][] = [
  [-690, -250, 260, 0, -0.12], [-640, 40, 250, 2, 0.08], [-520, 230, 220, 4, -0.06], [330, -350, 270, 1, 0.07], [430, 120, 270, 3, -0.09], [150, 265, 230, 5, 0.05], [-230, -420, 230, 6, 0.1], [520, -130, 220, 7, -0.05],
]

function home(p: Space, t: number): void {
  const { g, b } = p
  ground(p, PAGE)
  haze(p, 0, 420, 460, 300, '#7fe08f', 0.55)
  for (const [x, y, w, i, turn] of CARDS) {
    g.save()
    g.translate(x + w / 2, y + w * 0.34 + Math.sin(t * 1.3 + i) * 5)
    g.rotate(turn)
    g.globalAlpha = 0.36 * expoOut(phase(t, 0, 0.5))
    site(p, -w / 2, -w * 0.34, w, i, 'Tu sitio')
    g.restore()
  }
  const [slogan = '', question = ''] = rows(b.second).slice(1)
  say(p, b.title.text, 0, -248, 58, DEEP, 600, SERIF)
  const own = logoSize(b.title.graphic, 62)
  if (own) ownLogo(g, b.title.graphic, b.title.text.trim() ? -wide(p, b.title.text, 58, 600, SERIF) / 2 - own.w / 2 - 16 : 0, -250, 62)
  say(p, slogan, 0, -196, 14, '#7a8088', 400, MONOF)
  const parts = question.split('*')
  const sizes = parts.map((s) => wide(p, s, 27, 500, MONOF))
  let x = -sizes.reduce((a, v) => a + v, 0) / 2
  parts.forEach((s, i) => {
    say(p, s, x, -58, 27, i % 2 ? DEEP : '#15171a', i % 2 ? 700 : 500, MONOF, 'left')
    x += sizes[i]
  })
  box(g, -281, -12, 562, 170, 4, '#ffffff', 'rgba(0,0,0,0.06)', 1)
}

DRAW['fm-home'] = stage((p) => {
  const { g, t, b } = p
  home(p, t)
  const lines = rows(b.second)
  const prompt = lines[0] ?? ''
  const [typedText = '', ...chips] = lines.slice(3)
  say(p, typed(typedText, t, -0.8, 0.35), -258, 22, 16, '#15171a', 400, MONOF, 'left')
  line(g, [[-259, 124], [-247, 124]], '#101214', 2)
  line(g, [[-253, 118], [-253, 130]], '#101214', 2)
  tools(p, 268, 124, 14, prompt)
  // Las etiquetas de debajo, una tras otra.
  const widths = chips.map((c) => wide(p, c, 14, 500, MONOF) + 26)
  let x = -(widths.reduce((a, v) => a + v + 8, 0) - 8) / 2
  chips.forEach((chip, i) => {
    const k = overshoot(phase(t, 0.25 + i * 0.09, 0.25))
    if (k > 0) {
      box(g, x, 180 + (1 - k) * 18, widths[i], 30, 3, '#55595c')
      say(p, chip, x + widths[i] / 2, 196 + (1 - k) * 18, 14, '#ffffff', 500, MONOF)
    }
    x += widths[i] + 8
  })
  // Las miniaturas que se adjuntan, con su destello de píxeles.
  const attach = phase(t, 0.98, 0.3)
  if (attach > 0) {
    if (attach < 1) pixels(p, -281, -10, 562, 150, attach * 1.2, 22, mix3)
    for (let i = 0; i < 3; i++) fill(p, i + 1, -258 + i * 92, 56, 84, 52, 3)
  }
  if (t > 0.45) {
    const at = expoInOut(phase(t, 0.45, 0.6))
    arrow(p, mixed(-470, -232, at), mixed(300, 130, at), 26, '#000000', '#ffffff', -0.4)
  }
  wipe(p, phase(t, -0.1, 0.2))
})

// ---------- 7. Enviar con «Plan» ----------
DRAW['fm-plan'] = stage((p) => {
  const { g, t, b } = p
  const lines = rows(b.second)
  g.save()
  g.translate(-130 * expoOut(phase(t, 0, 0.35)), 0)
  home(p, 1)
  say(p, lines[3] ?? '', -258, 22, 16, '#15171a', 400, MONOF, 'left')
  for (let i = 0; i < 3; i++) fill(p, i + 1, -258 + i * 92, 56, 84, 52, 3)
  g.restore()
  const slide = expoOut(phase(t, 0, 0.35))
  const x = mixed(700, -100, slide)
  box(g, x, -272, 760, 544, 0, '#fdfdfd')
  tools(p, x + 590, -8, 50, lines[0] ?? '')
  const at = expoInOut(phase(t, 0.15, 0.5))
  arrow(p, mixed(x + 140, x + 555, at), mixed(120, 22, at), 44, '#000000', '#ffffff', -0.3)
  const open = expoIn(phase(t, 0.88, 0.32))
  if (open > 0) {
    const side = 95 + open * 1900
    box(g, x + 543 - side / 2, -8 - side / 2, side, side, 2, '#000000')
  }
})

DRAW['fm-end'] = stage((p) => {
  ground(p, '#000000')
  arrow(p, 340 - p.t * 60, 80, 46, 'rgba(0,0,0,0)', '#ffffff', 0.6 + p.t)
})
