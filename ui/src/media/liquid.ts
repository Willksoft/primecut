/**
 * Piezas de cristal líquido. Cada una llama a `glass` para su cuerpo: el visor y la exportación
 * desenfocan lo que haya debajo justo ahí.
 */
import { back, clamp, dot, DRAW, icon, line, out, over, plain, rect, rgba, shadow, smooth, TAU, text, wrap, type Brush } from './elements'
import { appear, face, glass, idle, lines, onGlass, photo, photoCount, rounded, slide, spaced, spring, wrapIndex } from './kit'

const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1400)
const WHITE = '#ffffff'

/** Aparece, flota un poco y dibuja. */
function piece(b: Brush, draw: () => void, usual = 'resorte', i = 0): void {
  b.g.save()
  idle(b, i)
  if (appear(b, i, 0, 0.12, usual)) draw()
  b.g.restore()
}

const label = (b: Brush, value: string, x: number, y: number, size: number, weight = 700, align: CanvasTextAlign = 'center', color = WHITE) =>
  onGlass(b, () => text(b, value, x, y, size, color, weight, align))
const glyph = (b: Brush, name: string, x: number, y: number, size: number, color = WHITE, thick = 2.2) =>
  onGlass(b, () => icon(b, name, x, y, size, color, thick))
const wide = (b: Brush, value: string, size: number, weight = 700) => {
  b.g.font = `${weight} ${size}px "DM Sans Variable", "DM Sans", sans-serif`
  return b.g.measureText(value).width
}
/** Una gota de luz donde se pulsa. */
function tap(b: Brush, x: number, y: number, at: number): number {
  const p = (b.t - at) / 0.6
  if (p > 0 && p < 1) {
    dot(b, x, y, 20 + 110 * out(p), rgba(WHITE, 0.35 * (1 - p)))
  }
  return b.t > at && b.t < at + 0.2 ? 1 - 0.06 * Math.sin(((b.t - at) / 0.2) * Math.PI) : 1
}

// ---------- botones ----------

DRAW['lg-button'] = (b) => {
  const name = b.title.graphic?.icon ?? 'sparkles'
  piece(b, () => {
    const w = wide(b, b.title.text, 48) + 190
    const s = tap(b, 0, 0, 1.6)
    b.g.scale(s, s)
    glass(b, -w / 2, -66, w, 132, 66, b.accent, 1.1)
    glyph(b, name, -w / 2 + 76, 0, 52)
    label(b, b.title.text, 30, 3, 48, 800)
  })
}

DRAW['lg-buttons'] = (b) => {
  const items = lines(b.second)
  if (!items.length) items.push('Inicio', 'Explorar', 'Perfil')
  items.slice(0, 5).forEach((value, i) => {
    b.g.save()
    b.g.translate(0, (i - (items.length - 1) / 2) * spaced(b, 136))
    piece(b, () => {
      const w = 520
      const chosen = b.t > 1.6 && wrapIndex(Math.floor((b.t - 1.6) / 0.9), items.length) === i
      if (chosen) b.g.scale(1.06, 1.06)
      glass(b, -w / 2, -54, w, 108, 54, chosen ? b.accent : WHITE, chosen ? 1.5 : 1)
      label(b, value, 0, 3, 40, 800)
      glyph(b, 'chevron-right', w / 2 - 54, 0, 38)
    }, 'izquierda', i)
    b.g.restore()
  })
}

DRAW['lg-circles'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('heart', 'message-circle', 'send', 'bookmark')
  const gap = spaced(b, 180)
  names.slice(0, 6).forEach((name, i) => {
    b.g.save()
    b.g.translate((i - (Math.min(6, names.length) - 1) / 2) * gap, 0)
    piece(b, () => {
      const s = tap(b, 0, 0, 1.4 + i * 0.45)
      b.g.scale(s, s)
      const liked = i === 0 && b.t > 1.5
      glass(b, -70, -70, 140, 140, 70, liked ? '#ff3d6e' : WHITE, liked ? 2 : 1)
      glyph(b, name.trim(), 0, 0, 62, WHITE)
    }, 'rebote', i)
    b.g.restore()
  })
  if (b.title.text.trim()) piece(b, () => label(b, b.title.text, 0, 140, 36, 700), 'fundido', 5)
}

DRAW['lg-toggle'] = (b) => {
  piece(b, () => {
    const on = spring((b.t - 1.1) / 0.8)
    glass(b, -330, -80, 660, 160, 60)
    label(b, b.title.text, -280, 3, 40, 700, 'left')
    const x = 140
    rect(b, x, -42, 160, 84, 42, b.t > 1.1 ? rgba(b.accent, 0.9) : 'rgba(255,255,255,0.25)')
    // El botón se estira mientras viaja, como una gota.
    const stretch = 1 + 0.5 * Math.max(0, Math.sin(clamp((b.t - 1.1) / 0.45) * Math.PI))
    const kx = x + 42 + 76 * clamp(on)
    glass(b, kx - 34 * stretch, -34, 68 * stretch, 68, 34, WHITE, 4)
  })
}

DRAW['lg-segmented'] = (b) => {
  const items = lines(b.second)
  if (!items.length) items.push('Día', 'Semana', 'Mes')
  const n = Math.min(5, items.length)
  const cell = Math.min(230, room(b) / n)
  const { at } = slide(b, 1.2, 0.5)
  const here = b.t < 0.8 ? 0 : at % n
  const pos = here > n - 1 ? (n - here) * (n - 1) : here
  piece(b, () => {
    const w = cell * n + 24
    glass(b, -w / 2, -60, w, 120, 60)
    const stretch = 1 + 0.18 * Math.abs(Math.sin((pos % 1) * Math.PI))
    const x = -w / 2 + 12 + cell / 2 + pos * cell
    glass(b, x - (cell * stretch) / 2, -48, cell * stretch, 96, 48, b.accent, 2.4)
    items.slice(0, n).forEach((value, i) => label(b, value, -w / 2 + 12 + cell / 2 + i * cell, 3, 34, Math.abs(i - pos) < 0.5 ? 800 : 600))
  })
}

DRAW['lg-tabbar'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('house|Inicio', 'search|Buscar', 'plus|Crear', 'bell|Avisos', 'user|Yo')
  const items = names.slice(0, 5).map((l) => l.split('|'))
  const cell = Math.min(180, room(b) / items.length)
  const { at } = slide(b, 1.1, 0.55)
  const n = items.length
  const pos = at % n > n - 1 ? (n - (at % n)) * (n - 1) : at % n
  piece(b, () => {
    const w = cell * n + 28
    glass(b, -w / 2, -80, w, 160, 80)
    const stretch = 1 + 0.35 * Math.abs(Math.sin((pos % 1) * Math.PI))
    const x = -w / 2 + 14 + cell / 2 + pos * cell
    glass(b, x - (cell * stretch) / 2, -68, cell * stretch, 136, 68, WHITE, 1.8)
    items.forEach(([name, caption = ''], i) => {
      const cx = -w / 2 + 14 + cell / 2 + i * cell
      const active = Math.abs(i - pos) < 0.5
      glyph(b, name.trim(), cx, -18, active ? 56 : 48, active ? b.accent : WHITE)
      label(b, caption, cx, 38, 22, active ? 800 : 600, 'center', active ? b.accent : WHITE)
    })
  }, 'subir')
}

DRAW['lg-dock'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('camera', 'message-circle', 'list-music', 'map-pin', 'calendar', 'settings')
  const items = names.slice(0, 7)
  const base = 120
  const gap = spaced(b, 22)
  // Una ola recorre los iconos como el puntero en el dock.
  const centre = ((b.t - 0.8) * 3) % (items.length + 3) - 1
  const sizes = items.map((_, i) => base * (1 + (b.t > 0.8 ? 0.6 * Math.exp(-((i - centre) ** 2) / 1.1) : 0)))
  const total = sizes.reduce((a, c) => a + c + gap, gap)
  const colors = ['#ff5f6d', '#34c759', '#ff2d55', '#0a84ff', '#ff9f0a', '#8e8e93', '#af52de']
  piece(b, () => {
    glass(b, -total / 2, -base / 2 - gap, total, base + gap * 2, 54)
    let x = -total / 2 + gap
    items.forEach((name, i) => {
      const s = sizes[i]
      const y = base / 2 - s / 2
      rect(b, x, y - s / 2, s, s, rounded(b, s * 0.28), colors[i % colors.length])
      icon(b, name.trim(), x + s / 2, y, s * 0.55, WHITE, 2.2)
      x += s + gap
    })
  }, 'subir')
}

// ---------- buscadores y campos ----------

DRAW['lg-search'] = (b) => {
  const results = lines(b.second).slice(0, 4)
  const w = Math.min(room(b) * 0.86, 920)
  const typed = Array.from(b.title.text).slice(0, Math.max(0, Math.floor((b.t - 0.7) * 16))).join('')
  const done = typed.length >= b.title.text.length
  const finished = 0.7 + b.title.text.length / 16
  piece(b, () => {
    const grow = spring((b.t - 0.15) / 0.9)
    const width = 132 + (w - 132) * clamp(grow)
    const y = results.length ? -170 : -66
    glass(b, -width / 2, y, width, 132, 66)
    glyph(b, 'search', -width / 2 + 66, y + 66, 52)
    if (grow > 0.6) {
      const length = wide(b, typed, 44, 600)
      label(b, typed, -width / 2 + 128, y + 68, 44, 600, 'left')
      if (!done || Math.floor(b.t * 2.4) % 2 === 0) rect(b, -width / 2 + 134 + length, y + 36, 5, 60, 2, b.accent)
      glyph(b, 'mic', width / 2 - 66, y + 66, 46)
    }
    const open = spring((b.t - finished - 0.15) / 0.8)
    if (results.length && open > 0.02) {
      const h = (results.length * 88 + 32) * clamp(open)
      glass(b, -w / 2, y + 152, w, h, 44)
      b.g.save()
      b.g.beginPath()
      b.g.rect(-w / 2, y + 152, w, h)
      b.g.clip()
      results.forEach((value, i) => {
        const ry = y + 152 + 60 + i * 88
        glyph(b, 'search', -w / 2 + 58, ry, 32, 'rgba(255,255,255,0.75)')
        label(b, value, -w / 2 + 100, ry + 2, 34, 600, 'left')
        glyph(b, 'arrow-up-left', w / 2 - 54, ry, 30, 'rgba(255,255,255,0.7)')
      })
      b.g.restore()
    }
  })
}

DRAW['lg-searchpill'] = (b) => {
  const options = lines(b.second)
  if (!options.length) options.push('Fotos', 'Videos', 'Música')
  const w = Math.min(room(b) * 0.8, 800)
  piece(b, () => {
    glass(b, -w / 2, -62, w, 124, 62)
    glyph(b, 'search', -w / 2 + 64, 0, 46)
    // La sugerencia va cambiando con un giro hacia arriba.
    const { index, progress } = slide(b, 1.3, 0.35)
    b.g.save()
    b.g.beginPath()
    b.g.rect(-w / 2 + 110, -50, w - 230, 100)
    b.g.clip()
    ;[0, 1].forEach((k) => {
      b.g.save()
      b.g.globalAlpha *= k ? progress : 1 - progress
      label(b, `${b.title.text} ${options[wrapIndex(index + k, options.length)]}`, -w / 2 + 116, 3 + (k - progress) * 70, 40, 600, 'left')
      b.g.restore()
    })
    b.g.restore()
    glass(b, w / 2 - 112, -50, 100, 100, 50, b.accent, 2.6)
    glyph(b, 'arrow-right', w / 2 - 62, 0, 46)
  })
}

DRAW['lg-login'] = (b) => {
  const [user = 'tu@correo.com', password = '••••••••', button = 'Entrar'] = lines(b.second)
  const w = 660
  const typed = (value: string, from: number) => Array.from(value).slice(0, Math.max(0, Math.floor((b.t - from) * 18))).join('')
  piece(b, () => {
    glass(b, -w / 2, -330, w, 660, 60)
    face(b, 0, 0, -228, 54, b.title.text)
    label(b, b.title.text, 0, -130, 42, 800)
    glass(b, -w / 2 + 50, -76, w - 100, 100, 32)
    glyph(b, 'mail', -w / 2 + 100, -26, 36)
    label(b, typed(user, 0.9), -w / 2 + 140, -24, 30, 600, 'left')
    glass(b, -w / 2 + 50, 48, w - 100, 100, 32)
    glyph(b, 'lock', -w / 2 + 100, 98, 36)
    label(b, typed(password, 1.9), -w / 2 + 140, 100, 34, 600, 'left')
    const s = tap(b, 0, 222, 2.8)
    b.g.save()
    b.g.translate(0, 222)
    b.g.scale(s, s)
    glass(b, -w / 2 + 50, -54, w - 100, 108, 54, b.accent, 3)
    if (b.t > 3.1) glyph(b, 'check', 0, 0, 56)
    else label(b, button, 0, 3, 38, 800)
    b.g.restore()
  })
}

// ---------- avisos y tarjetas ----------

DRAW['lg-notify'] = (b) => {
  const [message = 'Tienes un mensaje nuevo', time = 'ahora'] = lines(b.second)
  const w = Math.min(room(b) * 0.9, 900)
  piece(b, () => {
    glass(b, -w / 2, -90, w, 180, 54)
    rect(b, -w / 2 + 32, -54, 108, 108, 30, b.accent)
    icon(b, b.title.graphic?.icon ?? 'bell', -w / 2 + 86, 0, 60, over(b.accent), 2.2)
    label(b, b.title.text, -w / 2 + 170, -28, 36, 800, 'left')
    label(b, message, -w / 2 + 170, 28, 30, 500, 'left')
    label(b, time, w / 2 - 40, -34, 24, 500, 'right', 'rgba(255,255,255,0.75)')
  }, 'bajar')
}

DRAW['lg-stackednotes'] = (b) => {
  const items = lines(b.second).map((l) => l.split('|')).slice(0, 4)
  if (!items.length) items.push(['Ana', '¿Nos vemos hoy?'], ['Banco', 'Pago recibido'], ['Agenda', 'Reunión a las 4'])
  const w = Math.min(room(b) * 0.9, 860)
  const step = spaced(b, 176)
  items.forEach(([who, what = ''], i) => {
    const age = b.t - 0.3 - i * 0.75
    if (age <= 0) return
    // Cada aviso nuevo entra arriba y empuja a los anteriores.
    const pushed = items.slice(i + 1).reduce((sum, _, k) => sum + out((b.t - 0.3 - (i + 1 + k) * 0.75) / 0.4), 0)
    b.g.save()
    b.g.translate(0, -(items.length - 1) * step * 0.5 + pushed * step)
    const p = spring(age / 0.7)
    b.g.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p)
    b.g.globalAlpha *= clamp(age * 4)
    glass(b, -w / 2, -76, w, 152, 46)
    face(b, i, -w / 2 + 84, 0, 44, who)
    label(b, who, -w / 2 + 152, -24, 32, 800, 'left')
    label(b, what, -w / 2 + 152, 26, 28, 500, 'left')
    b.g.restore()
  })
}

DRAW['lg-card'] = (b) => {
  const w = Math.min(room(b) * 0.72, 700)
  const body = wrap(b, b.second || 'Una frase corta que explique lo que ofreces.', 34, w - 100, 500).slice(0, 4)
  const h = 300 + body.length * 46
  piece(b, () => {
    glass(b, -w / 2, -h / 2, w, h, 56)
    glass(b, -w / 2 + 48, -h / 2 + 48, 104, 104, 30, b.accent, 2.6)
    glyph(b, b.title.graphic?.icon ?? 'zap', -w / 2 + 100, -h / 2 + 100, 54)
    label(b, b.title.text, -w / 2 + 50, -h / 2 + 208, 48, 800, 'left')
    body.forEach((value, i) => label(b, value, -w / 2 + 50, -h / 2 + 276 + i * 46, 32, 500, 'left'))
  })
}

DRAW['lg-features'] = (b) => {
  const items = lines(b.second).map((l) => l.split('|')).slice(0, 4)
  if (!items.length) items.push(['zap', 'Rápido'], ['shield', 'Seguro'], ['sparkles', 'Fácil'])
  const vertical = b.frame.w < b.frame.h
  const size = vertical ? 260 : Math.min(300, room(b) / items.length - 30)
  const columns = vertical ? 2 : items.length
  const gap = spaced(b, 30)
  items.forEach(([name, value = ''], i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    const rows = Math.ceil(items.length / columns)
    b.g.save()
    b.g.translate((col - (columns - 1) / 2) * (size + gap), (row - (rows - 1) / 2) * (size + gap))
    piece(b, () => {
      glass(b, -size / 2, -size / 2, size, size, 54)
      glyph(b, name.trim(), 0, -30, size * 0.32)
      label(b, value, 0, size * 0.28, 32, 800)
    }, 'rebote', i)
    b.g.restore()
  })
  if (b.title.text.trim()) piece(b, () => label(b, b.title.text, 0, -(Math.ceil(items.length / columns) * (size + gap)) / 2 - 50, 52, 800), 'bajar')
}

DRAW['lg-stat'] = (b) => {
  const value = b.value || 12500
  piece(b, () => {
    glass(b, -290, -190, 580, 380, 60)
    label(b, b.title.text, 0, -110, 36, 600)
    const shown = Math.round(value * smooth((b.t - 0.3) / 1.4))
    label(b, `${b.second}${shown.toLocaleString('es-ES')}`, 0, 0, 100, 800)
    const points = Array.from({ length: 12 }, (_, i): [number, number] => [-220 + i * 40, 120 - (i * 4 + Math.sin(i * 1.7) * 14)])
    const p = smooth((b.t - 0.4) / 1.4)
    line(b, points.slice(0, Math.max(2, Math.round(p * 12))), b.accent, 9)
  })
}

DRAW['lg-player'] = (b) => {
  const [artist = 'Artista'] = lines(b.second)
  const w = 700
  const total = b.value || 194
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  piece(b, () => {
    glass(b, -w / 2, -260, w, 520, 64)
    photo(b, 0, -w / 2 + 130, -140, 170, 170, rounded(b, 36))
    label(b, b.title.text, -w / 2 + 245, -175, 40, 800, 'left')
    label(b, artist, -w / 2 + 245, -118, 30, 500, 'left')
    for (let i = 0; i < 5; i++) {
      const h = 16 + 44 * Math.abs(Math.sin(b.t * (3 + i) + i))
      rect(b, w / 2 - 120 + i * 17, -140 - h / 2, 10, h, 5, b.accent)
    }
    const at = Math.min(total, total * 0.32 + b.t)
    rect(b, -w / 2 + 50, -6, w - 100, 12, 6, 'rgba(255,255,255,0.3)')
    rect(b, -w / 2 + 50, -6, (w - 100) * (at / total), 12, 6, WHITE)
    label(b, clock(at), -w / 2 + 50, 40, 24, 600, 'left')
    label(b, `-${clock(total - at)}`, w / 2 - 50, 40, 24, 600, 'right')
    glyph(b, 'skip-back', -170, 150, 62)
    glass(b, -64, 86, 128, 128, 64, WHITE, 1.6)
    glyph(b, 'pause', 0, 150, 56)
    glyph(b, 'skip-forward', 170, 150, 62)
  })
}

DRAW['lg-control'] = (b) => {
  piece(b, () => {
    const tiles: [number, number, string, number][] = [
      [-300, -300, 'wifi', 0.8], [-150, -300, 'bluetooth', 1.2], [-300, -150, 'plane', 99], [-150, -150, 'moon', 1.8],
    ]
    glass(b, -326, -326, 316, 316, 60)
    for (const [x, y, name, at] of tiles) {
      const on = b.t > at
      glass(b, x + 12, y + 12, 114, 114, 57, on ? b.accent : WHITE, on ? 3.2 : 1)
      glyph(b, name, x + 69, y + 69, 54)
    }
    // Dos deslizadores altos: brillo y volumen.
    ;[['sun', 0.72], ['volume-2', 0.5]].forEach(([name, level], i) => {
      const x = 14 + i * 160
      const value = Number(level) * smooth((b.t - 0.6 - i * 0.3) / 0.9)
      glass(b, x, -326, 140, 316, 56)
      b.g.save()
      b.g.beginPath()
      b.g.roundRect(x, -326, 140, 316, 56)
      b.g.clip()
      rect(b, x, -10 - 316 * value, 140, 316 * value, 0, 'rgba(255,255,255,0.88)')
      b.g.restore()
      icon(b, String(name), x + 70, -56, 52, value > 0.2 ? '#33363d' : WHITE, 2.2)
    })
    glass(b, -326, 14, 640, 170, 54)
    photo(b, 0, -250, 99, 110, 110, 26)
    label(b, b.title.text, -170, 76, 34, 800, 'left')
    label(b, b.second || 'Sonando ahora', -170, 122, 26, 500, 'left')
    glyph(b, 'play', 240, 99, 56)
  })
}

DRAW['lg-slider'] = (b) => {
  const level = ((b.value || 70) / 100) * smooth((b.t - 0.5) / 1.4)
  piece(b, () => {
    const w = 760
    glass(b, -w / 2, -90, w, 180, 60)
    label(b, b.title.text, -w / 2 + 46, -40, 32, 700, 'left')
    label(b, `${Math.round(level * 100)} %`, w / 2 - 46, -40, 32, 800, 'right')
    rect(b, -w / 2 + 46, 24, w - 92, 18, 9, 'rgba(255,255,255,0.28)')
    rect(b, -w / 2 + 46, 24, (w - 92) * level, 18, 9, b.accent)
    const x = -w / 2 + 46 + (w - 92) * level
    glass(b, x - 40, 3, 80, 60, 30, WHITE, 4)
  })
}

DRAW['lg-menu'] = (b) => {
  const items = lines(b.second).map((l) => l.split('|')).slice(0, 6)
  if (!items.length) items.push(['copy', 'Copiar'], ['share-2', 'Compartir'], ['star', 'Favorito'], ['trash', 'Eliminar'])
  const w = 480
  const h = items.length * 96 + 32
  const open = spring((b.t - 0.9) / 0.8)
  const chosen = b.t > 2 ? 1 : -1
  piece(b, () => {
    const s = tap(b, 0, -h / 2 - 70, 0.8)
    b.g.save()
    b.g.translate(0, -h / 2 - 70)
    b.g.scale(s, s)
    glass(b, -56, -56, 112, 112, 56, b.accent, 2)
    glyph(b, 'ellipsis', 0, 0, 58)
    b.g.restore()
  })
  if (open <= 0.02) return
  b.g.save()
  b.g.translate(0, -h / 2)
  b.g.scale(0.35 + 0.65 * open, 0.2 + 0.8 * open)
  b.g.globalAlpha *= clamp(open * 2)
  glass(b, -w / 2, 0, w, h, 46)
  items.forEach(([name, value = ''], i) => {
    const y = 64 + i * 96
    if (i === chosen) rect(b, -w / 2 + 14, y - 44, w - 28, 88, 26, 'rgba(255,255,255,0.22)')
    label(b, value, -w / 2 + 46, y + 2, 36, 600, 'left')
    glyph(b, name.trim(), w / 2 - 60, y, 40)
  })
  b.g.restore()
}

DRAW['lg-lens'] = (b) => {
  const w = room(b) * 0.7
  const x = Math.sin(b.t * 0.8) * w * 0.45
  const y = Math.sin(b.t * 1.3) * 90
  piece(b, () => {
    glass(b, x - 190, y - 190, 380, 380, 190, WHITE, 0.55)
    if (b.title.text.trim()) label(b, b.title.text, x, y + 4, 52, 800)
  }, 'zoom')
}

DRAW['lg-blobs'] = (b) => {
  const reach = Math.min(300, room(b) * 0.3)
  for (let i = 0; i < 4; i++) {
    const angle = b.t * (0.7 + i * 0.13) + (i * TAU) / 4
    const r = 90 + (i % 2) * 50 + 12 * Math.sin(b.t * 2 + i)
    const x = Math.cos(angle) * reach * (0.5 + 0.5 * Math.sin(b.t * 0.6 + i))
    const y = Math.sin(angle * 1.3) * reach * 0.6
    b.g.save()
    if (appear(b, i, 0, 0.15, 'elastico')) glass(b, x - r, y - r, r * 2, r * 2, r, i % 2 ? b.accent : WHITE, 1.2)
    b.g.restore()
  }
  if (b.title.text.trim()) piece(b, () => label(b, b.title.text, 0, 0, 72, 800), 'fundido')
}

DRAW['lg-title'] = (b) => {
  const size = 92
  const w = Math.min(room(b), wide(b, b.title.text, size, 800) + 140)
  piece(b, () => {
    const sub = b.second.trim()
    const h = sub ? 250 : 180
    glass(b, -w / 2, -h / 2, w, h, 60)
    onGlass(b, () => {
      b.g.font = `800 ${size}px "DM Sans Variable", sans-serif`
      b.g.textAlign = 'center'
      b.g.textBaseline = 'middle'
      b.g.fillStyle = WHITE
      b.g.fillText(b.title.text, 0, sub ? -32 : 4, w - 80)
    })
    if (sub) label(b, sub, 0, 62, 38, 500)
  })
}

DRAW['lg-weather'] = (b) => {
  const [place = 'Santo Domingo', sky = 'Soleado'] = lines(b.second)
  piece(b, () => {
    glass(b, -270, -230, 540, 460, 70)
    label(b, place, 0, -165, 34, 700)
    b.g.save()
    b.g.translate(-110, -40)
    b.g.rotate(b.t * 0.5)
    onGlass(b, () => icon(b, 'sun', 0, 0, 170, '#ffd23f', 2))
    b.g.restore()
    label(b, `${b.value || 28}°`, 90, -34, 120, 800)
    label(b, sky, 0, 78, 36, 600)
    ;['L', 'M', 'X', 'J', 'V'].forEach((day, i) => {
      const x = -180 + i * 90
      label(b, day, x, 140, 24, 600)
      glyph(b, i % 2 ? 'cloud-sun' : 'sun', x, 185, 36)
    })
  })
}

DRAW['lg-clock'] = (b) => {
  const start = b.value || 941
  const minutes = Math.floor(start / 100) * 60 + (start % 100) + Math.floor(b.t / 4)
  const value = `${Math.floor(minutes / 60) % 24}:${String(minutes % 60).padStart(2, '0')}`
  piece(b, () => {
    glass(b, -330, -170, 660, 340, 80)
    label(b, b.title.text, 0, -100, 34, 600)
    label(b, value, 0, 24, 190, 800)
  })
}

DRAW['lg-chat'] = (b) => {
  const messages = lines(b.second)
  if (!messages.length) messages.push('¿Viste el video nuevo?', '*¡Sí! Quedó brutal', '¿Cómo lo hiciste?', '*Con Prime Cut Pro')
  const w = Math.min(room(b) * 0.88, 820)
  const shown = messages.slice(0, 6)
  const step = spaced(b, 118)
  shown.forEach((raw, i) => {
    const mine = raw.startsWith('*')
    const value = raw.replace(/^\*/, '')
    const age = b.t - 0.3 - i * 0.8
    if (age <= -0.5) return
    const y = (i - (shown.length - 1) / 2) * step
    const bubble = Math.min(w * 0.78, wide(b, value, 34, 600) + 80)
    const x = mine ? w / 2 - bubble : -w / 2
    if (age <= 0) {
      // Está escribiendo.
      glass(b, mine ? w / 2 - 150 : -w / 2, y - 44, 150, 88, 44, mine ? b.accent : WHITE, mine ? 2.4 : 1)
      for (let k = 0; k < 3; k++) dot(b, (mine ? w / 2 - 150 : -w / 2) + 46 + k * 30, y - Math.max(0, Math.sin(b.t * 9 - k)) * 10, 9, WHITE)
      return
    }
    b.g.save()
    b.g.translate(mine ? w / 2 : -w / 2, y)
    const p = spring(age / 0.7)
    b.g.scale(0.5 + 0.5 * p, 0.5 + 0.5 * p)
    b.g.translate(mine ? -w / 2 : w / 2, -y)
    b.g.globalAlpha *= clamp(age * 5)
    glass(b, x, y - 48, bubble, 96, 44, mine ? b.accent : WHITE, mine ? 2.4 : 1)
    label(b, value, x + 40, y + 3, 34, 600, 'left')
    b.g.restore()
  })
}

DRAW['lg-fab'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('camera', 'image', 'mic', 'file-text')
  const open = spring((b.t - 1) / 0.9)
  names.slice(0, 5).forEach((name, i) => {
    const angle = -Math.PI / 2 + (i - (names.length - 1) / 2) * 0.7
    const far = spaced(b, 270) * open
    if (open <= 0.02) return
    const x = Math.cos(angle) * far
    const y = Math.sin(angle) * far
    glass(b, x - 60, y - 60, 120, 120, 60)
    glyph(b, name.trim(), x, y, 54)
  })
  piece(b, () => {
    const s = tap(b, 0, 0, 0.9)
    b.g.scale(s, s)
    glass(b, -80, -80, 160, 160, 80, b.accent, 3)
    b.g.rotate((clamp(open) * Math.PI) / 4)
    glyph(b, 'plus', 0, 0, 90, WHITE, 2.4)
  }, 'rebote')
  if (b.title.text.trim()) piece(b, () => label(b, b.title.text, 0, 170, 36, 700), 'fundido', 4)
}

DRAW['lg-carousel'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.7)
  const w = Math.min(room(b) * 0.56, 560)
  const names = lines(b.second)
  for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 2; k++) {
    const d = k - at
    b.g.save()
    b.g.translate(d * (w + spaced(b, 40)), 0)
    const s = 1 - 0.14 * Math.min(1, Math.abs(d))
    b.g.scale(s, s)
    if (appear(b, k - Math.floor(at) + 1, 0, 0.1, 'resorte')) {
      glass(b, -w / 2 - 22, -w * 0.64, w + 44, w * 1.36, 60)
      photo(b, wrapIndex(k, n), 0, -w * 0.09, w, w, rounded(b, 42))
      const name = names[wrapIndex(wrapIndex(k, n), Math.max(1, names.length))]
      label(b, name ?? b.title.text, 0, w * 0.58, 38, 800)
    }
    b.g.restore()
  }
}

DRAW['lg-profile'] = (b) => {
  const [role = 'Creador de contenido', button = 'Seguir', done = 'Siguiendo'] = lines(b.second)
  const followed = b.t > 2
  piece(b, () => {
    glass(b, -300, -320, 600, 640, 70)
    shadow(b, 20)
    dot(b, 0, -170, 108, WHITE)
    plain(b)
    face(b, 0, 0, -170, 100, b.title.text)
    label(b, b.title.text, 0, -14, 48, 800)
    label(b, role, 0, 42, 28, 500)
    const count = (b.value || 12400) + (followed ? 1 : 0)
    ;[[count.toLocaleString('es-ES'), 'seguidores'], ['318', 'videos'], ['1,2 M', 'me gusta']].forEach(([top, bottom], i) => {
      label(b, top, (i - 1) * 180, 122, 36, 800)
      label(b, bottom, (i - 1) * 180, 164, 22, 500)
    })
    const s = tap(b, 0, 244, 2)
    b.g.translate(0, 244)
    b.g.scale(s, s)
    glass(b, -200, -48, 400, 96, 48, followed ? WHITE : b.accent, followed ? 1 : 3)
    label(b, followed ? done : button, 0, 3, 36, 800)
  })
}
