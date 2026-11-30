/**
 * Listas de notificaciones que se transforman: de icono a lista, de píldora a tarjeta, pila en
 * 3D, rueda, cambios de orden, deslizar, imán, volteo y centro de avisos.
 */
import { appOf } from '../model/apps'
import { appIcon } from './appicons'
import { clamp, DRAW, hash, rgba, type Brush } from './elements'
import { list, notice, ownApp, skin } from './notifications'
import { expoInOut, expoOut, fitted, overshoot, phase, pill, rows, springy, step, write } from './stage'

const fit = (b: Brush, design = 960) => {
  const s = Math.min(1, (b.frame.w * 0.95) / design)
  b.g.scale(s, s)
}
/** Que quepan `n` avisos uno debajo de otro, también en un cuadro apaisado. */
const column = (b: Brush, n: number, design = 960, extra = 0) => {
  const s = Math.min(1, (b.frame.w * 0.95) / design, (b.frame.h * 0.94) / (n * 206 + extra))
  b.g.scale(s, s)
}
const mix = (a: number, z: number, k: number) => a + (z - a) * k
const THREE = ['whatsapp|Ana|¿Nos vemos?', 'instagram|carla|le gustó tu foto', 'youtube|Tu Canal|Video nuevo']
const SIX = [...THREE, 'gmail|Equipo|Acta lista', 'tiktok|TikTok|Eres tendencia', 'calendario|Reunión|A las 4']

DRAW['nt-morph'] = (b) => {
  const items = list(b, THREE, 4)
  column(b, items.length)
  const first = items[0]
  const wide = expoInOut(phase(b.t, 0.9, 0.7))
  const many = expoInOut(phase(b.t, 2.4, 0.8))
  const born = Math.max(0, overshoot(phase(b.t, 0.1, 0.6)))
  const top = -((items.length - 1) * 103) * many
  // El icono se estira hasta ser un aviso y de él salen los demás.
  for (let i = items.length - 1; i > 0; i--) {
    if (many <= 0.01) break
    b.g.save()
    b.g.translate(0, top + i * 206 * many)
    b.g.scale(0.9 + 0.1 * many, 0.9 + 0.1 * many)
    b.g.globalAlpha *= clamp(many * 1.4)
    notice(b, 0, 0, items[i].app, items[i].who, items[i].what)
    b.g.restore()
  }
  b.g.save()
  b.g.translate(0, top)
  if (wide >= 1) notice(b, 0, 0, first.app, first.who, first.what)
  else {
    const w = mix(170, 900, wide) * born
    const h = mix(170, 190, wide) * born
    if (w > 1) {
      skin(b, first.app).card(0, 0, w, h, mix(60, 44, wide))
      appIcon(b, first.app.id, mix(0, -356, wide), 0, mix(150, 116, wide) * born)
      const seen = clamp((wide - 0.6) * 2.5)
      if (seen > 0) {
        b.g.globalAlpha *= seen
        write(b, first.who, -268, -8, 40, skin(b, first.app).ink, 800, 'left')
        write(b, first.what, -268, 46, 34, skin(b, first.app).soft, 600, 'left')
      }
    }
  }
  b.g.restore()
}

DRAW['nt-pill'] = (b) => {
  fit(b)
  const [who = '', what = ''] = rows(b.title.text)
  const app = ownApp(b)
  const open = expoInOut(phase(b.t, 1.2, 0.7))
  const born = Math.max(0, overshoot(phase(b.t, 0.15, 0.6)))
  if (born <= 0) return
  const look = skin(b)
  const w = mix(420, 880, open)
  const h = mix(120, 340, open)
  b.g.scale(born, born)
  look.card(0, 0, w, h, mix(60, 54, open))
  const y = mix(0, -74, open)
  appIcon(b, app.id, -w / 2 + mix(68, 90, open), y, mix(84, 116, open))
  write(b, who, -w / 2 + mix(130, 170, open), mix(2, -98, open), fitted(b, who, mix(38, 42, open), w - 220), look.ink, 800, 'left')
  const seen = clamp((open - 0.5) * 2)
  if (seen <= 0) return
  b.g.globalAlpha *= seen
  write(b, what, -w / 2 + 170, -44, fitted(b, what, 34, w - 220, 600), look.soft, 600, 'left')
  const buttons = rows(b.second)
  for (const [i, x] of [-210, 210].entries()) {
    const press = i === 0 ? 1 - 0.1 * Math.sin(clamp((b.t - 3) / 0.35) * Math.PI) : 1
    b.g.save()
    b.g.translate(x, 90 + (1 - seen) * 40)
    b.g.scale(press, press)
    pill(b, 0, 0, 390, 96, i === 0 ? '#0a84ff' : rgba(look.ink === '#ffffff' ? '#ffffff' : '#000000', 0.1), 30)
    write(b, buttons[i] ?? ['Responder', 'Luego'][i], 0, 2, 36, i === 0 ? '#ffffff' : look.ink)
    b.g.restore()
  }
}

DRAW['nt-depth'] = (b) => {
  fit(b)
  const items = list(b, SIX, 6)
  const n = items.length
  const { index, age } = step(b, n, 1.2)
  const move = expoInOut(clamp(age / 0.55))
  const pos = index === 0 && b.t < 1.2 ? 0 : index - 1 + move
  const enter = expoOut(phase(b.t, 0, 0.8))
  // Los de atrás son más pequeños y están más arriba; el de delante se va hacia la cámara.
  for (let k = Math.min(5, n) - 1; k >= -1; k--) {
    const slot = k + Math.ceil(pos) - pos
    const i = (((Math.ceil(pos) + k) % n) + n) % n
    const front = slot < 0
    const s = front ? 1 - slot * 0.45 : 1 - slot * 0.11
    const alpha = front ? clamp(1 + slot * 1.6) : clamp(1 - slot * 0.2)
    if (alpha <= 0.02) continue
    b.g.save()
    b.g.translate(0, (front ? -slot * 320 : -slot * 120) + 60 + (1 - enter) * 300)
    b.g.scale(s, s)
    b.g.globalAlpha *= alpha
    notice(b, 0, 0, items[i].app, items[i].who, items[i].what)
    b.g.restore()
  }
}

DRAW['nt-wheel'] = (b) => {
  fit(b)
  const items = list(b, SIX, 8)
  const n = items.length
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.9)
  const turn = Math.floor(b.t / every)
  const pos = turn + expoInOut(clamp((b.t - turn * every) / 0.45))
  for (let k = -3; k <= 3; k++) {
    const slot = k + Math.floor(pos) - pos
    const angle = slot * 0.46
    if (Math.abs(angle) > 1.4) continue
    const i = (((Math.floor(pos) + k) % n) + n) % n
    const near = Math.max(0, 1 - Math.abs(slot))
    b.g.save()
    b.g.translate(near * 40, Math.sin(angle) * 470)
    // Como en un tambor: arriba y abajo se ven aplastados y apagados.
    b.g.scale(0.86 + 0.14 * near, Math.cos(angle) * (0.86 + 0.14 * near))
    b.g.globalAlpha *= clamp(Math.cos(angle) ** 2 * (0.55 + 0.45 * near))
    notice(b, 0, 0, items[i].app, items[i].who, items[i].what)
    b.g.restore()
  }
}

DRAW['nt-shuffle'] = (b) => {
  const items = list(b, SIX.slice(0, 4), 5)
  column(b, items.length, 1200)
  const n = items.length
  const { index, age } = step(b, n * 4, 1.1)
  const move = expoInOut(clamp(age / 0.6))
  const rank = (i: number, round: number) => (((i + round) % n) + n) % n
  items.forEach((item, i) => {
    const from = rank(i, Math.max(0, index - 1))
    const to = rank(i, index)
    const place = index ? mix(from, to, move) : to
    const jumping = index > 0 && from > to ? Math.sin(move * Math.PI) : 0
    const k = springy(phase(b.t, 0.15 + i * 0.14, 0.9))
    b.g.save()
    b.g.translate(jumping * 180 + (1 - k) * 900, (place - (n - 1) / 2) * 206)
    b.g.scale(1 + jumping * 0.08, 1 + jumping * 0.08)
    notice(b, 0, 0, item.app, item.who, item.what)
    b.g.restore()
  })
}

DRAW['nt-swipe'] = (b) => {
  const items = list(b, SIX.slice(0, 4), 5)
  column(b, items.length)
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1.1)
  const gone = items.map((_, i) => expoInOut(phase(b.t, 1.2 + i * every, 0.55)))
  items.forEach((item, i) => {
    const above = gone.slice(0, i).reduce((sum, v) => sum + v, 0)
    const k = springy(phase(b.t, 0.15 + i * 0.12, 0.9))
    const away = gone[i]
    if (away >= 1) return
    b.g.save()
    b.g.translate((i % 2 ? 1 : -1) * away * 1300, (i - above - (items.length - 1) / 2) * 206 + (1 - k) * 500)
    b.g.rotate((i % 2 ? 1 : -1) * away * 0.18)
    notice(b, 0, 0, item.app, item.who, item.what)
    b.g.restore()
  })
}

DRAW['nt-magnet'] = (b) => {
  const items = list(b, SIX, 6)
  column(b, items.length, 1000)
  items.forEach((item, i) => {
    const p = springy(phase(b.t, 0.2 + i * 0.18, 1.2))
    const far = 1 - p
    const a = hash(i * 7 + 1) * Math.PI * 2
    b.g.save()
    b.g.translate(Math.cos(a) * far * 1300, (i - (items.length - 1) / 2) * 200 + Math.sin(a) * far * 900)
    b.g.rotate((hash(i + 3) - 0.5) * 2.4 * far)
    const s = 0.9 * (1 + far * 0.5)
    b.g.scale(s, s)
    b.g.globalAlpha *= clamp(p * 2.5)
    notice(b, 0, 0, item.app, item.who, item.what)
    b.g.restore()
  })
}

DRAW['nt-flip'] = (b) => {
  const items = list(b, THREE, 5)
  column(b, items.length)
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.8)
  items.forEach((item, i) => {
    const p = overshoot(phase(b.t, 0.2 + i * every, 0.7))
    if (phase(b.t, 0.2 + i * every, 0.7) <= 0) return
    b.g.save()
    b.g.translate(0, (i - (items.length - 1) / 2) * 206)
    b.g.scale(1, Math.max(0.02, Math.sin((clamp(p) * Math.PI) / 2) + (p > 1 ? p - 1 : 0)))
    notice(b, 0, 0, item.app, item.who, item.what)
    b.g.restore()
  })
}

DRAW['nt-center'] = (b) => {
  const s = Math.min(1, (b.frame.h * 0.94) / 1000, (b.frame.w * 0.94) / 980)
  b.g.scale(s, s)
  const items = list(b, [...THREE, 'clima|Tiempo|Lluvia en 20 min'], 4)
  const open = expoInOut(phase(b.t, 0.2, 0.9))
  const h = items.length * 206 + 150
  const look = skin(b, appOf('mensajes')!)
  b.g.translate(0, (1 - open) * -h)
  b.g.globalAlpha *= clamp(open * 1.5)
  look.card(0, 0, 980, h, 70)
  write(b, b.title.text || 'Notificaciones', -440, -h / 2 + 74, 56, look.ink, 800, 'left')
  pill(b, 390, -h / 2 + 74, 90, 62, '#ff3b30')
  write(b, String(items.length), 390, -h / 2 + 76, 34, '#ffffff')
  items.forEach((item, i) => {
    const k = springy(phase(b.t, 0.8 + i * 0.25, 0.9))
    b.g.save()
    b.g.translate((1 - k) * 700, -h / 2 + 245 + i * 206)
    b.g.globalAlpha *= clamp(k * 2)
    notice(b, 0, 0, item.app, item.who, item.what)
    b.g.restore()
  })
}
