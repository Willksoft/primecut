/**
 * Mensajes y calendarios. En los chats, cada línea empieza por «<» (recibido) o «>» (enviado).
 * Colores: acento (lo tuyo), tarjeta y letra.
 */
import { clamp, DRAW, hash, over, rgba, TAU, type Brush } from './elements'
import { face, markGlass } from './kit'
import { expoInOut, expoOut, fitted, glyph, ground, lift, overshoot, phase, pill, rows, springy, wide, write } from './stage'

const fit = (b: Brush, design = 960, tall = 980) => {
  const s = Math.min(1, (b.frame.w * 0.95) / design, (b.frame.h * 0.95) / tall)
  b.g.scale(s, s)
}
const soft = (b: Brush) => rgba(b.ink, 0.55)
const card = (b: Brush, x: number, y: number, w: number, h: number, r = 44, fill = b.panel) => {
  lift(b, 44, 'rgba(0,0,0,0.3)')
  pill(b, x, y, w, h, fill, r)
  ground(b)
}
const lines = (b: Brush, usual: string[]) => {
  const typed = rows(b.second)
  return typed.length ? typed : usual
}
const cells = (b: Brush, usual: string[]) => lines(b, usual).map((l) => l.split('|').map((v) => v.trim()))

/** Parte un mensaje en renglones que quepan. */
function wrapped(b: Brush, value: string, size: number, max: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of value.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && wide(b, next, size, 600) > max) {
      out.push(line)
      line = word
    } else line = next
  }
  if (line) out.push(line)
  return out.slice(0, 4)
}

interface Message {
  mine: boolean
  text: string
  rows: string[]
  w: number
  h: number
}
function talk(b: Brush, usual: string[], size: number, max: number): Message[] {
  return lines(b, usual).slice(0, 9).map((line) => {
    const mine = line.startsWith('>')
    const text = line.replace(/^[<>]\s*/, '')
    const parts = wrapped(b, text, size, max)
    const w = Math.max(...parts.map((p) => wide(b, p, size, 600))) + size * 1.4
    return { mine, text, rows: parts, w, h: parts.length * size * 1.28 + size * 0.9 }
  })
}

/** Una burbuja que nace desde su esquina. */
function bubble(b: Brush, m: Message, x: number, y: number, size: number, k: number): void {
  const left = m.mine ? x - m.w : x
  b.g.save()
  b.g.translate(m.mine ? x : left, y + m.h)
  b.g.scale(Math.max(0.001, k), Math.max(0.001, k))
  b.g.translate(-(m.mine ? x : left), -(y + m.h))
  lift(b, 16, 'rgba(0,0,0,0.18)')
  pill(b, left + m.w / 2, y + m.h / 2, m.w, m.h, m.mine ? b.accent : b.panel, size)
  ground(b)
  m.rows.forEach((row, i) => write(b, row, left + size * 0.7, y + size * 0.45 + size * 1.28 * (i + 0.5), size, m.mine ? over(b.accent) : b.ink, 600, 'left'))
  b.g.restore()
}

function dots(b: Brush, x: number, y: number): void {
  pill(b, x + 70, y + 36, 140, 72, b.panel, 36)
  for (let i = 0; i < 3; i++) {
    b.g.beginPath()
    b.g.arc(x + 36 + i * 34, y + 36 - Math.max(0, Math.sin(b.t * 8 - i * 0.8)) * 12, 10, 0, TAU)
    b.g.fillStyle = soft(b)
    b.g.fill()
  }
}

/** La conversación entre `top` y `bottom`: cuando no cabe, sube. */
function conversation(b: Brush, list: Message[], width: number, top: number, bottom: number, size: number): void {
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1.1)
  const born = list.map((_, i) => 0.4 + i * every)
  const total = list.reduce((sum, m, i) => sum + (m.h + 18) * expoOut(phase(b.t, born[i], 0.4)), 0)
  let y = Math.min(top, bottom - total)
  b.g.save()
  b.g.beginPath()
  b.g.rect(-width / 2 - 40, top - 10, width + 80, bottom - top + 20)
  b.g.clip()
  list.forEach((m, i) => {
    const k = overshoot(phase(b.t, born[i], 0.45))
    if (phase(b.t, born[i], 0.45) <= 0) {
      // Antes de llegar un recibido, se ve que lo están escribiendo.
      if (!m.mine && b.t > born[i] - every * 0.6 && (i === 0 || b.t > born[i - 1])) dots(b, -width / 2, y)
      return
    }
    bubble(b, m, m.mine ? width / 2 : -width / 2, y, size, k)
    y += (m.h + 18) * expoOut(phase(b.t, born[i], 0.4))
  })
  b.g.restore()
}

const CHAT = ['<¿Estás ahí?', '>¡Sí! Cuéntame', '<Ya salió el video 🎉', '>¡Qué bien! Pásamelo', '<Mira el enlace']

DRAW['ms-chat'] = (b) => {
  fit(b, 940)
  const name = rows(b.title.text)[0] ?? 'Ana'
  const open = expoOut(phase(b.t, 0, 0.7))
  b.g.translate(0, (1 - open) * 300)
  markGlass(b.g, -450, -480, 900, 960, 56)
  card(b, 0, 0, 900, 960, 56, rgba(b.ink, 0.06))
  card(b, 0, -400, 860, 130, 40)
  face(b, 0, -354, -400, 46, name)
  write(b, name, -290, -418, fitted(b, name, 42, 500), b.ink, 800, 'left')
  write(b, 'en línea', -290, -372, 28, b.accent, 600, 'left')
  glyph(b, 'phone', 350, -400, 48, soft(b), 2.4)
  conversation(b, talk(b, CHAT, 40, 520), 820, -310, 450, 40)
}

DRAW['ms-phone'] = (b) => {
  fit(b, 520, 980)
  const name = rows(b.title.text)[0] ?? 'Soporte'
  const open = expoOut(phase(b.t, 0, 0.8))
  b.g.translate(0, (1 - open) * 500)
  card(b, 0, 0, 470, 940, 82, '#0b0c10')
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-218, -453, 436, 906, 64)
  b.g.clip()
  b.g.fillStyle = '#eceef3'
  b.g.fillRect(-218, -453, 436, 906)
  b.g.fillStyle = b.panel
  b.g.fillRect(-218, -453, 436, 150)
  face(b, 0, -160, -352, 30, name)
  write(b, name, -116, -352, fitted(b, name, 30, 290), b.ink, 800, 'left')
  conversation(b, talk(b, CHAT, 24, 270), 400, -285, 360, 24)
  pill(b, -30, 404, 340, 62, b.panel)
  write(b, 'Mensaje…', -180, 404, 24, soft(b), 600, 'left')
  pill(b, 182, 404, 62, 62, b.accent)
  glyph(b, 'send', 180, 406, 30, over(b.accent), 2.4)
  pill(b, 0, -428, 130, 36, '#0b0c10')
  b.g.restore()
}

DRAW['ms-bubbles'] = (b) => {
  fit(b, 940)
  const list = talk(b, ['<¿Viste esto?', '>No, ¿qué es?', '<Algo que te va a gustar'], 52, 640)
  const height = list.reduce((sum, m) => sum + m.h + 30, 0)
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1.2)
  let y = -height / 2
  list.forEach((m, i) => {
    const p = phase(b.t, 0.3 + i * every, 0.6)
    if (p > 0) bubble(b, m, m.mine ? 430 : -430, y + Math.sin(b.t * 2 + i) * 6, 52, overshoot(p))
    y += m.h + 30
  })
}

DRAW['ms-typing'] = (b) => {
  fit(b, 960, 700)
  const hint = rows(b.title.text)[0] ?? 'Escribe un mensaje'
  const text = rows(b.second)[0] ?? 'Nos vemos mañana a las diez 👋'
  const p = phase(b.t, 0.5, 2.2)
  const sent = expoInOut(phase(b.t, 3.1, 0.6))
  const typed = [...text].slice(0, Math.round(p * [...text].length)).join('')
  const [m] = talk({ ...b, second: `>${text}` }, [], 44, 640)
  if (sent > 0) bubble(b, m, 420, 120 - m.h - sent * 200, 44, 0.9 + 0.1 * overshoot(sent))
  card(b, -50, 180, 780, 110, 55)
  write(b, sent > 0 ? hint : typed || hint, -400, 180, fitted(b, typed || hint, 38, 650, 600), sent > 0 || !typed ? soft(b) : b.ink, 600, 'left')
  if (!sent && typed && Math.floor(b.t * 3) % 2 === 0) {
    const w = wide(b, typed, fitted(b, typed, 38, 650, 600), 600)
    pill(b, -390 + w, 180, 4, 48, b.accent)
  }
  const press = 1 - 0.2 * Math.sin(clamp((b.t - 2.9) / 0.35) * Math.PI)
  b.g.save()
  b.g.translate(410, 180)
  b.g.scale(press, press)
  card(b, 0, 0, 110, 110, 55, b.accent)
  glyph(b, 'send', -3, 3, 52, over(b.accent), 2.4)
  b.g.restore()
}

DRAW['ms-reaction'] = (b) => {
  fit(b, 940, 700)
  const text = rows(b.title.text)[0] ?? '¡Lanzamos el viernes! 🚀'
  const [m] = talk({ ...b, second: `<${text}` }, [], 50, 700)
  const k = overshoot(phase(b.t, 0.2, 0.6))
  bubble(b, m, -m.w / 2, -m.h / 2, 50, k)
  const reactions = lines(b, ['❤️', '🔥', '👏', '😍']).slice(0, 6)
  reactions.forEach((emoji, i) => {
    const p = Math.max(0, overshoot(phase(b.t, 1 + i * 0.3, 0.5)))
    if (p <= 0) return
    const x = (i - (reactions.length - 1) / 2) * 130
    b.g.save()
    b.g.translate(x, m.h / 2 + 90)
    b.g.scale(p, p)
    card(b, 0, 0, 112, 112, 56)
    write(b, emoji, 0, 4, 58, b.ink)
    b.g.restore()
    // Una copia sube flotando.
    const up = phase(b.t, 1.2 + i * 0.3, 1.4)
    if (up > 0 && up < 1) {
      b.g.globalAlpha = 1 - up
      write(b, emoji, x + Math.sin(up * 6 + i) * 24, m.h / 2 + 40 - up * 340, 52 + 30 * hash(i), b.ink)
      b.g.globalAlpha = 1
    }
  })
}

DRAW['ms-voice'] = (b) => {
  fit(b, 900)
  const list = lines(b, ['<0:08', '>0:15', '<0:04']).slice(0, 5)
  const every = Math.max(0.5, b.title.graphic?.interval ?? 1.6)
  list.forEach((line, i) => {
    const mine = line.startsWith('>')
    const length = line.replace(/^[<>]\s*/, '')
    const p = phase(b.t, 0.2 + i * every, 0.5)
    if (p <= 0) return
    const k = overshoot(p)
    const playing = phase(b.t, 0.8 + i * every, every)
    b.g.save()
    b.g.translate(mine ? 110 : -110, (i - (list.length - 1) / 2) * 170)
    b.g.scale(k, k)
    card(b, 0, 0, 640, 140, 54, mine ? b.accent : b.panel)
    const ink = mine ? over(b.accent) : b.ink
    glyph(b, playing > 0 && playing < 1 ? 'pause' : 'play', -258, 0, 54, ink, 2.4, ink)
    for (let n = 0; n < 30; n++) {
      const h = 12 + 56 * Math.abs(Math.sin(n * 1.9 + i) * Math.cos(n * 0.7))
      pill(b, -190 + n * 13, 0, 6, h, n / 30 < playing ? ink : rgba(ink, 0.3))
    }
    write(b, length, 286, 2, 34, ink, 700, 'right')
    b.g.restore()
  })
}

DRAW['ms-group'] = (b) => {
  fit(b, 940)
  const title = rows(b.title.text)[0] ?? 'Equipo creativo'
  const list = cells(b, ['Luis|¿Listos?', 'Marta|Un minuto', 'Pedro|Yo ya estoy', 'Sofi|¡Vamos! 💪']).slice(0, 6)
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1.1)
  card(b, 0, -((list.length - 1) * 85) - 120, 760, 110, 55)
  write(b, title, 0, -((list.length - 1) * 85) - 118, fitted(b, title, 44, 680), b.ink)
  list.forEach(([who = '', what = ''], i) => {
    const p = phase(b.t, 0.4 + i * every, 0.5)
    if (p <= 0) return
    const y = (i - (list.length - 1) / 2) * 170 + 30
    const w = Math.min(680, Math.max(wide(b, what, 40, 600), wide(b, who, 30, 800)) + 70)
    b.g.save()
    b.g.translate(-320, y)
    const k = overshoot(p)
    b.g.scale(k, k)
    face(b, i, -60, 20, 46, who)
    card(b, 10 + w / 2, 0, w, 140, 42)
    write(b, who, 44, -30, 30, ['#e8590c', '#7048e8', '#0ca678', '#d6336c', '#1971c2'][i % 5], 800, 'left')
    write(b, what, 44, 28, fitted(b, what, 40, w - 60, 600), b.ink, 600, 'left')
    b.g.restore()
  })
}

DRAW['ms-email'] = (b) => {
  fit(b, 940)
  const [subject = '', from = ''] = rows(b.title.text)
  const body = lines(b, ['Hola,', 'Ya salió tu paquete.', 'Llega el viernes.']).slice(0, 5)
  const arrive = springy(phase(b.t, 0.15, 1))
  const open = expoInOut(phase(b.t, 1.5, 0.8))
  b.g.translate(0, (1 - arrive) * -500)
  const h = 190 + (170 + body.length * 66) * open
  card(b, 0, 0, 880, h, 44)
  const top = -h / 2 + 95
  card(b, -356, top, 108, 108, 54, b.accent)
  glyph(b, 'mail', -356, top, 56, over(b.accent), 2.4)
  write(b, from, -276, top - 24, fitted(b, from, 32, 640, 600), soft(b), 600, 'left')
  write(b, subject, -276, top + 26, fitted(b, subject, 40, 660), b.ink, 800, 'left')
  if (open <= 0) return
  pill(b, 0, top + 90, 800, 2, rgba(b.ink, 0.12))
  body.forEach((line, i) => {
    const seen = phase(b.t, 1.9 + i * 0.25, 0.4)
    b.g.globalAlpha = seen
    write(b, line, -396, top + 150 + i * 66 + (1 - seen) * 20, fitted(b, line, 38, 790, 600), b.ink, 600, 'left')
  })
  b.g.globalAlpha = 1
}

DRAW['ms-comments'] = (b) => {
  fit(b, 900)
  const list = cells(b, ['ana|Increíble 😍', 'juan_m|¿Dónde se compra?', 'carla|Lo necesito', 'pedro|🔥🔥🔥', 'sofi|Ya pedí el mío'])
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.8)
  const count = Math.max(0, (b.t - 0.3) / every)
  write(b, b.title.text, 0, -420, 52, '#ffffff')
  for (let n = Math.floor(count); n >= 0 && n > count - 5; n--) {
    const [who = '', what = ''] = list[n % list.length]
    const age = count - n
    const k = overshoot(clamp(age * 2.2))
    const y = 320 - (Math.floor(count) - n - 1 + expoOut(clamp((count - Math.floor(count)) * 2.2))) * 150
    b.g.save()
    b.g.translate(0, y)
    b.g.scale(Math.max(0.001, k), Math.max(0.001, k))
    b.g.globalAlpha *= clamp(5 - age)
    card(b, 0, 0, 800, 130, 65)
    face(b, n, -332, 0, 44, who)
    write(b, who, -268, -26, 28, soft(b), 700, 'left')
    write(b, what, -268, 24, fitted(b, what, 38, 580, 600), b.ink, 600, 'left')
    glyph(b, 'heart', 350, 0, 40, '#ff3b6b', 2.4)
    b.g.restore()
  }
}

// ---------- Calendario ----------

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const plain = (v: string) => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** En qué día cae el 1 (0 = lunes) y cuántos días tiene el mes escrito como «Diciembre 2026». */
function month(title: string): [number, number] {
  const text = plain(title)
  const m = MONTHS.findIndex((name) => text.includes(name.slice(0, 3)))
  const year = Number(/\d{4}/.exec(text)?.[0]) || new Date().getFullYear()
  const index = m < 0 ? new Date().getMonth() : m
  return [(new Date(year, index, 1).getDay() + 6) % 7, new Date(year, index + 1, 0).getDate()]
}

DRAW['cal-month'] = (b) => {
  fit(b, 900)
  const title = rows(b.title.text)[0] ?? 'Diciembre 2026'
  const [first, days] = month(title)
  const marked = Math.max(1, Math.min(days, Math.round(b.value || 18)))
  const k = springy(phase(b.t, 0.1, 1))
  b.g.scale(k, k)
  card(b, 0, 0, 820, 900, 54)
  card(b, 0, -374, 820, 152, 54, b.accent)
  write(b, title, 0, -372, fitted(b, title, 60, 740), over(b.accent))
  const cell = (n: number): [number, number] => [-330 + (n % 7) * 110, -170 + Math.floor(n / 7) * 94]
  ;['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d, i) => write(b, d, -330 + i * 110, -252, 30, soft(b), 700))
  const pick = expoOut(phase(b.t, 1.4, 0.5))
  for (let d = 1; d <= days; d++) {
    const [x, y] = cell(first + d - 1)
    const seen = phase(b.t, 0.3 + d * 0.02, 0.3)
    b.g.globalAlpha = seen
    if (d === marked && pick > 0) {
      pill(b, x, y, 84 * overshoot(pick), 84 * overshoot(pick), b.accent)
      write(b, String(d), x, y + 2, 38, over(b.accent))
    } else write(b, String(d), x, y + 2, 34, b.ink, 600)
  }
  b.g.globalAlpha = 1
  const note = rows(b.second)[0] ?? ''
  const shown = springy(phase(b.t, 2, 0.9))
  if (note && shown > 0) {
    b.g.save()
    b.g.translate(0, 388 + (1 - shown) * 200)
    card(b, 0, 0, 740, 96, 48, b.ink)
    write(b, `${marked} · ${note}`, 0, 2, fitted(b, `${marked} · ${note}`, 36, 680), b.panel)
    b.g.restore()
  }
}

DRAW['cal-flip'] = (b) => {
  fit(b, 700, 800)
  const name = rows(b.title.text)[0] ?? 'DIC'
  const target = Math.max(1, Math.round(b.value || 18))
  const p = expoInOut(phase(b.t, 0.3, 2))
  const from = Math.max(1, target - 9)
  const at = from + (target - from) * p
  const day = Math.floor(at)
  const turn = at - day
  card(b, 0, -20, 520, 540, 54)
  card(b, 0, -220, 520, 140, 54, b.accent)
  write(b, name, 0, -218, 62, over(b.accent))
  write(b, String(Math.min(target, day + (turn > 0 ? 1 : 0))), 0, 70, 260, b.ink)
  // La hoja de encima se levanta y deja ver la siguiente.
  if (turn > 0.01 && p < 1) {
    b.g.save()
    b.g.translate(0, -150)
    b.g.scale(1, Math.max(0.01, 1 - turn))
    card(b, 0, 200, 520, 400, 30)
    write(b, String(day), 0, 220, 260, b.ink)
    b.g.restore()
  }
  for (const x of [-150, 150]) pill(b, x, -290, 36, 86, b.ink, 18)
  const note = rows(b.second)[0] ?? ''
  const shown = springy(phase(b.t, 2.4, 0.9))
  write(b, note, 0, 330 + (1 - shown) * 90, fitted(b, note, 54, 640), '#ffffff')
}

DRAW['cal-week'] = (b) => {
  fit(b, 1300, 760)
  const events = cells(b, ['Lun|9:00|Reunión', 'Mar|11:30|Grabación', 'Jue|15:00|Entrega', 'Vie|18:00|Lanzamiento'])
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie']
  card(b, 0, 0, 1260, 720, 48)
  write(b, b.title.text, -580, -296, 52, b.ink, 800, 'left')
  days.forEach((d, i) => {
    const x = -488 + i * 244
    write(b, d, x, -210, 34, soft(b), 700)
    pill(b, x, 70, 228, 480, rgba(b.ink, 0.05), 26)
  })
  events.forEach(([day = '', hour = '', what = ''], n) => {
    const i = Math.max(0, days.findIndex((d) => plain(d) === plain(day).slice(0, 3)))
    const row = events.slice(0, n).filter(([other = '']) => plain(other) === plain(day)).length
    const k = Math.max(0, overshoot(phase(b.t, 0.6 + n * 0.35, 0.6)))
    b.g.save()
    b.g.translate(-488 + i * 244, -80 + row * 160)
    b.g.scale(k, k)
    card(b, 0, 0, 212, 140, 22, b.accent)
    write(b, hour, 0, -28, 38, over(b.accent))
    write(b, what, 0, 28, fitted(b, what, 28, 192, 600), over(b.accent), 600)
    b.g.restore()
  })
}

DRAW['cal-agenda'] = (b) => {
  fit(b, 900)
  const events = cells(b, ['09:00|Café con el equipo', '11:00|Grabación', '14:00|Edición', '17:30|Publicar']).slice(0, 6)
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.7)
  const top = -(events.length * 150 + 130) / 2
  write(b, b.title.text, -400, top + 60, 72, '#ffffff', 800, 'left')
  events.forEach(([hour = '', what = ''], i) => {
    const k = springy(phase(b.t, 0.3 + i * every, 0.9))
    if (k <= 0) return
    const y = top + 200 + i * 150
    b.g.save()
    b.g.translate((1 - k) * 700, 0)
    card(b, 0, y, 820, 128, 34)
    pill(b, -386, y, 14, 76, b.accent)
    write(b, hour, -340, y + 2, 44, b.accent, 800, 'left')
    write(b, what, -170, y + 2, fitted(b, what, 42, 540, 600), b.ink, 600, 'left')
    b.g.restore()
  })
}

DRAW['cal-event'] = (b) => {
  fit(b, 860)
  const [title = '', date = ''] = rows(b.title.text)
  const [hour = '8:00 p. m.', place = 'Salón principal', action = 'Confirmar'] = lines(b, [])
  const k = springy(phase(b.t, 0.1, 1))
  b.g.scale(k, k)
  card(b, 0, 0, 760, 760, 56)
  card(b, 0, -260, 760, 240, 56, b.accent)
  glyph(b, 'calendar', 0, -300, 90, over(b.accent), 2)
  write(b, date, 0, -206, fitted(b, date, 40, 690), over(b.accent), 700)
  write(b, title, 0, -66, fitted(b, title, 68, 690), b.ink)
  for (const [i, [icon, value]] of ([['clock', hour], ['map-pin', place]] as const).entries()) {
    const seen = expoOut(phase(b.t, 0.7 + i * 0.2, 0.6))
    b.g.globalAlpha = seen
    glyph(b, icon, -250, 50 + i * 80, 48, b.accent, 2.4)
    write(b, value, -190, 52 + i * 80, fitted(b, value, 40, 480, 600), b.ink, 600, 'left')
  }
  b.g.globalAlpha = 1
  const done = b.t > 3
  const press = 1 - 0.1 * Math.sin(clamp((b.t - 2.8) / 0.35) * Math.PI)
  b.g.save()
  b.g.translate(0, 278)
  b.g.scale(press, press)
  card(b, 0, 0, 640, 110, 55, done ? b.ink : b.accent)
  write(b, done ? '✓ Confirmado' : action, 0, 2, 40, done ? b.panel : over(b.accent))
  b.g.restore()
}

DRAW['cal-countdown'] = (b) => {
  fit(b, 700, 760)
  const total = Math.max(0, Math.round(b.value || 12))
  const p = expoInOut(phase(b.t, 0.3, 2.2))
  const shown = Math.round(total + (30 - total) * (1 - p))
  const g = b.g
  write(b, b.title.text, 0, -310, 66, '#ffffff')
  g.lineCap = 'round'
  g.lineWidth = 34
  g.strokeStyle = 'rgba(255,255,255,0.16)'
  g.beginPath()
  g.arc(0, 0, 240, 0, TAU)
  g.stroke()
  g.strokeStyle = b.accent
  g.beginPath()
  g.arc(0, 0, 240, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, 1 - p * (1 - Math.min(1, total / 30))))
  g.stroke()
  write(b, String(shown), 0, -14, 220, '#ffffff')
  write(b, shown === 1 ? 'día' : 'días', 0, 118, 48, 'rgba(255,255,255,0.7)', 600)
  const note = rows(b.second)[0] ?? ''
  write(b, note, 0, 330, fitted(b, note, 52, 640), b.accent)
}

DRAW['cal-todo'] = (b) => {
  fit(b, 840)
  const tasks = lines(b, ['Escribir el guion', 'Grabar', 'Editar', 'Publicar']).slice(0, 6)
  const every = Math.max(0.4, b.title.graphic?.interval ?? 0.9)
  const h = tasks.length * 120 + 220
  const k = springy(phase(b.t, 0.1, 1))
  b.g.scale(k, k)
  card(b, 0, 0, 780, h, 48)
  write(b, b.title.text, -330, -h / 2 + 80, 56, b.ink, 800, 'left')
  const ticked = tasks.filter((_, i) => b.t > 1.2 + i * every).length
  write(b, `${ticked}/${tasks.length}`, 330, -h / 2 + 80, 40, b.accent, 800, 'right')
  tasks.forEach((task, i) => {
    const y = -h / 2 + 190 + i * 120
    const done = overshoot(phase(b.t, 1.2 + i * every, 0.4))
    const on = b.t > 1.2 + i * every
    pill(b, -300, y, 66, 66, on ? b.accent : rgba(b.ink, 0.1), 20)
    if (on) glyph(b, 'check', -300, y, 44 * Math.max(0.001, done), over(b.accent), 3.4)
    const size = fitted(b, task, 42, 520, 600)
    write(b, task, -236, y + 2, size, on ? soft(b) : b.ink, 600, 'left')
    if (on) pill(b, -236 + (wide(b, task, size, 600) * clamp(done)) / 2, y + 4, wide(b, task, size, 600) * clamp(done), 4, soft(b))
  })
}

DRAW['cal-timeline'] = (b) => {
  fit(b, 1300, 640)
  const marks = cells(b, ['Ene|Idea', 'Mar|Prototipo', 'Jun|Pruebas', 'Dic|Lanzamiento']).slice(0, 6)
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.8)
  const gap = 1100 / Math.max(1, marks.length - 1)
  write(b, b.title.text, 0, -240, 60, '#ffffff')
  const reach = Math.min(1, Math.max(0, (b.t - 0.3) / (every * Math.max(1, marks.length - 1))))
  pill(b, 0, 0, 1100, 10, 'rgba(255,255,255,0.2)')
  pill(b, -550 + 550 * reach, 0, 1100 * reach, 10, b.accent)
  marks.forEach(([when = '', what = ''], i) => {
    const k = Math.max(0, overshoot(phase(b.t, 0.3 + i * every, 0.5)))
    if (k <= 0) return
    const x = -550 + i * gap
    b.g.save()
    b.g.translate(x, 0)
    b.g.scale(k, k)
    pill(b, 0, 0, 54, 54, b.accent)
    const up = i % 2 ? 1 : -1
    card(b, 0, up * 120, Math.min(260, gap + 40), 130, 30)
    write(b, when, 0, up * 120 - 24, 40, b.accent)
    write(b, what, 0, up * 120 + 30, fitted(b, what, 32, Math.min(240, gap + 20), 600), b.ink, 600)
    b.g.restore()
  })
}

DRAW['cal-booking'] = (b) => {
  fit(b, 840)
  const hours = lines(b, ['9:00', '10:30', '12:00', '15:00', '16:30', '18:00']).slice(0, 9)
  const chosen = Math.max(1, Math.min(hours.length, Math.round(b.value || 3))) - 1
  const lineCount = Math.ceil(hours.length / 3)
  const h = lineCount * 140 + 330
  const k = springy(phase(b.t, 0.1, 1))
  b.g.scale(k, k)
  card(b, 0, 0, 780, h, 48)
  write(b, b.title.text, 0, -h / 2 + 80, fitted(b, b.title.text, 52, 700), b.ink)
  const picked = b.t > 1.8
  hours.forEach((hour, i) => {
    const x = ((i % 3) - 1) * 238
    const y = -h / 2 + 200 + Math.floor(i / 3) * 140
    const s = Math.max(0, overshoot(phase(b.t, 0.4 + i * 0.08, 0.5)))
    const press = i === chosen ? 1 - 0.12 * Math.sin(clamp((b.t - 1.6) / 0.35) * Math.PI) : 1
    b.g.save()
    b.g.translate(x, y)
    b.g.scale(s * press, s * press)
    pill(b, 0, 0, 214, 108, picked && i === chosen ? b.accent : rgba(b.ink, 0.08), 28)
    write(b, hour, 0, 2, 40, picked && i === chosen ? over(b.accent) : b.ink)
    b.g.restore()
  })
  const confirm = springy(phase(b.t, 2.3, 0.9))
  if (confirm > 0) {
    const label = `✓ Reservado a las ${hours[chosen]}`
    card(b, 0, h / 2 - 76 + (1 - confirm) * 60, 700 * confirm, 96, 48, b.ink)
    write(b, label, 0, h / 2 - 74 + (1 - confirm) * 60, fitted(b, label, 36, 640 * confirm), b.panel)
  }
}
