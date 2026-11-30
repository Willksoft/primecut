/** Piezas de redes sociales (genéricas, sin marcas de nadie). El texto es el nombre o el título. */
import { back, card, clamp, dot, DRAW, icon, out, over, plain, rect, rgba, shadow, smooth, TAU, text, wrap, type Brush } from './elements'
import { appear, elastic, face, idle, lines, photo, photoCount, rounded, slide, spaced, spring, wrapIndex } from './kit'

const WHITE = '#ffffff'
const HEART = '#ff3d6e'
const thousands = (v: number) => Math.round(v).toLocaleString('es-ES')
const short = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} M` : v >= 1e4 ? `${(v / 1000).toFixed(1)} mil` : thousands(v))
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Entra la pieza entera y flota un poco. */
function show(b: Brush, draw: () => void, usual = 'resorte'): void {
  b.g.save()
  idle(b, 0, 6)
  if (appear(b, 0, 0, 0, usual)) draw()
  b.g.restore()
}

/** Un corazón grande que salta al dar «me gusta». */
function burst(b: Brush, x: number, y: number, at: number): void {
  const p = (b.t - at) / 0.9
  if (p <= 0 || p >= 1) return
  b.g.save()
  b.g.globalAlpha *= 1 - smooth((p - 0.55) / 0.45)
  const s = elastic(p * 1.8)
  icon(b, 'heart', x, y, 220 * s, WHITE, 1.5, WHITE)
  b.g.restore()
}

DRAW['soc-post'] = (b) => {
  const [caption = 'Así quedó el resultado ✨', place = 'Santo Domingo'] = lines(b.second)
  const w = 620
  const liked = b.t > 1.6
  show(b, () => {
    card(b, w, 900, rounded(b, 40))
    face(b, 1, -w / 2 + 62, -388, 34, b.title.text)
    text(b, b.title.text, -w / 2 + 112, -402, 28, b.ink, 800, 'left')
    text(b, place, -w / 2 + 112, -368, 20, rgba(b.ink, 0.6), 600, 'left')
    icon(b, 'ellipsis', w / 2 - 50, -388, 36, b.ink, 2.4)
    photo(b, 0, 0, -30, w, 620, 0, 1 + 0.04 * smooth(b.t / 4))
    burst(b, 0, -30, 1.4)
    const pop = liked ? 1 + 0.35 * Math.sin(clamp((b.t - 1.6) / 0.35) * Math.PI) : 1
    icon(b, 'heart', -w / 2 + 48, 322, 44 * pop, liked ? HEART : b.ink, 2.2, liked ? HEART : undefined)
    icon(b, 'message-circle', -w / 2 + 114, 322, 44, b.ink, 2.2)
    icon(b, 'send', -w / 2 + 180, 322, 40, b.ink, 2.2)
    icon(b, 'bookmark', w / 2 - 48, 322, 42, b.ink, 2.2)
    text(b, `${thousands((b.value || 2480) + (liked ? 1 : 0))} me gusta`, -w / 2 + 28, 374, 26, b.ink, 800, 'left')
    text(b, `${b.title.text}  ${caption}`, -w / 2 + 28, 414, 24, rgba(b.ink, 0.85), 500, 'left')
  }, 'subir')
}

DRAW['soc-reel'] = (b) => {
  const [caption = 'Mira hasta el final 👀', song = 'Audio original'] = lines(b.second)
  const w = 520
  const h = 924
  show(b, () => {
    shadow(b, 50, 'rgba(0,0,0,0.45)', 20)
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 50), '#000000')
    plain(b)
    photo(b, 0, 0, 0, w, h, rounded(b, 50), 1 + 0.08 * smooth(b.t / 5))
    const shade = b.g.createLinearGradient(0, h * 0.12, 0, h / 2)
    shade.addColorStop(0, 'rgba(0,0,0,0)')
    shade.addColorStop(1, 'rgba(0,0,0,0.75)')
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 50), shade as unknown as string)
    const liked = b.t > 1.4
    burst(b, 0, -60, 1.2)
    ;(['heart', 'message-circle', 'send', 'bookmark'] as const).forEach((name, i) => {
      const y = 40 + i * 100
      icon(b, name, w / 2 - 54, y, 50, i === 0 && liked ? HEART : WHITE, 2.2, i === 0 && liked ? HEART : undefined)
      text(b, ['24,1 mil', '318', '1.204', ''][i], w / 2 - 54, y + 42, 20, WHITE, 700)
    })
    face(b, 1, -w / 2 + 52, h / 2 - 160, 28, b.title.text)
    text(b, b.title.text, -w / 2 + 92, h / 2 - 160, 28, WHITE, 800, 'left')
    text(b, caption, -w / 2 + 26, h / 2 - 108, 25, WHITE, 500, 'left')
    icon(b, 'list-music', -w / 2 + 40, h / 2 - 62, 28, WHITE, 2)
    text(b, song, -w / 2 + 64, h / 2 - 60, 22, WHITE, 600, 'left')
    // El disco que gira.
    b.g.save()
    b.g.translate(w / 2 - 54, h / 2 - 66)
    b.g.rotate(b.t * 2)
    dot(b, 0, 0, 34, '#222222')
    face(b, 2, 0, 0, 20)
    b.g.restore()
    rect(b, -w / 2 + 26, h / 2 - 20, w - 52, 5, 3, 'rgba(255,255,255,0.35)')
    rect(b, -w / 2 + 26, h / 2 - 20, (w - 52) * clamp(b.t / 5), 5, 3, WHITE)
  }, 'subir')
}

DRAW['soc-videocard'] = (b) => {
  const [channel = 'Tu Canal', info = '124 mil vistas · hace 2 días'] = lines(b.second)
  const w = 820
  const pressed = b.t > 1.8
  show(b, () => {
    card(b, w, 640, rounded(b, 40))
    const zoom = 1 + 0.07 * spring((b.t - 1.8) / 0.8)
    photo(b, 0, 0, -78, w - 36, 450, rounded(b, 28), zoom)
    const s = pressed ? 1 + 0.2 * Math.sin(clamp((b.t - 1.8) / 0.3) * Math.PI) : 1 + 0.04 * Math.sin(b.t * 4)
    dot(b, 0, -78, 62 * s, 'rgba(0,0,0,0.6)')
    icon(b, 'play', 4, -78, 60 * s, WHITE, 2, WHITE)
    rect(b, w / 2 - 140, 96, 104, 40, 10, 'rgba(0,0,0,0.75)')
    text(b, clock(b.value || 754), w / 2 - 88, 117, 24, WHITE, 800)
    face(b, 1, -w / 2 + 66, 220, 36, channel)
    wrap(b, b.title.text, 36, w - 170, 800).slice(0, 2).forEach((row, i) => text(b, row, -w / 2 + 122, 188 + i * 42, 34, b.ink, 800, 'left'))
    text(b, `${channel} · ${info}`, -w / 2 + 122, 278, 22, rgba(b.ink, 0.6), 600, 'left')
  })
}

DRAW['soc-shortpost'] = (b) => {
  const w = Math.min(b.frame.w * 0.9, 860)
  const body = wrap(b, b.second || 'Publiqué el video que más me costó editar. Y valió cada minuto. 🎬', 38, w - 90, 500).slice(0, 5)
  const h = 300 + body.length * 52
  show(b, () => {
    card(b, w, h, rounded(b, 44))
    face(b, 0, -w / 2 + 82, -h / 2 + 84, 40, b.title.text)
    const wide = text(b, b.title.text, -w / 2 + 142, -h / 2 + 68, 32, b.ink, 800, 'left')
    icon(b, 'badge-check', -w / 2 + 164 + wide, -h / 2 + 68, 30, '#1d9bf0', 2.2)
    text(b, `@${b.title.text.toLowerCase().replace(/\s+/g, '')} · 2 h`, -w / 2 + 142, -h / 2 + 106, 24, rgba(b.ink, 0.55), 500, 'left')
    body.forEach((row, i) => text(b, row, -w / 2 + 44, -h / 2 + 184 + i * 52, 38, b.ink, 500, 'left'))
    const total = b.value || 3200
    const p = smooth((b.t - 0.6) / 2)
    ;[['message-circle', total * 0.08], ['repeat-2', total * 0.24], ['heart', total], ['chart-no-axes-column', total * 18]].forEach(([name, amount], i) => {
      const x = -w / 2 + 62 + i * ((w - 100) / 4)
      icon(b, String(name), x, h / 2 - 54, 34, i === 2 && b.t > 1 ? HEART : rgba(b.ink, 0.6), 2, i === 2 && b.t > 1 ? HEART : undefined)
      text(b, short(Number(amount) * p), x + 30, h / 2 - 52, 24, rgba(b.ink, 0.7), 700, 'left')
    })
  })
}

DRAW['soc-poll'] = (b) => {
  const [a = 'Sí, claro', c = 'Ni loco'] = lines(b.second)
  const split = clamp((b.value || 68) / 100)
  const w = 700
  const voted = b.t > 1.6
  const p = smooth((b.t - 1.6) / 0.7)
  show(b, () => {
    card(b, w, 300, rounded(b, 44))
    wrap(b, b.title.text, 36, w - 80, 800).slice(0, 2).forEach((row, i) => text(b, row, 0, -88 + i * 42, 36, b.ink, 800))
    ;[a, c].forEach((value, i) => {
      const x = i ? 12 : -w / 2 + 28
      const width = w / 2 - 40
      const part = i ? 1 - split : split
      rect(b, x, 26, width, 94, 26, rgba(b.ink, 0.08))
      if (voted) rect(b, x, 26, Math.max(1, width * part * p), 94, 26, i ? rgba(b.ink, 0.18) : rgba(b.accent, 0.9))
      text(b, value, x + width / 2, voted ? 55 : 74, 30, b.ink, 800)
      if (voted) text(b, `${Math.round(part * 100 * p)} %`, x + width / 2, 94, 28, b.ink, 700)
    })
    if (b.t > 1.2 && b.t < 2) dot(b, -w / 4, 74, 24 + 80 * out((b.t - 1.2) / 0.6), rgba(b.ink, 0.15 * (1 - clamp((b.t - 1.2) / 0.8))))
  }, 'rebote')
}

DRAW['soc-question'] = (b) => {
  const answer = b.second || '¿Cómo haces las transiciones?'
  const typed = Array.from(answer).slice(0, Math.max(0, Math.floor((b.t - 0.9) * 18))).join('')
  show(b, () => {
    card(b, 660, 300, rounded(b, 46))
    face(b, 0, 0, -150, 52, '?')
    wrap(b, b.title.text, 36, 580, 800).slice(0, 2).forEach((row, i) => text(b, row, 0, -54 + i * 42, 36, b.ink, 800))
    rect(b, -296, 42, 592, 86, 26, rgba(b.ink, 0.07))
    text(b, typed || 'Escribe algo…', 0, 87, 28, typed ? b.ink : rgba(b.ink, 0.35), 600)
  }, 'rebote')
}

DRAW['soc-countdown'] = (b) => {
  const left = Math.max(0, (b.value || 186400) - Math.floor(b.t))
  const parts = [
    [Math.floor(left / 86400), 'días'], [Math.floor(left / 3600) % 24, 'horas'], [Math.floor(left / 60) % 60, 'min'], [left % 60, 'seg'],
  ] as const
  show(b, () => {
    card(b, 700, 300, rounded(b, 46))
    text(b, b.title.text, 0, -90, 40, b.ink, 800)
    parts.forEach(([amount, name], i) => {
      const x = -246 + i * 164
      b.g.save()
      b.g.translate(x, 26)
      // El segundero da un golpecito en cada cambio.
      if (i === 3) b.g.scale(1, 1 + 0.08 * Math.max(0, 1 - (b.t % 1) * 5))
      rect(b, -66, -62, 132, 124, 28, i === 3 ? b.accent : rgba(b.ink, 0.08))
      text(b, String(amount).padStart(2, '0'), 0, 4, 66, i === 3 ? over(b.accent) : b.ink, 800)
      b.g.restore()
      text(b, name, x, 116, 24, rgba(b.ink, 0.55), 700)
    })
  }, 'rebote')
}

function confetti(b: Brush, from: number, spread = 520): void {
  const p = (b.t - from) / 1.8
  if (p <= 0 || p >= 1) return
  for (let i = 0; i < 60; i++) {
    const angle = (i * 2.399) % TAU
    const far = out(p * 1.4) * (spread * (0.35 + ((i * 7) % 10) / 15))
    b.g.save()
    b.g.translate(Math.cos(angle) * far, Math.sin(angle) * far * 0.7 + p * p * 320)
    b.g.rotate(p * 9 + i)
    b.g.globalAlpha *= 1 - smooth((p - 0.6) / 0.4)
    rect(b, -9, -5, 18, 10, 2, [b.accent, HEART, '#37e8de', '#ffc247', WHITE][i % 5])
    b.g.restore()
  }
}

DRAW['soc-milestone'] = (b) => {
  const goal = b.value || 10000
  const shown = Math.round(goal * out(b.t / 1.8))
  confetti(b, 1.6)
  show(b, () => {
    card(b, 720, 440, rounded(b, 60))
    face(b, 0, 0, -226, 78, b.title.text)
    text(b, thousands(shown), 0, -44, 124, b.ink, 800)
    text(b, b.second || 'seguidores', 0, 50, 40, rgba(b.ink, 0.65), 700)
    rect(b, -280, 110, 560, 22, 11, rgba(b.ink, 0.1))
    rect(b, -280, 110, 560 * out(b.t / 1.8), 22, 11, b.accent)
    text(b, `¡Gracias! — ${b.title.text}`, 0, 174, 28, b.ink, 700)
  }, 'elastico')
}

DRAW['soc-newsub'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('Marcos R.', 'Lucía P.', 'Andrés G.')
  names.slice(0, 5).forEach((name, i) => {
    const age = b.t - i * 1.1
    if (age <= 0) return
    const newer = names.slice(i + 1, 5).reduce((sum, _, k) => sum + out((b.t - (i + 1 + k) * 1.1) / 0.4), 0)
    b.g.save()
    b.g.translate((1 - spring(age / 0.8)) * -500, -newer * spaced(b, 150))
    b.g.globalAlpha *= clamp(1 - Math.max(0, newer - 1.6))
    card(b, 600, 128, 64)
    face(b, i, -234, 0, 46, name)
    text(b, name, -170, -18, 32, b.ink, 800, 'left')
    text(b, b.title.text, -170, 24, 24, rgba(b.ink, 0.6), 600, 'left')
    dot(b, 232, 0, 34, b.accent)
    icon(b, 'user-plus', 232, 0, 36, over(b.accent), 2.4)
    b.g.restore()
  })
}

DRAW['soc-donation'] = (b) => {
  const [who = 'Carolina', message = '¡Sigue así, me encanta tu contenido!'] = lines(b.second)
  confetti(b, 0.4, 420)
  show(b, () => {
    card(b, 760, 260, rounded(b, 44))
    rect(b, -380, -130, 760, 100, rounded(b, 44), b.accent)
    rect(b, -380, -70, 760, 40, 0, b.accent)
    face(b, 0, -310, -80, 36, who)
    text(b, who, -258, -80, 34, over(b.accent), 800, 'left')
    const pop = back((b.t - 0.5) / 0.5)
    b.g.save()
    b.g.translate(290, -80)
    b.g.scale(pop, pop)
    text(b, b.title.text, 0, 2, 44, over(b.accent), 800)
    b.g.restore()
    wrap(b, message, 32, 680, 600).slice(0, 3).forEach((row, i) => text(b, row, 0, 14 + i * 42, 32, b.ink, 600))
  }, 'elastico')
}

DRAW['soc-livechat'] = (b) => {
  const rows = lines(b.second).map((l) => l.split('|'))
  if (!rows.length) rows.push(['ana', '¡Holaaa! 👋'], ['juan_m', 'Se ve increíble'], ['carla', '🔥🔥🔥'], ['pedro', '¿Qué cámara usas?'], ['sofi', 'Saludos desde Santiago'])
  const each = Math.max(0.2, b.title.graphic?.interval ?? 0.7)
  const count = Math.floor(b.t / each) + 1
  const step = spaced(b, 74)
  const fresh = out((b.t % each) / 0.25)
  for (let i = Math.max(0, count - 7); i < count; i++) {
    const [who, what = ''] = rows[wrapIndex(i, rows.length)]
    const age = count - 1 - i
    const y = 240 - (age - 1 + fresh) * step
    b.g.save()
    b.g.globalAlpha *= age === 0 ? fresh : clamp(1 - (age - 3) / 3)
    b.g.font = '700 28px "DM Sans Variable", "Segoe UI Emoji", sans-serif'
    const head = b.g.measureText(`${who} `).width
    b.g.font = '500 28px "DM Sans Variable", "Segoe UI Emoji", sans-serif'
    const wide = head + b.g.measureText(what).width + 110
    rect(b, -300, y - 31, wide, 62, 31, 'rgba(0,0,0,0.55)')
    face(b, i, -268, y, 24, who)
    text(b, who, -234, y + 2, 28, b.accent, 700, 'left')
    b.g.font = '500 28px "DM Sans Variable", "Segoe UI Emoji", sans-serif'
    b.g.fillStyle = WHITE
    b.g.fillText(what, -234 + head, y + 2)
    b.g.restore()
  }
  if (b.title.text) {
    rect(b, -300, -270, 190, 54, 14, '#ff2d46')
    dot(b, -274, -243, 9 + 2 * Math.sin(b.t * 6), WHITE)
    text(b, b.title.text, -252, -241, 28, WHITE, 800, 'left')
  }
}

DRAW['soc-linksticker'] = (b) => {
  show(b, () => {
    b.g.rotate(-0.05 + Math.sin(b.t * 2) * 0.012)
    b.g.font = '800 44px "DM Sans Variable", sans-serif'
    const w = b.g.measureText(b.title.text).width + 150
    shadow(b, 30, 'rgba(0,0,0,0.35)', 10)
    rect(b, -w / 2, -52, w, 104, rounded(b, 28), WHITE)
    plain(b)
    icon(b, 'link', -w / 2 + 56, 0, 46, '#0a84ff', 2.6)
    text(b, b.title.text, -w / 2 + 98, 3, 44, '#0a84ff', 800, 'left')
  }, 'elastico')
}

DRAW['soc-hashtags'] = (b) => {
  const tags = lines(b.second)
  if (!tags.length) tags.push('#edición', '#motion', '#tutorial', '#creadores', '#video', '#diseño', '#viral', '#parati')
  const places: [number, number][] = [[0, 0], [-300, -140], [280, -120], [-260, 130], [300, 140], [0, -250], [20, 250], [-420, 0], [430, 20]]
  const scale = Math.min(1, (b.frame.w * 0.92) / 1100)
  b.g.scale(scale, scale)
  tags.slice(0, 9).forEach((tag, i) => {
    const [x, y] = places[i]
    b.g.save()
    b.g.translate(x * (b.title.graphic?.gap ?? 1), y * (b.title.graphic?.gap ?? 1))
    if (appear(b, i, 0, 0.14, 'elastico')) {
      idle(b, i, 12)
      const size = i === 0 ? 62 : 40
      b.g.font = `800 ${size}px "DM Sans Variable", sans-serif`
      const w = b.g.measureText(tag).width + size
      shadow(b, 24, 'rgba(0,0,0,0.35)', 10)
      rect(b, -w / 2, -size * 0.85, w, size * 1.7, rounded(b, size), i % 3 === 0 ? b.accent : b.panel)
      plain(b)
      text(b, tag, 0, 3, size, i % 3 === 0 ? over(b.accent) : b.ink, 800)
    }
    b.g.restore()
  })
}

DRAW['soc-profilegrid'] = (b) => {
  const [bio = 'Creo videos todos los días', followers = '24,8 mil'] = lines(b.second)
  const w = 640
  show(b, () => {
    card(b, w, 960, rounded(b, 50))
    face(b, 0, -200, -366, 74, b.title.text)
    ;[['128', 'videos'], [followers, 'seguidores'], ['312', 'sigue']].forEach(([top, bottom], i) => {
      text(b, top, -40 + i * 140, -384, 32, b.ink, 800)
      text(b, bottom, -40 + i * 140, -346, 20, rgba(b.ink, 0.6), 600)
    })
    text(b, b.title.text, -w / 2 + 36, -262, 32, b.ink, 800, 'left')
    text(b, bio, -w / 2 + 36, -222, 24, rgba(b.ink, 0.75), 500, 'left')
    const cell = (w - 60) / 3
    for (let i = 0; i < 9; i++) {
      b.g.save()
      b.g.translate(((i % 3) - 1) * (cell + 8), -170 + cell / 2 + Math.floor(i / 3) * (cell + 8))
      if (appear(b, i, 0.35, 0.09, 'zoom')) photo(b, i, 0, 0, cell, cell, rounded(b, 14))
      b.g.restore()
    }
  }, 'subir')
}

DRAW['soc-lockscreen'] = (b) => {
  const notes = lines(b.second).map((l) => l.split('|'))
  if (!notes.length) notes.push(['Mensajes', 'Ana: ¿ya viste el video?'], ['Canal', 'Nuevo video publicado'], ['Banco', 'Pago recibido'])
  const w = 520
  const h = 1040
  show(b, () => {
    shadow(b, 60, 'rgba(0,0,0,0.5)', 24)
    rect(b, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 94, '#1b1c20')
    plain(b)
    photo(b, 0, 0, 0, w, h, 80)
    rect(b, -w / 2, -h / 2, w, h, 80, 'rgba(0,0,0,0.28)')
    rect(b, -78, -h / 2 + 18, 156, 44, 22, '#000000')
    text(b, b.title.text, 0, -h / 2 + 118, 30, WHITE, 700)
    text(b, clock(581), 0, -h / 2 + 210, 130, WHITE, 800)
    notes.slice(0, 4).forEach(([app, message = ''], i) => {
      const age = b.t - 0.7 - i * 0.7
      if (age <= 0) return
      b.g.save()
      b.g.translate(0, -90 + i * 140 + (1 - spring(age / 0.7)) * 220)
      b.g.globalAlpha *= clamp(age * 4)
      rect(b, -w / 2 + 22, -60, w - 44, 120, 32, 'rgba(255,255,255,0.86)')
      rect(b, -w / 2 + 44, -32, 64, 64, 18, [b.accent, HEART, '#0a84ff', '#ffc247'][i % 4])
      icon(b, 'bell', -w / 2 + 76, 0, 34, WHITE, 2.4)
      text(b, app, -w / 2 + 128, -18, 24, '#111312', 800, 'left')
      text(b, message, -w / 2 + 128, 20, 21, '#33363d', 500, 'left')
      b.g.restore()
    })
  }, 'subir')
}

DRAW['soc-storybar'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('Tu historia', 'ana', 'luis', 'marta', 'jose')
  const shown = names.slice(0, 7)
  const gap = Math.min(spaced(b, 176), (b.frame.w * 0.9) / shown.length)
  const { index } = slide(b, 1.1)
  show(b, () => {
    card(b, gap * shown.length + 40, 230, rounded(b, 50))
    shown.forEach((name, i) => {
      const x = (i - (shown.length - 1) / 2) * gap
      b.g.save()
      b.g.translate(x, -20)
      if (appear(b, i, 0.2, 0.09, 'zoom')) {
        const seen = b.t > 1.1 && i <= wrapIndex(index - 1, shown.length)
        const ring = b.g.createLinearGradient(-60, 60, 60, -60)
        ring.addColorStop(0, '#ffb000')
        ring.addColorStop(0.5, '#ff3d6e')
        ring.addColorStop(1, '#8b5cf6')
        b.g.beginPath()
        b.g.arc(0, 0, gap * 0.38, -Math.PI / 2, TAU * (i === wrapIndex(index, shown.length) ? (b.t % 1.1) / 1.1 : 1) - Math.PI / 2)
        b.g.lineWidth = 8
        b.g.strokeStyle = seen ? rgba(b.ink, 0.2) : ring
        b.g.stroke()
        face(b, i, 0, 0, gap * 0.31, name)
        text(b, name, 0, gap * 0.38 + 32, 22, b.ink, 700)
      }
      b.g.restore()
    })
  })
}

DRAW['soc-endscreen'] = (b) => {
  const [button = 'Suscríbete', next = 'Siguiente video'] = lines(b.second)
  const vertical = b.frame.w < b.frame.h
  const w = vertical ? 520 : 600
  const places: [number, number][] = vertical ? [[0, -300], [0, 40]] : [[-330, 230], [330, 230]]
  b.g.save()
  if (appear(b, 0, 0, 0, 'bajar')) {
    shadow(b, 20, 'rgba(0,0,0,0.6)')
    text(b, b.title.text, 0, vertical ? -520 : -310, 72, WHITE, 800)
    plain(b)
  }
  b.g.restore()
  places.forEach(([x, y], i) => {
    b.g.save()
    b.g.translate(x, y)
    if (appear(b, i, 0.25, 0.2, i ? 'derecha' : 'izquierda')) {
      shadow(b, 40)
      rect(b, -w / 2, -w * 0.281, w, w * 0.5625, rounded(b, 24), '#000000')
      plain(b)
      photo(b, i, 0, 0, w, w * 0.5625, rounded(b, 24))
      rect(b, -w / 2, w * 0.281 - 64, w, 64, 0, 'rgba(0,0,0,0.6)')
      text(b, next, 0, w * 0.281 - 30, 28, WHITE, 800)
    }
    b.g.restore()
  })
  b.g.save()
  b.g.translate(0, vertical ? 360 : -110)
  if (appear(b, 0, 0.8, 0, 'elastico')) {
    face(b, 2, 0, -30, 70, button)
    const pulse = 1 + 0.05 * Math.sin(b.t * 5)
    b.g.scale(pulse, pulse)
    rect(b, -150, 62, 300, 80, 40, b.accent)
    text(b, button, 0, 104, 34, over(b.accent), 800)
  }
  b.g.restore()
}

/** La tira de fotos que usan algunas piezas. */
DRAW['soc-photodump'] = (b) => {
  const n = Math.min(8, photoCount(b, 6))
  const interval = Math.max(0.2, b.title.graphic?.interval ?? 0.5)
  const shown = Math.min(n, Math.floor(b.t / interval) + 1)
  const w = Math.min(b.frame.w * 0.7, 620)
  for (let i = 0; i < shown; i++) {
    const p = spring((b.t - i * interval) / 0.55)
    b.g.save()
    b.g.translate(Math.sin(i * 2.4) * 90, Math.cos(i * 1.9) * 70)
    b.g.rotate(Math.sin(i * 5.1) * 0.16)
    b.g.scale(1.5 - 0.5 * p, 1.5 - 0.5 * p)
    b.g.globalAlpha *= clamp((b.t - i * interval) * 8)
    shadow(b, 34, 'rgba(0,0,0,0.45)', 14)
    rect(b, -w / 2 - 10, -w * 0.62 - 10, w + 20, w * 1.24 + 20, rounded(b, 24), WHITE)
    plain(b)
    photo(b, i, 0, 0, w, w * 1.24, rounded(b, 18))
    b.g.restore()
  }
  if (b.title.text && shown >= n) {
    b.g.save()
    if (appear(b, 0, n * interval, 0, 'elastico')) {
      b.g.font = '800 66px "DM Sans Variable", sans-serif'
      const wide = b.g.measureText(b.title.text).width + 80
      shadow(b, 30)
      rect(b, -wide / 2, -62, wide, 124, rounded(b, 62), b.accent)
      plain(b)
      text(b, b.title.text, 0, 4, 66, over(b.accent), 800)
    }
    b.g.restore()
  }
}
