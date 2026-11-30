/** Segunda tanda de carruseles, incluidos los de cristal. */
import { back, clamp, dot, DRAW, icon, out, over, plain, rect, rgba, shadow, smooth, TAU, text, type Brush } from './elements'
import { appear, corner, glass, idle, lines, onGlass, photo, photoCount, rounded, slide, spaced, spring, wrapIndex } from './kit'

const WHITE = '#ffffff'
const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1500)
const title = (b: Brush, y: number, size = 56) => {
  if (!b.title.text.trim()) return
  shadow(b, 18, 'rgba(0,0,0,0.55)')
  text(b, b.title.text, 0, y, size, b.panel, 800)
  plain(b)
}
const label = (b: Brush, i: number, n: number) => {
  const all = lines(b.second)
  return all.length ? all[wrapIndex(wrapIndex(i, n), all.length)] : ''
}
const card = (b: Brush, i: number, x: number, y: number, w: number, h: number, r: number, extra = 1) => {
  shadow(b, 36, 'rgba(0,0,0,0.4)', 14)
  rect(b, x - w / 2, y - h / 2, w, h, corner(b, r, w, h), '#000000')
  plain(b)
  photo(b, i, x, y, w, h, r, extra)
}
const shown = (b: Brush, i: number, draw: () => void, usual = 'zoom', each = 0.08) => {
  b.g.save()
  if (appear(b, i, 0, each, usual)) draw()
  b.g.restore()
}

DRAW['car-wave'] = (b) => {
  const n = photoCount(b)
  const w = Math.min(room(b) * 0.2, 240)
  const h = w * 1.3
  const step = w + spaced(b, 26)
  const shift = (b.t * step) / Math.max(0.4, b.title.graphic?.interval ?? 1.4)
  const first = Math.floor(shift / step)
  const reach = Math.ceil(b.frame.w / step / 2) + 2
  title(b, -h * 1.2)
  for (let k = first - reach; k <= first + reach; k++) {
    const x = k * step - shift
    const angle = x / 330 + b.t * 1.2
    b.g.save()
    b.g.translate(x, Math.sin(angle) * h * 0.34)
    b.g.rotate(Math.cos(angle) * 0.12)
    if (appear(b, Math.abs(k - first), 0, 0.06, 'subir')) card(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 22))
    b.g.restore()
  }
}

DRAW['car-diagonal'] = (b) => {
  const n = photoCount(b, 6)
  const w = Math.min(room(b) * 0.26, 320)
  const h = w * 1.2
  const gap = spaced(b, 26)
  const step = h + gap
  b.g.save()
  b.g.rotate(-0.32)
  for (let c = -3; c <= 3; c++) {
    const shift = (b.t * step) / Math.max(0.4, b.title.graphic?.interval ?? 2) * (c % 2 ? -1 : 1) + c * 130
    const first = Math.floor(shift / step)
    for (let k = first - 3; k <= first + 3; k++) {
      b.g.save()
      b.g.translate(c * (w + gap), k * step - shift)
      if (appear(b, Math.abs(c), 0, 0.1, 'fundido')) photo(b, wrapIndex(k + c * 3, n), 0, 0, w, h, rounded(b, 22))
      b.g.restore()
    }
  }
  b.g.restore()
  title(b, 0, 96)
}

DRAW['car-windmill'] = (b) => {
  const n = photoCount(b, 7)
  const { at } = slide(b, 1.4, 0.6)
  const w = Math.min(room(b) * 0.34, 360)
  const h = w * 1.3
  const pivot = h * 1.25
  const around = Math.floor(at)
  const order = [-3, 3, -2, 2, -1, 1, 0].map((o) => around + o).sort((a, c) => Math.abs(c - at) - Math.abs(a - at))
  for (const k of order) {
    const d = k - at
    if (Math.abs(d) > 3) continue
    b.g.save()
    b.g.translate(0, pivot)
    b.g.rotate(d * 0.5 * (b.title.graphic?.gap ?? 1))
    b.g.translate(0, -pivot)
    const s = 1.08 - Math.min(1, Math.abs(d)) * 0.22
    b.g.scale(s, s)
    if (appear(b, Math.min(3, Math.abs(k - around)), 0, 0.09, 'zoom')) card(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 28))
    b.g.restore()
  }
  title(b, -h * 0.84)
}

DRAW['car-spotlight'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.5, 0.55)
  const w = Math.min(room(b) * 0.3, 360)
  const h = w * 1.25
  const step = w * 0.9 + spaced(b, 20)
  const light = b.g.createRadialGradient(0, -h, 0, 0, 0, h * 1.4)
  light.addColorStop(0, rgba(b.accent, 0.4))
  light.addColorStop(1, rgba(b.accent, 0))
  b.g.fillStyle = light
  b.g.fillRect(-h * 1.5, -h * 1.5, h * 3, h * 3)
  const order = [-3, 3, -2, 2, -1, 1, 0].map((o) => Math.round(at) + o)
  for (const k of order) {
    const d = k - at
    const near = 1 - Math.min(1, Math.abs(d))
    shown(b, Math.min(3, Math.abs(k - Math.round(at))), () => {
      const s = 0.72 + 0.42 * near
      card(b, wrapIndex(k, n), d * step, 0, w * s, h * s, rounded(b, 26))
      b.g.globalAlpha *= (1 - near) * 0.62
      rect(b, d * step - (w * s) / 2, (-h * s) / 2, w * s, h * s, rounded(b, 26), '#000000')
    })
  }
  const name = label(b, Math.round(at), n)
  if (name) {
    shadow(b, 16, 'rgba(0,0,0,0.6)')
    text(b, name, 0, h * 0.7, 44, b.panel, 800)
    plain(b)
  }
  title(b, -h * 0.74)
}

DRAW['car-shuffle'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.5, 0.75)
  const w = Math.min(room(b) * 0.46, 480)
  const h = w * 1.2
  title(b, -h / 2 - 96)
  shown(b, 0, () => {
    const side = Math.sin(progress * Math.PI)
    // La de delante sale a un lado y vuelve por detrás.
    const front = () => {
      b.g.save()
      b.g.translate(side * w * 0.85, progress * -spaced(b, 66))
      b.g.rotate(side * 0.22 + (progress > 0.5 ? -0.05 : 0))
      b.g.scale(1 - progress * 0.1, 1 - progress * 0.1)
      card(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 32))
      b.g.restore()
    }
    if (progress > 0.5) front()
    for (let depth = 3; depth >= 1; depth--) {
      const d = depth - progress
      b.g.save()
      b.g.translate(0, -d * spaced(b, 30))
      b.g.rotate((depth % 2 ? 0.045 : -0.045) * Math.min(1, d))
      b.g.scale(1 - d * 0.045, 1 - d * 0.045)
      card(b, wrapIndex(index + depth, n), 0, 0, w, h, rounded(b, 32))
      b.g.restore()
    }
    if (progress <= 0.5) front()
  })
}

DRAW['car-rise'] = (b) => {
  const n = photoCount(b)
  const interval = Math.max(0.3, b.title.graphic?.interval ?? 1.2)
  const latest = Math.floor(b.t / interval)
  const w = Math.min(room(b) * 0.56, 600)
  const h = w * 0.72
  title(b, -h / 2 - 150)
  for (let k = Math.max(0, latest - 3); k <= latest; k++) {
    const p = spring((b.t - k * interval) / 0.8)
    const buried = latest - k + smooth((b.t - latest * interval) / 0.4) - 1
    const d = Math.max(0, buried)
    b.g.save()
    b.g.translate(0, (1 - p) * 620 - d * spaced(b, 56))
    b.g.scale(1 - d * 0.07, 1 - d * 0.07)
    b.g.globalAlpha *= clamp((b.t - k * interval) * 6)
    card(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 30))
    b.g.restore()
  }
}

DRAW['car-split'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.9, 0.8)
  const w = Math.min(room(b) * 0.84, 980)
  const h = w * 0.64
  title(b, -h / 2 - 66)
  shown(b, 0, () => {
    card(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 30))
    if (progress <= 0) return
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-w / 2, -h / 2, w, h, rounded(b, 30))
    b.g.clip()
    ;[-1, 1].forEach((half) => {
      b.g.save()
      b.g.beginPath()
      b.g.rect(-w / 2, half < 0 ? -h / 2 : 0, w, h / 2)
      b.g.clip()
      photo(b, wrapIndex(index + 1, n), half * (1 - progress) * w, 0, w, h, 0)
      b.g.restore()
    })
    b.g.restore()
  })
}

DRAW['car-doors'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 2, 0.9)
  const w = Math.min(room(b) * 0.82, 960)
  const h = w * 0.66
  title(b, -h / 2 - 66)
  shown(b, 0, () => {
    card(b, wrapIndex(progress > 0 ? index + 1 : index, n), 0, 0, w, h, rounded(b, 22), 1.14 - 0.14 * (progress > 0 ? progress : 1))
    if (progress <= 0 || progress >= 1) return
    ;[-1, 1].forEach((side) => {
      b.g.save()
      b.g.translate(side * (w / 2), 0)
      b.g.scale(Math.max(0.01, Math.cos((progress * Math.PI) / 2)), 1)
      b.g.translate(-side * (w / 2), 0)
      b.g.beginPath()
      b.g.rect(side < 0 ? -w / 2 : 0, -h / 2, w / 2, h)
      b.g.clip()
      photo(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 22))
      rect(b, -w / 2, -h / 2, w, h, rounded(b, 22), `rgba(0,0,0,${progress * 0.5})`)
      b.g.restore()
    })
  })
}

DRAW['car-flipgrid'] = (b) => {
  const n = photoCount(b, 6)
  const vertical = b.frame.w < b.frame.h
  const columns = vertical ? 2 : 3
  const rows = vertical ? 3 : 2
  const gap = spaced(b, 18)
  const w = Math.min((Math.min(room(b), 1200) - gap * (columns - 1)) / columns, 380)
  const h = vertical ? w : w * 0.78
  const interval = Math.max(0.8, b.title.graphic?.interval ?? 2.2)
  title(b, -(rows * (h + gap)) / 2 - 48)
  for (let i = 0; i < columns * rows; i++) {
    // Cada casilla da la vuelta un poco después que la anterior.
    const local = b.t - i * 0.12
    const turn = Math.floor(Math.max(0, local) / interval)
    const p = smooth((Math.max(0, local) - turn * interval - (interval - 0.55)) / 0.55)
    const x = ((i % columns) - (columns - 1) / 2) * (w + gap)
    const y = (Math.floor(i / columns) - (rows - 1) / 2) * (h + gap)
    b.g.save()
    b.g.translate(x, y)
    if (appear(b, i, 0.05, 0.08, 'voltear')) {
      b.g.scale(Math.max(0.01, Math.abs(Math.cos(p * Math.PI))), 1)
      photo(b, wrapIndex(i + (turn + (p > 0.5 ? 1 : 0)) * 3, n), 0, 0, w, h, rounded(b, 18))
    }
    b.g.restore()
  }
}

DRAW['car-duo'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.8, 0.8)
  const w = Math.min(room(b) * 0.4, 440)
  const h = w * 1.3
  const off = w * 0.34 * (b.title.graphic?.gap ?? 1)
  title(b, -h / 2 - 90)
  const draw = (k: number, p: number) => {
    // p: 0 delante a la izquierda, 1 detrás a la derecha.
    const x = -off + off * 2 * p + Math.sin(p * Math.PI) * off * 1.6
    b.g.save()
    b.g.translate(x, -p * 46)
    b.g.scale(1 - p * 0.14, 1 - p * 0.14)
    b.g.rotate(-0.04 + p * 0.1)
    card(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 32))
    b.g.restore()
  }
  shown(b, 0, () => {
    if (progress < 0.5) {
      draw(index + 1, 1 - progress)
      draw(index, progress)
    } else {
      draw(index, progress)
      draw(index + 1, 1 - progress)
    }
  })
}

DRAW['car-marquee'] = (b) => {
  const n = photoCount(b)
  const word = (b.title.text || 'COLECCIÓN').toUpperCase()
  const size = 210
  b.g.font = `800 ${size}px "DM Sans Variable", sans-serif`
  const length = b.g.measureText(`${word}  ✦  `).width
  const rows: [number, number][] = [[-330, 1], [330, -1]]
  for (const [y, dir] of rows) {
    const shift = (b.t * 190 * dir) % length
    for (let x = b.frame.x - length + shift; x < b.frame.x + b.frame.w + length; x += length)
      text(b, `${word}  ✦  `, x, y, size, dir > 0 ? b.panel : rgba(b.accent, 0.95), 800, 'left')
  }
  const { index, progress } = slide(b, 1.5, 0.5)
  const w = Math.min(room(b) * 0.44, 460)
  const h = w * 1.15
  shown(b, 0, () => {
    b.g.rotate(-0.06 + 0.12 * (index % 2))
    const s = 1 - 0.12 * Math.sin(progress * Math.PI)
    b.g.scale(s, s)
    card(b, wrapIndex(progress > 0.5 ? index + 1 : index, n), 0, 0, w, h, rounded(b, 30))
  }, 'elastico')
}

DRAW['car-vortex'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.9, 0.85)
  const w = Math.min(room(b) * 0.76, 900)
  const h = w * 0.66
  title(b, -h / 2 - 66)
  shown(b, 0, () => {
    b.g.save()
    b.g.rotate(-progress * 1.4)
    b.g.scale(1 - progress * 0.9, 1 - progress * 0.9)
    b.g.globalAlpha *= 1 - progress
    card(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 30))
    b.g.restore()
    if (progress > 0) {
      b.g.save()
      b.g.rotate((1 - progress) * 2.2)
      b.g.scale(progress, progress)
      card(b, wrapIndex(index + 1, n), 0, 0, w, h, rounded(b, 30))
      b.g.restore()
    }
  })
}

DRAW['car-stairs'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.3, 0.55)
  const w = Math.min(room(b) * 0.3, 340)
  const h = w * 1.2
  for (let k = Math.floor(at) + 4; k >= Math.floor(at) - 2; k--) {
    const d = k - at
    b.g.save()
    b.g.translate(d * w * 0.72 * (b.title.graphic?.gap ?? 1), -d * h * 0.24)
    b.g.globalAlpha *= clamp(1 - Math.max(0, Math.abs(d) - 2))
    const s = 1 - Math.min(0.35, Math.abs(d) * 0.1)
    b.g.scale(s, s)
    if (appear(b, Math.max(0, k - Math.floor(at) + 2), 0, 0.08, 'subir')) card(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 24))
    b.g.restore()
  }
  title(b, h * 0.9)
}

DRAW['car-bubblebar'] = (b) => {
  const n = photoCount(b)
  const { at, index, progress } = slide(b, 1.5)
  const w = Math.min(room(b) * 0.7, 820)
  const h = w * 0.62
  const count = Math.min(n, 7)
  const r = Math.min(56, (w - 40) / count / 2.4)
  title(b, -h / 2 - 130)
  shown(b, 0, () => {
    card(b, wrapIndex(index, n), 0, -60, w, h, rounded(b, 36))
    if (progress > 0) {
      b.g.globalAlpha *= progress
      photo(b, wrapIndex(index + 1, n), 0, -60, w, h, rounded(b, 36), 1.1 - 0.1 * progress)
    }
  })
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * r * 2.4
    const near = 1 - Math.min(1, Math.abs(i - wrapIndex(at, count)))
    shown(b, i, () => {
      const s = r * (1 + 0.42 * near)
      dot(b, x, h / 2 + 30, s + 6, near > 0.5 ? b.accent : rgba(b.panel, 0.6))
      photo(b, i, x, h / 2 + 30, s * 2, s * 2, s)
    }, 'rebote')
  }
}

// ---------- de cristal ----------

DRAW['car-glass-slide'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.8, 0.6)
  const w = Math.min(room(b) * 0.58, 620)
  const h = w * 1.08
  const step = w + spaced(b, 56)
  for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 2; k++) {
    const d = k - at
    b.g.save()
    b.g.translate(d * step, 0)
    const s = 1 - 0.12 * Math.min(1, Math.abs(d))
    b.g.scale(s, s)
    if (appear(b, Math.abs(k - Math.floor(at)), 0, 0.1, 'resorte')) {
      glass(b, -w / 2, -h / 2, w, h, 60)
      photo(b, wrapIndex(k, n), 0, -52, w - 48, h - 150, rounded(b, 42))
      onGlass(b, () => {
        text(b, label(b, k, n) || b.title.text, -w / 2 + 40, h / 2 - 54, 40, WHITE, 800, 'left')
        icon(b, 'arrow-right', w / 2 - 60, h / 2 - 56, 44, WHITE, 2.4)
      })
    }
    b.g.restore()
  }
}

DRAW['car-glass-deck'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.7, 0.6)
  const w = Math.min(room(b) * 0.5, 520)
  const h = w * 1.24
  shown(b, 0, () => {
    for (let depth = 3; depth >= 0; depth--) {
      const d = depth - (depth ? progress : 0)
      b.g.save()
      b.g.translate(0, -d * spaced(b, 44))
      b.g.scale(1 - d * 0.08, 1 - d * 0.08)
      if (depth === 0) {
        b.g.translate(-progress * progress * room(b), progress * 60)
        b.g.rotate(-progress * 0.4)
        b.g.globalAlpha *= 1 - progress * progress
      }
      glass(b, -w / 2, -h / 2, w, h, 56)
      photo(b, wrapIndex(index + depth, n), 0, -h * 0.07, w - 44, h * 0.78, rounded(b, 40))
      onGlass(b, () => text(b, label(b, index + depth, n) || b.title.text, 0, h / 2 - 56, 36, WHITE, 800))
      b.g.restore()
    }
  })
}

DRAW['car-glass-row'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.6, 0.6)
  const w = Math.min(room(b) * 0.27, 360)
  const h = w * 1.5
  const step = w + spaced(b, 34)
  title(b, -h / 2 - 96)
  for (let k = Math.floor(at) - 2; k <= Math.floor(at) + 3; k++) {
    const d = k - at
    if (Math.abs(d) > 2.2) continue
    const near = 1 - Math.min(1, Math.abs(d))
    b.g.save()
    b.g.translate(d * step, -near * 50)
    b.g.globalAlpha *= clamp(2.2 - Math.abs(d))
    if (appear(b, Math.max(0, k - Math.floor(at) + 1), 0, 0.12, 'rebote')) {
      glass(b, -w / 2, -h / 2, w, h, 48, near > 0.5 ? b.accent : WHITE, near > 0.5 ? 1.8 : 1)
      photo(b, wrapIndex(k, n), 0, -h * 0.1, w - 30, h * 0.72, rounded(b, 36))
      onGlass(b, () => text(b, label(b, k, n) || `${wrapIndex(k, n) + 1}`, 0, h * 0.4, 32, WHITE, 800))
    }
    b.g.restore()
  }
}

DRAW['car-glass-orbit'] = (b) => {
  const n = Math.max(5, Math.min(8, photoCount(b, 6)))
  const rx = Math.min(room(b) * 0.4, 560)
  const turn = (b.t / Math.max(0.4, b.title.graphic?.interval ?? 2)) * (TAU / n)
  const side = 200
  const items = Array.from({ length: n }, (_, i) => ({ i, angle: (i / n) * TAU + turn })).sort((a, c) => Math.sin(a.angle) - Math.sin(c.angle))
  const photoAt = (i: number, angle: number) => {
    const depth = (Math.sin(angle) + 1) / 2
    shown(b, i, () => {
      const s = side * (0.65 + 0.5 * depth)
      card(b, i, Math.cos(angle) * rx, Math.sin(angle) * 190 * (b.title.graphic?.gap ?? 1), s, s, rounded(b, 36))
    })
  }
  // Las de atrás se ven desenfocadas a través del cristal del centro.
  items.filter((c) => Math.sin(c.angle) < 0).forEach(({ i, angle }) => photoAt(i, angle))
  b.g.save()
  if (appear(b, 0, 0.3, 0, 'resorte')) {
    b.g.font = '800 62px "DM Sans Variable", sans-serif'
    const w = Math.max(340, b.g.measureText(b.title.text).width + 110)
    glass(b, -w / 2, -90, w, 180, 60)
    onGlass(b, () => text(b, b.title.text, 0, 4, 62, WHITE, 800))
  }
  b.g.restore()
  items.filter((c) => Math.sin(c.angle) >= 0).forEach(({ i, angle }) => photoAt(i, angle))
}

DRAW['car-glass-list'] = (b) => {
  const n = Math.min(4, photoCount(b, 4))
  const w = Math.min(room(b) * 0.84, 860)
  const row = 150 + spaced(b, 20)
  const { at } = slide(b, 1.3, 0.45)
  const here = b.t < 0.9 ? 0 : at % n
  const position = here > n - 1 ? (n - here) * (n - 1) : here
  title(b, -(n * row) / 2 - 54)
  shown(b, 0, () => {
    const y = (position - (n - 1) / 2) * row
    glass(b, -w / 2 - 14, y - 82, w + 28, 164, 54, b.accent, 2.4)
  })
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * row
    b.g.save()
    b.g.translate(0, y)
    if (appear(b, i, 0.1, 0.14, 'izquierda')) {
      glass(b, -w / 2, -70, w, 140, 44)
      photo(b, i, -w / 2 + 76, 0, 108, 108, rounded(b, 30))
      onGlass(b, () => {
        text(b, label(b, i, n) || `Foto ${i + 1}`, -w / 2 + 156, 3, 38, WHITE, 800, 'left')
        icon(b, 'chevron-right', w / 2 - 52, 0, 44, WHITE, 2.4)
      })
    }
    b.g.restore()
  }
}

DRAW['car-glass-viewer'] = (b) => {
  const n = photoCount(b)
  const { at, index, progress } = slide(b, 2, 0.6)
  const { x, y, w, h } = b.frame
  photo(b, wrapIndex(index, n), x + w / 2, y + h / 2, w, h, 0, 1.04)
  if (progress > 0) {
    b.g.save()
    b.g.globalAlpha *= progress
    photo(b, wrapIndex(index + 1, n), x + w / 2, y + h / 2, w, h, 0, 1.1 - 0.06 * progress)
    b.g.restore()
  }
  const count = Math.min(n, 6)
  const cell = Math.min(132, (w - 120) / count - 18)
  const bar = count * (cell + 18) + 26
  const by = y + h - cell - 130
  b.g.save()
  if (appear(b, 0, 0.3, 0, 'subir')) {
    glass(b, -bar / 2, by, bar, cell + 28, 40)
    for (let i = 0; i < count; i++) {
      const cx = -bar / 2 + 22 + cell / 2 + i * (cell + 18)
      const near = 1 - Math.min(1, Math.abs(i - wrapIndex(at, count)))
      photo(b, i, cx, by + 14 + cell / 2, cell * (0.9 + 0.1 * near), cell * (0.9 + 0.1 * near), rounded(b, 26))
      if (near > 0.5) rect(b, cx - cell * 0.2, by + cell + 36, cell * 0.4, 10, 5, b.accent)
    }
    const name = label(b, progress > 0.5 ? index + 1 : index, n) || b.title.text
    if (name) {
      b.g.font = '800 40px "DM Sans Variable", sans-serif'
      const wide = b.g.measureText(name).width + 70
      glass(b, -wide / 2, by - 100, wide, 78, 39)
      onGlass(b, () => text(b, name, 0, by - 59, 40, WHITE, 800))
    }
  }
  b.g.restore()
  void [back, out, over, idle]
}
