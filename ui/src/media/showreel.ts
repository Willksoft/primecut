/**
 * El muestrario apaisado (piezas «mu-» de model/kit-reels.ts): título que se ordena letra a letra,
 * muro de trabajos en perspectiva, palabras gigantes, carrusel de franjas, portátil y palabras
 * apiladas. Marcas genéricas; fotos propias o de ejemplo.
 */
import { box, circle, line, type Space } from './agents'
import { wide as stage } from './architect'
import { ownLogo } from './brand'
import { clamp, DRAW, hash } from './elements'
import { pictures } from './pictures'
import { shot, warm } from './promoassets'
import { face, ground, haze, say, SANS, wide } from './reelkit'
import { sample, picture, noteSample } from './samples'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

const DARK = '#0b0b0b'
const VIOLET = '#8b6cff'
const PHOTOS = ['frutos-rojos', 'audifonos', 'lago-montana', 'ramo-flores', 'cuidado-piel', 'carretera-otono', 'ensalada', 'playa-tropical']

function art(p: Space, i: number): ImageBitmap | undefined {
  const own = p.b.title.graphic?.images ?? []
  if (!own.length) noteSample(i % PHOTOS.length, `muestra:${PHOTOS[i % PHOTOS.length]}`)
  return own.length ? picture(own[i % own.length]) : sample(`muestra:${PHOTOS[i % PHOTOS.length]}`)
}

function fill(p: Space, image: ImageBitmap | undefined, x: number, y: number, w: number, h: number, zoom = 1): void {
  const { g } = p
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.fillStyle = '#2a2a30'
  g.fillRect(x, y, w, h)
  if (image) {
    const k = Math.max(w / image.width, h / image.height) * zoom
    g.drawImage(image, x + (w - image.width * k) / 2, y + (h - image.height * k) / 2, image.width * k, image.height * k)
  }
  g.restore()
}

/** La flecha morada que va señalando, con su canto en relieve. */
function pointer(p: Space, x: number, y: number, size: number, turn: number): void {
  const { g } = p
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.scale(size / 20, size / 20)
  const shape = new Path2D('M0 -11 L10 9 L0 4 L-10 9 Z')
  g.lineJoin = 'round'
  g.translate(1.2, 2.2)
  g.fillStyle = '#4a34b8'
  g.fill(shape)
  g.translate(-1.2, -2.2)
  g.fillStyle = '#ffffff'
  g.fill(shape)
  g.strokeStyle = VIOLET
  g.lineWidth = 2.4
  g.stroke(shape)
  g.restore()
}

// ---------- 1. El título se ordena ----------
/** Cómo llega cada letra antes de volverse limpia: color, letra y rareza. */
const ODD: [string, string, string][] = [
  ['#c31cd8', '"Segoe Print"', 'tubo'], ['#e8173a', '"Gabriola"', 'fina'], ['#3a4ad8', SANS, 'flor'], ['#3a4ad8', SANS, 'onda'], ['#e86a0a', '"Bahnschrift"', 'rayada'],
  ['#5a3ad8', '"Gabriola"', 'trazo'], ['#2fe0a0', '"Segoe Script", "Segoe Print"', 'cursiva'], ['#ffffff', SANS, 'fina'], ['#2fe0a0', '"Segoe Script", "Segoe Print"', 'cursiva'], ['#e86a0a', '"Bahnschrift"', 'rayada'],
]

DRAW['mu-title'] = stage((p) => {
  const { g, t, b } = p
  ground(p, DARK)
  const letters = [...b.title.text]
  const size = Math.min(150, (150 * 820) / Math.max(1, wide(p, b.title.text, 150, 400)))
  const widths = letters.map((c) => wide(p, c, size, 400))
  const total = widths.reduce((a, v) => a + v, 0) - letters.length * size * 0.02
  const grow = 1 + 0.12 * phase(t, 1.7, 0.8)
  const gone = expoIn(phase(t, 2.5, 0.2))
  g.save()
  g.translate(-gone * 1500, 0)
  g.scale(grow, grow)
  let x = -total / 2
  letters.forEach((letter, i) => {
    const w = widths[i] - size * 0.02
    const born = overshoot(phase(t, 0.05 + i * 0.07, 0.3))
    const clean = t >= 0.9 + i * 0.09
    const [color, family, odd] = ODD[i % ODD.length]
    if (born > 0) {
      g.save()
      g.translate(x + w / 2, 0)
      g.scale(born, born)
      if (clean) say(p, letter, 0, 0, size, '#ffffff', 400)
      else if (odd === 'tubo') {
        const paint = g.createLinearGradient(-w / 2, -size / 2, w / 2, size / 2)
        paint.addColorStop(0, '#ff1ca8')
        paint.addColorStop(1, '#2a3cff')
        face(p, size * 1.35, 800, family)
        g.textAlign = 'center'
        g.lineWidth = size * 0.12
        g.lineJoin = 'round'
        g.strokeStyle = paint
        g.strokeText(letter, 0, 0)
        g.fillStyle = paint
        g.fillText(letter, 0, 0)
      } else if (odd === 'flor') {
        for (let n = 0; n < 12; n++) {
          g.save()
          g.rotate((n / 12) * Math.PI * 2 + t * 2)
          g.beginPath()
          g.ellipse(0, -size * 0.2, size * 0.075, size * 0.17, 0, 0, Math.PI * 2)
          g.fillStyle = '#ffffff'
          g.strokeStyle = color
          g.lineWidth = 3
          g.fill()
          g.stroke()
          g.restore()
        }
        circle(g, 0, 0, size * 0.07, color)
      } else if (odd === 'onda') {
        box(g, -w * 0.6, -size * 0.24, w * 1.2, size * 0.46, 6, color)
        for (let n = 0; n < 16; n++) line(g, [[-w * 0.52 + n * w * 0.068, size * 0.16], [-w * 0.52 + n * w * 0.068, size * 0.16 - (0.2 + hash(n + Math.floor(t * 8)) * 0.8) * size * 0.3]], '#ffffff', 3)
      } else {
        say(p, letter, 0, 0, size * (odd === 'cursiva' ? 1.1 : 1), color, odd === 'fina' ? 300 : 500, family)
        if (odd === 'rayada') for (let n = -1; n <= 1; n++) line(g, [[-w * 0.5, n * size * 0.14], [w * 0.5, n * size * 0.14 - size * 0.06]], color, 4)
        if (odd === 'trazo') {
          g.beginPath()
          g.ellipse(0, 0, w * 0.9, size * 0.3, -0.4 + t, 0, Math.PI * 2)
          g.strokeStyle = color
          g.lineWidth = 3
          g.stroke()
        }
      }
      g.restore()
    }
    x += w
  })
  g.restore()
  // La avioneta que da vueltas alrededor.
  const a = t * 2.4
  pointer(p, mixed(-150, 440, expoInOut(phase(t, 0.4, 1.4))) + Math.cos(a * 2) * 16, mixed(130, -200, expoInOut(phase(t, 1.3, 0.6))) + Math.sin(a * 2) * 12, 22, a)
})

// ---------- 2. El muro de trabajos ----------
function tile(p: Space, i: number, w: number, h: number): void {
  const { g, b, t } = p
  const labels = rows(b.second)
  const x = -w / 2
  const y = -h / 2
  const kind = i % 12
  if (kind === 0) {
    box(g, x, y, w, h, 0, '#ffffff')
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) box(g, x + w * 0.2 + c * w * 0.15, y + h * 0.2 + r * h * 0.15, w * 0.14, h * 0.14, 0, (r + c) % 2 ? '#1a1a1a' : '#d8452a')
  } else if (kind === 1) {
    box(g, x, y, w, h, 0, '#ffffff')
    for (let n = 0; n < 9; n++) {
      g.beginPath()
      g.ellipse(0, 0, w * 0.4, w * 0.4 * Math.abs(Math.cos((n / 9) * Math.PI + t * 0.6)), (n / 9) * 0.6, 0, Math.PI * 2)
      g.strokeStyle = '#222222'
      g.lineWidth = 1.4
      g.stroke()
    }
  } else if (kind === 2) {
    box(g, x, y, w, h, 0, '#000000')
    for (let n = 0; n < 20; n++) fill(p, art(p, n), x + w * 0.08 + (n % 5) * w * 0.17, y + h * 0.1 + Math.floor(n / 5) * h * 0.2 + (n % 2) * 6, w * 0.15, h * 0.18)
  } else if (kind === 4) {
    box(g, x, y, w, h, 0, '#14121c')
    const app = shot('medios')
    if (app) fill(p, app, x + w * 0.04, y + h * 0.18, w * 0.92, h * 0.64)
  } else if (kind === 6) {
    box(g, x, y, w, h, 0, '#000000')
    say(p, `↗ ${labels[0] ?? ''}`, 0, 0, w * 0.075, '#f2f2f2', 500, 'Georgia, serif')
  } else if (kind === 7) {
    box(g, x, y, w, h, 0, '#000000')
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) say(p, '↗', x + w * 0.14 + c * w * 0.18, y + h * 0.16 + r * h * 0.17, w * 0.17, '#f2c14e', 700)
  } else if (kind === 8) {
    box(g, x, y, w, h, 0, '#000000')
    ;(labels[1] ?? '').split(' ').forEach((word, n) => say(p, word.toUpperCase(), 0, -h * 0.12 + n * h * 0.17, w * 0.13, '#e0c070', 500, 'Georgia, serif'))
  } else if (kind === 11) {
    box(g, x, y, w, h, 0, '#0a7cff')
    say(p, labels[2] ?? '', x + w * 0.1, y + h * 0.14, w * 0.09, '#ffffff', 700, SANS, 'left')
    for (let n = 0; n < 4; n++) {
      box(g, x + w * 0.08 + (n % 2) * w * 0.46, y + h * 0.28 + Math.floor(n / 2) * h * 0.34, w * 0.38, h * 0.28, 8, '#ffffff')
      circle(g, x + w * 0.27 + (n % 2) * w * 0.46, y + h * 0.42 + Math.floor(n / 2) * h * 0.34, w * 0.07, undefined, '#0a7cff', 4)
    }
  } else fill(p, art(p, kind === 5 ? 0 : kind === 3 ? 1 : kind), x, y, w, h)
}

/** Etiqueta de quien está mirando: su cara, su nombre y su cursor. */
function viewer(p: Space, x: number, y: number, name: string): void {
  const { g } = p
  const w = wide(p, name, 20, 600) + 62
  box(g, x, y, w, 40, 20, 'rgba(255,255,255,0.96)')
  const image = sample('cara:c03')
  g.save()
  g.beginPath()
  g.arc(x + 21, y + 20, 15, 0, Math.PI * 2)
  g.clip()
  if (image) g.drawImage(image, x + 6, y + 5, 30, 30)
  g.restore()
  say(p, name, x + 44, y + 21, 20, '#14141a', 600, SANS, 'left')
  pointer(p, x - 6, y - 4, 13, -0.7)
}

DRAW['mu-wall'] = stage((p) => {
  const { g, t, b } = p
  warm()
  ground(p, DARK)
  const labels = rows(b.second)
  const w = 290
  const h = 288
  const hero = expoInOut(phase(t, 2.7, 0.7))
  const closer = expoIn(phase(t, 3.4, 0.6))
  const pan = (t - 1.4) * -9
  for (let i = 0; i < 12; i++) {
    if (i === 5) continue
    const col = (i % 4) - 1.5
    const row = Math.floor(i / 4) - 1
    const k = expoOut(phase(t, 0.1 + hash(i * 5) * 0.45, 0.9))
    if (k <= 0) continue
    const far = 1 - k
    g.save()
    // Llegan volando, inclinados, y se asientan en la cuadrícula.
    g.translate(col * (w + 8) + pan + col * far * 520, row * (h + 8) + row * far * 420 + far * (hash(i) - 0.5) * 300)
    g.transform(1, far * (hash(i * 3) - 0.5) * 1.4, far * (hash(i * 9) - 0.5) * 1.6, 1, 0, 0)
    g.scale(mixed(0.35, 1, k), mixed(0.12, 1, k))
    if (hero > 0.05) g.filter = `blur(${hero * 7 * p.s}px)`
    tile(p, i, w, h)
    g.restore()
  }
  // La del centro se adelanta.
  const k = expoOut(phase(t, 0.35, 0.9))
  const size = mixed(1, 1.45, hero) * mixed(1, 1.9, closer)
  g.save()
  g.translate(mixed((-0.5) * (w + 8) + pan, 20, hero), mixed(0, 20 + closer * 90, hero) + (1 - k) * 520)
  g.scale(k * size, k * size)
  g.shadowColor = 'rgba(255,220,240,0.7)'
  g.shadowBlur = 40 * hero * p.s
  box(g, -w / 2, -h / 2, w, h, 4, '#ffffff')
  g.shadowBlur = 0
  fill(p, art(p, 0), -w / 2 + 6, -h / 2 + 6, w - 12, h - 56, 1 + 0.05 * t)
  say(p, labels[3] ?? '', 0, h / 2 - 25, 22, '#16161a', 500)
  g.restore()
  if (t > 0.9) viewer(p, mixed(240, 40, expoInOut(phase(t, 0.9, 1.4))) + Math.sin(t * 3) * 30 + closer * 400, mixed(230, 100, phase(t, 1, 1.5)) + closer * 120, labels[4] ?? '')
  if (hero > 0.3) pointer(p, -340 + Math.sin(t * 5) * 40, -90 + Math.cos(t * 4) * 40, 34, -0.9 + t)
})

// ---------- 3. Palabras gigantes ----------
DRAW['mu-words'] = stage((p) => {
  const { g, t, b } = p
  ground(p, DARK)
  const words = rows(b.second)
  const size = mixed(70, 190, expoInOut(phase(t, 0.15, 0.55)))
  const gap = size * 0.85
  const centers: number[] = []
  let x = 0
  words.forEach((word) => {
    const w = wide(p, word, size, 400)
    centers.push(x + w / 2)
    x += w + gap
  })
  // La cámara va de una a otra, una cada medio segundo largo.
  let cam = centers[0] ?? 0
  for (let i = 1; i < words.length; i++) cam = mixed(cam, centers[i], expoInOut(phase(t, 0.9 + (i - 1) * 0.42, 0.34)))
  if (t < 0.15) g.filter = `blur(${(1 - t / 0.15) * 14 * p.s}px)`
  words.forEach((word, i) => say(p, word, centers[i] - cam, 0, size, '#ffffff', 400))
  g.filter = 'none'
  const turn = t < 0.3 ? 4 * (1 - t / 0.3) : Math.sin(t * 5) * 0.8
  pointer(p, mixed(500, 20, expoOut(phase(t, 0, 0.6))) + Math.sin(t * 3.1) * 120, mixed(260, 70, expoOut(phase(t, 0, 0.6))) - Math.sin(t * 2.2) * 130, mixed(60, 30, phase(t, 0, 0.5)), -0.9 + turn)
})

// ---------- 4. De la información al movimiento ----------
function banner(p: Space, i: number, w: number, h: number): void {
  const { g, b, t } = p
  const labels = rows(b.second)
  box(g, -w / 2, -h / 2, w, h, 4, '#2a0a78')
  say(p, labels[0] ?? '', -w / 2 + 10, -h / 2 + 11, 13, '#ffffff', 500, SANS, 'left')
  const inner = { x: -w / 2, y: -h / 2 + 22, w, h: h - 34 }
  g.save()
  g.beginPath()
  g.rect(inner.x, inner.y, inner.w, inner.h)
  g.clip()
  const kind = i % 4
  box(g, inner.x, inner.y, inner.w, inner.h, 0, ['#0a7cff', '#f4f2ee', '#000000', '#0c0c10'][kind])
  const run = (t * 60) % (w / 3)
  for (let n = -1; n < 4; n++) {
    const cx = inner.x + n * (w / 3) + run + w / 6
    if (kind === 0) {
      say(p, labels[1] ?? '', cx, inner.y + 14, 15, '#06142a', 700)
      box(g, cx - 28, inner.y + 30, 56, 38, 8, '#ffffff')
      circle(g, cx, inner.y + 49, 12, '#0a7cff', '#06142a', 3)
    } else if (kind === 1) fill(p, art(p, n + 4), cx - w / 6 + 2, inner.y + 2, w / 3 - 4, inner.h - 4)
    else if (kind === 2) {
      ;(labels[2] ?? '').split(' ').forEach((word, row) => say(p, word.toUpperCase(), cx, inner.y + 24 + row * 22, 15, '#e0c070', 500, 'Georgia, serif'))
    } else {
      for (let row = 0; row < 3; row++) {
        const word = (labels[3] ?? '').split(' ')[(n + row + 4) % Math.max(1, (labels[3] ?? '').split(' ').length)] ?? ''
        box(g, cx - w / 6 + 4, inner.y + 6 + row * 24, w / 3 - 8, 20, 10, undefined, '#6a6a72', 1)
        say(p, word, cx, inner.y + 16 + row * 24, 11, (n + row) % 2 ? '#f2c14e' : '#e8e8ee', 500)
      }
    }
  }
  g.restore()
}

DRAW['mu-info'] = stage((p) => {
  const { g, t, b } = p
  ground(p, DARK)
  const [first = '', last = ''] = b.title.text.split('\n')
  const open = expoInOut(phase(t, 0.45, 0.45))
  const size = 52
  const a = wide(p, first, size, 300)
  const z = wide(p, last, size, 300)
  const half = (a + z + 16) / 2
  const split = open * 190
  say(p, first, mixed(-half + a / 2, -split - a / 2, open), 0, size, '#ffffff', 300)
  say(p, last, mixed(half - z / 2, split + z / 2, open), 0, size, t < 0.2 ? '#8a8a90' : '#ffffff', 300)
  if (open <= 0) {
    pointer(p, 90, 76 - phase(t, 0, 0.45) * 20, 24, -0.8)
    return
  }
  // Las franjas pasan hacia arriba, una cada medio segundo.
  const at = Math.max(0, t - 0.6) / 0.5
  const step = Math.floor(at) + expoInOut(clamp((at - Math.floor(at) - 0.55) / 0.45))
  const w = 340
  const h = 116
  g.save()
  g.globalAlpha = open
  for (let i = Math.floor(step) - 2; i <= Math.floor(step) + 3; i++) {
    const place = i - step
    if (Math.abs(place) > 1.9) continue
    const near = clamp(1 - Math.abs(place))
    g.save()
    g.translate(0, place * 132)
    g.scale(mixed(0.54, 1, near), mixed(0.54, 1, near))
    g.globalAlpha = open * mixed(0.3, 1, near)
    if (near < 0.7 && near > 0.05) g.filter = `blur(${(1 - near) * 3 * p.s}px)`
    banner(p, ((i % 4) + 4) % 4, w, h)
    g.restore()
  }
  g.restore()
})

// ---------- 5. El portátil ----------
DRAW['mu-laptop'] = stage((p) => {
  const { g, t, b } = p
  ground(p, DARK)
  const words = rows(b.second)
  const rise = expoOut(phase(t, 0, 0.35))
  const out = expoIn(phase(t, 2.3, 0.2))
  const z = (mixed(0.92, 1.1, phase(t, 0.2, 2)) - out * 0.25) * (0.9 + 0.1 * rise)
  g.save()
  g.scale(z, z)
  g.globalAlpha = 1 - out
  // La pantalla y su base.
  box(g, -318, -224, 636, 420, 18, '#141417', '#34343a', 2)
  const screen = { x: -302, y: -208, w: 604, h: 378 }
  g.save()
  g.beginPath()
  g.rect(screen.x, screen.y, screen.w, screen.h)
  g.clip()
  if (t < 0.3) {
    box(g, screen.x, screen.y, screen.w, screen.h, 0, '#08080a')
    const pills = words.slice(0, 4)
    for (let row = 0; row < 5; row++) {
      const shift = ((row % 2 ? 1 : -1) * (t * 400)) % 200
      for (let n = -2; n < 5; n++) {
        const x = screen.x + n * 200 + shift + (row % 2) * 70
        const word = pills[(((n + row) % pills.length) + pills.length) % Math.max(1, pills.length)] ?? ''
        box(g, x, screen.y + 20 + row * 72, 180, 52, 26, undefined, '#9a9aa2', 1.6)
        say(p, word, x + 90, screen.y + 46 + row * 72, 24, (n + row) % 2 ? '#f2c14e' : '#ffffff', 500)
      }
    }
  } else {
    box(g, screen.x, screen.y, screen.w, screen.h, 0, '#9a3cff')
    const open = expoOut(phase(t, 0.3, 0.45))
    for (let ring = 5; ring >= 1; ring--) {
      const r = ring * 84 * open + Math.sin(t * 4 - ring) * 7
      const paint = g.createRadialGradient(0, 0, r * 0.45, 0, 0, r)
      paint.addColorStop(0, 'rgba(70,0,140,0.5)')
      paint.addColorStop(1, 'rgba(180,120,255,0.12)')
      g.fillStyle = paint
      g.beginPath()
      g.arc(0, -18, r, 0, Math.PI * 2)
      g.fill()
    }
    const [one = '', two = '', three = ''] = words.slice(4)
    const typedOne = [...one].slice(0, Math.round(one.length * clamp((t - 0.45) / 0.3))).join('')
    say(p, typedOne, -270, -120, 64, '#ffffff', 400, SANS, 'left')
    // La segunda palabra prueba letras hasta quedarse con la limpia.
    const fonts = [SANS, 'Georgia, serif', '"Times New Roman", serif', SANS]
    const tries = t > 1.25 && t < 1.9 ? Math.floor((t - 1.25) / 0.16) % 4 : 0
    const typedTwo = [...two].slice(0, Math.round(two.length * clamp((t - 0.75) / 0.4))).join('')
    say(p, typedTwo, 0, -28, 64, tries === 2 ? '#14001c' : tries === 3 ? '#ff2a5a' : '#ffffff', 400, fonts[tries])
    const script = overshoot(phase(t, 1.1, 0.4))
    if (script > 0) {
      g.save()
      g.translate(120, 74)
      g.scale(script, script)
      say(p, three, 0, 0, 82, '#ffffff', 400, '"Segoe Script", "Segoe Print", cursive')
      g.restore()
    }
  }
  g.restore()
  box(g, -400, 196, 800, 22, 6, '#2a2a30')
  box(g, -64, 196, 128, 8, 4, '#55555c')
  g.restore()
})

// ---------- 6. Palabras apiladas ----------
DRAW['mu-stack'] = stage((p) => {
  const { g, t, b } = p
  ground(p, DARK)
  const words = rows(b.second)
  if (!words.length) return
  const each = 0.46
  const n = Math.floor(t / each)
  const k = expoInOut(clamp((t - n * each) / (each * 0.55)))
  const pos = n - 1 + k
  const born = phase(t, 0, 0.5)
  const size = mixed(86, 138, expoOut(born))
  for (let i = Math.floor(pos) - 1; i <= Math.floor(pos) + 2; i++) {
    const place = i - pos
    if (Math.abs(place) > 1.4) continue
    const word = words[((i % words.length) + words.length) % words.length]
    g.globalAlpha = mixed(0.14, 1, clamp(1 - Math.abs(place)))
    say(p, word, 0, place * size * 0.62, size * mixed(0.78, 1, clamp(1 - Math.abs(place))), '#ffffff', 400)
  }
  g.globalAlpha = 1
})

DRAW['mu-sign'] = stage((p) => {
  const { g, t, b } = p
  ground(p, DARK)
  g.globalAlpha = expoOut(phase(t, 0, 0.3))
  const own = ownLogo(g, b.title.graphic, 0, b.title.text.trim() ? -64 : 0, 108, 3)
  say(p, b.title.text, 0, own ? 40 : 0, 54, '#ffffff', 400)
  g.globalAlpha = 1
  haze(p, 0, 0, 1, 1, '#000000', 0)
})
