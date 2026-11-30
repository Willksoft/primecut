/** Llamadas y mensajes de voz. El texto es el nombre; las fotos, las caras. */
import { back, card, clamp, dot, DRAW, icon, over, plain, rect, rgba, shadow, TAU, text, type Brush } from './elements'
import { appear, face, glass, idle, lines, onGlass, photo, photoCount, rounded, spring, wrapIndex } from './kit'

const WHITE = '#ffffff'
const RED = '#ff3b30'
const GREEN = '#30d158'
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function round(b: Brush, name: string, x: number, y: number, r: number, fill: string, color = WHITE, turn = 0): void {
  shadow(b, 22, rgba('#000000', 0.3), 8)
  dot(b, x, y, r, fill)
  plain(b)
  b.g.save()
  b.g.translate(x, y)
  b.g.rotate(turn)
  icon(b, name, 0, 0, r * 0.95, color, 2.2)
  b.g.restore()
}

function rings(b: Brush, x: number, y: number, r: number, color: string): void {
  for (let i = 0; i < 3; i++) {
    const p = (b.t * 0.7 + i / 3) % 1
    b.g.beginPath()
    b.g.arc(x, y, r + p * 110, 0, TAU)
    b.g.strokeStyle = rgba(color, (1 - p) * 0.55)
    b.g.lineWidth = 6
    b.g.stroke()
  }
}

/** La pantalla oscura de un teléfono, con la foto del contacto difuminada detrás. */
function phone(b: Brush, w = 520, h = 1040): void {
  shadow(b, 60, 'rgba(0,0,0,0.5)', 24)
  rect(b, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 94, '#202126')
  plain(b)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-w / 2, -h / 2, w, h, 80)
  b.g.clip()
  rect(b, -w / 2, -h / 2, w, h, 0, '#0b0c10')
  b.g.filter = `blur(${36 * b.u}px)`
  photo(b, 0, 0, 0, w * 1.2, h * 1.1, 0)
  b.g.filter = 'none'
  rect(b, -w / 2, -h / 2, w, h, 0, 'rgba(0,0,0,0.5)')
  b.g.restore()
  rect(b, -78, -h / 2 + 18, 156, 44, 22, '#000000')
}

DRAW['call-incoming'] = (b) => {
  const answered = b.t > 2.6
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    phone(b)
    text(b, answered ? clock(b.t - 2.6) : b.second || 'Llamada entrante…', 0, -364, 32, 'rgba(255,255,255,0.75)', 600)
    text(b, b.title.text, 0, -306, 54, WHITE, 800)
    if (!answered) rings(b, 0, -100, 118, WHITE)
    face(b, 0, 0, -100, 118, b.title.text)
    const shake = !answered && b.t % 1.2 < 0.5 ? Math.sin(b.t * 50) * 0.18 : 0
    const press = b.t > 2.4 && b.t < 2.6 ? 0.85 : 1
    const middle = answered ? spring((b.t - 2.6) / 0.7) : 0
    round(b, 'phone', -140 + 140 * middle, 340, 74, RED, WHITE, answered ? Math.PI * 0.75 : Math.PI * 0.75)
    if (!answered) round(b, 'phone', 140, 340, 74 * press, GREEN, WHITE, shake)
    else {
      ;['mic-off', 'grid-3x3', 'volume-2'].forEach((name, i) => {
        b.g.save()
        b.g.translate((i - 1) * 156, 170)
        if (appear(b, i, 2.7, 0.08, 'zoom')) round(b, name, 0, 0, 56, 'rgba(255,255,255,0.18)')
        b.g.restore()
      })
    }
  }
  b.g.restore()
}

DRAW['call-active'] = (b) => {
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    phone(b)
    text(b, b.title.text, 0, -330, 54, WHITE, 800)
    text(b, clock((b.value || 0) + b.t), 0, -272, 36, 'rgba(255,255,255,0.75)', 600)
    face(b, 0, 0, -80, 112, b.title.text)
    // La voz se mueve alrededor.
    for (let i = 0; i < 28; i++) {
      const h = 10 + 42 * Math.abs(Math.sin(b.t * 7 + i * 1.9) * Math.sin(b.t * 3 + i))
      rect(b, -190 + i * 14, 100 - h / 2, 7, h, 3.5, b.accent)
    }
    const keys = ['mic-off', 'grid-3x3', 'volume-2', 'plus', 'video', 'user']
    keys.forEach((name, i) => {
      b.g.save()
      b.g.translate(((i % 3) - 1) * 156, 220 + Math.floor(i / 3) * 140)
      if (appear(b, i, 0.3, 0.06, 'zoom')) round(b, name, 0, 0, 54, i === 2 && b.t > 1.8 ? WHITE : 'rgba(255,255,255,0.18)', i === 2 && b.t > 1.8 ? '#111312' : WHITE)
      b.g.restore()
    })
    round(b, 'phone', 0, 470, 56, RED, WHITE, Math.PI * 0.75)
  }
  b.g.restore()
}

DRAW['call-video'] = (b) => {
  const w = Math.min(b.frame.w * 0.9, 1240)
  const vertical = b.frame.w < b.frame.h
  const h = vertical ? Math.min(w * 1.5, 900) : w * 0.6
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    shadow(b, 60, 'rgba(0,0,0,0.5)', 22)
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 48), '#101116')
    plain(b)
    photo(b, 0, 0, 0, w, h, rounded(b, 48), 1.02)
    rect(b, -w / 2 + 26, -h / 2 + 26, 330, 66, 33, 'rgba(0,0,0,0.55)')
    dot(b, -w / 2 + 60, -h / 2 + 59, 10, RED)
    text(b, `${b.title.text} · ${clock(b.t)}`, -w / 2 + 84, -h / 2 + 61, 28, WHITE, 700, 'left')
    b.g.save()
    b.g.translate(w / 2 - 150, -h / 2 + 196)
    if (appear(b, 0, 0.5, 0, 'resorte')) {
      shadow(b, 30)
      rect(b, -122, -168, 244, 336, rounded(b, 30), '#000000')
      plain(b)
      photo(b, 1, 0, 0, 232, 324, rounded(b, 26))
    }
    b.g.restore()
    ;(['mic', 'video', 'screen-share', 'phone'] as const).forEach((name, i) => {
      b.g.save()
      b.g.translate((i - 1.5) * 150, h / 2 - 90)
      if (appear(b, i, 0.7, 0.08, 'rebote')) round(b, name, 0, 0, 54, name === 'phone' ? RED : 'rgba(0,0,0,0.55)', WHITE, name === 'phone' ? Math.PI * 0.75 : 0)
      b.g.restore()
    })
  }
  b.g.restore()
}

DRAW['call-group'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('Ana', 'Luis', 'Marta', 'Tú')
  const shown = names.slice(0, 6)
  const vertical = b.frame.w < b.frame.h
  const columns = vertical ? 2 : shown.length > 4 ? 3 : 2
  const rows = Math.ceil(shown.length / columns)
  const w = Math.min((Math.min(b.frame.w * 0.92, 1300) - (columns - 1) * 20) / columns, 520)
  const h = vertical ? w * 1.15 : Math.min(w * 0.66, 340)
  const speaking = Math.floor(b.t / 1.3) % shown.length
  shown.forEach((name, i) => {
    b.g.save()
    b.g.translate(((i % columns) - (columns - 1) / 2) * (w + 20), (Math.floor(i / columns) - (rows - 1) / 2) * (h + 20))
    if (appear(b, i, 0.1, 0.18, 'resorte')) {
      rect(b, -w / 2, -h / 2, w, h, rounded(b, 34), '#1c1e25')
      photo(b, i, 0, 0, w, h, rounded(b, 34))
      rect(b, -w / 2 + 16, h / 2 - 62, name.length * 16 + 40, 46, 23, 'rgba(0,0,0,0.6)')
      text(b, name, -w / 2 + 36, h / 2 - 38, 26, WHITE, 700, 'left')
      if (i === speaking && b.t > 1) {
        b.g.beginPath()
        b.g.roundRect(-w / 2, -h / 2, w, h, rounded(b, 34))
        b.g.strokeStyle = b.accent
        b.g.lineWidth = 7 + 3 * Math.abs(Math.sin(b.t * 9))
        b.g.stroke()
      }
    }
    b.g.restore()
  })
  if (b.title.text.trim()) {
    shadow(b, 16, 'rgba(0,0,0,0.6)')
    text(b, b.title.text, 0, -(rows * (h + 20)) / 2 - 46, 46, WHITE, 800)
    plain(b)
  }
}

DRAW['call-island'] = (b) => {
  const open = spring((b.t - 0.4) / 0.9)
  const taken = b.t > 2.6
  const w = taken ? 760 - 380 * spring((b.t - 2.6) / 0.8) : 240 + 520 * open
  const h = taken ? 150 - 56 * spring((b.t - 2.6) / 0.8) : 76 + 74 * open
  b.g.save()
  if (appear(b, 0, 0, 0, 'bajar')) {
    shadow(b, 40, 'rgba(0,0,0,0.45)', 16)
    rect(b, -w / 2, -h / 2, w, h, h / 2, '#000000')
    plain(b)
    if (!taken && open > 0.7) {
      face(b, 0, -w / 2 + 78, 0, 50, b.title.text)
      text(b, b.second || 'móvil', -w / 2 + 146, -26, 24, 'rgba(255,255,255,0.6)', 600, 'left')
      text(b, b.title.text, -w / 2 + 146, 20, 34, WHITE, 800, 'left')
      round(b, 'phone', w / 2 - 190, 0, 46, RED, WHITE, Math.PI * 0.75)
      round(b, 'phone', w / 2 - 80, 0, 46, GREEN)
    } else if (taken) {
      icon(b, 'phone', -w / 2 + 52, 0, 38, GREEN, 2.4)
      text(b, clock(b.t - 2.6), -w / 2 + 92, 2, 32, GREEN, 800, 'left')
      for (let i = 0; i < 7; i++) {
        const tall = 10 + 38 * Math.abs(Math.sin(b.t * 8 + i * 1.4))
        rect(b, w / 2 - 120 + i * 13, -tall / 2, 7, tall, 3.5, GREEN)
      }
    }
  }
  b.g.restore()
}

DRAW['call-ended'] = (b) => {
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    card(b, 600, 560, rounded(b, 56))
    face(b, 0, 0, -130, 88, b.title.text)
    text(b, b.title.text, 0, 6, 46, b.ink, 800)
    text(b, b.second || 'Llamada finalizada · 04:32', 0, 62, 28, rgba(b.ink, 0.65), 600)
    ;[['message-circle', 'Mensaje'], ['phone', 'Llamar'], ['video', 'Video']].forEach(([name, label], i) => {
      b.g.save()
      b.g.translate((i - 1) * 170, 160)
      if (appear(b, i, 0.5, 0.12, 'rebote')) {
        round(b, name, 0, 0, 54, i === 1 ? b.accent : rgba(b.ink, 0.1), i === 1 ? over(b.accent) : b.ink)
        text(b, label, 0, 82, 24, b.ink, 600)
      }
      b.g.restore()
    })
  }
  b.g.restore()
}

DRAW['call-banner'] = (b) => {
  const w = Math.min(b.frame.w * 0.92, 860)
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'bajar')) {
    glass(b, -w / 2, -90, w, 180, 60)
    rings(b, -w / 2 + 94, 0, 56, b.accent)
    face(b, 0, -w / 2 + 94, 0, 58, b.title.text)
    onGlass(b, () => {
      text(b, b.title.text, -w / 2 + 176, -24, 36, WHITE, 800, 'left')
      text(b, b.second || 'te está llamando', -w / 2 + 176, 28, 28, WHITE, 500, 'left')
    })
    round(b, 'phone', w / 2 - 200, 0, 52, RED, WHITE, Math.PI * 0.75)
    round(b, 'phone', w / 2 - 80, 0, 52, GREEN, WHITE, b.t % 1.2 < 0.5 ? Math.sin(b.t * 50) * 0.18 : 0)
  }
  b.g.restore()
}

DRAW['call-glass'] = (b) => {
  b.g.save()
  if (appear(b, 0, 0, 0, 'resorte')) {
    glass(b, -300, -380, 600, 760, 80)
    rings(b, 0, -160, 104, WHITE)
    face(b, 0, 0, -160, 104, b.title.text)
    onGlass(b, () => {
      text(b, b.title.text, 0, 20, 52, WHITE, 800)
      text(b, b.second || 'Llamada de FaceTime…', 0, 80, 28, WHITE, 500)
    })
    ;[['phone', -130, RED], ['phone', 130, GREEN]].forEach(([name, x, fill], i) => {
      glass(b, Number(x) - 76, 180, 152, 152, 76, String(fill), 3.8)
      b.g.save()
      b.g.translate(Number(x), 256)
      b.g.rotate(i === 0 ? Math.PI * 0.75 : b.t % 1.2 < 0.5 ? Math.sin(b.t * 50) * 0.18 : 0)
      icon(b, String(name), 0, 0, 74, WHITE, 2.2)
      b.g.restore()
    })
  }
  b.g.restore()
}

DRAW['call-voice'] = (b) => {
  const total = Math.max(2, b.value || 12)
  const p = clamp((b.t - 0.6) / Math.min(total, 6))
  const w = Math.min(b.frame.w * 0.9, 820)
  b.g.save()
  if (appear(b, 0, 0, 0, 'resorte')) {
    card(b, w, 180, 60)
    face(b, 0, -w / 2 + 90, 0, 54, b.title.text)
    round(b, p > 0 && p < 1 ? 'pause' : 'play', -w / 2 + 206, 0, 44, b.accent, over(b.accent))
    const bars = 40
    const start = -w / 2 + 280
    const room = w - 320
    for (let i = 0; i < bars; i++) {
      const tall = 14 + 74 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))
      const grow = back((b.t - 0.1 - i * 0.012) / 0.4)
      rect(b, start + (i * room) / bars, -14 - (tall * grow) / 2, room / bars - 6, tall * grow, 4, i / bars < p ? b.accent : rgba(b.ink, 0.25))
    }
    text(b, clock(total * p), start, 56, 24, rgba(b.ink, 0.6), 600, 'left')
    text(b, b.title.text, w / 2 - 40, 56, 24, rgba(b.ink, 0.6), 600, 'right')
  }
  b.g.restore()
}

DRAW['call-contacts'] = (b) => {
  const names = lines(b.second).map((l) => l.split('|')).slice(0, 5)
  if (!names.length) names.push(['Ana Pérez', 'móvil'], ['Luis García', 'casa'], ['Marta Díaz', 'trabajo'], ['Pedro Ruiz', 'móvil'])
  const w = 640
  const h = names.length * 140 + 160
  const chosen = b.t > 1.8 ? Math.min(1, names.length - 1) : -1
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, w, h, rounded(b, 52))
    text(b, b.title.text, -w / 2 + 44, -h / 2 + 72, 46, b.ink, 800, 'left')
    names.forEach(([name, kind = ''], i) => {
      const y = -h / 2 + 190 + i * 140
      b.g.save()
      b.g.translate(0, y)
      if (appear(b, i, 0.25, 0.14, 'derecha')) {
        if (i === chosen) rect(b, -w / 2 + 18, -64, w - 36, 128, 34, rgba(b.accent, 0.35))
        face(b, i, -w / 2 + 96, 0, 48, name)
        text(b, name, -w / 2 + 166, -18, 32, b.ink, 800, 'left')
        text(b, kind, -w / 2 + 166, 26, 24, rgba(b.ink, 0.6), 600, 'left')
        round(b, 'phone', w / 2 - 86, 0, 38, i === chosen ? GREEN : rgba(b.ink, 0.1), i === chosen ? WHITE : b.ink)
      }
      b.g.restore()
    })
  }
  b.g.restore()
}

DRAW['call-chatphone'] = (b) => {
  const messages = lines(b.second)
  if (!messages.length) messages.push('Hola 👋', '*¡Hola! ¿Todo bien?', 'Mira lo que hice', '*📷', '¡Qué pasada!')
  const w = 520
  const h = 1040
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    shadow(b, 60, 'rgba(0,0,0,0.45)', 24)
    rect(b, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 94, '#202126')
    plain(b)
    rect(b, -w / 2, -h / 2, w, h, 80, b.panel)
    rect(b, -78, -h / 2 + 18, 156, 44, 22, '#000000')
    face(b, 0, -w / 2 + 70, -h / 2 + 116, 34, b.title.text)
    text(b, b.title.text, -w / 2 + 120, -h / 2 + 106, 32, b.ink, 800, 'left')
    text(b, 'en línea', -w / 2 + 120, -h / 2 + 142, 20, rgba(b.ink, 0.55), 600, 'left')
    let y = -h / 2 + 220
    messages.slice(0, 7).forEach((raw, i) => {
      const age = b.t - 0.5 - i * 0.75
      if (age <= 0) return
      const mine = raw.startsWith('*')
      const value = raw.replace(/^\*/, '')
      const isPhoto = value === '📷'
      b.g.font = `600 28px "DM Sans Variable", "Segoe UI Emoji", sans-serif`
      const wide = isPhoto ? 260 : Math.min(w - 100, b.g.measureText(value).width + 56)
      const tall = isPhoto ? 200 : 74
      const x = mine ? w / 2 - 30 - wide : -w / 2 + 30
      b.g.save()
      b.g.translate(mine ? x + wide : x, y + tall)
      const p = spring(age / 0.6)
      b.g.scale(0.4 + 0.6 * p, 0.4 + 0.6 * p)
      b.g.translate(mine ? -(x + wide) : -x, -(y + tall))
      if (isPhoto) photo(b, wrapIndex(1, photoCount(b)), x + wide / 2, y + tall / 2, wide, tall, 28)
      else {
        rect(b, x, y, wide, tall, 32, mine ? b.accent : rgba(b.ink, 0.09))
        b.g.fillStyle = mine ? over(b.accent) : b.ink
        b.g.textAlign = 'left'
        b.g.textBaseline = 'middle'
        b.g.fillText(value, x + 28, y + tall / 2 + 2, wide - 56)
      }
      b.g.restore()
      y += tall + 18
    })
    rect(b, -w / 2 + 24, h / 2 - 96, w - 124, 68, 34, rgba(b.ink, 0.08))
    text(b, 'Mensaje', -w / 2 + 52, h / 2 - 60, 26, rgba(b.ink, 0.4), 500, 'left')
    round(b, 'send', w / 2 - 62, h / 2 - 62, 34, b.accent, over(b.accent))
  }
  b.g.restore()
}
