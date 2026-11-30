/**
 * «Dale vida a tus ideas» (piezas «pn-» de model/kit-promo.ts): el guion sobre blanco. Lo que se
 * enseña son piezas de cristal y notificaciones del catálogo sobre fotos serenas, marcas de los
 * proyectos listos y fotos de la aplicación; no hay adornos propios.
 */
import { architect, buildYourApp, ideaToApp, noMorePrompting, oneDesk, smartInbox, speechEngine, voiceAgents, type MotionPlan } from '../model/motionplans'
import { box, circle, flat, line, measure, soft, write, type Space } from './agents'
import { wide } from './architect'
import { clamp, DRAW } from './elements'
import { animatedLogo } from './logomotion'
import { dragScene } from './promo'
import { mock, warm } from './promoassets'
import { appWindow, BLUE, cover, INK, letters, live, MUTED, paper, piece, pieceTitle, windowScale } from './promokit'
import { expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

type C = OffscreenCanvasRenderingContext2D

const SANS = '"DM Sans Variable", "DM Sans", system-ui'
const VEIL = '#f7f6f3'

// ---------- Escenas de los proyectos, como elementos ----------
const PLANS = {
  idea: () => ideaToApp(),
  app: () => buildYourApp(),
  inbox: () => smartInbox(),
  arch: () => architect(),
  web: () => noMorePrompting(),
  desk: () => oneDesk(),
  voice: () => voiceAgents(),
  motor: () => speechEngine(),
}
/** [proyecto, desde, hasta]: el tramo de una de sus escenas claras. */
type Shot = [plan: keyof typeof PLANS, from: number, to: number]

const SIGNIN: Shot = ['idea', 16.5, 18.2]
const PROMPT: Shot = ['idea', 7.3, 9.9]
const SITE: Shot = ['idea', 21, 26.4]
const ASK: Shot = ['idea', 14.4, 15.95]
const DEVICE: Shot = ['app', 15.9, 18.15]
const PHONE: Shot = ['app', 26.4, 29.4]
const IMAGES: Shot = ['app', 19.4, 22.6]
const GENERATE: Shot = ['app', 23.2, 24.95]
const HOME: Shot = ['app', 7, 9.6]
const INBOX: Shot = ['inbox', 18.6, 21.7]
const RANK: Shot = ['inbox', 22.4, 24.4]
const MOBILE: Shot = ['inbox', 25.8, 28.4]
const FOUND: Shot = ['inbox', 29.6, 31.9]
const GALLERY: Shot = ['arch', 20.2, 22.6]
const CHIP: Shot = ['arch', 8.4, 10.5]
const ATTACH: Shot = ['arch', 38.5, 44.5]
const SKY: Shot = ['web', 4.55, 5.4]
const WEB: Shot = ['web', 7.1, 8]
const ORBIT: Shot = ['desk', 6.9, 7.45]
const FLOW: Shot = ['desk', 11.6, 14]
const GLASS: Shot = ['voice', 29.1, 30.85]

// ---------- Cristal y notificaciones ----------
/** Una pieza dentro de un cuadro: [tipo, x, y, tamaño, a los cuántos segundos, cambios]. */
type Layer = [kind: string, x: number, y: number, size: number, at: number, change?: Parameters<typeof pieceTitle>[1]]
interface Glass {
  name: string
  photo: string
  layers: Layer[]
  /** Segundos de ventaja: así no entra en cuadro todavía vacía. */
  head?: number
}
type Item = Shot | Glass

const NOTES = 'mensajes|Ana|¿Nos vemos hoy a las 5?\ncorreo|Cliente|Me encantó el video\ncalendario|Reunión|Hoy a las 4:00\ntienda|Tu Tienda|Nuevo pedido recibido'
const MORE_NOTES = `${NOTES}\nfotos|Fotos|Tu video está listo\nentrega|Entregas|Tu pedido está cerca`

const glass = (name: string, photo: string, ...layers: Layer[]): Glass => ({ name, photo, layers })

const STACK = glass('avisos', 'lago-montana', ['nt-stack', 0.5, 0.5, 1.15, 0, { second: NOTES, app: 'mensajes' }])
const CENTER = glass('centro', 'playa-tropical', ['nt-center', 0.5, 0.5, 0.92, 0, { second: NOTES, app: 'mensajes' }])
const LOCK = glass('bloqueo', 'sendero-bosque', ['nt-lock', 0.5, 0.52, 1.1, 0, { second: NOTES, app: 'mensajes' }])
const RAIN = glass('lluvia', 'sala-moderna', ['nt-rain', 0.5, 0.5, 1.15, 0, { second: MORE_NOTES, app: 'mensajes' }])
const SNAP = glass('encajan', 'carretera-otono', ['nt-magnet', 0.5, 0.5, 1.05, 0, { second: MORE_NOTES, app: 'mensajes' }])
const PLAYER = glass('musica', 'playa-tropical', ['lg-player', 0.5, 0.5, 1.25, 0])
const SEARCH = glass('buscador', 'lago-montana', ['lg-search', 0.5, 0.46, 1.4, 0])
const WEATHER = glass('tiempo', 'sendero-bosque', ['lg-clock', 0.3, 0.5, 1.05, 0], ['lg-weather', 0.72, 0.5, 1.05, 0.2])
const PROFILE = glass('perfil', 'calle-cafeterias', ['lg-profile', 0.5, 0.5, 1.25, 0])
const CONTROL = glass('control', 'carretera-otono', ['lg-control', 0.5, 0.5, 1.2, 0])
const DOCK = glass('dock', 'lago-montana', ['lg-notify', 0.5, 0.24, 1.35, 0.2], ['lg-dock', 0.5, 0.76, 1.3, 0])
const CHAT = glass('chat', 'sala-moderna', ['lg-chat', 0.5, 0.5, 1.35, 0])
const LOGIN = glass('entrar', 'playa-tropical', ['lg-login', 0.5, 0.5, 1.2, 0])
const STAT = glass('cifra', 'sendero-bosque', ['lg-stat', 0.32, 0.5, 1.15, 0], ['lg-ring', 0.72, 0.5, 1.05, 0.2])
const ORB = glass('idea', 'lago-montana', ['lg-orb', 0.5, 0.52, 1.5, 0])
const CALL = glass('llamada', 'calle-cafeterias', ['nt-call', 0.5, 0.2, 1.35, 0, { app: 'telefono' }], ['nt-reminder', 0.5, 0.68, 1.1, 0.35])
const VOICE = glass('voz', 'playa-tropical', ['nt-voice', 0.5, 0.34, 1.3, 0, { app: 'mensajes' }], ['nt-typing', 0.5, 0.68, 1.2, 0.3, { app: 'mensajes' }])
const PHOTO = glass('foto', 'carretera-otono', ['nt-photo', 0.5, 0.5, 1.1, 0, { app: 'fotos' }])
const CALENDAR = glass('calendario', 'sala-moderna', ['lg-calendar', 0.5, 0.5, 1.1, 0])
const TICKET = glass('boleto', 'lago-montana', ['lg-ticket', 0.5, 0.5, 1.3, 0])

for (const [shown, head] of [[STACK, 1.6], [CENTER, 2.4], [LOCK, 2], [RAIN, 1.4], [PLAYER, 0.8], [SEARCH, 1.4], [CALL, 0.8], [VOICE, 0.8], [PHOTO, 0.6], [CHAT, 1.2], [DOCK, 0.8], [CONTROL, 0.6], [WEATHER, 0.6], [PROFILE, 0.6], [LOGIN, 0.8], [STAT, 0.8], [CALENDAR, 0.8], [TICKET, 0.6]] as const)
  shown.head = head

const GLASS_ALL: Glass[] = [STACK, PLAYER, CENTER, SEARCH, LOCK, WEATHER, RAIN, CONTROL, DOCK, PROFILE, SNAP, CHAT, CALL, STAT, PHOTO, LOGIN, VOICE, CALENDAR, ORB, TICKET]

function composed(c: C, w: number, h: number, { photo, layers, head = 0 }: Glass, time: number): void {
  cover(c, mock(photo), w, h, 1.04 + Math.max(0, time) * 0.012)
  const local = time + head
  for (const [kind, x, y, size, at, change] of layers) {
    if (local < at) continue
    piece(c, pieceTitle(kind, { ...change, x, y, size }), w, h, local - at)
  }
}

const made = new Map<keyof typeof PLANS, MotionPlan>()

/** Una composición de cristal, o un cuadro de un proyecto listo, a los `local` segundos. */
function element(c: C, w: number, h: number, shown: Item, local: number): void {
  if (!Array.isArray(shown)) return composed(c, w, h, shown, local)
  const [key, from, to] = shown
  let plan = made.get(key)
  if (!plan) made.set(key, (plan = PLANS[key]()))
  const at = Math.min(to - 0.03, from + Math.max(0, local))
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, h)
  for (const item of [...plan.items].sort((a, z) => a.lane - z.lane)) {
    if (at < item.at || at >= item.at + item.to || !item.title) continue
    piece(c, item.title, w, h, at - item.at)
  }
}

interface Look {
  radius?: number
  /** Cuánto acerca la cámara lo que la contiene (para pintarlo nítido). */
  scale?: number
  /** Veces por segundo que se repinta; sin ello, siempre. */
  rate?: number
  /** Cuánto se acerca al centro de la escena. */
  zoom?: number
}

/** Una escena de un proyecto en una tarjeta blanca con sombra suave. */
function card(p: Space, id: string, shot: Item, x: number, y: number, w: number, h: number, local: number, look: Look = {}): void {
  const { g } = p
  const { radius = 24, scale = 1, rate, zoom = 1 } = look
  soft(p, 46, 'rgba(24,28,60,0.17)', 18)
  box(g, x, y, w, h, radius, '#ffffff')
  flat(g)
  const step = rate ? Math.floor(local * rate) : 0
  const paint = (c: C, cw: number, ch: number) => {
    c.translate(cw / 2, ch / 2)
    c.scale(zoom, zoom)
    c.translate(-cw / 2, -ch / 2)
    element(c, cw, ch, shot, rate ? step / rate : local)
  }
  live(p, id, [x, y, w, h], scale, paint, radius, rate ? `${Array.isArray(shot) ? shot.join(':') : shot.name}:${step}` : undefined)
  box(g, x, y, w, h, radius, undefined, 'rgba(16,18,40,0.08)', 1.5)
}

/** Una pieza del catálogo suelta sobre el blanco. */
function part(p: Space, id: string, kind: string, x: number, y: number, side: number, t: number, change: Parameters<typeof pieceTitle>[1] = {}): void {
  live(p, id, [x - side / 2, y - side / 2, side, side], 1, (c, w, h) => piece(c, pieceTitle(kind, { colors: [BLUE, '#ffffff', INK], ...change }), w, h, t), 0)
}

function ink(g: Space['g'], value: string, x: number, y: number, size: number, weight: number, color = INK, align: CanvasTextAlign = 'center', max?: number, face = SANS): void {
  g.font = `${weight} ${size}px ${face}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(value, x, y, max)
}

/** El velo claro sobre el que se lee la frase final de una escena. */
function veil(p: Space, alpha: number): void {
  p.g.globalAlpha = alpha
  box(p.g, p.left - 20, p.top - 20, p.W + 40, p.H + 40, 0, VEIL)
  p.g.globalAlpha = 1
}

/** Un carrusel de escenas: la del centro grande, las vecinas asomando. */
function carousel(p: Space, id: string, shots: Item[], t: number, each: number, y: number, w: number): void {
  const h = (w * 9) / 16
  const n = Math.max(0, Math.floor(t / each))
  const turn = Math.min(0.42, each * 0.6)
  const pos = n + expoInOut(clamp((t - n * each - (each - turn)) / turn))
  // La del centro se pinta la última, por encima.
  const order = [-2, 2, -1, 1, 0]
  for (const offset of order) {
    const i = Math.round(pos) + offset
    const place = i - pos
    if (i < 0 || Math.abs(place) > 1.6) continue
    const near = clamp(1 - Math.abs(place))
    const k = 0.7 + 0.3 * near
    const cx = place * (w * 0.86)
    p.g.globalAlpha = 0.45 + 0.55 * near
    card(p, `${id}${i % shots.length}`, shots[i % shots.length], cx - (w * k) / 2, y - (h * k) / 2, w * k, h * k, Math.max(0, t - i * each + 0.35))
    p.g.globalAlpha = 1
  }
}

// ---------- 1. Todo comienza con una idea ----------
DRAW['pn-idea'] = wide((p) => {
  const { g, t, b } = p
  warm()
  paper(p)
  const words = b.title.text.split(' ')
  const size = 76
  const space = measure(p, ' ', size, 800)
  const widths = words.map((w) => measure(p, w, size, 800))
  const total = widths.reduce((a, v) => a + v, 0) + space * (words.length - 1)
  const k = Math.min(1, 1180 / total)
  const lift = expoInOut(phase(t, 3, 0.6))
  g.save()
  g.translate(0, mixed(0, -296, lift))
  g.scale(k * mixed(1, 0.6, lift), k * mixed(1, 0.6, lift))
  let x = -total / 2
  const centers: number[] = []
  words.forEach((word, i) => {
    centers.push(x + widths[i] / 2)
    letters(p, word, x, 0, size, i === words.length - 1 ? BLUE : INK, 0.45 + i * 0.5, { weight: 800, align: 'left', step: 0.02 })
    x += widths[i] + space
  })
  g.restore()
  // Un punto salta de palabra en palabra…
  if (t < 3) {
    const n = Math.max(0, Math.min(words.length - 1, Math.floor((t - 0.45) / 0.5)))
    const u = clamp((t - 0.45 - n * 0.5) / 0.5)
    const from = t < 0.45 ? 0 : centers[n]
    const to = centers[Math.min(words.length - 1, n + 1)]
    const px = mixed(from, to, expoInOut(clamp((u - 0.5) * 2))) * k
    const py = -96 - Math.abs(Math.sin(Math.PI * clamp((u - 0.5) * 2))) * 90
    circle(g, px, py, 15 * overshoot(phase(t, 0.05, 0.35)), BLUE)
    return
  }
  // …y se abre en una ventana donde la idea empieza a escribirse.
  const open = expoOut(phase(t, 3.05, 0.75))
  const w = mixed(30, 940, open)
  const h = mixed(30, 529, open)
  const y = mixed(-96, 42, expoOut(phase(t, 3, 0.5)))
  if (open < 0.12) circle(g, 0, y, 15, BLUE)
  else card(p, 'idea', ORB, -w / 2, y - h / 2, w, h, t - 3.3, { radius: mixed(15, 26, open) })
})

// ---------- 2. Dale movimiento ----------
DRAW['pn-motion'] = wide((p) => {
  const { t, b } = p
  warm()
  paper(p)
  const enter = expoOut(phase(t, 0, 0.6))
  p.g.save()
  p.g.translate((1 - enter) * 700, 0)
  carousel(p, 'mov', [STACK, PLAYER, LOCK, SEARCH, CENTER, WEATHER], t, 1, -52, 880)
  p.g.restore()
  letters(p, b.title.text, 0, 278, 78, INK, 0.2, { weight: 800, step: 0.025 })
})

// ---------- 3. Dale personalidad ----------
/** Ocho marcas de los proyectos: cuatro a la vista y cuatro detrás. */
const BRANDS: Shot[] = [['inbox', 13.1, 14.45], SKY, ['arch', 5.6, 7.5], ['voice', 11.2, 12.9], ['desk', 17.6, 18.4], ['motor', 48, 53], ['inbox', 42.4, 44.3], ['voice', 57.4, 59.9]]
/** Cuánto acercar cada una para que la marca llene su cuadro. */
const ZOOMS = [2.4, 1.7, 1.32, 1.85, 2.6, 2.2, 2.3, 1.7]

DRAW['pn-brand'] = wide((p) => {
  const { g, t, b } = p
  warm()
  paper(p)
  const [one = '', ...rest] = b.title.text.split(' ')
  letters(p, one, -598, -72, 80, INK, 0.05, { weight: 800, align: 'left' })
  letters(p, rest.join(' '), -598, 20, 80, BLUE, 0.2, { weight: 800, align: 'left' })
  letters(p, rows(b.second)[0] ?? '', -596, 94, 28, MUTED, 0.5, { weight: 500, align: 'left', step: 0.012 })
  const w = 304
  const h = 224
  for (let slot = 0; slot < 4; slot++) {
    const x = -2 + (slot % 2) * (w + 18)
    const y = -242 + Math.floor(slot / 2) * (h + 18)
    const born = overshoot(phase(t, slot * 0.08, 0.45))
    if (born <= 0) continue
    // Cada medio segundo, una se da la vuelta y deja ver otra.
    const turn = phase(t, 1 + slot * 0.5, 0.4)
    const second = turn >= 0.5
    g.save()
    g.translate(x + w / 2, y + h / 2)
    g.scale(born * Math.max(0.02, Math.abs(Math.cos(Math.PI * turn))), born)
    const n = slot + (second ? 4 : 0)
    card(p, `marca${slot}${second ? 'b' : 'a'}`, BRANDS[n], -w / 2, -h / 2, w, h, 0.5 + t * 0.3, { rate: 8, zoom: ZOOMS[n] })
    g.restore()
  }
})

// ---------- 4. Dale vida ----------
DRAW['pn-alive'] = wide((p) => {
  const { g, t, b } = p
  warm()
  paper(p)
  const WAKE = 2
  const wake = expoOut(phase(t, WAKE, 0.55))
  const w = mixed(760, 880, wake)
  const h = (w * 9) / 16
  const x = -w / 2
  const y = -h / 2 - 40
  // Quieta y sin color; la línea azul la despierta al pasar.
  card(p, 'vida', SNAP, x, y, w, h, t < WAKE ? 0.35 : t - WAKE)
  const sweep = expoInOut(phase(t, WAKE, 0.55))
  if (sweep < 1) {
    const edge = x + sweep * w
    g.save()
    g.beginPath()
    g.rect(edge, y, x + w - edge, h)
    g.clip()
    g.globalCompositeOperation = 'saturation'
    box(g, x, y, w, h, 24, '#808080')
    g.globalCompositeOperation = 'source-over'
    box(g, x, y, w, h, 24, 'rgba(244,243,240,0.45)')
    g.restore()
    if (sweep > 0) line(g, [[edge, y - 24], [edge, y + h + 24]], BLUE, 4)
  }
  const side = expoOut(phase(t, WAKE + 0.8, 0.7))
  if (side > 0) {
    card(p, 'lado1', PLAYER, -632 - (1 - side) * 340, 74, 330, 186, t - WAKE - 0.8, { radius: 18 })
    card(p, 'lado2', CALL, 302 + (1 - side) * 340, -312, 330, 186, t - WAKE - 0.8, { radius: 18 })
  }
  letters(p, b.title.text, 0, 296, 68, INK, 0.2, { weight: 800 })
})

// ---------- 5. Presentamos Prime Cut Pro ----------
/** El logo y, a su derecha, el nombre: [centro del logo, borde izquierdo del texto]. */
function lockup(p: Space, name: string, side: number, size: number): [number, number] {
  const gap = side * 0.28
  const total = side + gap + measure(p, name, size, 800)
  return [-total / 2 + side / 2, -total / 2 + side + gap]
}

DRAW['pn-reveal'] = wide((p) => {
  const { g, t, b } = p
  warm()
  paper(p)
  const leave = expoInOut(phase(t, 4.3, 0.55))
  if (leave < 1) {
    g.save()
    g.translate(0, -leave * 120)
    g.globalAlpha = 1 - leave
    const [mark, left] = lockup(p, b.title.text, 118, 74)
    // El logo se dibuja en el centro y se aparta para dejar sitio al nombre.
    animatedLogo(p, mixed(0, mark, expoInOut(phase(t, 1.9, 0.6))), -6, 118, t - 0.35)
    letters(p, b.title.text, left, -4, 74, INK, 2.2, { weight: 800, step: 0.035, align: 'left' })
    letters(p, rows(b.second)[0] ?? '', 0, -160, 32, MUTED, 0.15, { weight: 500, out: 3.9 })
    g.restore()
  }
  // La interfaz sube y ocupa su sitio.
  const rise = expoOut(phase(t, 4.5, 0.9))
  if (rise > 0) appWindow(p, 'medios', { z: mixed(1.22, 1, rise), x: 720, y: 405 }, undefined, (1 - rise) * 640, clamp(rise * 1.5))
})

// ---------- 8. Diseña experiencias visuales ----------
const ROWS: Item[][] = [
  [SEARCH, STACK, WEATHER, CHAT, CONTROL, CALL],
  [PLAYER, LOCK, DOCK, CENTER, PROFILE, RAIN],
  [LOGIN, SNAP, STAT, PHOTO, CALENDAR, VOICE],
]

DRAW['pn-experiences'] = wide((p) => {
  const { g, t, b } = p
  warm()
  paper(p)
  letters(p, b.title.text, 0, 0, 68, INK, 0.1, { weight: 800, out: 1.05, step: 0.016 })
  const enter = expoOut(phase(t, 1.15, 0.8))
  if (enter <= 0) return
  const dive = expoInOut(phase(t, 6, 1))
  const w = 408
  const h = 229.5
  const z = mixed(1, 2.6, dive)
  g.save()
  g.scale(z, z)
  for (let row = -1; row <= 1; row++) {
    // La fila del centro se para con una tarjeta en medio.
    const glide = row === 0 ? mixed(330 - (t - 1.15) * 68, 0, dive) : (t - 1.15) * 74
    for (let col = -4; col <= 3; col++) {
      const x = col * (w + 22) + glide - w / 2
      const y = row * (h + 22) - h / 2 + (1 - enter) * (760 + row * 140)
      if ((x + w) * z < -720 || x * z > 720 || (y + h) * z < -440 || y * z > 440) continue
      const hero = row === 0 && col === 0
      const list = ROWS[row + 1]
      const shot = list[(((col + 4) % list.length) + list.length) % list.length]
      card(p, `exp${row}_${col}`, shot, x, y, w, h, 0.4 + (((t - 1.15) * 0.5 + (col + 4) * 0.17) % 1.6), { radius: 16, scale: z, ...(hero && dive > 0 ? {} : { rate: 8 }) })
    }
  }
  g.restore()
})

// ---------- 9 y 10. De lo ordinario a lo extraordinario ----------
/** Los mismos avisos, como una lista sin gracia. */
DRAW['pn-before'] = wide((p) => {
  const { g, b } = p
  warm()
  paper(p)
  box(g, -400, -236, 800, 500, 4, '#ffffff', '#d9d8d4', 1.5)
  rows(b.second).slice(0, 6).forEach((row, i) => {
    const [, who = '', message = ''] = row.split('|')
    const y = -196 + i * 80
    box(g, -372, y, 44, 44, 3, '#d5d5d2')
    ink(g, who, -310, y + 12, 22, 700, '#55555a', 'left', 620, 'Arial')
    ink(g, message, -310, y + 36, 19, 400, '#85858a', 'left', 620, 'Arial')
    line(g, [[-372, y + 62], [372, y + 62]], '#e4e3df', 1.5)
  })
  letters(p, b.title.text, 0, -310, 52, MUTED, 0.3, { weight: 600, step: 0.02 })
})

DRAW['pn-after'] = wide((p) => {
  const { t, b } = p
  warm()
  paper(p)
  const list = rows(b.second).join('\n')
  const swap = expoInOut(phase(t, 4, 0.55))
  // La lista se vuelve cristal: los avisos vuelan, encajan y luego llueven.
  if (swap < 1) {
    const open = expoOut(phase(t, 0, 0.7))
    const w = mixed(800, 1120, open)
    const h = mixed(500, 630, open)
    const big = t < 2.2 ? glass('despues-a', 'lago-montana', ['nt-magnet', 0.5, 0.5, 1.1, 0, { second: list, app: 'mensajes' }])
      : glass('despues-b', 'lago-montana', ['nt-rain', 0.5, 0.5, 1.2, -1.2, { second: list, app: 'mensajes' }])
    p.g.save()
    p.g.translate(-swap * 1500, 0)
    card(p, big.name, big, -w / 2, -h / 2, w, h, t < 2.2 ? t : t - 2.2 + 1.2, { radius: 30 })
    p.g.restore()
  }
  // Y después, todo lo demás de cristal.
  if (swap > 0) {
    ;[PLAYER, SEARCH, CALL, LOCK, WEATHER, CONTROL].forEach((shown, i) => {
      const k = expoOut(phase(t, 4.15 + i * 0.12, 0.65))
      if (k <= 0) return
      const x = -624 + (i % 3) * 424
      const y = -250 + Math.floor(i / 3) * 256 + (1 - k) * 700
      card(p, `rejilla${i}`, shown, x, y, 400, 240, t - 4.2 - i * 0.12, { radius: 22 })
    })
  }
  const close = expoOut(phase(t, 6.4, 0.4))
  if (close > 0) {
    veil(p, close * 0.93)
    letters(p, b.title.text, 0, 0, 90, INK, 6.45, { weight: 800, step: 0.02 })
  }
})

/** Arrastrar un aviso de cristal desde su panel. */
DRAW['pn-drag'] = wide((p) => {
  const k = 1 + 0.07 * (1 - expoOut(clamp(p.t / 0.4)))
  p.g.save()
  p.g.scale(k, k)
  dragScene(p, { panel: 'p-cristal', tile: [394, 188], title: () => pieceTitle('lg-notify', { size: 1.25, y: 0.3 }), behind: 'lago-montana' })
  p.g.restore()
})

// ---------- 11. Menos complejidad ----------
/** Sitio de cada paso en la foto de la interfaz: [x, y de lo señalado, hacia dónde va el letrero]. */
const STEPS: [number, number, number, number][] = [[118, 196, 90, 100], [600, 600, 0, -110], [1377, 29, -110, 90]]

DRAW['pn-simple'] = wide((p) => {
  const { g, t, b } = p
  paper(p)
  letters(p, b.title.text, 0, 0, 68, INK, 0.02, { weight: 800, out: 0.6, step: 0.012 })
  const rise = expoOut(phase(t, 0.85, 0.5))
  if (rise <= 0) return
  const steps = rows(b.second)
  const cam = { z: 1, x: 720, y: 405 }
  const unit = 1 / windowScale(cam)
  appWindow(p, 'medios', cam, () => {
    STEPS.forEach(([x, y, dx, dy], i) => {
      const k = overshoot(phase(t, 1.5 + i * 0.5, 0.35))
      if (k <= 0 || !steps[i]) return
      const px = x + dx * unit
      const py = y + dy * unit
      circle(g, x, y, (12 + 6 * Math.max(0, Math.sin(t * 8))) * unit, undefined, BLUE, 4 * unit)
      line(g, [[x, y], [px, py]], BLUE, 3 * unit)
      g.save()
      g.translate(px, py)
      g.scale(unit * k, unit * k)
      const w = measure(p, steps[i], 28, 700) + 92
      soft(p, 26, 'rgba(0,0,0,0.4)', 8)
      box(g, -w / 2, -28, w, 56, 28, '#ffffff')
      flat(g)
      circle(g, -w / 2 + 29, 0, 20, BLUE)
      write(p, String(i + 1), -w / 2 + 29, 1, 22, '#ffffff', 700)
      write(p, steps[i], 22, 1, 28, INK, 700)
      g.restore()
    })
  }, (1 - rise) * 560, clamp(rise * 1.5))
})

// ---------- Las cifras ----------
const ALL: Item[] = GLASS_ALL
const WALL = 6
const NUMBERS = 8

/** Un muro de escenas que se aleja desde la del centro. */
function wall(p: Space, id: string, t: number, from: number, cols: number): void {
  const { g } = p
  const out = expoInOut(phase(t, from, 1.4))
  const w = 1320 / cols
  const h = ((w - 12) * 9) / 16
  const z = mixed(cols * 0.8, 1, out)
  const count = Math.ceil(760 / (h + 12)) | 1
  g.save()
  g.scale(z, z)
  for (let row = 0; row < count; row++)
    for (let col = 0; col < cols; col++) {
      const x = -660 + col * w + 6
      const y = -(count * (h + 12)) / 2 + row * (h + 12) + 6
      if ((x + w) * z < -700 || x * z > 700 || (y + h) * z < -420 || y * z > 420) continue
      const n = row * cols + col
      card(p, `${id}${n}`, ALL[(n * 5 + 3) % ALL.length], x, y, w - 12, h, 0.5 + ((t + n * 0.19) % 1.4), { radius: 10, scale: z, rate: 8 })
    }
  g.restore()
}

/** En qué segundo cambia: primero cada medio segundo; luego, cada cuarto. */
const BEATS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.25, 4.5, 4.75, 5, 5.25, 5.5, 5.75]

DRAW['pn-count'] = wide((p) => {
  const { t, b } = p
  warm()
  paper(p)
  if (t < WALL) {
    let i = 0
    while (i < BEATS.length - 1 && t >= BEATS[i + 1]) i++
    const age = t - BEATS[i]
    const k = 0.94 + 0.06 * expoOut(clamp(age / 0.22))
    card(p, 'cifra', ALL[(i * 3) % ALL.length], -520 * k, -292.5 * k, 1040 * k, 585 * k, 0.5 + age)
  } else wall(p, 'muro', t, WALL, 5)
  if (t < NUMBERS) return
  const numbers = rows(b.second).map((r) => r.split('|').map((s) => s.trim()))
  const closing = NUMBERS + numbers.length * 0.5
  veil(p, mixed(0.93, 0.86, phase(t, closing, 0.4)) * expoOut(phase(t, NUMBERS, 0.25)))
  const index = Math.floor((t - NUMBERS) / 0.5)
  if (index < numbers.length) {
    const [value = '', label = ''] = numbers[index]
    const at = NUMBERS + index * 0.5
    letters(p, value, 0, -34, 180, INK, at - 0.12, { weight: 800, step: 0.01 })
    letters(p, label, 0, 98, 46, MUTED, at - 0.06, { weight: 500, step: 0.006 })
  } else letters(p, b.title.text, 0, 0, 76, INK, closing, { weight: 800, step: 0.02 })
})

// ---------- Las ráfagas ----------
const QUICK = [0, 0.25, 0.5, 0.75, 1, 1.125, 1.25, 1.375, 1.5, 1.625, 1.75, 1.875]
const HITS = [0, 0.16, 0.52, 1.02, 1.52, 1.62]

DRAW['pn-flash'] = wide((p) => {
  const { t, b } = p
  warm()
  paper(p)
  const [mode = 'piezas', ...words] = rows(b.second)
  const marks = mode === 'palabras' ? HITS : QUICK
  let i = 0
  while (i < marks.length - 1 && t >= marks[i + 1]) i++
  const age = Math.max(0, t - marks[i])
  const k = 1 + 0.08 * (1 - expoOut(clamp(age / 0.18)))
  if (mode === 'palabras') {
    p.g.save()
    p.g.scale(k, k)
    ink(p.g, words[i % Math.max(1, words.length)] ?? '', 0, 0, 220, 800, i % 2 ? BLUE : INK)
    p.g.restore()
    return
  }
  card(p, 'rafaga', ALL[(i * 7 + 1) % ALL.length], -560 * k, -315 * k, 1120 * k, 630 * k, 0.6 + age)
})

// ---------- 12. Más creatividad ----------
const BEST: Item[] = [STACK, PLAYER, LOCK, CONTROL, RAIN, SEARCH, CENTER, DOCK, PROFILE, WEATHER]

DRAW['pn-more'] = wide((p) => {
  const { t, b } = p
  warm()
  paper(p)
  if (t < 5) carousel(p, 'mas', BEST, t, 0.5, 0, 960)
  else wall(p, 'masmuro', t, 5, 4)
  const title = phase(t, 7.5, 0.4)
  if (title <= 0) return
  veil(p, title * 0.92)
  letters(p, b.title.text, 0, 0, 108, INK, 7.6, { weight: 800, step: 0.03 })
})

// ---------- 13. Cierre ----------
DRAW['pn-end'] = wide((p) => {
  const { g, t, b } = p
  paper(p)
  const [slogan = '', platforms = ''] = rows(b.second)
  const side = 128
  const size = 76
  const [mark, left] = lockup(p, b.title.text, side, size)
  animatedLogo(p, mixed(0, mark, expoInOut(phase(t, 1.1, 0.6))), -28, side, t)
  letters(p, b.title.text, left, -50, size, INK, 1.35, { weight: 800, step: 0.035, align: 'left' })
  // El lema, una palabra tras otra, bajo el nombre.
  let before = ''
  slogan.split(' ').forEach((word, i) => {
    const x = left + 3 + (before ? measure(p, `${before} `, 32, 500) : 0)
    before = before ? `${before} ${word}` : word
    letters(p, word, x, 14, 32, MUTED, 2.1 + i * 0.22, { weight: 500, step: 0.018, align: 'left' })
  })
  const k = expoOut(phase(t, 3.3, 0.5))
  if (k <= 0 || !platforms) return
  g.save()
  g.globalAlpha = k
  g.translate(0, 124 + (1 - k) * 16)
  const w = measure(p, platforms, 22, 600) + 56
  box(g, -w / 2, -25, w, 50, 25, INK)
  write(p, platforms, 0, 1, 22, '#ffffff', 600)
  g.restore()
})

/** El logo animado solo, sin fondo: con nombre, a su derecha. */
DRAW['pn-logo'] = wide((p) => {
  const { t, b } = p
  const name = b.title.text.trim()
  if (!name) return animatedLogo(p, 0, 0, 220, t)
  const [mark, left] = lockup(p, name, 140, 84)
  animatedLogo(p, mixed(0, mark, expoInOut(phase(t, 1.5, 0.6))), 0, 140, t)
  letters(p, name, left, 2, 84, b.title.graphic?.colors?.[2] ?? INK, 1.8, { weight: 800, step: 0.035, align: 'left' })
})
