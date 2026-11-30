/** Segunda tanda de cristal, carruseles, motion y tienda. */
import { back, card, clamp, dot, DRAW, hash, icon, line, out, over, partial, plain, rect, rgba, shadow, smooth, TAU, text, wrap, type Brush } from './elements'
import { appear, corner, elastic, face, glass, idle, lines, onGlass, photo, photoCount, rounded, slide, spaced, spring, wrapIndex } from './kit'

const WHITE = '#ffffff'
const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1500)
const font = (b: Brush, size: number, weight = 800) => {
  b.g.font = `${weight} ${size}px "DM Sans Variable", "DM Sans", "Segoe UI", sans-serif`
}
const soft = (b: Brush, draw: () => void) => {
  shadow(b, 18, 'rgba(0,0,0,0.55)', 6)
  draw()
  plain(b)
}
const label = (b: Brush, value: string, x: number, y: number, size: number, weight = 700, align: CanvasTextAlign = 'center', color = WHITE) =>
  onGlass(b, () => text(b, value, x, y, size, color, weight, align))
const glyph = (b: Brush, name: string, x: number, y: number, size: number, color = WHITE) => onGlass(b, () => icon(b, name, x, y, size, color, 2.2))
function show(b: Brush, draw: () => void, usual = 'resorte'): void {
  b.g.save()
  idle(b, 0, 7)
  if (appear(b, 0, 0, 0, usual)) draw()
  b.g.restore()
}
const frameCard = (b: Brush, i: number, x: number, y: number, w: number, h: number, r: number, extra = 1) => {
  shadow(b, 36, 'rgba(0,0,0,0.4)', 14)
  rect(b, x - w / 2, y - h / 2, w, h, corner(b, r, w, h), '#000000')
  plain(b)
  photo(b, i, x, y, w, h, r, extra)
}
const title = (b: Brush, y: number, size = 56) => {
  if (b.title.text.trim()) soft(b, () => text(b, b.title.text, 0, y, size, b.panel, 800))
}

// ---------- cristal ----------

DRAW['lg-dialog'] = (b) => {
  const [message = 'Esta acción no se puede deshacer.', cancel = 'Cancelar', ok = 'Aceptar'] = lines(b.second)
  show(b, () => {
    glass(b, -330, -210, 660, 420, 60)
    label(b, b.title.text, 0, -122, 44, 800)
    wrap(b, message, 30, 560, 500).slice(0, 3).forEach((row, i) => label(b, row, 0, -52 + i * 42, 30, 500))
    const pressed = b.t > 2
    glass(b, -296, 92, 286, 90, 45)
    label(b, cancel, -153, 139, 32, 700)
    b.g.save()
    b.g.translate(153, 137)
    const s = b.t > 2 && b.t < 2.2 ? 0.93 : 1
    b.g.scale(s, s)
    glass(b, -143, -45, 286, 90, 45, b.accent, pressed ? 4 : 3)
    label(b, ok, 0, 2, 32, 800)
    b.g.restore()
  })
}

DRAW['lg-ring'] = (b) => {
  const value = clamp((b.value || 72) / 100) * smooth((b.t - 0.4) / 1.6)
  show(b, () => {
    glass(b, -230, -260, 460, 520, 90)
    b.g.lineWidth = 34
    b.g.lineCap = 'round'
    b.g.beginPath()
    b.g.arc(0, -50, 140, 0, TAU)
    b.g.strokeStyle = 'rgba(255,255,255,0.22)'
    b.g.stroke()
    b.g.beginPath()
    b.g.arc(0, -50, 140, -Math.PI / 2, -Math.PI / 2 + Math.max(0.01, value) * TAU)
    b.g.strokeStyle = b.accent
    b.g.stroke()
    label(b, `${Math.round(value * 100)} %`, 0, -46, 78, 800)
    label(b, b.title.text, 0, 170, 38, 700)
  })
}

DRAW['lg-timer'] = (b) => {
  const total = Math.max(1, b.value || 90)
  const left = Math.max(0, total - b.t)
  show(b, () => {
    glass(b, -280, -250, 560, 500, 90)
    label(b, b.title.text, 0, -180, 34, 700)
    label(b, `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(Math.floor(left % 60)).padStart(2, '0')}`, 0, -40, 150, 800)
    rect(b, -220, 52, 440, 12, 6, 'rgba(255,255,255,0.25)')
    rect(b, -220, 52, Math.max(2, 440 * (left / total)), 12, 6, b.accent)
    glass(b, -190, 108, 108, 108, 54)
    glyph(b, 'x', -136, 162, 50)
    glass(b, 82, 108, 108, 108, 54, b.accent, 3)
    glyph(b, 'pause', 136, 162, 50)
  })
}

DRAW['lg-calendar'] = (b) => {
  const day = Math.max(1, Math.min(31, Math.round(b.value || 18)))
  show(b, () => {
    glass(b, -350, -340, 700, 680, 70)
    label(b, b.title.text, -300, -270, 42, 800, 'left')
    glyph(b, 'chevron-left', 200, -270, 40)
    glyph(b, 'chevron-right', 290, -270, 40)
    ;['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d, i) => label(b, d, -270 + i * 90, -192, 24, 700))
    for (let n = 1; n <= 31; n++) {
      const x = -270 + wrapIndex(n - 1, 7) * 90
      const y = -122 + Math.floor((n - 1) / 7) * 80
      if (n === day && b.t > 1) {
        const s = back((b.t - 1) / 0.5)
        glass(b, x - 40 * s, y - 40 * s, 80 * s, 80 * s, 40, b.accent, 4)
      }
      label(b, String(n), x, y + 2, 30, n === day ? 800 : 500)
    }
    if (b.second) label(b, b.second, 0, 292, 30, 700)
  })
}

DRAW['lg-ticket'] = (b) => {
  const [from = 'SDQ', to = 'MAD', date = '12 dic · 21:40', seat = '14A'] = lines(b.second)
  show(b, () => {
    glass(b, -420, -240, 840, 480, 60)
    label(b, b.title.text, -370, -176, 34, 700, 'left')
    label(b, date, 370, -176, 28, 600, 'right')
    label(b, from, -260, -50, 100, 800)
    label(b, to, 260, -50, 100, 800)
    const p = smooth((b.t - 0.5) / 2)
    b.g.setLineDash([8, 14])
    line(b, [[-130, -50], [130, -50]], 'rgba(255,255,255,0.6)', 5)
    b.g.setLineDash([])
    glyph(b, 'plane', -130 + 260 * p, -50 - Math.sin(p * Math.PI) * 36, 70, b.accent)
    b.g.setLineDash([14, 14])
    line(b, [[-380, 56], [380, 56]], 'rgba(255,255,255,0.45)', 3)
    b.g.setLineDash([])
    ;[['Asiento', seat], ['Puerta', 'B7'], ['Grupo', '2']].forEach(([name, value], i) => {
      label(b, name, -280 + i * 190, 100, 22, 600)
      label(b, value, -280 + i * 190, 146, 44, 800)
    })
    for (let i = 0; i < 34; i++) rect(b, 250 + i * 4, 90, hash(i) > 0.5 ? 3 : 1.5, 90, 0, 'rgba(255,255,255,0.85)')
  })
}

DRAW['lg-member'] = (b) => {
  const [holder = 'Tu Nombre', level = 'Miembro Oro', since = 'Desde 2026'] = lines(b.second)
  b.g.save()
  idle(b, 0, 10)
  if (appear(b, 0, 0, 0, 'voltear')) {
    b.g.rotate(Math.sin(b.t * 1.2) * 0.04)
    glass(b, -380, -230, 760, 460, 48, b.accent, 1.6)
    label(b, b.title.text, -330, -164, 44, 800, 'left')
    glyph(b, 'sparkles', 320, -164, 56)
    rect(b, -330, -60, 100, 76, 16, 'rgba(255,214,120,0.9)')
    for (let k = 0; k < 3; k++) line(b, [[-330, -41 + k * 19], [-230, -41 + k * 19]], 'rgba(120,80,0,0.6)', 3)
    label(b, level, -330, 80, 36, 700, 'left')
    label(b, holder, -330, 156, 40, 800, 'left')
    label(b, since, 330, 156, 26, 600, 'right')
  }
  b.g.restore()
}

DRAW['lg-otp'] = (b) => {
  const digits = (b.second || '482913').replace(/\D/g, '').slice(0, 6) || '482913'
  const full = b.t > 0.8 + digits.length * 0.32 + 0.3
  show(b, () => {
    glass(b, -380, -190, 760, 380, 60)
    label(b, b.title.text, 0, -112, 38, 800)
    const n = digits.length
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 112
      const typed = b.t > 0.8 + i * 0.32
      const pop = typed ? 1 + 0.15 * Math.sin(clamp((b.t - 0.8 - i * 0.32) / 0.25) * Math.PI) : 1
      b.g.save()
      b.g.translate(x, 6)
      b.g.scale(pop, pop)
      glass(b, -48, -62, 96, 124, 24, full ? '#30d158' : WHITE, full ? 3.4 : 1)
      if (typed) label(b, digits[i], 0, 3, 60, 800)
      b.g.restore()
    }
    if (full) glyph(b, 'check', 0, 126, 60, '#c9ffd8')
  })
}

DRAW['lg-orb'] = (b) => {
  const typed = Array.from(b.title.text).slice(0, Math.max(0, Math.floor((b.t - 0.8) * 20))).join('')
  const w = Math.min(room(b) * 0.9, 900)
  b.g.save()
  if (appear(b, 0, 0, 0, 'elastico')) {
    for (let i = 0; i < 4; i++) {
      const angle = b.t * (1.1 + i * 0.25) + i * 1.7
      const x = Math.cos(angle) * 54
      const y = -190 + Math.sin(angle * 1.3) * 44
      const colors = [b.accent, '#ff3d81', '#37e8de', '#8b5cf6']
      const glow = b.g.createRadialGradient(x, y, 0, x, y, 130)
      glow.addColorStop(0, rgba(colors[i], 0.85))
      glow.addColorStop(1, rgba(colors[i], 0))
      b.g.fillStyle = glow
      b.g.fillRect(x - 130, y - 130, 260, 260)
    }
    const r = 118 + 7 * Math.sin(b.t * 3)
    glass(b, -r, -190 - r, r * 2, r * 2, r, WHITE, 0.7)
  }
  b.g.restore()
  b.g.save()
  b.g.translate(0, 80)
  if (appear(b, 0, 0.4, 0, 'subir')) {
    glass(b, -w / 2, -66, w, 132, 66)
    glyph(b, 'sparkles', -w / 2 + 64, 0, 48, b.accent)
    label(b, typed || b.second || 'Pregunta lo que quieras', -w / 2 + 118, 3, 36, 600, 'left', typed ? WHITE : 'rgba(255,255,255,0.65)')
    glass(b, w / 2 - 118, -52, 104, 104, 52, b.accent, 3)
    glyph(b, 'arrow-up', w / 2 - 66, 0, 52)
  }
  b.g.restore()
}

DRAW['lg-pill'] = (b) => {
  const open = spring((b.t - 0.9) / 0.9)
  const w = 130 + 590 * clamp(open)
  show(b, () => {
    glass(b, -w / 2, -65, w, 130, 65)
    b.g.save()
    b.g.translate(-w / 2 + 65, 0)
    b.g.rotate(b.t * 1.8)
    photo(b, 0, 0, 0, 100, 100, 50)
    b.g.restore()
    if (open < 0.6) return
    label(b, b.title.text, -w / 2 + 142, -20, 34, 800, 'left')
    label(b, b.second || 'Sonando ahora', -w / 2 + 142, 28, 24, 500, 'left')
    for (let i = 0; i < 5; i++) {
      const tall = 12 + 52 * Math.abs(Math.sin(b.t * (4 + i) + i * 1.3))
      rect(b, w / 2 - 120 + i * 17, -tall / 2, 10, tall, 5, b.accent)
    }
  })
}

DRAW['lg-reactions'] = (b) => {
  const emojis = lines(b.second)
  const set = emojis.length ? emojis : ['👍', '❤️', '😂', '😮', '😢', '🔥']
  const shown = set.slice(0, 7)
  const gap = spaced(b, 108)
  const w = shown.length * gap + 30
  const { index } = slide(b, 0.55, 0.2)
  show(b, () => {
    glass(b, -w / 2, -66, w, 132, 66)
    shown.forEach((emoji, i) => {
      const x = (i - (shown.length - 1) / 2) * gap
      const pop = elastic((b.t - 0.3 - i * 0.09) / 0.8)
      const chosen = b.t > 1.2 && wrapIndex(index, shown.length) === i
      if (pop <= 0) return
      b.g.font = `${(chosen ? 96 : 62) * pop}px "Segoe UI Emoji", sans-serif`
      b.g.textAlign = 'center'
      b.g.textBaseline = 'middle'
      b.g.fillStyle = WHITE
      b.g.fillText(emoji.trim(), x, chosen ? -34 : 6)
    })
  }, 'zoom')
}

DRAW['lg-pricecard'] = (b) => {
  const [price = '$12', per = 'al mes', ...features] = lines(b.second)
  const list = features.length ? features.slice(0, 5) : ['Videos sin límite', 'Exporta en 4K', 'Sin marca de agua']
  show(b, () => {
    const h = 420 + list.length * 66
    glass(b, -290, -h / 2, 580, h, 64)
    label(b, b.title.text, 0, -h / 2 + 76, 40, 700)
    label(b, price, 0, -h / 2 + 186, 130, 800)
    label(b, per, 0, -h / 2 + 276, 28, 500)
    list.forEach((value, i) => {
      b.g.save()
      b.g.translate(0, -h / 2 + 344 + i * 66)
      if (appear(b, i, 0.6, 0.18, 'izquierda')) {
        glyph(b, 'check', -220, 0, 36, b.accent)
        label(b, value, -180, 2, 30, 600, 'left')
      }
      b.g.restore()
    })
    glass(b, -240, h / 2 - 116, 480, 88, 44, b.accent, 3.4)
    label(b, 'Empezar', 0, h / 2 - 70, 34, 800)
  }, 'subir')
}

DRAW['lg-header'] = (b) => {
  const items = lines(b.second)
  const links = items.length ? items.slice(0, 4) : ['Inicio', 'Productos', 'Precios', 'Contacto']
  const w = Math.min(room(b), 1400)
  show(b, () => {
    glass(b, -w / 2, -60, w, 120, 60)
    glass(b, -w / 2 + 14, -46, 92, 92, 46, b.accent, 3.4)
    glyph(b, 'zap', -w / 2 + 60, 0, 48)
    label(b, b.title.text, -w / 2 + 126, 3, 36, 800, 'left')
    links.forEach((value, i) => {
      b.g.save()
      b.g.translate(w / 2 - 150 - (links.length - 1 - i) * Math.min(200, w * 0.13) - 80, 3)
      if (appear(b, i, 0.35, 0.1, 'bajar')) label(b, value, 0, 0, 28, 600)
      b.g.restore()
    })
    glyph(b, 'menu', w / 2 - 62, 0, 46)
  }, 'bajar')
}

// ---------- carruseles ----------

DRAW['car-cube'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.8, 0.8)
  const w = Math.min(room(b) * 0.6, 620)
  const h = w
  title(b, -h / 2 - 70)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    const angle = (progress * Math.PI) / 2
    const out_ = Math.cos(angle)
    const in_ = Math.sin(angle)
    const centre = -w / 2 + w * out_
    // La cara que se va y la que llega comparten la arista.
    if (out_ > 0.01) {
      b.g.save()
      b.g.translate(centre - (w * out_) / 2, 0)
      b.g.scale(out_, 1 - 0.06 * in_)
      frameCard(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 16))
      b.g.globalAlpha *= in_ * 0.5
      rect(b, -w / 2, -h / 2, w, h, rounded(b, 16), '#000000')
      b.g.restore()
    }
    if (in_ > 0.01) {
      b.g.save()
      b.g.translate(centre + (w * in_) / 2, 0)
      b.g.scale(in_, 1 - 0.06 * out_)
      frameCard(b, wrapIndex(index + 1, n), 0, 0, w, h, rounded(b, 16))
      b.g.globalAlpha *= out_ * 0.5
      rect(b, -w / 2, -h / 2, w, h, rounded(b, 16), '#000000')
      b.g.restore()
    }
  }
  b.g.restore()
}

DRAW['car-book'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.9, 0.9)
  const w = Math.min(room(b) * 0.43, 480)
  const h = w * 1.3
  title(b, -h / 2 - 64)
  const left = wrapIndex(index * 2, n)
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    frameCard(b, left, -w / 2, 0, w, h, rounded(b, 12))
    frameCard(b, wrapIndex(left + 3, n), w / 2, 0, w, h, rounded(b, 12))
    // La hoja que pasa de derecha a izquierda.
    const turn = Math.cos(progress * Math.PI)
    b.g.save()
    b.g.scale(Math.max(0.01, Math.abs(turn)), 1 + 0.05 * Math.sin(progress * Math.PI))
    photo(b, wrapIndex(turn >= 0 ? left + 1 : left + 2, n), (turn >= 0 ? 1 : -1) * (w / 2), 0, w, h, rounded(b, 12))
    b.g.globalAlpha *= (1 - Math.abs(turn)) * 0.55
    rect(b, turn >= 0 ? 0 : -w, -h / 2, w, h, 0, '#000000')
    b.g.restore()
    rect(b, -3, -h / 2, 6, h, 3, 'rgba(0,0,0,0.35)')
  }
  b.g.restore()
}

DRAW['car-iris'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 2, 0.9)
  const w = Math.min(room(b) * 0.86, 1000)
  const h = w * 0.64
  title(b, -h / 2 - 66)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    frameCard(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 32))
    if (progress > 0) {
      b.g.save()
      b.g.beginPath()
      b.g.roundRect(-w / 2, -h / 2, w, h, rounded(b, 32))
      b.g.clip()
      b.g.beginPath()
      b.g.arc(0, 0, Math.hypot(w, h) * 0.52 * progress, 0, TAU)
      b.g.clip()
      photo(b, wrapIndex(index + 1, n), 0, 0, w, h, 0, 1.15 - 0.15 * progress)
      b.g.restore()
    }
  }
  b.g.restore()
}

DRAW['car-zoomthrough'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.8, 0.7)
  const { x, y, w, h } = b.frame
  const draw = (k: number, scale: number, alpha: number) => {
    b.g.save()
    b.g.globalAlpha *= alpha
    photo(b, wrapIndex(k, n), x + w / 2, y + h / 2, w * scale, h * scale, 0)
    b.g.restore()
  }
  draw(index, 1 + progress * 2.2, 1)
  if (progress > 0) draw(index + 1, 0.55 + 0.45 * progress, smooth(progress * 1.3))
  title(b, y + h - 90, 60)
}

DRAW['car-accordion'] = (b) => {
  const n = Math.min(6, photoCount(b))
  const { at } = slide(b, 1.5, 0.55)
  const total = Math.min(room(b), 1300)
  const h = Math.min(total * 0.5, 600)
  const gap = spaced(b, 14)
  const names = lines(b.second)
  const here = at % n
  // Cada franja pesa según lo cerca que esté de la elegida.
  const weights = Array.from({ length: n }, (_, i) => 1 + 3.4 * Math.max(0, 1 - Math.min(Math.abs(i - here), n - Math.abs(i - here))))
  const sum = weights.reduce((a, c) => a + c, 0)
  let x = -total / 2
  weights.forEach((weight, i) => {
    const w = ((total - gap * (n - 1)) * weight) / sum
    b.g.save()
    b.g.translate(x + w / 2, 0)
    if (appear(b, i, 0, 0.08, 'subir')) {
      photo(b, i, 0, 0, w, h, rounded(b, 30))
      if (weight > 2.4 && names.length) {
        rect(b, -w / 2, h / 2 - 90, w, 90, rounded(b, 30), 'rgba(0,0,0,0.5)')
        text(b, names[i % names.length], 0, h / 2 - 43, 36, WHITE, 800)
      }
    }
    b.g.restore()
    x += w + gap
  })
  title(b, -h / 2 - 56)
}

DRAW['car-parallax'] = (b) => {
  const n = photoCount(b, 6)
  const columns = b.frame.w < b.frame.h ? 2 : 3
  const gap = spaced(b, 22)
  const w = Math.min((Math.min(b.frame.w, 1500) - gap * (columns + 1)) / columns, 430)
  const h = w * 1.25
  const step = h + gap
  for (let c = 0; c < columns; c++) {
    const speed = 110 + (c % 2) * 70
    const shift = b.t * speed * (c % 2 ? -1 : 1) + c * 170
    const first = Math.floor(shift / step)
    for (let k = first - 3; k <= first + 3; k++) {
      b.g.save()
      b.g.translate((c - (columns - 1) / 2) * (w + gap), k * step - shift)
      if (appear(b, c, 0, 0.18, 'fundido')) photo(b, wrapIndex(k + c * 2, n), 0, 0, w, h, rounded(b, 24))
      b.g.restore()
    }
  }
  if (b.title.text) {
    font(b, 84)
    const wide = b.g.measureText(b.title.text).width + 90
    b.g.save()
    if (appear(b, 0, 0.8, 0, 'elastico')) {
      shadow(b, 40, 'rgba(0,0,0,0.5)')
      rect(b, -wide / 2, -76, wide, 152, rounded(b, 40), b.accent)
      plain(b)
      text(b, b.title.text, 0, 4, 84, over(b.accent), 800)
    }
    b.g.restore()
  }
}

DRAW['car-tiles'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 2, 1)
  const w = Math.min(room(b) * 0.84, 980)
  const h = w * 0.66
  const columns = 6
  const rows = 4
  title(b, -h / 2 - 66)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    photo(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 28))
    if (progress > 0)
      for (let i = 0; i < columns * rows; i++) {
        const p = smooth(progress * 2.2 - hash(i + index * 31) * 1.2)
        if (p <= 0) continue
        const cw = w / columns
        const ch = h / rows
        const cx = -w / 2 + (i % columns) * cw + cw / 2
        const cy = -h / 2 + Math.floor(i / columns) * ch + ch / 2
        b.g.save()
        b.g.beginPath()
        b.g.rect(cx - (cw * p) / 2 - 0.5, cy - (ch * p) / 2 - 0.5, cw * p + 1, ch * p + 1)
        b.g.clip()
        photo(b, wrapIndex(index + 1, n), 0, 0, w, h, rounded(b, 28))
        b.g.restore()
      }
  }
  b.g.restore()
}

DRAW['car-spin'] = (b) => {
  const n = Math.min(8, photoCount(b, 6))
  const radius = Math.min(room(b) * 0.32, 330)
  const turn = (b.t / Math.max(0.4, b.title.graphic?.interval ?? 2)) * (TAU / n)
  const side = Math.min(radius * 0.72, 240)
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * TAU + turn - Math.PI / 2
    b.g.save()
    b.g.translate(Math.cos(angle) * radius * (b.title.graphic?.gap ?? 1), Math.sin(angle) * radius * (b.title.graphic?.gap ?? 1))
    if (appear(b, i, 0, 0.08, 'elastico')) {
      shadow(b, 28, 'rgba(0,0,0,0.4)')
      dot(b, 0, 0, side / 2 + 8, WHITE)
      plain(b)
      face(b, i, 0, 0, side / 2)
    }
    b.g.restore()
  }
  b.g.save()
  if (appear(b, 0, 0.7, 0, 'zoom') && b.title.text) soft(b, () => text(b, b.title.text, 0, 0, 56, b.panel, 800))
  b.g.restore()
}

DRAW['car-filmroll'] = (b) => {
  const n = photoCount(b)
  const w = Math.min(room(b) * 0.4, 430)
  const h = w * 0.72
  const step = w + 36
  const shift = (b.t * step) / Math.max(0.4, b.title.graphic?.interval ?? 1.8)
  const first = Math.floor(shift / step)
  const reach = Math.ceil(b.frame.w / step / 2) + 2
  b.g.rotate(-0.05)
  const p = out(b.t / 0.6)
  rect(b, b.frame.x - 100, -h / 2 - 66, (b.frame.w + 200) * p, h + 132, 0, '#101014')
  for (let x = b.frame.x - 100 - (shift % 52); x < b.frame.x + (b.frame.w + 200) * p - 100; x += 52) {
    rect(b, x, -h / 2 - 48, 26, 30, 6, '#d8d8de')
    rect(b, x, h / 2 + 18, 26, 30, 6, '#d8d8de')
  }
  for (let k = first - reach; k <= first + reach; k++) {
    b.g.save()
    b.g.translate(k * step - shift, 0)
    if (appear(b, Math.abs(k - first), 0.2, 0.08, 'fundido')) photo(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 8))
    b.g.restore()
  }
  title(b, h / 2 + 130, 52)
}

// ---------- motion ----------

DRAW['mo-bigcount'] = (b) => {
  const from = Math.max(1, Math.round(b.value || 3))
  const whole = Math.floor(b.t)
  const age = b.t - whole
  const value = whole < from ? String(from - whole) : b.title.text || '¡YA!'
  const size = whole < from ? 520 : 240
  const s = whole < from ? 1.7 - 0.7 * out(age / 0.3) - age * 0.18 : back((b.t - from) / 0.45)
  b.g.save()
  b.g.scale(Math.max(0.01, s), Math.max(0.01, s))
  b.g.globalAlpha *= whole < from ? clamp(age * 8) * clamp((1 - age) * 3) : 1
  soft(b, () => text(b, value, 0, 12, size, whole < from ? b.panel : b.accent, 800))
  b.g.restore()
  if (age < 0.6 && whole <= from) {
    b.g.beginPath()
    b.g.arc(0, 0, 230 + 330 * out(age / 0.6), 0, TAU)
    b.g.strokeStyle = rgba(b.accent, 1 - age / 0.6)
    b.g.lineWidth = 18
    b.g.stroke()
  }
}

DRAW['mo-bubble'] = (b) => {
  const rows = wrap(b, b.title.text, 52, Math.min(room(b) - 160, 760), 800).slice(0, 4)
  font(b, 52)
  const w = Math.max(...rows.map((r) => b.g.measureText(r).width), 200) + 100
  const h = rows.length * 66 + 70
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'elastico')) {
    shadow(b, 40, 'rgba(0,0,0,0.4)', 16)
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 60), b.panel)
    b.g.beginPath()
    b.g.moveTo(-w / 4, h / 2 - 4)
    b.g.lineTo(-w / 4 - 30, h / 2 + 74)
    b.g.lineTo(-w / 4 + 70, h / 2 - 4)
    b.g.fillStyle = b.panel
    b.g.fill()
    plain(b)
    rows.forEach((row, i) => text(b, row, 0, -h / 2 + 68 + i * 66, 52, b.ink, 800))
  }
  b.g.restore()
}

DRAW['mo-marker'] = (b) => {
  font(b, 96)
  const rows = wrap(b, b.title.text, 96, Math.min(room(b), 1300), 800).slice(0, 3)
  rows.forEach((row, i) => {
    const y = (i - (rows.length - 1) / 2) * 130
    font(b, 96)
    const w = b.g.measureText(row).width
    const p = smooth((b.t - 0.4 - i * 0.35) / 0.4)
    b.g.save()
    b.g.translate(0, y)
    b.g.rotate(-0.012)
    rect(b, -w / 2 - 16, 6, (w + 32) * p, 52, 8, b.accent)
    b.g.restore()
    b.g.save()
    b.g.translate(0, y)
    if (appear(b, i, 0, 0.18, 'subir')) soft(b, () => text(b, row, 0, 0, 96, b.panel, 800))
    b.g.restore()
  })
}

DRAW['mo-boxdraw'] = (b) => {
  font(b, 100)
  const w = Math.min(room(b), b.g.measureText(b.title.text).width + 150)
  const h = 220
  const around: [number, number][] = [[0, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [0, -h / 2]]
  line(b, partial(around, smooth(b.t / 0.9)), b.accent, 12)
  b.g.save()
  if (appear(b, 0, 0.6, 0, 'zoom')) soft(b, () => text(b, b.title.text, 0, 4, 100, b.panel, 800))
  b.g.restore()
  if (b.second) {
    const p = back((b.t - 1) / 0.5)
    if (p > 0) {
      font(b, 36)
      const small = b.g.measureText(b.second).width + 56
      b.g.save()
      b.g.translate(0, h / 2)
      b.g.scale(p, p)
      rect(b, -small / 2, -32, small, 64, 32, b.accent)
      text(b, b.second, 0, 2, 36, over(b.accent), 800)
      b.g.restore()
    }
  }
}

DRAW['mo-emojipop'] = (b) => {
  const emoji = (b.title.text || '🤯').trim()
  const p = elastic(b.t / 1.1)
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU
    const q = clamp((b.t - 0.15) / 0.7)
    if (q > 0 && q < 1) line(b, [[Math.cos(angle) * (170 + 190 * q), Math.sin(angle) * (170 + 190 * q)], [Math.cos(angle) * (230 + 220 * q), Math.sin(angle) * (230 + 220 * q)]], rgba(b.accent, 1 - q), 18)
  }
  b.g.save()
  b.g.rotate(Math.sin(b.t * 3) * 0.1)
  b.g.font = `${Math.max(1, 340 * p)}px "Segoe UI Emoji", sans-serif`
  b.g.textAlign = 'center'
  b.g.textBaseline = 'middle'
  b.g.fillStyle = WHITE
  b.g.fillText(emoji, 0, 20)
  b.g.restore()
}

DRAW['mo-starburst'] = (b) => {
  const p = elastic(b.t / 1.1)
  b.g.save()
  b.g.scale(Math.max(0.01, p), Math.max(0.01, p))
  b.g.save()
  b.g.rotate(b.t * 0.35)
  b.g.beginPath()
  for (let i = 0; i < 40; i++) {
    const r = i % 2 ? 290 : 335
    const angle = (i / 40) * TAU
    b.g.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  b.g.closePath()
  shadow(b, 40, 'rgba(0,0,0,0.4)', 14)
  b.g.fillStyle = b.accent
  b.g.fill()
  plain(b)
  b.g.restore()
  b.g.beginPath()
  b.g.arc(0, 0, 255, 0, TAU)
  b.g.setLineDash([14, 16])
  b.g.strokeStyle = rgba(over(b.accent), 0.7)
  b.g.lineWidth = 6
  b.g.stroke()
  b.g.setLineDash([])
  b.g.rotate(-0.12)
  font(b, 150)
  const size = Math.min(150, (150 * 440) / Math.max(1, b.g.measureText(b.title.text).width))
  text(b, b.title.text, 0, b.second ? -26 : 4, size, over(b.accent), 800)
  if (b.second) text(b, b.second, 0, 90, 48, over(b.accent), 700)
  b.g.restore()
}

DRAW['mo-loading'] = (b) => {
  const p = smooth((b.t - 0.3) / Math.max(1, b.value || 3))
  const w = Math.min(room(b) * 0.8, 900)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    soft(b, () => text(b, p >= 1 ? b.second || '¡Listo!' : b.title.text, 0, -80, 56, b.panel, 800))
    rect(b, -w / 2, -22, w, 44, 22, rgba(b.panel, 0.25))
    rect(b, -w / 2, -22, Math.max(44, w * p), 44, 22, b.accent)
    soft(b, () => text(b, `${Math.round(p * 100)} %`, 0, 80, 72, b.accent, 800))
    if (p >= 1) {
      const s = back((b.t - 0.3 - (b.value || 3)) / 0.5)
      dot(b, w / 2 + 6, 0, 44 * s, b.accent)
      icon(b, 'check', w / 2 + 6, 0, 52 * s, over(b.accent), 3)
    }
  }
  b.g.restore()
}

DRAW['mo-confettititle'] = (b) => {
  const colors = [b.accent, '#ff3d81', '#37e8de', '#ffc247', WHITE]
  for (let i = 0; i < 90; i++) {
    const p = (b.t - 0.25) / (1.6 + hash(i) * 1.4)
    if (p <= 0 || p >= 1) continue
    const angle = hash(i * 3) * TAU
    const far = out(p * 1.6) * (200 + hash(i * 5) * 620)
    b.g.save()
    b.g.translate(Math.cos(angle) * far, Math.sin(angle) * far * 0.65 + p * p * 420)
    b.g.rotate(p * 12 * (hash(i + 2) - 0.5) + i)
    b.g.globalAlpha *= 1 - smooth((p - 0.65) / 0.35)
    rect(b, -12, -7, 24, 14, 3, colors[i % 5])
    b.g.restore()
  }
  font(b, 150)
  const size = Math.min(150, (150 * room(b)) / Math.max(1, b.g.measureText(b.title.text).width))
  b.g.save()
  if (appear(b, 0, 0.1, 0, 'elastico')) {
    soft(b, () => text(b, b.title.text, 0, 0, size, b.panel, 800))
    if (b.second) soft(b, () => text(b, b.second, 0, size * 0.85, 48, b.accent, 700))
  }
  b.g.restore()
}

DRAW['mo-splitreveal'] = (b) => {
  const { x, y, w, h } = b.frame
  const p = smooth((b.t - 0.5) / 0.7)
  // Dos puertas que se abren y dejan el título.
  rect(b, x, y, (w / 2) * (1 - p) + 1, h, 0, b.accent)
  rect(b, x + w - (w / 2) * (1 - p) - 1, y, (w / 2) * (1 - p) + 1, h, 0, b.accent)
  if (p < 0.2) line(b, [[0, y], [0, y + h * smooth(b.t / 0.45)]], over(b.accent), 8)
  if (p > 0.3) {
    b.g.save()
    b.g.globalAlpha *= smooth((p - 0.3) / 0.5)
    soft(b, () => text(b, b.title.text, 0, -10, 110, b.panel, 800))
    if (b.second) soft(b, () => text(b, b.second, 0, 90, 44, b.panel, 600))
    b.g.restore()
  }
}

DRAW['mo-callouts'] = (b) => {
  const rows = lines(b.second).map((l) => l.split('|')).slice(0, 4)
  if (!rows.length) rows.push(['Aquí está la clave', '-300', '-180'], ['Y este detalle', '320', '40'], ['No lo olvides', '-260', '210'])
  rows.forEach(([value, px = '0', py = '0'], i) => {
    const x = Number(px) || 0
    const y = Number(py) || 0
    const age = b.t - 0.3 - i * 0.8
    if (age <= 0) return
    const dir = x >= 0 ? 1 : -1
    const to: [number, number] = [x + dir * 90, y - 90]
    dot(b, x, y, 14 * back(age / 0.3), b.accent)
    dot(b, x, y, 16 + 40 * ((age * 0.9) % 1), rgba(b.accent, 0.35 * (1 - ((age * 0.9) % 1))))
    line(b, partial([[x, y], to, [to[0] + dir * 40, to[1]]], smooth(age / 0.45)), b.accent, 7)
    if (age < 0.4) return
    font(b, 34)
    const w = b.g.measureText(value).width + 52
    b.g.save()
    b.g.translate(to[0] + dir * 40, to[1])
    if (appear(b, 0, 0.7 + i * 0.8, 0, 'zoom')) {
      shadow(b, 24)
      rect(b, dir > 0 ? 0 : -w, -34, w, 68, rounded(b, 34), b.panel)
      plain(b)
      text(b, value, (dir * w) / 2, 2, 34, b.ink, 800)
    }
    b.g.restore()
  })
}

DRAW['mo-wavetext'] = (b) => {
  const letters = Array.from(b.title.text)
  font(b, 150)
  const size = Math.min(150, (150 * room(b)) / Math.max(1, b.g.measureText(b.title.text).width))
  font(b, size)
  let x = -b.g.measureText(b.title.text).width / 2
  letters.forEach((letter, i) => {
    font(b, size)
    const w = b.g.measureText(letter).width
    const p = out((b.t - i * 0.05) / 0.4)
    const hue = Math.sin(b.t * 3 - i * 0.45)
    b.g.save()
    b.g.translate(x + w / 2, hue * size * 0.18 + (1 - p) * 80)
    b.g.globalAlpha *= p
    soft(b, () => text(b, letter, 0, 0, size, hue > 0.55 ? b.accent : b.panel, 800))
    b.g.restore()
    x += w
  })
}

DRAW['mo-typeterminal'] = (b) => {
  const rows = (b.second || '$ prime-cut crear video\n✓ clips cargados\n✓ música añadida\n✓ exportado en 4K').split('\n').slice(0, 8)
  const w = Math.min(room(b) * 0.88, 940)
  const h = rows.length * 60 + 150
  show(b, () => {
    shadow(b, 50, 'rgba(0,0,0,0.5)', 20)
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 28), '#0d0f14')
    plain(b)
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) => dot(b, -w / 2 + 40 + i * 36, -h / 2 + 40, 11, color))
    text(b, b.title.text, 0, -h / 2 + 42, 24, 'rgba(255,255,255,0.5)', 600)
    let at = 0.4
    rows.forEach((row, i) => {
      const command = row.startsWith('$')
      const age = b.t - at
      at += command ? row.length / 22 + 0.4 : 0.45
      if (age <= 0) return
      const shown = command ? row.slice(0, Math.floor(age * 22)) : row
      b.g.font = '600 30px "Cascadia Code", Consolas, monospace'
      b.g.textAlign = 'left'
      b.g.textBaseline = 'middle'
      b.g.fillStyle = command ? '#e6e9f2' : row.startsWith('✓') ? '#5ee38a' : 'rgba(230,233,242,0.7)'
      b.g.fillText(shown, -w / 2 + 40, -h / 2 + 112 + i * 60)
    })
  }, 'zoom')
}

// ---------- tienda ----------

DRAW['prod-flashsale'] = (b) => {
  const [offer = '2x1', until = 'Solo este fin de semana'] = lines(b.second)
  const w = Math.min(room(b), 1200)
  const p = spring(b.t / 0.8)
  b.g.save()
  b.g.rotate(-0.06)
  b.g.translate((1 - p) * -b.frame.w, 0)
  rect(b, b.frame.x - 200, -150, b.frame.w + 400, 300, 0, b.accent)
  const stripe = `${b.title.text}  ⚡  `.toUpperCase()
  font(b, 34)
  const length = b.g.measureText(stripe).width
  ;[-116, 120].forEach((y, k) => {
    const shift = (b.t * 130 * (k ? -1 : 1)) % length
    for (let at = b.frame.x - 600 + shift; at < b.frame.x + b.frame.w + 400; at += length) text(b, stripe, at, y, 34, rgba(over(b.accent), 0.65), 800, 'left')
  })
  const pop = 1 + 0.06 * Math.sin(b.t * 7)
  b.g.scale(pop, pop)
  text(b, offer, 0, -16, Math.min(170, (170 * w) / Math.max(1, offer.length * 100)), over(b.accent), 800)
  text(b, until, 0, 72, 38, over(b.accent), 700)
  b.g.restore()
}

DRAW['prod-pricetag'] = (b) => {
  const [price = '$39', before = '$65'] = lines(b.second)
  const swing = Math.sin(b.t * 2.4) * 0.22 * Math.max(0.35, 1 - b.t / 6)
  b.g.save()
  b.g.translate(0, -330)
  if (appear(b, 0, 0, 0, 'bajar')) {
    b.g.rotate(swing)
    line(b, [[0, -40], [0, 130]], b.panel, 6)
    shadow(b, 40, 'rgba(0,0,0,0.4)', 16)
    b.g.beginPath()
    b.g.moveTo(0, 90)
    b.g.lineTo(210, 220)
    b.g.lineTo(210, 590)
    b.g.lineTo(-210, 590)
    b.g.lineTo(-210, 220)
    b.g.closePath()
    b.g.fillStyle = b.accent
    b.g.fill()
    plain(b)
    dot(b, 0, 178, 24, '#17181c')
    text(b, b.title.text, 0, 280, 40, over(b.accent), 800)
    text(b, price, 0, 400, 140, over(b.accent), 800)
    const wide = text(b, before, 0, 510, 52, rgba(over(b.accent), 0.65), 700)
    line(b, partial([[-wide / 2 - 8, 522], [wide / 2 + 8, 498]], smooth((b.t - 1) / 0.4)), over(b.accent), 7)
  }
  b.g.restore()
}

DRAW['prod-menu'] = (b) => {
  const rows = lines(b.second).map((l) => l.split('|')).slice(0, 5)
  if (!rows.length) rows.push(['Hamburguesa de la casa', '$8'], ['Pizza artesanal', '$11'], ['Tacos al pastor', '$7'], ['Batida natural', '$4'])
  const w = Math.min(room(b) * 0.88, 840)
  const h = rows.length * 150 + 150
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, w, h, rounded(b, 48))
    text(b, b.title.text, 0, -h / 2 + 68, 52, b.ink, 800)
    rows.forEach(([name, price = ''], i) => {
      b.g.save()
      b.g.translate(0, -h / 2 + 190 + i * 150)
      if (appear(b, i, 0.35, 0.2, 'derecha')) {
        photo(b, i, -w / 2 + 100, 0, 120, 120, rounded(b, 30))
        text(b, name, -w / 2 + 184, 2, 32, b.ink, 700, 'left')
        rect(b, w / 2 - 160, -34, 122, 68, 34, b.accent)
        text(b, price, w / 2 - 99, 2, 34, over(b.accent), 800)
      }
      b.g.restore()
    })
  }
  b.g.restore()
}

DRAW['prod-bundle'] = (b) => {
  const [offer = 'Lleva 3, paga 2', price = '$30'] = lines(b.second)
  const side = Math.min(room(b) * 0.27, 320)
  const gap = spaced(b, 70)
  title(b, -side / 2 - 90)
  ;[-1, 0, 1].forEach((k, i) => {
    b.g.save()
    b.g.translate(k * (side + gap), 0)
    if (appear(b, i, 0.15, 0.3, 'rebote')) {
      card(b, side, side, rounded(b, 40))
      photo(b, i, 0, 0, side - 24, side - 24, rounded(b, 30))
      if (i === 2 && b.t > 1.8) {
        const s = back((b.t - 1.8) / 0.5)
        dot(b, side / 2 - 20, -side / 2 + 20, 58 * s, b.accent)
        text(b, 'GRATIS', side / 2 - 20, -side / 2 + 23, 24 * s, over(b.accent), 800)
      }
    }
    b.g.restore()
    if (i) {
      b.g.save()
      b.g.translate((k - 0.5) * (side + gap), 0)
      if (appear(b, 0, 0.5 + i * 0.25, 0, 'elastico')) {
        dot(b, 0, 0, 38, b.accent)
        icon(b, 'plus', 0, 0, 46, over(b.accent), 3.2)
      }
      b.g.restore()
    }
  })
  b.g.save()
  b.g.translate(0, side / 2 + 100)
  if (appear(b, 0, 1.4, 0, 'subir')) {
    font(b, 46)
    const w = b.g.measureText(`${offer} · ${price}`).width + 90
    shadow(b, 30)
    rect(b, -w / 2, -52, w, 104, 52, b.panel)
    plain(b)
    text(b, `${offer} · ${price}`, 0, 3, 46, b.ink, 800)
  }
  b.g.restore()
}

DRAW['prod-reviewphoto'] = (b) => {
  const [quote = 'Llegó rápido y la calidad es mejor de lo que esperaba.', who = 'Patricia G.'] = lines(b.second)
  const w = Math.min(room(b) * 0.9, 940)
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'resorte')) {
    card(b, w, 420, rounded(b, 48))
    photo(b, 0, -w / 2 + 200, 0, 360, 380, rounded(b, 34))
    for (let i = 0; i < 5; i++) {
      const pop = back((b.t - 0.5 - i * 0.1) / 0.35)
      if (pop > 0) icon(b, 'star', -w / 2 + 430 + i * 52, -140, 44 * pop, '#ffb800', 2, i < Math.round(b.value || 5) ? '#ffb800' : undefined)
    }
    wrap(b, `“${quote}”`, 36, w - 450, 600).slice(0, 4).forEach((row, i) => text(b, row, -w / 2 + 408, -66 + i * 48, 36, b.ink, 600, 'left'))
    text(b, who, -w / 2 + 408, 140, 30, rgba(b.ink, 0.65), 800, 'left')
    text(b, b.title.text, w / 2 - 40, 140, 24, rgba(b.ink, 0.5), 700, 'right')
  }
  b.g.restore()
}

DRAW['prod-size'] = (b) => {
  const sizes = lines(b.second)
  const list = sizes.length ? sizes.slice(0, 6) : ['S', 'M', 'L', 'XL']
  const chosen = Math.min(list.length - 1, Math.max(0, Math.round((b.value || 3) - 1)))
  const gap = spaced(b, 140)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    card(b, Math.max(560, list.length * gap + 80), 720, rounded(b, 52))
    photo(b, 0, 0, -104, Math.max(520, list.length * gap + 40), 470, rounded(b, 36))
    text(b, b.title.text, 0, 178, 40, b.ink, 800)
    list.forEach((size, i) => {
      b.g.save()
      b.g.translate((i - (list.length - 1) / 2) * gap, 274)
      if (appear(b, i, 0.4, 0.1, 'rebote')) {
        const on = i === chosen && b.t > 1.5
        const s = on ? back((b.t - 1.5) / 0.4) : 1
        dot(b, 0, 0, 52 * (on ? 0.9 + 0.2 * s : 1), on ? b.accent : rgba(b.ink, 0.08))
        text(b, size, 0, 3, 34, on ? over(b.accent) : b.ink, 800)
      }
      b.g.restore()
    })
  }
  b.g.restore()
}
