/**
 * Formas vivas: cambian de tamaño, de forma y de sitio. Un punto se hace botón, el botón
 * carga, la tarjeta crece hasta llenar la pantalla.
 */
import { back, clamp, DRAW, hash, over, rgba, smooth, TAU, type Brush } from './elements'
import { photo } from './kit'
import { blob, expoInOut, expoOut, fitted, glyph, ground, lift, mixed, overshoot, phase, pill, pointer, room, rows, springy, travel, wide, write } from './stage'

const lines = (b: Brush, usual: string[]) => {
  const list = rows(b.title.text)
  return list.length ? list : usual
}

/** El estado de una secuencia y cuánto lleva pasando al siguiente. */
function chain<T>(b: Brush, states: T[], every: number, move = 0.55): { from: T; to: T; k: number; index: number; age: number } {
  const span = Math.max(0.5, b.title.graphic?.interval ?? every)
  const at = Math.floor(b.t / span)
  const index = at % states.length
  const age = b.t - at * span
  return { from: states[(index + states.length - 1) % states.length], to: states[index], k: at === 0 ? 1 : expoInOut(phase(age, 0, move)), index, age }
}

DRAW['mf-pill'] = (b) => {
  const [first = 'Crear', second = 'Tu anuncio en un minuto'] = lines(b, [])
  const states = [
    { w: 120, h: 120, r: 60 },
    { w: wide(b, first, 56) + 130, h: 124, r: 62 },
    { w: Math.max(620, wide(b, second, 50) + 120), h: 140, r: 44 },
    { w: 640, h: 460, r: 54 },
  ]
  const { from, to, k, index, age } = chain(b, states, 1.5)
  const pop = back(phase(b.t, 0, 0.45))
  const w = mixed(from.w, to.w, k)
  const h = mixed(from.h, to.h, k)
  b.g.scale(pop, pop)
  lift(b, 54, rgba(b.accent, 0.55))
  pill(b, 0, 0, w, h, index === 3 ? b.panel : b.accent, mixed(from.r, to.r, k))
  ground(b)
  b.g.globalAlpha *= smooth(phase(age, 0.25, 0.3))
  if (index === 1) write(b, first, 0, 3, 56, over(b.accent))
  else if (index === 2) write(b, second, 0, 3, fitted(b, second, 50, w - 80), over(b.accent))
  else if (index === 3) {
    photo(b, 0, 0, -50, w - 50, h - 190, 34)
    write(b, second, 0, h / 2 - 66, fitted(b, second, 42, w - 70), b.ink)
  }
}

DRAW['mf-search'] = (b) => {
  const query = lines(b, ['ideas para un anuncio'])[0]
  const t = b.t % 5
  const grow = expoInOut(phase(t, 0.6, 0.6)) * (1 - expoInOut(phase(t, 4.4, 0.5)))
  const w = mixed(140, Math.max(760, wide(b, query, 48) + 240), grow)
  lift(b, 50)
  pill(b, 0, 0, w, 140, b.panel)
  ground(b)
  const x = -w / 2 + 70
  glyph(b, 'search', x, 0, 62 * back(phase(t, 0, 0.4)), b.ink, 2.4)
  const typed = query.slice(0, Math.floor(phase(t, 1.3, 1.8) * query.length))
  if (grow > 0.6) {
    write(b, typed || '', x + 60, 3, 48, b.ink, 600, 'left')
    if (Math.floor(b.t * 2.5) % 2 === 0) pill(b, x + 64 + wide(b, typed, 48, 600), 0, 5, 58, b.accent, 2)
  }
  const sent = phase(t, 3.3, 0.4)
  if (sent > 0) {
    pill(b, w / 2 - 70, 0, 104 * overshoot(sent), 104 * overshoot(sent), b.accent)
    glyph(b, 'arrow-right', w / 2 - 70, 0, 52 * sent, over(b.accent), 2.6)
  }
}

DRAW['mf-loader'] = (b) => {
  const [action = 'Generar', done = '¡Listo!'] = lines(b, [])
  const t = b.t % 4.4
  const shrink = expoInOut(phase(t, 0.8, 0.45))
  const finish = phase(t, 2.7, 0.45)
  const w = finish > 0 ? mixed(140, wide(b, done, 58) + 220, expoInOut(finish)) : mixed(wide(b, action, 58) + 170, 140, shrink)
  const squeeze = 1 - 0.08 * clamp(1 - Math.abs(t - 0.75) / 0.1)
  b.g.scale(squeeze, squeeze)
  lift(b, 50, rgba(b.accent, 0.6))
  pill(b, 0, 0, w, 140, b.accent)
  ground(b)
  if (shrink < 0.5) write(b, action, 0, 3, 58, over(b.accent))
  else if (finish <= 0) {
    b.g.beginPath()
    b.g.arc(0, 0, 40, t * 7, t * 7 + 3.6 * (0.6 + 0.4 * Math.sin(t * 5)))
    b.g.strokeStyle = over(b.accent)
    b.g.lineWidth = 12
    b.g.lineCap = 'round'
    b.g.stroke()
  } else {
    glyph(b, 'check', -w / 2 + 70, 0, 66 * back(finish), over(b.accent), 3.2)
    b.g.globalAlpha *= phase(t, 2.95, 0.25)
    write(b, done, 40, 3, 58, over(b.accent))
  }
  b.g.globalAlpha = 1
  const [x, y] = travel([360, 320], [40, 30], t / 0.7)
  if (t < 1.4) pointer(b, 'mano', x, y, 1.5, clamp(1 - Math.abs(t - 0.75) / 0.09))
}

/** Los puntos de un trazo en forma de lazo, como una firma. */
const SQUIGGLE = (p: number): [number, number] => {
  const a = p * Math.PI * 2.4
  return [-170 + 340 * p + 55 * Math.sin(a * 1.4), 95 * Math.sin(a) * (1 - p * 0.25) - 15]
}

DRAW['mf-logo'] = (b) => {
  const name = lines(b, ['Tu Marca'])[0]
  const t = b.t % 6
  // Punto · trazo · el trazo se encierra en un círculo · el nombre aparece.
  const dot = back(phase(t, 0, 0.35))
  const draw = expoInOut(phase(t, 0.4, 1.1))
  const wrap = expoInOut(phase(t, 1.6, 0.55))
  const slide = expoInOut(phase(t, 2.15, 0.6))
  const size = fitted(b, name, 150, room(b) - 360)
  const textW = wide(b, name, size)
  const total = 280 + 40 + textW
  const x = -slide * (total / 2 - 140)
  b.g.save()
  b.g.translate(x, 0)
  if (wrap > 0) {
    lift(b, 60, rgba(b.accent, 0.7))
    pill(b, 0, 0, 280 * wrap, 280 * wrap, b.accent)
    ground(b)
  }
  const color = wrap > 0.5 ? over(b.accent) : b.accent
  b.g.save()
  const s = mixed(1, 0.5, wrap)
  b.g.scale(s * dot, s * dot)
  b.g.beginPath()
  for (let i = 0; i <= 80; i++) {
    const [px, py] = SQUIGGLE((i / 80) * draw)
    if (i) b.g.lineTo(px, py)
    else b.g.moveTo(px, py)
  }
  b.g.strokeStyle = color
  b.g.lineCap = 'round'
  b.g.lineJoin = 'round'
  b.g.lineWidth = 62
  b.g.stroke()
  b.g.restore()
  b.g.restore()
  if (slide > 0) {
    b.g.save()
    b.g.beginPath()
    b.g.rect(x + 160, -size, textW + 80, size * 2)
    b.g.clip()
    b.g.filter = `blur(${(1 - slide) * 18 * b.u}px)`
    write(b, name, x + 180 - (1 - slide) * textW * 0.6, 4, size, b.panel, 800, 'left')
    b.g.restore()
  }
}

/** Una forma como 60 puntos alrededor del centro, para pasar de una a otra. */
const OUTLINES: ((a: number) => number)[] = [
  () => 1,
  (a) => 0.9 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
  (a) => 0.62 / Math.cos((((a + Math.PI / 2 + Math.PI * 4) % (TAU / 3)) - TAU / 6)),
  (a) => 0.72 + 0.34 * Math.cos(5 * (a + Math.PI / 2)),
  (a) => {
    // Corazón: más bajo arriba en el centro y en punta abajo.
    const s = Math.sin(a)
    return 0.86 + 0.16 * Math.abs(Math.cos(a)) - (s < 0 ? 0.22 * Math.pow(Math.max(0, -s), 8) : -0.3 * Math.pow(s, 6))
  },
]

DRAW['mf-shapes'] = (b) => {
  const names = rows(b.title.text)
  const { from, to, k, index } = chain(b, [0, 1, 2, 3, 4], 1.2, 0.6)
  const turn = (b.t / Math.max(0.5, b.title.graphic?.interval ?? 1.2)) * 0.5
  b.g.save()
  b.g.rotate(Math.sin(turn) * 0.25)
  b.g.beginPath()
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * TAU
    const r = 210 * mixed(OUTLINES[from](a), OUTLINES[to](a), overshoot(k))
    if (i) b.g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else b.g.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  lift(b, 60, rgba(b.accent, 0.6))
  b.g.fillStyle = b.accent
  b.g.fill()
  ground(b)
  b.g.restore()
  const name = names[index % Math.max(1, names.length)]
  if (name) {
    b.g.globalAlpha *= k
    write(b, name, 0, 320, 70, b.panel)
  }
}

DRAW['mf-blob'] = (b) => {
  const all = lines(b, ['Ideas que se mueven'])
  const { index, age } = chain(b, all, 2)
  const pop = springy(phase(b.t, 0, 1))
  b.g.scale(pop, pop)
  blob(b, 0, 0, 330, rgba(b.accent, 0.35), 3, b.t * 1.4, 0.22)
  blob(b, 20, -10, 270, rgba(b.accent, 0.6), 8, b.t * 1.7, 0.2)
  lift(b, 60, rgba(b.accent, 0.6))
  blob(b, -8, 6, 220, b.accent, 5, b.t * 2, 0.14)
  ground(b)
  const value = all[index]
  const k = expoOut(phase(age, 0, 0.6))
  b.g.globalAlpha *= k
  write(b, value, 0, (1 - k) * 60, fitted(b, value, 70, 380), over(b.accent))
}

DRAW['mf-chart'] = (b) => {
  const values = (b.second || '30,52,44,76,92').split(/[,;]/).map(Number).filter(Number.isFinite).slice(0, 6)
  const top = Math.max(...values, 1)
  const total = values.reduce((a, c) => a + c, 0) || 1
  const t = b.t % 6
  const ring = expoInOut(phase(t, 2.4, 0.9)) * (1 - expoInOut(phase(t, 5.2, 0.6)))
  let angle = -Math.PI / 2
  values.forEach((v, i) => {
    const share = (v / total) * TAU
    const grow = springy(phase(b.t, i * 0.1, 1))
    const color = rgba(b.accent, 1 - i * 0.13)
    // Cada barra se curva hasta ser su trozo de la dona: se dibuja como una línea gruesa que se arquea.
    const x = (i - (values.length - 1) / 2) * 130
    const h = (v / top) * 420 * grow
    b.g.beginPath()
    for (let s = 0; s <= 24; s++) {
      const q = s / 24
      const bx = x
      const by = 210 - h * q
      const a = angle + share * q * 0.96
      const px = mixed(bx, Math.cos(a) * 230, ring)
      const py = mixed(by, Math.sin(a) * 230, ring)
      if (s) b.g.lineTo(px, py)
      else b.g.moveTo(px, py)
    }
    b.g.strokeStyle = color
    b.g.lineWidth = mixed(92, 84, ring)
    b.g.lineCap = 'butt'
    b.g.stroke()
    angle += share
  })
  b.g.globalAlpha *= ring
  write(b, `${Math.round((Math.max(...values) / total) * 100)} %`, 0, -10, 96, b.panel)
  write(b, b.title.text || 'del total', 0, 66, 40, b.panel, 600)
}

DRAW['mf-notify'] = (b) => {
  const [head = 'Tu video está listo', sub = 'Tócalo para verlo'] = lines(b, [])
  const t = b.t % 5
  const open = springy(phase(t, 0.7, 1)) * (1 - expoInOut(phase(t, 4.3, 0.5)))
  const w = mixed(260, 820, open)
  const h = mixed(76, 190, open)
  lift(b, 60)
  pill(b, 0, 0, w, h, '#0b0c0f', mixed(38, 60, open))
  ground(b)
  if (open > 0.6) {
    b.g.globalAlpha *= smooth((open - 0.6) / 0.4)
    photo(b, 0, -w / 2 + 105, 0, 124, 124, 34)
    write(b, head, -w / 2 + 195, -24, 44, '#ffffff', 800, 'left')
    write(b, sub, -w / 2 + 195, 34, 34, 'rgba(255,255,255,0.65)', 600, 'left')
    pill(b, w / 2 - 80, 0, 90, 90, b.accent)
    glyph(b, 'play', w / 2 - 78, 0, 44, over(b.accent), 2.4, over(b.accent))
  } else {
    pill(b, -w / 2 + 40, 0, 24, 24, b.accent)
  }
}

DRAW['mf-fab'] = (b) => {
  const names = lines(b, ['Video', 'Imagen', 'Voz', 'Música'])
  const icons = ['clapperboard', 'image', 'mic', 'eighth-notes', 'type', 'star']
  const t = b.t % 4.6
  const open = springy(phase(t, 0.6, 1)) * (1 - expoInOut(phase(t, 4, 0.45)))
  const list = names.slice(0, 5)
  list.forEach((name, i) => {
    const angle = -Math.PI + (Math.PI * (i + 0.5)) / list.length
    const r = 300 * open
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r + 80
    if (open < 0.05) return
    lift(b, 30)
    pill(b, x, y, 150, 150, b.panel)
    ground(b)
    glyph(b, icons[i], x, y, 64 * clamp(open), b.ink, 2)
    b.g.globalAlpha = clamp((open - 0.7) * 4)
    write(b, name, x, y + 112, 34, b.panel, 700)
    b.g.globalAlpha = 1
  })
  lift(b, 46, rgba(b.accent, 0.7))
  pill(b, 0, 80, 180, 180, b.accent)
  ground(b)
  b.g.save()
  b.g.translate(0, 80)
  b.g.rotate(open * (Math.PI / 4) * 3)
  glyph(b, 'plus', 0, 0, 96, over(b.accent), 3)
  b.g.restore()
}

DRAW['mf-full'] = (b) => {
  const [head = 'Míralo en grande'] = lines(b, [])
  const t = b.t % 5
  const grow = expoInOut(phase(t, 1.2, 0.8)) * (1 - expoInOut(phase(t, 4.2, 0.65)))
  const w = mixed(420, b.frame.w + 40, grow)
  const h = mixed(520, b.frame.h + 40, grow)
  const cx = mixed(0, b.frame.x + b.frame.w / 2, grow)
  const cy = mixed(0, b.frame.y + b.frame.h / 2, grow)
  const pop = back(phase(b.t, 0, 0.45))
  b.g.save()
  b.g.translate(cx, cy)
  b.g.scale(pop, pop)
  lift(b, 60)
  pill(b, 0, 0, w, h, b.panel, mixed(48, 0, grow))
  ground(b)
  photo(b, 0, 0, 0, w - mixed(32, 0, grow), h - mixed(32, 0, grow), mixed(36, 0, grow))
  b.g.restore()
  b.g.globalAlpha *= smooth((grow - 0.8) / 0.2)
  lift(b, 30, 'rgba(0,0,0,0.7)')
  write(b, head, cx, cy + h * 0.32, fitted(b, head, 100, room(b)), '#ffffff')
}

DRAW['mf-like'] = (b) => {
  const goal = b.value || 2400
  const t = b.t % 4.4
  const open = expoInOut(phase(t, 0.9, 0.55)) * (1 - expoInOut(phase(t, 3.9, 0.45)))
  const w = mixed(170, 520, open)
  lift(b, 46)
  pill(b, 0, 0, w, 170, b.panel)
  ground(b)
  const x = mixed(0, -w / 2 + 90, open)
  const beat = 1 + 0.4 * Math.max(0, Math.sin(phase(t, 0.6, 0.45) * Math.PI))
  glyph(b, 'heart', x, 0, 84 * beat, t > 0.7 ? '#ff3d71' : b.ink, 2.2, t > 0.7 ? '#ff3d71' : undefined)
  for (let i = 0; i < 8; i++) {
    const p = phase(t, 0.7, 0.6)
    if (p <= 0 || p >= 1) break
    const a = (i / 8) * TAU
    pill(b, x + Math.cos(a) * 160 * expoOut(p), Math.sin(a) * 160 * expoOut(p), 20 * (1 - p), 20 * (1 - p), i % 2 ? b.accent : '#ff3d71')
  }
  b.g.globalAlpha *= smooth((open - 0.5) * 2)
  write(b, Math.round(goal * expoOut(phase(t, 1.2, 1.4))).toLocaleString('es-ES'), x + 90, 4, 74, b.ink, 800, 'left')
}

DRAW['mf-split'] = (b) => {
  const names = lines(b, ['Escribe', 'Genera', 'Publica']).slice(0, 4)
  const t = b.t % 4.6
  const split = overshoot(phase(t, 0.7, 0.7)) * (1 - expoInOut(phase(t, 4, 0.5)))
  const gap = Math.min(380, room(b) / names.length)
  names.forEach((name, i) => {
    const x = (i - (names.length - 1) / 2) * gap * split
    const r = mixed(300, 220, clamp(split))
    if (i && split > 0.02 && split < 0.7) {
      // Mientras se separan quedan unidos por un puente que adelgaza.
      const prev = (i - 1 - (names.length - 1) / 2) * gap * split
      pill(b, (x + prev) / 2, 0, Math.abs(x - prev), r * (0.7 - split), b.accent, 0)
    }
    lift(b, 40, rgba(b.accent, 0.5))
    pill(b, x, 0, r * back(phase(b.t, 0, 0.5)), r * back(phase(b.t, 0, 0.5)), b.accent)
    ground(b)
    b.g.save()
    b.g.globalAlpha *= smooth((split - 0.6) / 0.4)
    write(b, name, x, 3, fitted(b, name, 48, r - 40), over(b.accent))
    b.g.restore()
  })
}

DRAW['mf-grid'] = (b) => {
  const layouts: [number, number][][] = [
    [[-320, 0], [-160, 0], [0, 0], [160, 0], [320, 0], [-320, 0], [0, 0], [320, 0], [-160, 0]],
    [[-190, -190], [0, -190], [190, -190], [-190, 0], [0, 0], [190, 0], [-190, 190], [0, 190], [190, 190]],
    Array.from({ length: 9 }, (_, i): [number, number] => [Math.cos((i / 9) * TAU) * 290, Math.sin((i / 9) * TAU) * 290]),
    Array.from({ length: 9 }, (_, i): [number, number] => [(i - 4) * 105, (i % 2 ? -1 : 1) * 90]),
  ]
  const { from, to, k, index } = chain(b, layouts, 1.6, 0.8)
  const round = [24, 24, 80, 50]
  const before = round[(index + round.length - 1) % round.length]
  for (let i = 0; i < 9; i++) {
    const late = clamp(k * 1.3 - hash(i) * 0.3)
    const x = mixed(from[i][0], to[i][0], overshoot(late))
    const y = mixed(from[i][1], to[i][1], overshoot(late))
    const s = 160 * back(phase(b.t, i * 0.05, 0.4)) * (1 - 0.18 * Math.sin(late * Math.PI))
    lift(b, 22)
    b.g.save()
    b.g.translate(x, y)
    photo(b, i, 0, 0, s, s, mixed(before, round[index], k))
    b.g.restore()
    ground(b)
  }
}

DRAW['mf-resize'] = (b) => {
  const all = lines(b, ['Hola', 'Una frase un poco más larga', 'Corto', 'La caja se adapta sola'])
  const { index, age } = chain(b, all, 1.4)
  const size = 80
  const width = (value: string) => Math.min(room(b), wide(b, value, size) + 130)
  const before = all[(index + all.length - 1) % all.length]
  const k = b.t < 0.01 || b.t < age + 0.01 ? 1 : overshoot(phase(age, 0, 0.5))
  const w = mixed(width(before), width(all[index]), k)
  lift(b, 50, rgba(b.accent, 0.55))
  pill(b, 0, 0, w, 190, b.accent, 60)
  ground(b)
  b.g.beginPath()
  b.g.rect(-w / 2, -95, w, 190)
  b.g.clip()
  const t = expoOut(phase(age, 0.08, 0.45))
  b.g.globalAlpha *= t
  write(b, all[index], 0, 4 + (1 - t) * 90, fitted(b, all[index], size, room(b) - 130), over(b.accent))
}

DRAW['mf-dots'] = (b) => {
  const all = lines(b, ['IDEA', 'VIDEO'])
  const { index, age } = chain(b, all, 2.4, 1)
  const places = (value: string) => sample(value)
  const now = places(all[index])
  const before = places(all[(index + all.length - 1) % all.length])
  const first = b.t < age + 0.01
  const count = Math.max(now.length, first ? 0 : before.length)
  const scale = Math.min(1, room(b) / 1300)
  b.g.scale(scale, scale)
  for (let i = 0; i < count; i++) {
    const z = now[i % now.length]
    const a: [number, number] = first || !before.length ? [(hash(i) - 0.5) * 1900, (hash(i + 7) - 0.5) * 1100] : before[i % before.length]
    const k = expoInOut(clamp(phase(age, hash(i + 3) * 0.35, 0.85)))
    const swirl = Math.sin(k * Math.PI) * (hash(i + 11) - 0.5) * 220
    const x = mixed(a[0], z[0], k) + swirl
    const y = mixed(a[1], z[1], k) - swirl * 0.5 + Math.sin(b.t * 3 + i) * 2
    pill(b, x, y, 17, 17, i % 5 === 0 ? b.panel : b.accent)
  }
}

const sampled = new Map<string, [number, number][]>()
/** Los puntos que forman una palabra: se leen una vez de un lienzo pequeño. */
function sample(value: string): [number, number][] {
  let found = sampled.get(value)
  if (found) return found
  const canvas = new OffscreenCanvas(260, 80)
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.font = '900 64px "DM Sans Variable", "DM Sans", "Segoe UI", sans-serif'
  const size = Math.min(64, (64 * 250) / Math.max(1, g.measureText(value).width))
  g.font = `900 ${size}px "DM Sans Variable", "DM Sans", "Segoe UI", sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#fff'
  g.fillText(value, 130, 42)
  const data = g.getImageData(0, 0, 260, 80).data
  found = []
  for (let y = 2; y < 80; y += 4) for (let x = 2; x < 260; x += 4) if (data[(y * 260 + x) * 4 + 3] > 128) found.push([(x - 130) * 5.4, (y - 40) * 5.4])
  if (!found.length) found = [[0, 0]]
  if (sampled.size > 60) sampled.clear()
  sampled.set(value, found)
  return found
}
