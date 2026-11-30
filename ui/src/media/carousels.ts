/** Carruseles y presentaciones de fotos. El texto es el título; el segundo, un pie por foto. */
import { back, clamp, DRAW, icon, out, plain, rect, rgba, shadow, smooth, TAU, text, dot, over, type Brush } from './elements'
import { appear, corner, face, idle, lines, photo, photoCount, rounded, slide, spaced, wrapIndex } from './kit'

/** Ancho disponible: en vertical manda el cuadro; en horizontal, no se estira sin fin. */
const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1500)

function heading(b: Brush, y: number, size = 56): void {
  if (!b.title.text.trim()) return
  b.g.save()
  b.g.translate(0, y)
  if (appear(b, 0, 0, 0, 'subir')) {
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, 0, size, b.panel, 800)
  }
  b.g.restore()
}

function caption(b: Brush, i: number, n: number, y: number, size = 38): void {
  const all = lines(b.second)
  if (!all.length) return
  const value = all[wrapIndex(wrapIndex(i, n), all.length)]
  shadow(b, 16, 'rgba(0,0,0,0.55)')
  text(b, value, 0, y, size, b.panel, 700)
  plain(b)
}

function dots(b: Brush, n: number, at: number, y: number): void {
  const step = 34
  const count = Math.min(n, 12)
  const start = (-(count - 1) * step) / 2
  for (let i = 0; i < count; i++) dot(b, start + i * step, y, 7, rgba(b.panel, 0.45))
  const here = wrapIndex(at, count)
  // El punto activo se estira al pasar de uno a otro.
  const x = start + Math.min(here, count - 1) * step
  rect(b, x - 16, y - 8, 32, 16, 8, b.accent)
}

const frameCard = (b: Brush, i: number, x: number, y: number, w: number, h: number, r: number, extra = 1) => {
  shadow(b, 40, 'rgba(0,0,0,0.4)', 16)
  rect(b, x - w / 2, y - h / 2, w, h, corner(b, r, w, h), '#000000')
  plain(b)
  photo(b, i, x, y, w, h, r, extra)
}

DRAW['car-slide'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b)
  const w = Math.min(room(b) * 0.82, 900)
  const h = w * 0.64
  heading(b, -h / 2 - 70)
  b.g.save()
  if (appear(b, 0, 0.1)) {
    const step = w + spaced(b, 40)
    for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 2; k++) {
      const x = (k - at) * step
      const near = 1 - Math.min(1, Math.abs(k - at))
      b.g.save()
      b.g.globalAlpha *= 0.45 + 0.55 * near
      const s = 0.88 + 0.12 * near
      frameCard(b, wrapIndex(k, n), x, 0, w * s, h * s, rounded(b, 34))
      b.g.restore()
    }
  }
  b.g.restore()
  caption(b, Math.round(at), n, h / 2 + 52)
  dots(b, n, Math.round(at), h / 2 + (lines(b.second).length ? 108 : 52))
}

DRAW['car-coverflow'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b)
  const side = Math.min(room(b) * 0.4, 460)
  heading(b, -side * 0.78)
  const order = [-3, 3, -2, 2, -1, 1, 0].map((o) => Math.round(at) + o).sort((a, c) => Math.abs(c - at) - Math.abs(a - at))
  for (const k of order) {
    const d = k - at
    if (Math.abs(d) > 3) continue
    const turn = clamp(Math.abs(d))
    b.g.save()
    if (appear(b, Math.min(3, Math.abs(k - Math.round(at))), 0.05, 0.08, 'zoom')) {
      const x = Math.sign(d) * (turn * side * 0.72 + Math.max(0, Math.abs(d) - 1) * side * 0.36)
      b.g.translate(x, 0)
      // Girada hacia el centro: más estrecha y con un lado más bajo.
      b.g.transform(1 - 0.42 * turn, -Math.sign(d) * 0.1 * turn, 0, 1, 0, 0)
      const s = 1 - 0.18 * turn
      frameCard(b, wrapIndex(k, n), 0, 0, side * s, side * 1.18 * s, rounded(b, 26))
      if (turn > 0) {
        b.g.globalAlpha *= turn * 0.45
        rect(b, (-side * s) / 2, (-side * 1.18 * s) / 2, side * s, side * 1.18 * s, rounded(b, 26), '#000000')
      }
    }
    b.g.restore()
  }
  caption(b, Math.round(at), n, side * 0.7)
}

DRAW['car-stack'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.5, 0.55)
  const w = Math.min(room(b) * 0.6, 560)
  const h = w * 1.22
  heading(b, -h / 2 - 76)
  b.g.save()
  if (appear(b, 0, 0.1)) {
    for (let depth = 3; depth >= 0; depth--) {
      const i = wrapIndex(index + depth, n)
      const rise = depth === 0 ? 0 : progress
      const d = depth - rise
      b.g.save()
      b.g.translate(0, d * spaced(b, 34))
      const s = 1 - d * 0.07
      b.g.scale(s, s)
      if (depth === 0) {
        // La de encima sale volando.
        b.g.translate(progress * progress * room(b) * 0.9, -progress * 80)
        b.g.rotate(progress * 0.35)
        b.g.globalAlpha *= 1 - progress * progress
      }
      frameCard(b, i, 0, 0, w, h, rounded(b, 40))
      b.g.restore()
    }
  }
  b.g.restore()
  caption(b, index, n, h / 2 + 128)
}

DRAW['car-strip'] = (b) => {
  const n = photoCount(b)
  const w = Math.min(room(b) * 0.34, 380)
  const h = w * 1.25
  const step = w + spaced(b, 30)
  const speed = step / Math.max(0.4, b.title.graphic?.interval ?? 1.8)
  const shift = b.t * speed
  const reach = Math.ceil(b.frame.w / step / 2) + 1
  heading(b, -h / 2 - 76)
  const first = Math.floor(shift / step)
  for (let k = first - reach; k <= first + reach; k++) {
    b.g.save()
    b.g.translate(k * step - shift, 0)
    if (appear(b, k - first + reach, 0, 0.07)) frameCard(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 28))
    b.g.restore()
  }
}

DRAW['car-doublestrip'] = (b) => {
  const n = photoCount(b, 6)
  const w = Math.min(room(b) * 0.28, 320)
  const h = w * 0.78
  const gap = spaced(b, 24)
  const step = w + gap
  const speed = step / Math.max(0.4, b.title.graphic?.interval ?? 2)
  const reach = Math.ceil(b.frame.w / step / 2) + 2
  b.g.rotate(-0.07)
  for (let row = -1; row <= 1; row++) {
    const shift = b.t * speed * (row === 0 ? -1 : 1) + row * 130
    const first = Math.floor(shift / step)
    for (let k = first - reach; k <= first + reach; k++) {
      b.g.save()
      b.g.translate(k * step - shift, row * (h + gap))
      if (appear(b, Math.abs(k - first), 0, 0.06, 'fundido')) frameCard(b, wrapIndex(k + row * 2, n), 0, 0, w, h, rounded(b, 22))
      b.g.restore()
    }
  }
  heading(b, h * 1.9)
}

DRAW['car-vertical'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.4, 0.5)
  const w = Math.min(room(b) * 0.6, 520)
  const h = w * 1.5
  const step = h + spaced(b, 34)
  for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 1; k++) {
    b.g.save()
    b.g.translate(0, (k - at) * step)
    if (appear(b, k - Math.floor(at) + 1, 0, 0.1, 'subir')) {
      frameCard(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 44))
      const all = lines(b.second)
      if (all.length) {
        const shade = b.g.createLinearGradient(0, h * 0.18, 0, h / 2)
        shade.addColorStop(0, 'rgba(0,0,0,0)')
        shade.addColorStop(1, 'rgba(0,0,0,0.7)')
        rect(b, -w / 2, -h / 2, w, h, rounded(b, 44), shade as unknown as string)
        text(b, all[wrapIndex(wrapIndex(k, n), all.length)], -w / 2 + 34, h / 2 - 60, 40, '#ffffff', 800, 'left')
      }
      // Los iconos de la derecha, como en un video corto.
      ;['heart', 'message-circle', 'share-2'].forEach((name, i) => icon(b, name, w / 2 - 50, h / 2 - 270 + i * 82, 46, '#ffffff', 2.2))
    }
    b.g.restore()
  }
  heading(b, -h / 2 - 60)
}

DRAW['car-ring'] = (b) => {
  const n = Math.max(6, photoCount(b, 8))
  const radius = Math.min(room(b) * 0.42, 560)
  const w = radius * 0.52
  const turn = (b.t / Math.max(0.4, b.title.graphic?.interval ?? 1.6)) * (TAU / n)
  const cards = Array.from({ length: n }, (_, i) => ({ i, angle: (i / n) * TAU - turn }))
  cards.sort((a, c) => Math.cos(a.angle) - Math.cos(c.angle))
  for (const { i, angle } of cards) {
    const depth = (Math.cos(angle) + 1) / 2
    b.g.save()
    b.g.translate(Math.sin(angle) * radius, (depth - 0.5) * 90)
    if (appear(b, i, 0, 0.06, 'zoom')) {
      const s = 0.55 + 0.45 * depth
      b.g.scale(s * Math.max(0.12, Math.abs(Math.cos(angle * 0.7))), s)
      b.g.globalAlpha *= 0.35 + 0.65 * depth
      frameCard(b, i, 0, 0, w, w * 1.3, rounded(b, 24))
    }
    b.g.restore()
  }
  heading(b, w * 1.15)
}

DRAW['car-polaroid'] = (b) => {
  const n = photoCount(b)
  const interval = Math.max(0.3, b.title.graphic?.interval ?? 0.9)
  const w = Math.min(room(b) * 0.46, 480)
  const all = lines(b.second)
  const latest = Math.floor(b.t / interval)
  for (let k = Math.max(0, latest - 6); k <= latest; k++) {
    const age = b.t - k * interval
    const fall = out(age / 0.5)
    const lean = Math.sin(k * 12.9898) * 0.2
    b.g.save()
    b.g.translate(Math.sin(k * 4.1) * w * 0.22, Math.cos(k * 2.7) * 50 - (1 - fall) * 500)
    b.g.rotate(lean + (1 - fall) * 0.5)
    b.g.scale(1 + (1 - fall) * 0.25, 1 + (1 - fall) * 0.25)
    b.g.globalAlpha *= clamp(age * 5)
    shadow(b, 36, 'rgba(0,0,0,0.45)', 14)
    rect(b, -w / 2, -w * 0.6, w, w * 1.2, rounded(b, 10), '#fdfcf8')
    plain(b)
    photo(b, wrapIndex(k, n), 0, -w * 0.1, w * 0.9, w * 0.9, rounded(b, 4))
    if (all.length) text(b, all[wrapIndex(k, all.length)], 0, w * 0.48, w * 0.08, '#2a2a2e', 700)
    b.g.restore()
  }
  heading(b, -w * 0.84)
}

DRAW['car-grid'] = (b) => {
  const n = photoCount(b, 6)
  const vertical = b.frame.w < b.frame.h
  const columns = vertical ? 2 : 3
  const rows = vertical ? 3 : 2
  const gap = spaced(b, 22)
  const w = Math.min((room(b) - gap * (columns - 1)) / columns, 420)
  const h = vertical ? w * 1.05 : w * 0.8
  const { index } = slide(b, 1.3)
  const phase = smooth(((b.t % Math.max(0.3, b.title.graphic?.interval ?? 1.3)) / 0.35))
  const chosen = b.t > 1.2 ? wrapIndex(index, columns * rows) : -1
  const cells = Array.from({ length: columns * rows }, (_, i) => i).sort((a) => (a === chosen ? 1 : -1))
  for (const i of cells) {
    const x = (i % columns - (columns - 1) / 2) * (w + gap)
    const y = (Math.floor(i / columns) - (rows - 1) / 2) * (h + gap)
    b.g.save()
    b.g.translate(x, y)
    if (appear(b, i, 0.05, 0.09)) {
      const grow = i === chosen ? 1 + 0.09 * phase : 1
      b.g.scale(grow, grow)
      frameCard(b, wrapIndex(i, n), 0, 0, w, h, rounded(b, 22))
      if (i === chosen) {
        b.g.beginPath()
        b.g.roundRect(-w / 2, -h / 2, w, h, rounded(b, 22))
        b.g.strokeStyle = b.accent
        b.g.lineWidth = 8
        b.g.stroke()
      }
    }
    b.g.restore()
  }
  heading(b, -(rows * (h + gap)) / 2 - 54)
}

DRAW['car-full'] = (b) => {
  const n = photoCount(b)
  const interval = Math.max(0.6, b.title.graphic?.interval ?? 2.4)
  const index = Math.floor(b.t / interval)
  const into = b.t - index * interval
  const fade = smooth(into / 0.7)
  const { x, y, w, h } = b.frame
  const draw = (k: number, age: number, alpha: number) => {
    b.g.save()
    b.g.globalAlpha *= alpha
    // Acercamiento lento, cada foto hacia un lado.
    const grow = 1.04 + 0.1 * clamp(age / (interval + 0.7))
    photo(b, wrapIndex(k, n), x + w / 2 + (k % 2 ? 1 : -1) * age * 9, y + h / 2, w * 1.04, h * 1.04, 0, grow)
    b.g.restore()
  }
  if (index > 0 && fade < 1) draw(index - 1, into + interval, 1)
  draw(index, into, index > 0 ? fade : clamp(b.t / 0.4))
  const label = lines(b.second)
  const shade = b.g.createLinearGradient(0, y + h * 0.6, 0, y + h)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, 'rgba(0,0,0,0.65)')
  b.g.fillStyle = shade
  b.g.fillRect(x, y + h * 0.6, w, h * 0.4)
  const rise = out(into / 0.6)
  b.g.save()
  b.g.globalAlpha *= rise
  if (label.length) text(b, label[wrapIndex(wrapIndex(index, n), label.length)], 0, y + h - 90 + (1 - rise) * 30, 50, '#ffffff', 800)
  b.g.restore()
  if (b.title.text.trim()) text(b, b.title.text, 0, y + h - 160, 34, b.accent, 800)
}

DRAW['car-flip'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.7, 0.7)
  const w = Math.min(room(b) * 0.62, 640)
  const h = w * 1.05
  heading(b, -h / 2 - 76)
  b.g.save()
  idle(b)
  if (appear(b, 0, 0.1, 0, 'zoom')) {
    const angle = progress * Math.PI
    const facing = Math.cos(angle)
    b.g.scale(Math.max(0.01, Math.abs(facing)), 1 + 0.05 * Math.sin(angle))
    frameCard(b, wrapIndex(facing >= 0 ? index : index + 1, n), 0, 0, w, h, rounded(b, 36))
    b.g.globalAlpha *= (1 - Math.abs(facing)) * 0.5
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 36), '#000000')
  }
  b.g.restore()
  caption(b, progress > 0.5 ? index + 1 : index, n, h / 2 + 56)
}

DRAW['car-blinds'] = (b) => {
  const n = photoCount(b)
  const { index, progress } = slide(b, 1.9, 0.9)
  const w = Math.min(room(b) * 0.86, 980)
  const h = w * 0.66
  heading(b, -h / 2 - 70)
  b.g.save()
  if (appear(b, 0, 0.1, 0, 'zoom')) {
    frameCard(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 30))
    const strips = 7
    for (let s = 0; s < strips; s++) {
      const p = smooth(progress * 1.8 - s * 0.13)
      if (p <= 0) continue
      b.g.save()
      b.g.beginPath()
      const left = -w / 2 + (s * w) / strips
      b.g.rect(left, -h / 2, w / strips + 1, h * p)
      b.g.clip()
      photo(b, wrapIndex(index + 1, n), 0, 0, w, h, rounded(b, 30))
      b.g.restore()
    }
  }
  b.g.restore()
  caption(b, progress > 0.5 ? index + 1 : index, n, h / 2 + 54)
}

DRAW['car-thumbs'] = (b) => {
  const n = photoCount(b)
  const { at, index, progress } = slide(b)
  const w = Math.min(room(b) * 0.84, 920)
  const h = w * 0.68
  const shown = Math.min(n, 6)
  const gap = spaced(b, 18)
  const small = (w - gap * (shown - 1)) / shown
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    frameCard(b, wrapIndex(index, n), 0, -small * 0.6, w, h, rounded(b, 30))
    if (progress > 0) {
      b.g.globalAlpha *= progress
      photo(b, wrapIndex(index + 1, n), 0, -small * 0.6, w, h, rounded(b, 30), 1.06 - 0.06 * progress)
    }
  }
  b.g.restore()
  const y = h / 2 - small * 0.6 + gap + small / 2
  for (let i = 0; i < shown; i++) {
    b.g.save()
    b.g.translate(-w / 2 + small / 2 + i * (small + gap), y)
    if (appear(b, i, 0.25, 0.08, 'subir')) photo(b, wrapIndex(i, n), 0, 0, small, small, rounded(b, 16))
    b.g.restore()
  }
  const here = wrapIndex(at, shown)
  const x = -w / 2 + small / 2 + Math.min(here, shown - 1) * (small + gap)
  if (b.t > 0.8) {
    b.g.beginPath()
    b.g.roundRect(x - small / 2 - 5, y - small / 2 - 5, small + 10, small + 10, rounded(b, 20))
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 7
    b.g.stroke()
  }
}

DRAW['car-compare'] = (b) => {
  const w = Math.min(room(b) * 0.86, 980)
  const h = w * 0.72
  const [before = 'Antes', after = 'Después'] = lines(b.second)
  heading(b, -h / 2 - 70)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    const period = Math.max(1, b.title.graphic?.interval ?? 3)
    const cut = -w / 2 + w * (0.5 - 0.4 * Math.sin((Math.max(0, b.t - 0.4) / period) * TAU))
    frameCard(b, 1, 0, 0, w, h, rounded(b, 30))
    b.g.save()
    b.g.beginPath()
    b.g.rect(-w / 2, -h / 2, cut + w / 2, h)
    b.g.clip()
    photo(b, 0, 0, 0, w, h, rounded(b, 30))
    b.g.restore()
    shadow(b, 14, 'rgba(0,0,0,0.5)', 0)
    rect(b, cut - 4, -h / 2, 8, h, 4, '#ffffff')
    dot(b, cut, 0, 36, '#ffffff')
    plain(b)
    icon(b, 'chevrons-left-right', cut, 0, 40, '#111312', 2.4)
    const tag = (label: string, x: number, align: 'left' | 'right') => {
      const wide = label.length * 18 + 44
      rect(b, align === 'left' ? x : x - wide, h / 2 - 70, wide, 48, 24, 'rgba(0,0,0,0.55)')
      text(b, label, align === 'left' ? x + wide / 2 : x - wide / 2, h / 2 - 45, 28, '#ffffff', 700)
    }
    tag(before, -w / 2 + 20, 'left')
    tag(after, w / 2 - 20, 'right')
  }
  b.g.restore()
}

DRAW['car-fan'] = (b) => {
  const n = Math.min(7, photoCount(b))
  const w = Math.min(room(b) * 0.34, 380)
  const h = w * 1.35
  const open = back((b.t - 0.25) / 0.8)
  const { index } = slide(b, 1.2)
  const chosen = b.t > 1.3 ? wrapIndex(index, n) : -1
  const order = Array.from({ length: n }, (_, i) => i).sort((a) => (a === chosen ? 1 : -1))
  heading(b, -h * 0.78)
  for (const i of order) {
    const spread = (i - (n - 1) / 2) * 0.17 * open * (b.title.graphic?.gap ?? 1)
    b.g.save()
    b.g.translate(0, h * 0.62)
    b.g.rotate(spread)
    b.g.translate(0, -h * 0.62 - (i === chosen ? 55 : 0))
    if (appear(b, i, 0, 0.05, 'fundido')) frameCard(b, i, 0, 0, w, h, rounded(b, 28))
    b.g.restore()
  }
}

DRAW['car-phone'] = (b) => {
  const n = photoCount(b)
  const w = 400
  const h = 820
  const { at } = slide(b, 1.4, 0.5)
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'subir')) {
    shadow(b, 60, 'rgba(0,0,0,0.5)', 24)
    rect(b, -w / 2 - 16, -h / 2 - 16, w + 32, h + 32, 74, '#17181c')
    plain(b)
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-w / 2, -h / 2, w, h, 60)
    b.g.clip()
    rect(b, -w / 2, -h / 2, w, h, 0, '#000000')
    for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 1; k++) photo(b, wrapIndex(k, n), 0, (k - at) * h, w, h, 0)
    b.g.restore()
    rect(b, -62, -h / 2 + 14, 124, 34, 17, '#000000')
    face(b, 0, -w / 2 + 52, h / 2 - 108, 28)
    text(b, b.title.text, -w / 2 + 94, h / 2 - 108, 28, '#ffffff', 800, 'left')
    const label = lines(b.second)
    if (label.length) text(b, label[wrapIndex(wrapIndex(Math.round(at), n), label.length)], -w / 2 + 28, h / 2 - 56, 26, '#ffffff', 500, 'left')
  }
  b.g.restore()
}

DRAW['car-stories'] = (b) => {
  const n = photoCount(b)
  const interval = Math.max(0.5, b.title.graphic?.interval ?? 2)
  const index = Math.floor(b.t / interval)
  const into = (b.t - index * interval) / interval
  const w = Math.min(room(b) * 0.62, 520)
  const h = w * 1.7
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    frameCard(b, wrapIndex(index, n), 0, 0, w, h, rounded(b, 40), 1 + 0.06 * into)
    const count = Math.min(n, 8)
    const bar = (w - 40 - (count - 1) * 8) / count
    for (let i = 0; i < count; i++) {
      const x = -w / 2 + 20 + i * (bar + 8)
      rect(b, x, -h / 2 + 20, bar, 8, 4, 'rgba(255,255,255,0.4)')
      const here = wrapIndex(index, count)
      const fill = i < here ? 1 : i === here ? into : 0
      if (fill > 0) rect(b, x, -h / 2 + 20, bar * fill, 8, 4, '#ffffff')
    }
    face(b, 0, -w / 2 + 56, -h / 2 + 74, 30, b.title.text)
    shadow(b, 10, 'rgba(0,0,0,0.6)')
    text(b, b.title.text, -w / 2 + 100, -h / 2 + 76, 30, '#ffffff', 800, 'left')
    const label = lines(b.second)
    if (label.length) text(b, label[wrapIndex(wrapIndex(index, n), label.length)], 0, h / 2 - 70, 40, '#ffffff', 800)
    plain(b)
  }
  b.g.restore()
}

DRAW['car-mosaic'] = (b) => {
  const n = photoCount(b, 6)
  const w = Math.min(room(b) * 0.92, 1100)
  const h = Math.min(w * 0.8, 760)
  const gap = spaced(b, 18)
  // Una grande y cuatro pequeñas; cada tanto se turnan.
  const { index, progress } = slide(b, 1.8)
  const cells: [number, number, number, number][] = [
    [0, 0, 0.5, 1], [0.5, 0, 0.25, 0.5], [0.75, 0, 0.25, 0.5], [0.5, 0.5, 0.25, 0.5], [0.75, 0.5, 0.25, 0.5],
  ]
  cells.forEach(([cx, cy, cw, ch], i) => {
    const width = cw * w - gap
    const height = ch * h - gap
    b.g.save()
    b.g.translate(-w / 2 + (cx + cw / 2) * w, -h / 2 + (cy + ch / 2) * h)
    if (appear(b, i, 0.05, 0.11)) {
      photo(b, wrapIndex(index + i, n), 0, 0, width, height, rounded(b, 24))
      if (progress > 0) {
        b.g.globalAlpha *= progress
        photo(b, wrapIndex(index + 1 + i, n), 0, 0, width, height, rounded(b, 24))
      }
    }
    b.g.restore()
  })
  heading(b, -h / 2 - 48)
}

DRAW['car-gallery3d'] = (b) => {
  const n = photoCount(b)
  const { at } = slide(b, 1.5, 0.8)
  const w = Math.min(room(b) * 0.5, 540)
  const h = w * 0.72
  heading(b, -h * 0.9)
  // Cada foto viene desde el fondo, pasa por delante y se va.
  for (let k = Math.floor(at) + 4; k >= Math.floor(at) - 1; k--) {
    const d = k - at
    if (d < -1) continue
    const s = d >= 0 ? 1 / (1 + d * 0.55) : 1 + -d * 1.4
    b.g.save()
    b.g.translate(d >= 0 ? d * 70 : d * room(b), -d * 55)
    b.g.scale(s, s)
    b.g.globalAlpha *= d >= 0 ? clamp(1 - d * 0.22) : clamp(1 + d)
    if (appear(b, 0, 0, 0, 'zoom')) frameCard(b, wrapIndex(k, n), 0, 0, w, h, rounded(b, 24))
    b.g.restore()
  }
  caption(b, Math.round(at), n, h * 0.82)
}

DRAW['car-hexa'] = (b) => {
  const n = photoCount(b, 7)
  const r = Math.min(room(b) * 0.14, 148)
  const places: [number, number][] = [[0, 0], [1.75, 0], [-1.75, 0], [0.875, 1.52], [-0.875, 1.52], [0.875, -1.52], [-0.875, -1.52]]
  const { index } = slide(b, 1.4)
  places.forEach(([px, py], i) => {
    b.g.save()
    b.g.translate(px * r * (b.title.graphic?.gap ?? 1), py * r * (b.title.graphic?.gap ?? 1))
    if (appear(b, i, 0.05, 0.09, 'elastico')) {
      idle(b, i, 6)
      const grow = b.t > 1.3 && wrapIndex(index, 7) === i ? 1.12 : 1
      const size = r * 0.92 * grow
      shadow(b, 28, 'rgba(0,0,0,0.4)')
      dot(b, 0, 0, size + 7, grow > 1 ? b.accent : '#ffffff')
      plain(b)
      face(b, wrapIndex(i, n), 0, 0, size)
    }
    b.g.restore()
  })
  if (b.title.text.trim()) {
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, r * 2.95, 48, b.panel, 800)
    plain(b)
  }
}

DRAW['car-timeline'] = (b) => {
  const n = photoCount(b, 5)
  const { at } = slide(b, 1.8, 0.7)
  const w = Math.min(room(b) * 0.46, 500)
  const h = w * 0.7
  const step = w + spaced(b, 80)
  const all = lines(b.second)
  rect(b, b.frame.x, h / 2 + 70, b.frame.w, 6, 3, rgba(b.panel, 0.5))
  for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 2; k++) {
    if (k < 0 || k >= n) continue
    const near = 1 - Math.min(1, Math.abs(k - at))
    b.g.save()
    b.g.translate((k - at) * step, 0)
    if (appear(b, k - Math.floor(at) + 1, 0.05)) {
      frameCard(b, k, 0, -near * 24, w * (0.86 + 0.14 * near), h * (0.86 + 0.14 * near), rounded(b, 24))
      dot(b, 0, h / 2 + 73, 12 + near * 9, near > 0.5 ? b.accent : b.panel)
      if (all.length) {
        rect(b, -70, h / 2 + 108, 140, 50, 25, near > 0.5 ? b.accent : 'rgba(0,0,0,0.5)')
        text(b, all[wrapIndex(k, all.length)], 0, h / 2 + 135, 28, near > 0.5 ? over(b.accent) : '#ffffff', 800)
      }
    }
    b.g.restore()
  }
  heading(b, -h / 2 - 86)
}
