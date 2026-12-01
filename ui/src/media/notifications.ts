/**
 * Notificaciones animadas. Texto: quién y qué. En las de varias, una por línea:
 * «app|quién|mensaje». El estilo (claro, oscuro, cristal…) es `style` y la aplicación `app`.
 */
import { appOf, type App } from '../model/apps'
import { kitKind } from '../model/kit'
import { appIcon } from './appicons'
import { clamp, DRAW, hash, over, rgba, TAU, type Brush } from './elements'
import { face, glass, photo } from './kit'
import { expoInOut, expoOut, fitted, glyph, ground, lift, overshoot, phase, pill, rows, springy, wide, write } from './stage'

// Recién puesta, la aplicación es la de su diseño.
export const ownApp = (b: Brush): App => appOf(b.title.graphic?.app ?? kitKind(b.title.graphic?.kind ?? '')?.app) ?? appOf('whatsapp')!
const lines = (b: Brush): [string, string] => {
  const typed = rows(b.title.text)
  const sample = ownApp(b).samples[0]
  return [typed[0] ?? sample[0], typed[1] ?? sample[1]]
}

/** Encoger para que quepa en vertical. */
const fit = (b: Brush, design = 960) => {
  const s = Math.min(1, (b.frame.w * 0.95) / design)
  b.g.scale(s, s)
}

interface Skin {
  /** Color del texto y del texto secundario. */
  ink: string
  soft: string
  /** La tarjeta, centrada en (x, y). */
  card: (x: number, y: number, w: number, h: number, r?: number) => void
}

export function skin(b: Brush, app: App = ownApp(b)): Skin {
  const style = b.title.graphic?.style || 'claro'
  // Sin tarjeta el texto va en claro, como sobre cristal oscuro.
  const light = style === 'claro' && !b.title.graphic?.bare
  const ink = light ? '#111312' : style === 'color' ? over(app.colors[Math.floor(app.colors.length / 2)]) : '#ffffff'
  const soft = light ? 'rgba(17,19,18,0.58)' : ink === '#ffffff' ? 'rgba(255,255,255,0.66)' : 'rgba(17,19,18,0.66)'
  const card = (x: number, y: number, w: number, h: number, r = 44) => {
    const crystal = { cristal: 'esmerilado', 'cristal-oscuro': 'osc', liquido: 'liquido', 'liquido-oscuro': 'oscliquido', velo: 'velo', 'velo-oscuro': 'oscvelo' }[style]
    if (crystal) {
      // El líquido redondea mucho más las esquinas.
      glass(b, x - w / 2, y - h / 2, w, h, style.startsWith('liquido') ? Math.min(h / 2, r * 1.8) : r, '#ffffff', 1, crystal)
      return
    }
    let fill: string | CanvasGradient = light ? 'rgba(255,255,255,0.97)' : 'rgba(26,27,32,0.97)'
    if (style === 'color') {
      fill = b.g.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2)
      app.colors.forEach((color, i) => (fill as CanvasGradient).addColorStop(i / Math.max(1, app.colors.length - 1), color))
    }
    lift(b, 42, 'rgba(0,0,0,0.34)')
    pill(b, x, y, w, h, fill, r)
    ground(b)
  }
  return { ink, soft, card }
}

/** Una notificación completa: icono, aplicación y hora, quién y qué. Mide `w` × 190. */
export function notice(b: Brush, x: number, y: number, app: App, who: string, what: string, w = 900, when = 'ahora'): void {
  const s = skin(b, app)
  s.card(x, y, w, 190)
  const left = x - w / 2 + 36
  appIcon(b, app.id, left + 58, y, 116)
  const text = left + 146
  const room = w - 220
  write(b, app.name.toUpperCase(), text, y - 54, 25, s.soft, 700, 'left')
  write(b, when, x + w / 2 - 34, y - 54, 25, s.soft, 600, 'right')
  write(b, who, text, y - 8, fitted(b, who, 40, room), s.ink, 800, 'left')
  write(b, what, text, y + 46, fitted(b, what, 35, room, 600), s.soft, 600, 'left')
}

/** Las líneas «app|quién|mensaje»; sin app, la de la pieza. */
export function list(b: Brush, usual: string[], most = 6): { app: App; who: string; what: string }[] {
  const typed = rows(b.second)
  return (typed.length ? typed : usual).slice(0, most).map((line) => {
    const parts = line.split('|').map((v) => v.trim())
    const app = appOf(parts[0])
    const [who = '', what = ''] = app ? parts.slice(1) : parts
    return { app: app ?? ownApp(b), who, what }
  })
}

const SEVERAL = ['whatsapp|Ana|¿Nos vemos hoy?', 'instagram|carla.design|le gustó tu publicación', 'youtube|Tu Canal|Video nuevo', 'gmail|Tienda|Tu pedido ha salido', 'tiktok|TikTok|10 mil vistas', 'calendario|Reunión|Hoy a las 4:00']

/** Entra desde arriba con rebote y, al final de un ciclo largo, se queda. */
const drop = (b: Brush, delay = 0.15) => springy(phase(b.t, delay, 1))

DRAW['nt-banner'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 260)
  notice(b, 0, 0, ownApp(b), who, what)
}

DRAW['nt-stack'] = (b) => {
  const items = list(b, SEVERAL, 5)
  const room = Math.min(1, (b.frame.w * 0.95) / 960, (b.frame.h * 0.94) / (items.length * 206))
  b.g.scale(room, room)
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.8)
  // La más nueva arriba; las anteriores bajan para hacerle sitio.
  const shown = items.map((item, i) => ({ item, k: springy(phase(b.t, 0.2 + i * every, 0.8)) }))
  const total = (items.length - 1) * 206
  shown.forEach(({ item, k }, i) => {
    if (k <= 0) return
    const below = shown.slice(i + 1).reduce((sum, s) => sum + expoOut(clamp(s.k)), 0)
    b.g.save()
    b.g.translate(0, below * 206 - total / 2 + (k - 1) * 150)
    b.g.globalAlpha *= clamp(k * 2)
    notice(b, 0, 0, item.app, item.who, item.what, 900, i === items.length - 1 ? 'ahora' : `hace ${items.length - 1 - i} min`)
    b.g.restore()
  })
}

DRAW['nt-lock'] = (b) => {
  const s = Math.min(1, (b.frame.h * 0.94) / 960)
  b.g.scale(s, s)
  const open = expoOut(phase(b.t, 0, 0.8))
  b.g.translate(0, (1 - open) * 500)
  lift(b, 80, 'rgba(0,0,0,0.5)')
  pill(b, 0, 0, 470, 950, '#0b0c10', 82)
  ground(b)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-218, -458, 436, 916, 64)
  b.g.clip()
  const dark = (b.title.graphic?.style ?? '').includes('oscuro')
  const wall = b.g.createLinearGradient(-218, -458, 218, 458)
  wall.addColorStop(0, dark ? '#11131f' : '#5b7cfa')
  wall.addColorStop(1, dark ? '#2a0f33' : '#ff7aa8')
  b.g.fillStyle = wall
  b.g.fillRect(-218, -458, 436, 916)
  photo(b, 0, 0, 0, 436, 916, 0, 1.05)
  write(b, rows(b.title.text)[0] ?? '9:41', 0, -300, 124, '#ffffff')
  write(b, rows(b.title.text)[1] ?? 'Hoy', 0, -212, 30, 'rgba(255,255,255,0.85)', 600)
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.7)
  list(b, SEVERAL, 5).forEach((item, i) => {
    const k = springy(phase(b.t, 0.8 + i * every, 0.9))
    if (k <= 0) return
    b.g.save()
    b.g.translate((1 - k) * 460, -110 + i * 118)
    const look = skin(b, item.app)
    look.card(0, 0, 400, 104, 28)
    appIcon(b, item.app.id, -156, 0, 64)
    write(b, item.who, -110, -18, fitted(b, item.who, 27, 270), look.ink, 800, 'left')
    write(b, item.what, -110, 20, fitted(b, item.what, 23, 290, 600), look.soft, 600, 'left')
    b.g.restore()
  })
  pill(b, 0, -428, 130, 36, '#0b0c10')
  b.g.restore()
}

DRAW['nt-island'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  // La píldora negra se estira, enseña el aviso y vuelve a encogerse.
  const open = overshoot(phase(b.t, 0.5, 0.6)) * (1 - expoInOut(phase(b.t, 3.8, 0.6)))
  const w = 300 + 620 * open
  const h = 84 + 106 * open
  lift(b, 34)
  pill(b, 0, h / 2 - 42, w, h, '#050506', Math.min(h / 2, 64))
  ground(b)
  const seen = clamp((open - 0.6) * 2.5)
  if (seen <= 0) return
  b.g.globalAlpha *= seen
  const y = h / 2 - 42
  appIcon(b, app.id, -w / 2 + 100, y, 110)
  write(b, who, -w / 2 + 180, y - 28, fitted(b, who, 40, w - 330), '#ffffff', 800, 'left')
  write(b, what, -w / 2 + 180, y + 28, fitted(b, what, 32, w - 330, 600), 'rgba(255,255,255,0.65)', 600, 'left')
  for (let i = 0; i < 5; i++) pill(b, w / 2 - 110 + i * 18, y, 8, 18 + 40 * Math.abs(Math.sin(b.t * 7 + i * 1.3)), app.colors[0] === '#000000' ? '#ffffff' : app.colors[0])
}

DRAW['nt-chat'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const reply = rows(b.second)[0] ?? '¡Claro que sí!'
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 200)
  look.card(0, 0, 880, 360, 54)
  face(b, 0, -360, -100, 52, who)
  appIcon(b, app.id, -322, -64, 48)
  write(b, who, -280, -120, fitted(b, who, 40, 520), look.ink, 800, 'left')
  write(b, what, -280, -66, fitted(b, what, 34, 640, 600), look.soft, 600, 'left')
  // La respuesta se escribe sola y se envía.
  const typed = reply.slice(0, Math.round(clamp((b.t - 1.4) / 1.4) * reply.length))
  const sent = b.t > 3.2
  pill(b, -60, 80, 700, 94, rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.09), 47)
  write(b, sent ? 'Enviado ✓' : typed || 'Responder…', -380, 80, 33, sent || !typed ? look.soft : look.ink, 600, 'left')
  const press = 1 - 0.18 * Math.sin(clamp((b.t - 3) / 0.35) * Math.PI)
  b.g.save()
  b.g.translate(352, 80)
  b.g.scale(press, press)
  pill(b, 0, 0, 94, 94, app.colors[0])
  glyph(b, 'send', -3, 3, 46, over(app.colors[0]), 2.4)
  b.g.restore()
}

DRAW['nt-call'] = (b) => {
  fit(b)
  const [who] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  look.card(0, 0, 880, 200, 100)
  for (let i = 0; i < 2; i++) {
    const wave = (b.t * 0.9 + i / 2) % 1
    b.g.beginPath()
    b.g.arc(-330, 0, 66 + wave * 46, 0, TAU)
    b.g.strokeStyle = rgba('#34c759', (1 - wave) * 0.7)
    b.g.lineWidth = 5
    b.g.stroke()
  }
  face(b, 0, -330, 0, 66, who)
  appIcon(b, app.id, -284, 46, 48)
  write(b, who, -230, -26, fitted(b, who, 42, 340), look.ink, 800, 'left')
  write(b, `Llamada de ${app.name}`, -230, 32, fitted(b, `Llamada de ${app.name}`, 30, 340, 600), look.soft, 600, 'left')
  for (const [x, color, name, turn] of [[190, '#ff3b30', 'phone-off', 0], [330, '#34c759', 'phone', Math.sin(b.t * 22) * 0.25 * (Math.sin(b.t * 3) > 0 ? 1 : 0)]] as const) {
    b.g.save()
    b.g.translate(x, 0)
    b.g.rotate(turn)
    pill(b, 0, 0, 112, 112, color)
    glyph(b, name, 0, 0, 56, '#ffffff', 2.4)
    b.g.restore()
  }
}

DRAW['nt-group'] = (b) => {
  fit(b)
  const items = list(b, ['Ana|¿Vienes?', 'Luis|Ya llegué', 'Marta|Mira estas fotos', 'Equipo|Reunión movida'], 5)
  const open = expoInOut(phase(b.t, 1.6, 0.8))
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  const n = items.length
  for (let i = n - 1; i >= 0; i--) {
    // Apiladas y encogidas; al abrirse, cada una a su sitio.
    const y = i * (22 + 184 * open) - open * ((n - 1) * 103)
    const s = 1 - Math.min(2, i) * 0.06 * (1 - open)
    b.g.save()
    b.g.translate(0, y)
    b.g.scale(s, s)
    b.g.globalAlpha *= i > 2 ? open : 1
    notice(b, 0, 0, items[i].app, items[i].who, items[i].what)
    b.g.restore()
  }
  const badge = springy(phase(b.t, 0.9, 0.8)) * (1 - open)
  if (badge > 0.05) {
    b.g.save()
    b.g.translate(440, -90)
    b.g.scale(badge, badge)
    pill(b, 0, 0, 84, 84, '#ff3b30')
    write(b, String(n), 0, 2, 42, '#ffffff')
    b.g.restore()
  }
}

DRAW['nt-toast'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = overshoot(phase(b.t, 0.15, 0.6))
  if (k <= 0) return
  b.g.scale(k, k)
  const text = `${who}  ${what}`
  const size = fitted(b, text, 38, 680, 700)
  const w = wide(b, text, size, 700) + 190
  look.card(0, 0, w, 128, 64)
  appIcon(b, app.id, -w / 2 + 72, 0, 84)
  write(b, text, -w / 2 + 138, 2, size, look.ink, 700, 'left')
}

DRAW['nt-badge'] = (b) => {
  const app = ownApp(b)
  const total = Math.max(1, Math.round(b.value || 99))
  const k = springy(phase(b.t, 0.1, 0.9))
  const count = Math.max(1, Math.round(total * expoInOut(phase(b.t, 0.8, 2.6))))
  const bump = 1 + 0.16 * Math.max(0, Math.sin(b.t * 9)) * (count < total ? 1 : 0)
  b.g.save()
  b.g.scale(k, k)
  b.g.rotate(Math.sin(b.t * 18) * 0.04 * (count < total ? 1 : 0))
  lift(b, 60, 'rgba(0,0,0,0.4)')
  pill(b, 0, 0, 320, 320, app.colors[0], 78)
  ground(b)
  appIcon(b, app.id, 0, 0, 320)
  b.g.restore()
  const shown = springy(phase(b.t, 0.6, 0.8))
  if (shown <= 0) return
  const label = count > 999 ? count.toLocaleString('es') : String(count)
  b.g.save()
  b.g.translate(150, -150)
  b.g.scale(shown * bump, shown * bump)
  const w = Math.max(110, wide(b, label, 62) + 52)
  lift(b, 22)
  pill(b, 0, 0, w, 110, '#ff3b30')
  ground(b)
  write(b, label, 0, 3, 62, '#ffffff')
  b.g.restore()
  const name = rows(b.title.text)[0] ?? app.name
  write(b, name, 0, 230, fitted(b, name, 46, 700), '#ffffff')
}

DRAW['nt-like'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const k = drop(b)
  if (k > 0) {
    b.g.save()
    b.g.translate(0, (k - 1) * 220)
    notice(b, 0, 0, ownApp(b), who, what)
    b.g.restore()
  }
  // Corazones que suben desde la tarjeta.
  for (let i = 0; i < 14; i++) {
    const p = (b.t - 0.8 - i * 0.16) / 1.8
    if (p <= 0 || p >= 1) continue
    const x = 300 + (hash(i) - 0.5) * 260 + Math.sin(p * 6 + i) * 30
    b.g.globalAlpha = 1 - p
    glyph(b, 'heart', x, 40 - p * 380, 40 + 36 * hash(i + 9), '#ff3b6b', 2, '#ff3b6b')
  }
  b.g.globalAlpha = 1
}

DRAW['nt-follow'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const button = rows(b.second)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  look.card(0, 0, 900, 190)
  face(b, 0, -350, 0, 62, who)
  appIcon(b, app.id, -308, 44, 50)
  write(b, who, -260, -26, fitted(b, who, 40, 390), look.ink, 800, 'left')
  write(b, what, -260, 30, fitted(b, what, 30, 390, 600), look.soft, 600, 'left')
  const done = b.t > 2
  const press = 1 - 0.14 * Math.sin(clamp((b.t - 1.8) / 0.35) * Math.PI)
  b.g.save()
  b.g.translate(290, 0)
  b.g.scale(press, press)
  pill(b, 0, 0, 240, 96, done ? rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.14) : app.colors[0] === '#000000' ? '#3a7bff' : app.colors[0])
  const label = done ? (button[1] ?? 'Siguiendo') : (button[0] ?? 'Seguir')
  write(b, label, 0, 2, fitted(b, label, 34, 200), done ? look.ink : app.colors[0] === '#000000' ? '#ffffff' : over(app.colors[0]))
  b.g.restore()
}

DRAW['nt-live'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  look.card(0, 0, 900, 190)
  const pulse = (b.t % 1.2) / 1.2
  b.g.beginPath()
  b.g.arc(-350, 0, 66 + pulse * 24, 0, TAU)
  b.g.strokeStyle = rgba('#ff3b30', 1 - pulse)
  b.g.lineWidth = 6
  b.g.stroke()
  face(b, 0, -350, 0, 62, who)
  appIcon(b, app.id, -308, 44, 50)
  pill(b, -168, -46, 190, 56, '#ff3b30', 16)
  b.g.beginPath()
  b.g.arc(-232, -46, 8, 0, TAU)
  b.g.fillStyle = rgba('#ffffff', 0.4 + 0.6 * Math.abs(Math.sin(b.t * 4)))
  b.g.fill()
  write(b, 'EN VIVO', -154, -44, 28, '#ffffff')
  write(b, who, -50, -46, fitted(b, who, 36, 300), look.ink, 800, 'left')
  write(b, what, -262, 36, fitted(b, what, 32, 460, 600), look.soft, 600, 'left')
  const watching = Math.round((b.value || 1240) * expoOut(phase(b.t, 0.6, 2.4)))
  write(b, `👁 ${watching.toLocaleString('es')}`, 410, 36, 32, look.ink, 700, 'right')
}

DRAW['nt-reminder'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const buttons = rows(b.second)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 240)
  look.card(0, 0, 880, 320, 54)
  b.g.save()
  b.g.translate(-342, -60)
  b.g.rotate(Math.sin(b.t * 16) * 0.12 * (b.t % 2.4 < 0.8 ? 1 : 0))
  appIcon(b, app.id, 0, 0, 116)
  b.g.restore()
  write(b, who, -250, -88, fitted(b, who, 42, 620), look.ink, 800, 'left')
  write(b, what, -250, -32, fitted(b, what, 34, 620, 600), look.soft, 600, 'left')
  const chosen = b.t > 2.4
  for (const [i, x] of [-210, 210].entries()) {
    const label = buttons[i] ?? ['Posponer', 'Aceptar'][i]
    const main = i === 1
    const press = main ? 1 - 0.1 * Math.sin(clamp((b.t - 2.2) / 0.35) * Math.PI) : 1
    b.g.save()
    b.g.translate(x, 84)
    b.g.scale(press, press)
    pill(b, 0, 0, 390, 96, main ? '#0a84ff' : rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.1), 30)
    write(b, main && chosen ? '✓' : label, 0, 2, 36, main ? '#ffffff' : look.ink)
    b.g.restore()
  }
}

DRAW['nt-progress'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  look.card(0, 0, 900, 230)
  const p = expoInOut(phase(b.t, 0.6, 3.4))
  const done = p >= 1
  appIcon(b, app.id, -356, -18, 116)
  write(b, done ? (rows(b.second)[0] ?? '¡Listo!') : who, -272, -56, fitted(b, who, 40, 520), look.ink, 800, 'left')
  write(b, what, -272, -4, fitted(b, what, 32, 600, 600), look.soft, 600, 'left')
  write(b, `${Math.round(p * 100)} %`, 410, -56, 36, look.ink, 800, 'right')
  pill(b, 0, 70, 828, 18, rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.14))
  pill(b, -414 + 414 * p, 70, 828 * p, 18, done ? '#34c759' : '#0a84ff')
}

DRAW['nt-rain'] = (b) => {
  const items = list(b, SEVERAL, 6)
  const f = b.frame
  const wide0 = f.w > f.h
  // Una lluvia de avisos repartidos por el cuadro.
  for (let i = 0; i < 12; i++) {
    const item = items[i % items.length]
    const k = springy(phase(b.t, 0.15 + i * 0.28, 0.8))
    if (k <= 0) continue
    const column = wide0 ? (i % 3) - 1 : (i % 2) - 0.5
    const x = f.x + f.w / 2 + column * (wide0 ? f.w * 0.31 : f.w * 0.42) + (hash(i) - 0.5) * 60
    const y = f.y + f.h * (0.14 + 0.72 * hash(i * 7 + 3))
    const s = (wide0 ? 0.56 : 0.46) * (0.9 + 0.2 * hash(i + 4))
    b.g.save()
    b.g.translate(x, y)
    b.g.rotate((hash(i + 11) - 0.5) * 0.12)
    b.g.scale(s * k, s * k)
    notice(b, 0, 0, item.app, item.who, item.what)
    b.g.restore()
  }
}

DRAW['nt-desktop'] = (b) => {
  fit(b, 720)
  const items = list(b, SEVERAL.slice(0, 3), 4)
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1)
  items.forEach((item, i) => {
    const k = springy(phase(b.t, 0.2 + i * every, 0.9))
    if (k <= 0) return
    const look = skin(b, item.app)
    b.g.save()
    b.g.translate((1 - k) * 800, (i - (items.length - 1) / 2) * 196)
    look.card(0, 0, 660, 176, 24)
    appIcon(b, item.app.id, -270, -44, 52)
    write(b, item.app.name, -230, -44, 26, look.soft, 700, 'left')
    glyph(b, 'x', 292, -44, 28, look.soft, 2.4)
    write(b, item.who, -296, 8, fitted(b, item.who, 36, 590), look.ink, 800, 'left')
    write(b, item.what, -296, 54, fitted(b, item.what, 30, 590, 600), look.soft, 600, 'left')
    b.g.restore()
  })
}

DRAW['nt-typing'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  const arrived = b.t > 2
  look.card(0, 0, 900, 190)
  appIcon(b, app.id, -356, 0, 116)
  write(b, who, -272, -34, fitted(b, who, 40, 600), look.ink, 800, 'left')
  if (!arrived) {
    for (let i = 0; i < 3; i++) {
      const jump = Math.max(0, Math.sin(b.t * 7 - i * 0.7))
      b.g.beginPath()
      b.g.arc(-256 + i * 44, 34 - jump * 16, 13, 0, TAU)
      b.g.fillStyle = look.soft
      b.g.fill()
    }
  } else {
    const s = overshoot(phase(b.t, 2, 0.45))
    write(b, what, -272, 36, fitted(b, what, 35, 640, 600) * Math.max(0.2, s), look.soft, 600, 'left')
  }
}

DRAW['nt-voice'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 220)
  look.card(0, 0, 900, 230)
  face(b, 0, -356, -14, 60, who)
  appIcon(b, app.id, -316, 28, 48)
  write(b, who, -270, -62, fitted(b, who, 38, 440), look.ink, 800, 'left')
  write(b, what, 410, -62, 28, look.soft, 600, 'right')
  const p = phase(b.t, 0.9, 4)
  pill(b, -230, 36, 84, 84, app.colors[0] === '#000000' ? '#3a7bff' : app.colors[0])
  glyph(b, p > 0 && p < 1 ? 'pause' : 'play', -228, 36, 42, '#ffffff', 2.4, '#ffffff')
  for (let i = 0; i < 38; i++) {
    const h = 14 + 62 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))
    const lit = i / 38 < p
    pill(b, -150 + i * 14.6, 36, 7, h * (lit && p < 1 ? 1 + 0.2 * Math.sin(b.t * 12 + i) : 1), lit ? look.ink : rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.25))
  }
}

DRAW['nt-photo'] = (b) => {
  fit(b)
  const [who, what] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 340)
  look.card(0, 0, 820, 640, 56)
  appIcon(b, app.id, -332, -244, 100)
  write(b, who, -264, -268, fitted(b, who, 38, 600), look.ink, 800, 'left')
  write(b, what, -264, -218, fitted(b, what, 30, 600, 600), look.soft, 600, 'left')
  const open = expoOut(phase(b.t, 0.5, 0.9))
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-374, -164, 748, 448, 36)
  b.g.clip()
  b.g.globalAlpha *= open
  photo(b, 0, 0, 60, 748, 448, 0, 1.18 - 0.14 * open + 0.01 * b.t)
  b.g.restore()
}

DRAW['nt-music'] = (b) => {
  fit(b)
  const [song, artist] = lines(b)
  const app = ownApp(b)
  const look = skin(b)
  const k = drop(b)
  if (k <= 0) return
  b.g.translate(0, (k - 1) * 260)
  look.card(0, 0, 860, 280, 54)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-394, -106, 212, 212, 28)
  b.g.clip()
  photo(b, 0, -288, 0, 212, 212, 0, 1 + 0.01 * b.t)
  b.g.restore()
  appIcon(b, app.id, -192, 100, 56)
  write(b, song, -150, -82, fitted(b, song, 40, 520), look.ink, 800, 'left')
  write(b, artist, -150, -34, fitted(b, artist, 30, 520, 600), look.soft, 600, 'left')
  const p = (b.t / 40 + 0.22) % 1
  pill(b, 122, 14, 548, 10, rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.2))
  pill(b, -152 + 274 * p, 14, 548 * p, 10, look.ink)
  glyph(b, 'skip-back', 0, 80, 48, look.ink, 2.4, look.ink)
  glyph(b, 'pause', 122, 80, 62, look.ink, 2.4, look.ink)
  glyph(b, 'skip-forward', 244, 80, 48, look.ink, 2.4, look.ink)
}
