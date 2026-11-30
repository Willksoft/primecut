/**
 * Rótulos: nombre y cargo, cintillos y marcadores. El texto es lo grande y el segundo, lo
 * pequeño. Se colocan por su centro.
 */
import { clamp, dot, DRAW, icon, line, out, over, partial, plain, rect, rgba, shadow, smooth, TAU, text, type Brush } from './elements'
import { appear, face, glass, onGlass, rounded, slide, spring, wrapIndex } from './kit'

const font = (b: Brush, size: number, weight = 800) => {
  b.g.font = `${weight} ${size}px "DM Sans Variable", "DM Sans", "Segoe UI", sans-serif`
}
const wide = (b: Brush, value: string, size: number, weight = 800) => {
  font(b, size, weight)
  return b.g.measureText(value).width
}
/** El ancho que piden las dos líneas. */
const need = (b: Brush, big = 52, small = 30) => Math.max(wide(b, b.title.text, big), wide(b, b.second, small, 600))
const soft = (b: Brush, draw: () => void) => {
  shadow(b, 16, 'rgba(0,0,0,0.6)', 4)
  draw()
  plain(b)
}
/** Dibuja solo dentro de un rectángulo: para que el texto «salga» de un borde. */
function inside(b: Brush, x: number, y: number, w: number, h: number, draw: () => void): void {
  if (w <= 0 || h <= 0) return
  b.g.save()
  b.g.beginPath()
  b.g.rect(x, y, w, h)
  b.g.clip()
  draw()
  b.g.restore()
}

DRAW['low-bar'] = (b) => {
  const w = need(b) + 90
  const tall = out(b.t / 0.35)
  rect(b, -w / 2, -66 * tall, 14, 132 * tall, 7, b.accent)
  const p = out((b.t - 0.25) / 0.55)
  inside(b, -w / 2 + 22, -80, w + 40, 160, () =>
    soft(b, () => {
      text(b, b.title.text, -w / 2 + 40 - (1 - p) * w, -22, 52, b.panel, 800, 'left')
      text(b, b.second, -w / 2 + 40 - (1 - out((b.t - 0.4) / 0.55)) * w, 36, 30, b.panel, 600, 'left')
    }),
  )
}

DRAW['low-box'] = (b) => {
  const top = wide(b, b.title.text, 52) + 60
  const bottom = wide(b, b.second, 30, 700) + 48
  const w = Math.max(top, bottom)
  const a = spring((b.t - 0.05) / 0.8)
  const c = spring((b.t - 0.3) / 0.8)
  rect(b, -w / 2, -82, top * clamp(a), 92, rounded(b, 14), b.panel)
  inside(b, -w / 2, -82, top * a, 92, () => text(b, b.title.text, -w / 2 + 30, -34, 52, b.ink, 800, 'left'))
  rect(b, -w / 2, 14, bottom * clamp(c), 62, rounded(b, 14), b.accent)
  inside(b, -w / 2, 14, bottom * c, 62, () => text(b, b.second, -w / 2 + 24, 47, 30, over(b.accent), 700, 'left'))
}

DRAW['low-line'] = (b) => {
  const w = need(b, 56) + 40
  const p = smooth(b.t / 0.6)
  rect(b, (-w * p) / 2, -4, w * p, 8, 4, b.accent)
  inside(b, -w / 2, -110, w, 104, () => soft(b, () => text(b, b.title.text, 0, -46 + (1 - out((b.t - 0.35) / 0.5)) * 100, 56, b.panel, 800)))
  inside(b, -w / 2, 8, w, 80, () => soft(b, () => text(b, b.second, 0, 40 - (1 - out((b.t - 0.5) / 0.5)) * 80, 30, b.panel, 600)))
}

DRAW['low-glass'] = (b) => {
  const w = need(b) + 210
  b.g.save()
  if (appear(b, 0, 0, 0, 'izquierda')) {
    glass(b, -w / 2, -76, w, 152, 76)
    face(b, 0, -w / 2 + 78, 0, 56, b.title.text)
    onGlass(b, () => {
      text(b, b.title.text, -w / 2 + 160, -20, 50, '#ffffff', 800, 'left')
      text(b, b.second, -w / 2 + 160, 34, 28, '#ffffff', 600, 'left')
    })
  }
  b.g.restore()
}

DRAW['low-tag'] = (b) => {
  const w = need(b, 54) + 80
  b.g.save()
  if (appear(b, 0, 0, 0, 'rebote')) {
    shadow(b, 30, 'rgba(0,0,0,0.4)', 12)
    rect(b, -w / 2, -58, w, 116, rounded(b, 58), b.panel)
    plain(b)
    text(b, b.title.text, 0, 3, 54, b.ink, 800)
  }
  b.g.restore()
  b.g.save()
  b.g.translate(-w / 2 + 70, -68)
  if (appear(b, 0, 0.45, 0, 'elastico')) {
    b.g.rotate(-0.07)
    const small = wide(b, b.second, 26) + 36
    rect(b, -30, -26, small, 52, 14, b.accent)
    text(b, b.second, -30 + small / 2, 2, 26, over(b.accent), 800)
  }
  b.g.restore()
}

DRAW['low-split'] = (b) => {
  const left = wide(b, b.title.text, 50) + 60
  const right = wide(b, b.second, 34, 700) + 56
  const p = spring(b.t / 0.8)
  const q = spring((b.t - 0.2) / 0.8)
  const total = left + right
  b.g.save()
  b.g.translate(-(1 - p) * 700, 0)
  b.g.globalAlpha *= clamp(b.t * 6)
  rect(b, -total / 2, -52, left, 104, 0, b.accent)
  text(b, b.title.text, -total / 2 + left / 2, 3, 50, over(b.accent), 800)
  b.g.restore()
  inside(b, -total / 2 + left, -52, right, 104, () => {
    rect(b, -total / 2 + left - (1 - q) * right, -52, right, 104, 0, b.panel)
    text(b, b.second, -total / 2 + left + right / 2 - (1 - q) * right, 3, 34, b.ink, 700)
  })
}

DRAW['low-neon'] = (b) => {
  const w = need(b, 58) + 110
  const draw = smooth(b.t / 0.9)
  const around: [number, number][] = [[-w / 2, -86], [w / 2, -86], [w / 2, 86], [-w / 2, 86], [-w / 2, -86]]
  const flicker = b.t < 1.4 ? (Math.sin(b.t * 60) > 0.2 || b.t > 1.1 ? 1 : 0.35) : 1
  b.g.save()
  b.g.globalAlpha *= flicker
  b.g.shadowColor = b.accent
  b.g.shadowBlur = 34 * b.u
  line(b, partial(around, draw), b.accent, 8)
  if (b.t > 0.7) {
    text(b, b.title.text, 0, -18, 58, '#ffffff', 800)
    text(b, b.second, 0, 46, 30, b.accent, 700)
  }
  b.g.restore()
}

DRAW['low-ticker'] = (b) => {
  const items = b.second.split('\n').filter((l) => l.trim())
  const row = (items.length ? items : ['Última hora', 'Estreno hoy', 'No te lo pierdas']).join('   •   ')
  const { x, w } = b.frame
  const p = spring(b.t / 0.8)
  b.g.save()
  b.g.translate(0, (1 - p) * 200)
  rect(b, x, -44, w, 88, 0, b.panel)
  const length = wide(b, `${row}   •   `, 38, 700)
  const speed = 150 / Math.max(0.3, b.title.graphic?.interval ?? 1)
  for (let at = x + w - ((b.t * speed) % length) - length * Math.ceil(w / length); at < x + w; at += length) text(b, `${row}   •   `, at, 3, 38, b.ink, 700, 'left')
  const head = wide(b, b.title.text, 42) + 70
  rect(b, x, -44, head, 88, 0, b.accent)
  text(b, b.title.text, x + head / 2, 3, 42, over(b.accent), 800)
  b.g.restore()
}

DRAW['low-score'] = (b) => {
  const [home = 'LOCAL|2', away = 'VISITA|1', time = '67:12'] = b.second.split('\n').filter((l) => l.trim())
  const teams = [home.split('|'), away.split('|')]
  b.g.save()
  if (appear(b, 0, 0, 0, 'bajar')) {
    shadow(b, 30, 'rgba(0,0,0,0.45)', 12)
    rect(b, -430, -52, 860, 104, rounded(b, 24), b.panel)
    plain(b)
    teams.forEach(([name, score = '0'], i) => {
      const side = i ? 1 : -1
      rect(b, side * 430 - (i ? 22 : 0), -52, 22, 104, 0, i ? '#ff3d81' : b.accent)
      text(b, name, side * 290, 3, 40, b.ink, 800)
      const pop = !i && b.t > 1.8 ? 1 + 0.35 * Math.sin(clamp((b.t - 1.8) / 0.4) * Math.PI) : 1
      text(b, score, side * 130, 3, 58 * pop, b.ink, 800)
    })
    rect(b, -76, -36, 152, 72, 16, b.ink)
    const [m, s = 0] = time.split(':').map(Number)
    const total = (m || 0) * 60 + s + Math.floor(b.t)
    text(b, `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`, 0, 3, 36, b.panel, 800)
    text(b, b.title.text, 0, 84, 28, '#ffffff', 700)
  }
  b.g.restore()
}

DRAW['low-location'] = (b) => {
  const w = need(b, 46, 28) + 170
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    shadow(b, 30, 'rgba(0,0,0,0.4)', 12)
    rect(b, -w / 2, -64, w, 128, 64, 'rgba(12,13,16,0.82)')
    plain(b)
  }
  b.g.restore()
  const jump = Math.max(0, Math.sin(b.t * 3.2)) * 12
  b.g.save()
  b.g.translate(-w / 2 + 66, -jump)
  if (appear(b, 0, 0.25, 0, 'rebote')) {
    dot(b, 0, 0, 42, b.accent)
    icon(b, 'map-pin', 0, 0, 46, over(b.accent), 2.4)
  }
  b.g.restore()
  inside(b, -w / 2 + 120, -64, (w - 130) * out((b.t - 0.35) / 0.6), 128, () => {
    text(b, b.title.text, -w / 2 + 130, -18, 46, '#ffffff', 800, 'left')
    text(b, b.second, -w / 2 + 130, 30, 28, 'rgba(255,255,255,0.7)', 600, 'left')
  })
}

DRAW['low-corner'] = (b) => {
  const { x, y, w } = b.frame
  const p = spring(b.t / 0.9)
  b.g.save()
  b.g.translate(x + w, y)
  b.g.rotate(Math.PI / 4)
  b.g.translate(0, (1 - p) * -300)
  rect(b, -420, 150, 840, 100, 0, b.accent)
  rect(b, -420, 160, 840, 3, 0, rgba(over(b.accent), 0.5))
  rect(b, -420, 237, 840, 3, 0, rgba(over(b.accent), 0.5))
  text(b, b.title.text, 0, 202, 48, over(b.accent), 800)
  b.g.restore()
}

DRAW['low-breaking'] = (b) => {
  const w = Math.min(b.frame.w * 0.9, 1300)
  const a = spring(b.t / 0.8)
  const c = spring((b.t - 0.3) / 0.8)
  const label = b.title.text.toUpperCase()
  const head = wide(b, label, 44) + 90
  b.g.save()
  b.g.translate((1 - a) * -b.frame.w, 0)
  rect(b, -w / 2, -92, head, 80, 0, '#e5262b')
  dot(b, -w / 2 + 34, -52, 11 + 3 * Math.sin(b.t * 7), '#ffffff')
  text(b, label, -w / 2 + 58, -49, 44, '#ffffff', 800, 'left')
  b.g.restore()
  inside(b, -w / 2, -12, w * c, 110, () => {
    rect(b, -w / 2, -12, w, 100, 0, b.panel)
    text(b, b.second, -w / 2 + 34, 40, 46, b.ink, 800, 'left')
    rect(b, -w / 2, 88, w, 10, 0, b.accent)
  })
}

DRAW['low-interview'] = (b) => {
  const w = need(b, 48, 28) + 300
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    shadow(b, 34, 'rgba(0,0,0,0.4)', 14)
    rect(b, -w / 2, -90, w, 180, rounded(b, 36), b.panel)
    plain(b)
    face(b, 0, -w / 2 + 108, 0, 70, b.title.text)
    text(b, b.title.text, -w / 2 + 214, -24, 48, b.ink, 800, 'left')
    text(b, b.second, -w / 2 + 214, 34, 28, rgba(b.ink, 0.65), 600, 'left')
    for (let i = 0; i < 4; i++) {
      const tall = 14 + 46 * Math.abs(Math.sin(b.t * (5 + i) + i * 2))
      rect(b, w / 2 - 80 + i * 16, -tall / 2, 9, tall, 5, b.accent)
    }
  }
  b.g.restore()
}

DRAW['low-handles'] = (b) => {
  const items = b.second.split('\n').filter((l) => l.trim()).map((l) => l.split('|'))
  if (!items.length) items.push(['camera', '@tucuenta'], ['video', 'Tu Canal'], ['globe', 'tumarca.com'])
  const { index, progress } = slide(b, 1.8, 0.45)
  const longest = Math.max(...items.map(([, v = '']) => wide(b, v, 44)))
  const w = longest + 190
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    shadow(b, 30, 'rgba(0,0,0,0.4)', 12)
    rect(b, -w / 2, -58, w, 116, rounded(b, 58), b.panel)
    plain(b)
    inside(b, -w / 2, -58, w, 116, () => {
      ;[0, 1].forEach((k) => {
        const [name, value = ''] = items[wrapIndex(index + k, items.length)]
        const y = (k - progress) * 120
        dot(b, -w / 2 + 64, y, 40, b.accent)
        icon(b, name.trim(), -w / 2 + 64, y, 42, over(b.accent), 2.4)
        text(b, value, -w / 2 + 126, y + 3, 44, b.ink, 800, 'left')
      })
    })
  }
  b.g.restore()
  if (b.title.text) soft(b, () => text(b, b.title.text, 0, -104, 36, '#ffffff', 800))
}

DRAW['low-chapter'] = (b) => {
  const number = String(Math.round(b.value || 1)).padStart(2, '0')
  const w = need(b, 56, 28) + 220
  b.g.save()
  b.g.translate(-w / 2 + 70, 0)
  if (appear(b, 0, 0, 0, 'giro')) {
    shadow(b, 30)
    rect(b, -70, -70, 140, 140, rounded(b, 34), b.accent)
    plain(b)
    text(b, number, 0, 4, 66, over(b.accent), 800)
  }
  b.g.restore()
  inside(b, -w / 2 + 156, -80, w, 160, () => {
    const p = out((b.t - 0.35) / 0.55)
    soft(b, () => {
      text(b, b.title.text, -w / 2 + 170 - (1 - p) * w, -18, 56, b.panel, 800, 'left')
      text(b, b.second, -w / 2 + 170 - (1 - out((b.t - 0.5) / 0.55)) * w, 40, 28, b.panel, 600, 'left')
    })
  })
}

DRAW['low-quote'] = (b) => {
  const w = Math.min(b.frame.w * 0.86, Math.max(520, wide(b, b.title.text, 46, 700) + 140))
  b.g.save()
  if (appear(b, 0, 0, 0, 'resorte')) {
    text(b, '“', -w / 2 + 20, -60, 200, b.accent, 800, 'left')
    soft(b, () => {
      font(b, 46, 700)
      b.g.textAlign = 'center'
      b.g.fillStyle = b.panel
      b.g.fillText(b.title.text, 0, 6, w - 100)
    })
    line(b, partial([[-80, 66], [80, 66]], smooth((b.t - 0.5) / 0.5)), b.accent, 7)
    soft(b, () => text(b, b.second, 0, 110, 30, b.panel, 600))
  }
  b.g.restore()
}

DRAW['low-timer'] = (b) => {
  const total = Math.max(1, b.value || 30)
  const left = Math.max(0, total - b.t)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    shadow(b, 34, 'rgba(0,0,0,0.4)', 14)
    dot(b, 0, 0, 108, 'rgba(12,13,16,0.82)')
    plain(b)
    b.g.beginPath()
    b.g.arc(0, 0, 90, -Math.PI / 2, -Math.PI / 2 + (left / total) * TAU)
    b.g.strokeStyle = left < 5 ? '#ff453a' : b.accent
    b.g.lineWidth = 16
    b.g.stroke()
    const beat = left < 5 ? 1 + 0.12 * (1 - (b.t % 1)) : 1
    text(b, String(Math.ceil(left)), 0, 4, 74 * beat, '#ffffff', 800)
    soft(b, () => text(b, b.title.text, 0, 150, 34, '#ffffff', 800))
  }
  b.g.restore()
}
