/** El dibujo de las piezas de model/presets.ts; cada diseño llega en `graphic.style`. */
import { back, card, clamp, dot, DRAW, hash, icon, line, measure, out, over, partial, plain, rect, rgba, shadow, smooth, TAU, text, wrap, type Brush } from './elements'

type Points = [number, number][]

const fit = (b: Brush, value: string, size: number, max: number, weight = 800) => Math.min(size, (size * max) / Math.max(1, measure(b, value, size, weight)))
const pop = (b: Brush, from = 0) => {
  const s = back((b.t - from) / 0.5)
  b.g.scale(s, s)
  b.g.globalAlpha *= clamp((b.t - from) / 0.15)
}
function polygon(b: Brush, points: Points, fill: string): void {
  b.g.beginPath()
  points.forEach(([x, y], i) => (i ? b.g.lineTo(x, y) : b.g.moveTo(x, y)))
  b.g.closePath()
  b.g.fillStyle = fill
  b.g.fill()
}
const ringPoints = (count: number, radius: (i: number) => number, turn = -Math.PI / 2): Points =>
  Array.from({ length: count }, (_, i) => [Math.cos((i / count) * TAU + turn) * radius(i), Math.sin((i / count) * TAU + turn) * radius(i)])

function sealShape(b: Brush, design: string, fill: string): void {
  const g = b.g
  g.beginPath()
  g.fillStyle = fill
  if (design === 'circle') g.arc(0, 0, 160, 0, TAU)
  else if (design.startsWith('burst')) {
    const n = Number(design.slice(5)) * 2
    return polygon(b, ringPoints(n, (i) => (i % 2 ? 150 : design === 'burst32' ? 166 : 182)), fill)
  } else if (design === 'hexagon') return polygon(b, ringPoints(6, () => 180, 0), fill)
  else if (design === 'star') return polygon(b, ringPoints(10, (i) => (i % 2 ? 118 : 215)), fill)
  else if (design === 'diamond') return polygon(b, [[0, -200], [200, 0], [0, 200], [-200, 0]], fill)
  else if (design === 'rounded') g.roundRect(-160, -130, 320, 260, 56)
  else if (design === 'rosette') for (let i = 0; i < 14; i++) g.arc(Math.cos((i / 14) * TAU) * 135, Math.sin((i / 14) * TAU) * 135, 40, 0, TAU)
  else if (design === 'shield') {
    g.moveTo(0, -175)
    g.bezierCurveTo(60, -140, 120, -135, 165, -140)
    g.bezierCurveTo(170, 20, 120, 130, 0, 185)
    g.bezierCurveTo(-120, 130, -170, 20, -165, -140)
    g.bezierCurveTo(-120, -135, -60, -140, 0, -175)
  } else if (design === 'ticket') {
    g.moveTo(-190, -110)
    g.lineTo(190, -110)
    g.lineTo(190, -34)
    g.arc(190, 0, 34, -Math.PI / 2, Math.PI / 2, true)
    g.lineTo(190, 110)
    g.lineTo(-190, 110)
    g.lineTo(-190, 34)
    g.arc(-190, 0, 34, Math.PI / 2, -Math.PI / 2, true)
  } else if (design === 'cloud') {
    for (const [x, y, r] of [[-100, 20, 80], [-30, -40, 100], [70, -20, 90], [120, 40, 66], [20, 40, 100]]) {
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, TAU)
    }
  } else if (design === 'heart') {
    g.moveTo(0, 170)
    g.bezierCurveTo(-260, 20, -170, -220, 0, -90)
    g.bezierCurveTo(170, -220, 260, 20, 0, 170)
  } else {
    g.moveTo(0, -210)
    g.bezierCurveTo(60, -110, 165, -30, 165, 50)
    g.arc(0, 50, 165, 0, Math.PI)
    g.bezierCurveTo(-165, -30, -60, -110, 0, -210)
  }
  g.fill()
}

DRAW.seal = (b) => {
  const design = b.title.graphic!.style ?? 'circle'
  pop(b)
  b.g.rotate(-0.12 - (1 - out(b.t / 0.6)) * 0.8)
  shadow(b, 36)
  sealShape(b, design, b.accent)
  plain(b)
  if (design === 'circle' || design.startsWith('burst') || design === 'rosette') {
    b.g.beginPath()
    b.g.arc(0, 0, 126, 0, TAU)
    b.g.strokeStyle = rgba(over(b.accent), 0.55)
    b.g.lineWidth = 6
    b.g.stroke()
  }
  const max = design === 'star' || design === 'diamond' || design === 'drop' ? 190 : 230
  const words = b.title.text.split(' ')
  const rows = words.length > 1 && b.title.text.length > 9 ? words : [b.title.text]
  const size = Math.min(...rows.map((r) => fit(b, r, 78, max)))
  const down = design === 'drop' ? 45 : design === 'heart' ? -20 : 4
  rows.forEach((row, i) => text(b, row, 0, down + (i - (rows.length - 1) / 2) * size * 1.05, size, over(b.accent), 800))
}

DRAW.pillbtn = (b) => {
  const design = b.title.graphic!.style ?? 'solid'
  const name = b.title.graphic!.icon
  pop(b)
  const label = measure(b, b.title.text, 42, 800)
  const w = label + (name ? 150 : 90)
  const h = 108
  const radius = design === 'square' ? 14 : 54
  let color = over(b.accent)
  if (design === 'outline' || design === 'neon') {
    if (design === 'neon') shadow(b, 34, b.accent, 0)
    b.g.beginPath()
    b.g.roundRect(-w / 2, -h / 2, w, h, radius)
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 8
    b.g.stroke()
    color = design === 'neon' ? '#ffffff' : b.accent
  } else if (design === '3d') {
    rect(b, -w / 2, -h / 2 + 14, w, h, radius, b.accent)
    rect(b, -w / 2, -h / 2 + 14, w, h, radius, 'rgba(0,0,0,0.38)')
    const press = b.t > 0.8 && b.t < 0.95 ? 12 : 0
    b.g.translate(0, press)
    rect(b, -w / 2, -h / 2, w, h, radius, b.accent)
  } else if (design === 'glass') {
    rect(b, -w / 2, -h / 2, w, h, radius, 'rgba(255,255,255,0.18)')
    b.g.strokeStyle = 'rgba(255,255,255,0.65)'
    b.g.lineWidth = 3
    b.g.stroke()
    color = '#ffffff'
  } else if (design === 'gradient') {
    const fill = b.g.createLinearGradient(-w / 2, 0, w / 2, 0)
    fill.addColorStop(0, b.accent)
    fill.addColorStop(1, '#8b2cff')
    shadow(b, 28)
    b.g.beginPath()
    b.g.roundRect(-w / 2, -h / 2, w, h, radius)
    b.g.fillStyle = fill
    b.g.fill()
    color = '#ffffff'
  } else if (design === 'panel') {
    card(b, w, h, radius)
    color = b.ink
  } else if (design === 'sticker') {
    shadow(b, 30)
    rect(b, -w / 2 - 12, -h / 2 - 12, w + 24, h + 24, radius + 12, '#ffffff')
    plain(b)
    rect(b, -w / 2, -h / 2, w, h, radius, b.accent)
  } else {
    shadow(b, 30)
    rect(b, -w / 2, -h / 2, w, h, radius, b.accent)
  }
  plain(b)
  if (design === 'round' && name) {
    dot(b, -w / 2 + h / 2, 0, h / 2 - 10, over(b.accent))
    icon(b, name, -w / 2 + h / 2, 0, 46, b.accent, 2.4)
    text(b, b.title.text, h / 2 - 8, 3, 42, color, 800)
  } else {
    if (name) icon(b, name, -w / 2 + 62, 0, 46, color, 2.4)
    text(b, b.title.text, name ? 30 : 0, 3, 42, color, 800)
  }
}

DRAW.ribbon = (b) => {
  const design = b.title.graphic!.style ?? 'flat'
  const open = out(b.t / 0.55)
  const w = Math.max(360, Math.min(640, measure(b, b.title.text, 60, 800) + 150)) * open
  const h = 112
  const dark = 'rgba(0,0,0,0.35)'
  const ink = over(b.accent)
  const label = (y = 4) => {
    b.g.globalAlpha *= clamp((b.t - 0.3) / 0.3)
    text(b, b.title.text, 0, y, fit(b, b.title.text, 60, 480), ink, 800)
  }
  shadow(b, 26)
  if (design === 'fold') {
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 40)
      polygon(b, [[x, -h / 2 + 30], [x + side * 110, -h / 2 + 30], [x + side * 80, 30], [x + side * 110, h / 2 + 30], [x, h / 2 + 30]], b.accent)
      polygon(b, [[x, -h / 2 + 30], [x + side * 110, -h / 2 + 30], [x + side * 80, 30], [x + side * 110, h / 2 + 30], [x, h / 2 + 30]], dark)
    }
    rect(b, -w / 2, -h / 2, w, h, 6, b.accent)
    plain(b)
    label()
  } else if (design === 'swallow') {
    polygon(b, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - 44, 0], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2 + 44, 0]], b.accent)
    plain(b)
    label()
  } else if (design === 'arch') {
    b.g.beginPath()
    b.g.moveTo(-w / 2, -h / 2 + 40)
    b.g.quadraticCurveTo(0, -h / 2 - 50, w / 2, -h / 2 + 40)
    b.g.lineTo(w / 2, h / 2 + 40)
    b.g.quadraticCurveTo(0, h / 2 - 50, -w / 2, h / 2 + 40)
    b.g.fillStyle = b.accent
    b.g.fill()
    plain(b)
    label(0)
  } else if (design === 'slant') {
    b.g.rotate(-0.12)
    polygon(b, [[-w / 2 + 40, -h / 2], [w / 2 + 40, -h / 2], [w / 2 - 40, h / 2], [-w / 2 - 40, h / 2]], b.accent)
    plain(b)
    label()
  } else if (design === 'double') {
    rect(b, -w / 2 - 30, -h / 2 - 20, w + 60, h + 40, 8, b.panel)
    rect(b, -w / 2, -h / 2, w, h, 6, b.accent)
    plain(b)
    label()
  } else if (design === 'flag') {
    polygon(b, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [0, h / 2 + 50], [-w / 2, h / 2]], b.accent)
    plain(b)
    label(0)
  } else if (design === 'corner') {
    b.g.rotate(-Math.PI / 4)
    polygon(b, [[-w / 2 - 60, h / 2], [-w / 2 + 52, -h / 2], [w / 2 - 52, -h / 2], [w / 2 + 60, h / 2]], b.accent)
    plain(b)
    label()
  } else {
    rect(b, -w / 2, -h / 2, w, h, 8, b.accent)
    plain(b)
    label()
  }
}

DRAW.lowerthird = (b) => {
  const design = b.title.graphic!.style ?? 'bar'
  const name = b.title.text
  const role = b.second
  const open = out(b.t / 0.55)
  const late = clamp((b.t - 0.35) / 0.4)
  const w = Math.max(measure(b, name, 54, 800), measure(b, role, 32, 500)) + 90
  const left = -w / 2
  const reveal = () => {
    b.g.beginPath()
    b.g.rect(left - 140, -150, (w + 280) * open, 300)
    b.g.clip()
  }
  const lines = (x: number, first: string, secondColor: string, align: CanvasTextAlign = 'left', y1 = -22, y2 = 34) => {
    text(b, name, x, y1, 54, first, 800, align)
    const alpha = b.g.globalAlpha
    b.g.globalAlpha = alpha * late
    text(b, role, x, y2, 32, secondColor, 500, align)
    b.g.globalAlpha = alpha
  }
  reveal()
  const soft = rgba(b.ink, 0.65)
  if (design === 'bar') {
    rect(b, left, -64, 12, 128, 6, b.accent)
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    lines(left + 34, b.panel, b.panel)
  } else if (design === 'under') {
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    lines(left + 20, b.panel, b.accent, 'left', -34, 44)
    plain(b)
    rect(b, left + 20, 2, (w - 40) * open, 8, 4, b.accent)
  } else if (design === 'box') {
    card(b, w, 138, 14)
    lines(left + 40, b.ink, soft)
  } else if (design === 'split') {
    rect(b, left, -70, w * 0.92, 76, 8, b.accent)
    text(b, name, left + 30, -30, 50, over(b.accent), 800, 'left')
    rect(b, left, 12, measure(b, role, 32, 500) + 60, 52, 8, b.panel)
    text(b, role, left + 30, 39, 32, b.ink, 500, 'left')
  } else if (design === 'pill') {
    card(b, w + 40, 140, 70)
    lines(0, b.ink, soft, 'center')
  } else if (design === 'block') {
    shadow(b, 28)
    rect(b, left, -70, w, 140, 0, b.accent)
    plain(b)
    lines(left + 40, over(b.accent), over(b.accent))
  } else if (design === 'avatar') {
    card(b, w + 130, 140, 70)
    dot(b, left - 65 + 70, 0, 52, b.accent)
    text(b, (name[0] ?? '?').toUpperCase(), left + 5, 4, 54, over(b.accent), 800)
    lines(left + 80, b.ink, soft)
  } else if (design === 'glass') {
    rect(b, left, -72, w, 144, 22, 'rgba(255,255,255,0.18)')
    b.g.strokeStyle = 'rgba(255,255,255,0.55)'
    b.g.lineWidth = 3
    b.g.stroke()
    lines(left + 40, '#ffffff', '#ffffff')
  } else if (design === 'slash') {
    polygon(b, [[left - 20, -70], [left + w + 50, -70], [left + w, 70], [left - 70, 70]], b.panel)
    polygon(b, [[left + w + 60, -70], [left + w + 100, -70], [left + w + 50, 70], [left + w + 10, 70]], b.accent)
    lines(left + 20, b.ink, soft)
  } else if (design === 'frame') {
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 8
    b.g.strokeRect(left, -76, w, 152)
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    lines(0, b.panel, b.accent, 'center')
  } else if (design === 'top') {
    card(b, w, 112, 10, b.panel, -36)
    rect(b, left, -74, measure(b, role, 30, 700) + 50, 44, 6, b.accent)
    text(b, role, left + 25, -51, 30, over(b.accent), 700, 'left')
    text(b, name, left + 34, 22, 54, b.ink, 800, 'left')
  } else if (design === 'dots') {
    for (let i = 0; i < 3; i++) dot(b, left + 16, -34 + i * 36, 10 * back((b.t - 0.2 - i * 0.12) / 0.4), b.accent)
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    lines(left + 50, b.panel, b.panel)
  } else if (design === 'circle') {
    dot(b, left + 40, -10, 78 * back(b.t / 0.5), b.accent)
    shadow(b, 18, 'rgba(0,0,0,0.6)')
    lines(left + 50, b.panel, b.panel)
  } else if (design === 'stack') {
    rect(b, left + 18, -56, w, 132, 12, rgba(b.accent, 0.45))
    rect(b, left + 9, -64, w, 132, 12, b.accent)
    rect(b, left, -72, w, 132, 12, b.panel)
    lines(left + 36, b.ink, soft, 'left', -28, 28)
  } else if (design === 'news') {
    rect(b, left - 90, -66, 90, 132, 0, b.accent)
    dot(b, left - 45, 0, 14 + 6 * Math.sin(b.t * 6), over(b.accent))
    rect(b, left, -66, w, 84, 0, b.panel)
    rect(b, left, 18, w, 48, 0, '#111312')
    text(b, name, left + 24, -22, 50, b.ink, 800, 'left')
    text(b, role, left + 24, 43, 30, '#ffffff', 500, 'left')
  } else if (design === 'tag') {
    polygon(b, [[left, -70], [left + w, -70], [left + w + 60, 0], [left + w, 70], [left, 70]], b.accent)
    dot(b, left + w + 8, 0, 12, b.panel)
    lines(left + 34, over(b.accent), over(b.accent))
  } else if (design === 'wide') {
    rect(b, -520, -70, 1040, 140, 0, rgba(b.panel, 0.92))
    rect(b, -520, -70, 1040, 10, 0, b.accent)
    lines(0, b.ink, soft, 'center')
  } else if (design === 'minimal') {
    shadow(b, 20, 'rgba(0,0,0,0.6)')
    lines(left + 10, b.panel, b.accent)
  } else if (design === 'corners') {
    for (const [sx, sy] of [[-1, -1], [1, 1]]) line(b, [[sx * (w / 2), sy * 20], [sx * (w / 2), sy * 80], [sx * (w / 2 - 70), sy * 80]], b.accent, 10)
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    lines(0, b.panel, b.panel, 'center')
  } else if (design === 'gradient') {
    const fill = b.g.createLinearGradient(left, 0, left + w + 120, 0)
    fill.addColorStop(0, b.accent)
    fill.addColorStop(1, rgba(b.accent, 0))
    rect(b, left, -68, w + 120, 136, 0, '#00000000')
    b.g.fillStyle = fill
    b.g.fillRect(left, -68, w + 120, 136)
    lines(left + 34, over(b.accent), over(b.accent))
  } else if (design === 'double') {
    rect(b, left, -84, w * open, 7, 3, b.accent)
    rect(b, left + w * (1 - open), 78, w * open, 7, 3, b.accent)
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    lines(0, b.panel, b.panel, 'center')
  } else if (design === 'side') {
    card(b, w, 138, 14)
    rect(b, left - 34, -40, 34, 80, 8, b.accent)
    lines(left + 36, b.ink, soft)
  } else if (design === 'shadow') {
    rect(b, left + 18, -52, w, 138, 0, b.accent)
    rect(b, left, -70, w, 138, 0, b.panel)
    lines(left + 36, b.ink, soft)
  } else {
    shadow(b, 34, b.accent, 0)
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 6
    b.g.beginPath()
    b.g.roundRect(left, -74, w, 148, 22)
    b.g.stroke()
    lines(0, '#ffffff', b.accent, 'center')
  }
}

DRAW.balloon = (b) => {
  const design = b.title.graphic!.style ?? 'round'
  pop(b)
  const rows = wrap(b, b.title.text, 48, 380, 800)
  const w = Math.max(240, ...rows.map((r) => measure(b, r, 48, 800))) + 100
  const h = rows.length * 62 + 90
  const outline = design === 'line'
  const fill = design === 'chat' ? b.accent : b.panel
  const color = design === 'chat' ? over(b.accent) : outline ? b.panel : b.ink
  const g = b.g
  shadow(b, 34)
  g.fillStyle = fill
  g.beginPath()
  if (design === 'oval') g.ellipse(0, 0, w / 2 + 30, h / 2 + 20, 0, 0, TAU)
  else if (design === 'cloud') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU
      g.moveTo(Math.cos(a) * (w / 2) + 52, Math.sin(a) * (h / 2))
      g.arc(Math.cos(a) * (w / 2), Math.sin(a) * (h / 2), 52, 0, TAU)
    }
    g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU)
  } else if (design === 'shout' || design === 'spiky') {
    const n = design === 'shout' ? 26 : 44
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const r = i % 2 ? 1 : design === 'shout' ? 1.34 : 1.2
      g.lineTo(Math.cos(a) * (w / 2 + 20) * r, Math.sin(a) * (h / 2 + 14) * r)
    }
    g.closePath()
  } else g.roundRect(-w / 2, -h / 2, w, h, design === 'square' ? 10 : design === 'chat' ? 56 : 40)
  if (outline) {
    g.strokeStyle = b.accent
    g.lineWidth = 10
    g.stroke()
  } else g.fill()
  // La cola del globo.
  if (design === 'cloud') {
    dot(b, -w / 2 + 40, h / 2 + 56, 24, fill)
    dot(b, -w / 2, h / 2 + 100, 14, fill)
  } else if (design === 'top') polygon(b, [[-40, -h / 2 + 4], [-10, -h / 2 - 56], [40, -h / 2 + 4]], fill)
  else if (design === 'right') polygon(b, [[w / 2 - 90, h / 2 - 4], [w / 2 - 20, h / 2 + 64], [w / 2 - 30, h / 2 - 4]], fill)
  else if (design !== 'shout' && design !== 'spiky' && !outline) polygon(b, [[-w / 2 + 40, h / 2 - 4], [-w / 2 + 20, h / 2 + 64], [-w / 2 + 100, h / 2 - 4]], fill)
  else if (outline) line(b, [[-w / 2 + 50, h / 2], [-w / 2 + 24, h / 2 + 60], [-w / 2 + 104, h / 2]], b.accent, 10)
  plain(b)
  if (outline) shadow(b, 14, 'rgba(0,0,0,0.5)')
  rows.forEach((row, i) => text(b, row, 0, (i - (rows.length - 1) / 2) * 62 + 3, 48, color, 800))
}

DRAW.label = (b) => {
  const design = b.title.graphic!.style ?? 'dot'
  pop(b)
  const label = measure(b, b.title.text, 46, 800)
  const w = label + (design === 'hash' || design === 'outline' || design === 'ticket' ? 90 : 160)
  const h = 100
  const left = -w / 2
  if (design === 'price') {
    b.g.rotate(Math.sin(b.t * 5) * 0.12 * Math.max(0, 1.2 - b.t) - 0.06)
    shadow(b, 28)
    polygon(b, [[left, 0], [left + 56, -h / 2], [left + w, -h / 2], [left + w, h / 2], [left + 56, h / 2]], b.accent)
    plain(b)
    dot(b, left + 44, 0, 11, over(b.accent))
    text(b, b.title.text, 26, 3, 46, over(b.accent), 800)
  } else if (design === 'hash') {
    shadow(b, 28)
    rect(b, left, -h / 2, w, h, 20, b.accent)
    plain(b)
    text(b, b.title.text, 0, 3, 46, over(b.accent), 800)
  } else if (design === 'outline') {
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 7
    b.g.beginPath()
    b.g.roundRect(left, -h / 2, w, h, 50)
    b.g.stroke()
    shadow(b, 14, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, 3, 46, b.panel, 800)
  } else if (design === 'dot' || design === 'check' || design === 'fire') {
    card(b, w, h, 50)
    if (design === 'dot') dot(b, left + 52, 0, 18 + 4 * Math.max(0, Math.sin(b.t * 5)) * clamp(1.5 - b.t), b.accent)
    else {
      dot(b, left + 52, 0, 34, b.accent)
      icon(b, design === 'check' ? 'check' : 'flame', left + 52, 0, 40, over(b.accent), 2.8)
    }
    text(b, b.title.text, 34, 3, 46, b.ink, 800)
  } else if (design === 'number') {
    card(b, w, h, 20)
    rect(b, left, -h / 2, 100, h, 20, b.accent)
    text(b, String(Math.round(b.value)), left + 50, 4, 54, over(b.accent), 800)
    text(b, b.title.text, 46, 3, 46, b.ink, 800)
  } else {
    shadow(b, 28)
    rect(b, left, -h / 2, w, h, 14, b.panel)
    plain(b)
    b.g.setLineDash([10, 10])
    line(b, [[left + 14, -h / 2 + 14], [left + w - 14, -h / 2 + 14], [left + w - 14, h / 2 - 14], [left + 14, h / 2 - 14], [left + 14, -h / 2 + 14]], b.accent, 5)
    b.g.setLineDash([])
    text(b, b.title.text, 0, 3, 46, b.ink, 800)
  }
}

const along = (n: number, at: (k: number) => [number, number]): Points => Array.from({ length: n }, (_, i) => at(i / (n - 1)))

/** El recorrido de cada flecha, de la cola a la punta. */
const ARROW_PATHS: Record<string, () => Points> = {
  curve: () => along(40, (k) => [-220 + 440 * k, 90 - 200 * Math.sin(k * Math.PI)]),
  curveup: () => along(40, (k) => [-200 + 400 * k, 150 - 300 * k * k]),
  straight: () => [[-240, 0], [240, 0]],
  wavy: () => along(60, (k) => [-240 + 480 * k, 60 * Math.sin(k * Math.PI * 4)]),
  loop: () => along(80, (k) => [-230 + 460 * k + 90 * Math.sin(k * TAU), 90 * (Math.cos(k * TAU) - 1) * 0.9 + 80]),
  zigzag: () => [[-240, 60], [-140, -60], [-40, 60], [60, -60], [150, 60], [240, -50]],
  uturn: () => [[-170, -150], [-170, 20], ...along(24, (k) => [-170 * Math.cos(k * Math.PI), 20 + 130 * Math.sin(k * Math.PI)] as [number, number]), [170, -140]],
  spiral: () => along(90, (k) => [Math.cos(k * TAU * 1.8) * (30 + 180 * k), Math.sin(k * TAU * 1.8) * (30 + 150 * k)]),
  elbow: () => [[-220, -140], [-220, 90], [220, 90]],
  double: () => along(30, (k) => [-230 + 460 * k, -70 * Math.sin(k * Math.PI)]),
  dashed: () => along(40, (k) => [-230 + 460 * k, 120 - 240 * Math.sin((k * Math.PI) / 2)]),
  thick: () => along(30, (k) => [-220 + 440 * k, 60 - 110 * k]),
}

function head(b: Brush, tip: [number, number], from: [number, number], color: string, width: number): void {
  const a = Math.atan2(tip[1] - from[1], tip[0] - from[0])
  const reach = width * 3.2
  line(b, [[tip[0] - Math.cos(a - 0.6) * reach, tip[1] - Math.sin(a - 0.6) * reach], tip, [tip[0] - Math.cos(a + 0.6) * reach, tip[1] - Math.sin(a + 0.6) * reach]], color, width)
}

DRAW.swoosh = (b) => {
  const [design, finish] = (b.title.graphic!.style ?? 'curve.plain').split('.')
  const full = (ARROW_PATHS[design] ?? ARROW_PATHS.curve)()
  const p = smooth(b.t / 0.9)
  const shown = partial(full, p)
  const width = design === 'thick' ? 38 : 18
  const draw = (color: string, wide: number) => {
    if (design === 'dashed' || finish === 'dots') b.g.setLineDash(finish === 'dots' ? [1, wide * 1.8] : [34, 30])
    if (shown.length > 1) line(b, shown, color, wide)
    b.g.setLineDash([])
    if (p >= 0.98) {
      head(b, full.at(-1)!, full.at(-2)!, color, wide)
      if (design === 'double') head(b, full[0], full[1], color, wide)
    }
  }
  if (finish === 'glow') {
    shadow(b, 36, b.accent, 0)
    draw(b.accent, width)
    draw('#ffffff', width * 0.35)
  } else if (finish === 'outline') {
    shadow(b, 20)
    draw('#ffffff', width + 18)
    plain(b)
    draw(b.accent, width)
  } else if (finish === 'chalk') {
    shadow(b, 10)
    for (let k = 0; k < 3; k++) {
      b.g.save()
      b.g.translate((hash(k) - 0.5) * 14, (hash(k + 4) - 0.5) * 14)
      b.g.globalAlpha *= 0.75
      draw(b.accent, width * 0.45)
      b.g.restore()
    }
  } else {
    shadow(b, 14)
    draw(b.accent, width)
  }
}

DRAW.border = (b) => {
  const [design, finish] = (b.title.graphic!.style ?? 'line.plain').split('.')
  const { x, y, w, h } = b.frame
  const m = 44
  const p = smooth(b.t / 0.9)
  const [l, t, r, d] = [x + m, y + m, x + w - m, y + h - m]
  const second = finish === 'two' ? b.panel : b.accent
  if (finish === 'glow') shadow(b, 34, b.accent, 0)
  if (finish === 'shadow') shadow(b, 28, 'rgba(0,0,0,0.6)', 14)
  const loop: Points = [[l, t], [r, t], [r, d], [l, d], [l, t]]
  const stroke = (color: string, width: number, inset = 0) =>
    line(b, partial([[l + inset, t + inset], [r - inset, t + inset], [r - inset, d - inset], [l + inset, d - inset], [l + inset, t + inset]], p), color, width)
  const corners = (len: number, width: number) => {
    for (const [cx, sx] of [[l, 1], [r, -1]])
      for (const [cy, sy] of [[t, 1], [d, -1]]) line(b, [[cx, cy + sy * len * p], [cx, cy], [cx + sx * len * p, cy]], sx === sy ? b.accent : second, width)
  }
  if (design === 'corners') corners(130, 18)
  else if (design === 'double') {
    stroke(b.accent, 12)
    stroke(second, 5, 26)
  } else if (design === 'dashed') {
    b.g.setLineDash([36, 28])
    b.g.lineDashOffset = -b.t * 60
    stroke(b.accent, 14)
    b.g.setLineDash([])
    b.g.lineDashOffset = 0
  } else if (design === 'rounded') {
    b.g.globalAlpha *= p
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 18
    b.g.beginPath()
    b.g.roundRect(l, t, r - l, d - t, 90)
    b.g.stroke()
  } else if (design === 'thick') stroke(b.accent, 46)
  else if (design === 'brackets') {
    for (const [cx, s] of [[l, 1], [r, -1]]) line(b, [[cx + s * 90 * p, t], [cx, t], [cx, d], [cx + s * 90 * p, d]], s > 0 ? b.accent : second, 18)
  } else if (design === 'tape') {
    stroke(b.accent, 8)
    for (const [cx, cy, a] of [[l, t, -0.7], [r, t, 0.7], [r, d, -0.7], [l, d, 0.7]]) {
      b.g.save()
      b.g.translate(cx, cy)
      b.g.rotate(a)
      rect(b, -80 * p, -26, 160 * p, 52, 4, rgba(second, 0.82))
      b.g.restore()
    }
  } else if (design === 'polaroid') {
    b.g.globalAlpha *= p
    b.g.fillStyle = b.panel
    const border = 46
    b.g.beginPath()
    b.g.rect(l, t, r - l, d - t)
    b.g.rect(l + border, t + border, r - l - border * 2, d - t - border * 4)
    b.g.fill('evenodd')
    rect(b, (l + r) / 2 - 90, d - border * 2, 180, 12, 6, b.accent)
  } else if (design === 'film') {
    b.g.globalAlpha *= p
    rect(b, l, t, r - l, 80, 0, '#111312')
    rect(b, l, d - 80, r - l, 80, 0, '#111312')
    for (let i = 0; i * 70 < r - l - 40; i++) {
      const sx = l + 20 + ((i * 70 - ((b.t * 90) % 70) + 70) % (r - l - 40))
      rect(b, sx, t + 22, 40, 36, 8, b.accent)
      rect(b, sx, d - 58, 40, 36, 8, second)
    }
  } else {
    stroke(b.accent, 16)
    if (finish === 'two') line(b, partial(loop, p).map(([px, py]) => [px + 14, py + 14] as [number, number]), b.panel, 6)
  }
}

DRAW.blob = (b) => {
  const design = b.title.graphic!.style ?? 'solid'
  const seed = Math.round(b.value)
  const lobes = 3 + (seed % 5)
  const grow = back(b.t / 0.6)
  const path = (scale: number) => {
    const points: Points = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 90) * TAU
      const r = 170 * (1 + 0.18 * Math.sin(a * lobes + seed * 1.7 + b.t * 1.3) + 0.1 * Math.sin(a * (lobes + 2 + (seed % 3)) - b.t * 0.9 + seed * 3.1) + 0.07 * Math.sin(a * 2 + seed * 5.3))
      return [Math.cos(a) * r * scale * grow, Math.sin(a) * r * scale * grow * (0.78 + 0.4 * hash(seed))]
    })
    b.g.beginPath()
    points.forEach(([px, py], i) => (i ? b.g.lineTo(px, py) : b.g.moveTo(px, py)))
    b.g.closePath()
  }
  if (design === 'line') {
    path(1)
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 14
    b.g.stroke()
  } else if (design === 'gradient') {
    const fill = b.g.createLinearGradient(-180, -180, 180, 180)
    fill.addColorStop(0, b.accent)
    fill.addColorStop(1, '#7b2cff')
    path(1)
    b.g.fillStyle = fill
    b.g.fill()
  } else if (design === 'rings') {
    for (const [scale, alpha] of [[1.25, 0.22], [1, 0.45], [0.72, 1]]) {
      path(scale)
      b.g.fillStyle = rgba(b.accent, alpha)
      b.g.fill()
    }
  } else {
    path(1)
    b.g.fillStyle = b.accent
    b.g.fill()
  }
  if (b.title.text) text(b, b.title.text, 0, 0, fit(b, b.title.text, 70, 260), design === 'line' ? b.panel : over(b.accent), 800)
}

DRAW.rule = (b) => {
  const [design, finish] = (b.title.graphic!.style ?? 'line.plain').split('.')
  const p = out(b.t / 0.75)
  const width = finish === 'thick' ? 26 : 12
  const second = finish === 'two' ? b.panel : b.accent
  if (finish === 'glow') shadow(b, 30, b.accent, 0)
  const wave = (amp: number, cycles: number, sharp = false) =>
    partial(along(90, (k) => [-320 + 640 * k, sharp ? amp * (Math.abs(((k * cycles) % 1) * 4 - 2) - 1) : amp * Math.sin(k * cycles * TAU)]), p)
  if (design === 'dots') for (let i = 0; i < 13; i++) dot(b, -300 + i * 50, 0, (width * 0.9) * back((b.t - i * 0.05) / 0.3), i % 2 ? second : b.accent)
  else if (design === 'wave') line(b, wave(30, 5), b.accent, width)
  else if (design === 'zigzag') line(b, wave(34, 7, true), b.accent, width)
  else if (design === 'brush') {
    for (let i = 0; i < 5; i++) line(b, partial([[-310 + hash(i) * 30, -18 + i * 9], [0, -22 + i * 9 + hash(i + 3) * 10], [300 - hash(i + 7) * 40, -20 + i * 9]], p), i === 2 ? second : rgba(b.accent, 0.8), width * 0.8)
  } else if (design === 'double') {
    rect(b, -320 * p, -18, 640 * p, width * 0.8, width / 2, b.accent)
    rect(b, -220 * p, 14, 440 * p, width * 0.8, width / 2, second)
  } else if (design === 'diamond') {
    rect(b, -320 * p, -width / 2, 280 * p, width, width / 2, b.accent)
    rect(b, 320 - 280 * p - 0, -width / 2, 280 * p, width, width / 2, b.accent)
    polygon(b, [[0, -30 * p], [30 * p, 0], [0, 30 * p], [-30 * p, 0]], second)
  } else if (design === 'fade') {
    const fill = b.g.createLinearGradient(-320, 0, 320, 0)
    fill.addColorStop(0, rgba(b.accent, 0))
    fill.addColorStop(0.5, b.accent)
    fill.addColorStop(1, rgba(b.accent, 0))
    b.g.fillStyle = fill
    b.g.fillRect(-320 * p, -width / 2, 640 * p, width)
    if (finish === 'two') rect(b, -90 * p, -width, 180 * p, width * 0.5, width / 4, second)
  } else if (design === 'scribble') {
    line(b, partial(along(120, (k) => [-300 + 600 * k + 34 * Math.sin(k * 40), 20 * Math.cos(k * 40)]), p), b.accent, width * 0.7)
  } else if (design === 'arrows') {
    rect(b, -300 * p, -width / 2, 600 * p, width, width / 2, b.accent)
    for (const s of [-1, 1]) line(b, [[s * (300 * p - 36), -30], [s * 300 * p, 0], [s * (300 * p - 36), 30]], second, width)
  } else {
    rect(b, -320 * p, -width / 2, 640 * p, width, width / 2, b.accent)
    if (finish === 'two') rect(b, -120 * p, width, 240 * p, width * 0.6, width / 3, second)
  }
}
