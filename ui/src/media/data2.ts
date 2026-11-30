/** Gráficas de la segunda tanda. Los valores van en el segundo texto: «nombre|número». */
import { back, card, dot, DRAW, line, rect, rgba, smooth, TAU, text, wrap, type Brush } from './elements'
import { appear, rounded } from './kit'

const COLORS = (b: Brush) => [b.accent, '#37e8de', '#ff3d81', '#ffc247', '#8b5cf6', '#30d158']
const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1100)
const number = (v: number) => Math.round(v).toLocaleString('es-ES')

function rows(b: Brush, most = 8): { name: string; value: number; rest: string[] }[] {
  return (b.second || '')
    .split('\n')
    .map((l) => l.split('|').map((v) => v.trim()))
    .filter((p) => p[0])
    .slice(0, most)
    .map(([name, ...rest]) => ({ name, value: Number(String(rest[0] ?? '').replace(/[^\d.-]/g, '')) || 0, rest }))
}

/** La tarjeta con su título; `top` es el borde de arriba del hueco para el dibujo. */
function panel(b: Brush, w: number, h: number, draw: (top: number) => void): void {
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, w, h, rounded(b, 48))
    text(b, b.title.text, -w / 2 + 48, -h / 2 + 66, 42, b.ink, 800, 'left')
    draw(-h / 2 + 128)
  }
  b.g.restore()
}

/** Un trozo de anillo entre dos ángulos. */
function slice(b: Brush, x: number, y: number, outer: number, inner: number, from: number, to: number, fill: string): void {
  if (to <= from) return
  b.g.beginPath()
  b.g.arc(x, y, outer, from, to)
  b.g.arc(x, y, Math.max(0, inner), to, from, true)
  b.g.closePath()
  b.g.fillStyle = fill
  b.g.fill()
}

DRAW['data-gauge'] = (b) => {
  const w = Math.min(room(b), 760)
  const goal = Math.max(0, Math.min(100, b.value))
  panel(b, w, 600, (top) => {
    const y = top + 300
    const now = goal * smooth((b.t - 0.5) / 1.6)
    const r = 260
    slice(b, 0, y, r, r - 60, Math.PI, TAU, rgba(b.ink, 0.1))
    slice(b, 0, y, r, r - 60, Math.PI, Math.PI + (now / 100) * Math.PI, b.accent)
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI
      line(b, [[Math.cos(a) * (r - 82), y + Math.sin(a) * (r - 82)], [Math.cos(a) * (r - 72), y + Math.sin(a) * (r - 72)]], rgba(b.ink, 0.35), 4)
    }
    const a = Math.PI + (now / 100) * Math.PI
    line(b, [[0, y], [Math.cos(a) * (r - 96), y + Math.sin(a) * (r - 96)]], b.ink, 10)
    dot(b, 0, y, 18, b.ink)
    text(b, `${Math.round(now)} %`, 0, y + 76, 76, b.ink, 800)
    text(b, b.second, 0, y + 136, 28, rgba(b.ink, 0.6), 600)
  })
}

DRAW['data-treemap'] = (b) => {
  const data = rows(b).sort((a, c) => c.value - a.value)
  const w = Math.min(room(b), 900)
  panel(b, w, 660, (top) => {
    let box = { x: -w / 2 + 40, y: top, w: w - 80, h: 490 }
    let left = data.reduce((sum, d) => sum + d.value, 0) || 1
    data.forEach((d, i) => {
      const share = d.value / left
      left -= d.value
      // Se va cortando por el lado más largo lo que le toca a cada uno.
      const across = box.w >= box.h
      const own = { x: box.x, y: box.y, w: across ? box.w * share : box.w, h: across ? box.h : box.h * share }
      box = across ? { ...box, x: box.x + own.w, w: box.w - own.w } : { ...box, y: box.y + own.h, h: box.h - own.h }
      const k = back((b.t - 0.4 - i * 0.14) / 0.6)
      if (k <= 0) return
      const cx = own.x + own.w / 2
      const cy = own.y + own.h / 2
      const [wide, tall] = [Math.max(0, own.w * k - 6), Math.max(0, own.h * k - 6)]
      rect(b, cx - wide / 2, cy - tall / 2, wide, tall, 18, COLORS(b)[i % 6])
      if (own.w > 110 && own.h > 70) {
        text(b, d.name, own.x + 22, own.y + 34, 28, '#101113', 800, 'left')
        text(b, number(d.value), own.x + 22, own.y + 68, 24, 'rgba(16,17,19,0.7)', 700, 'left')
      }
    })
  })
}

DRAW['data-pyramid'] = (b) => {
  const data = rows(b, 6)
  const w = Math.min(room(b), 860)
  const tall = 84
  panel(b, w, data.length * tall + 190, (top) => {
    data.forEach((d, i) => {
      // Se construye desde la base.
      const k = back((b.t - 0.4 - (data.length - 1 - i) * 0.22) / 0.6)
      if (k <= 0) return
      const y = top + 10 + i * tall
      const at = (row: number) => 90 + ((w - 420) * row) / data.length
      const x = -140
      b.g.beginPath()
      b.g.moveTo(x - (at(i) / 2) * k, y)
      b.g.lineTo(x + (at(i) / 2) * k, y)
      b.g.lineTo(x + (at(i + 1) / 2) * k, y + tall - 8)
      b.g.lineTo(x - (at(i + 1) / 2) * k, y + tall - 8)
      b.g.closePath()
      b.g.fillStyle = COLORS(b)[i % 6]
      b.g.fill()
      line(b, [[x + at(i + 1) / 2 + 12, y + tall / 2], [w / 2 - 280, y + tall / 2]], rgba(b.ink, 0.2 * Math.min(1, k)), 3)
      text(b, d.name, w / 2 - 264, y + tall / 2 - 4, 28, b.ink, 700, 'left')
    })
  })
}

DRAW['data-waterfall'] = (b) => {
  const data = rows(b, 7)
  const w = Math.min(room(b), 940)
  let sum = 0
  const steps = data.map((d) => ({ ...d, from: sum, to: (sum += d.value) }))
  const most = Math.max(1, ...steps.map((s) => Math.max(s.from, s.to)))
  const all = [...steps, { name: 'Total', value: sum, rest: [], from: 0, to: sum }]
  panel(b, w, 640, (top) => {
    const base = top + 420
    const cell = (w - 80) / all.length
    const at = (v: number) => base - (v / most) * 380
    all.forEach((s, i) => {
      const k = smooth((b.t - 0.4 - i * 0.3) / 0.45)
      if (k <= 0) return
      const x = -w / 2 + 40 + i * cell + cell / 2
      const end = s.from + (s.to - s.from) * k
      const color = i === all.length - 1 ? b.accent : s.value >= 0 ? '#30d158' : '#ff453a'
      rect(b, x - cell * 0.32, Math.min(at(s.from), at(end)), cell * 0.64, Math.max(4, Math.abs(at(s.from) - at(end))), 8, color)
      if (i < all.length - 1 && k >= 1) line(b, [[x + cell * 0.32, at(s.to)], [x + cell * 0.68, at(s.to)]], rgba(b.ink, 0.35), 3)
      text(b, `${s.value > 0 && i && i < all.length - 1 ? '+' : ''}${number(s.value * k)}`, x, Math.min(at(s.from), at(end)) - 22, 24, b.ink, 800)
      text(b, s.name, x, base + 36, 22, rgba(b.ink, 0.6), 700)
    })
  })
}

DRAW['data-heatmap'] = (b) => {
  const data = rows(b, 6).map((d) => ({ name: d.name, values: (d.rest[0] ?? '').split(',').map(Number) }))
  const cols = Math.max(1, ...data.map((d) => d.values.length))
  const most = Math.max(1, ...data.flatMap((d) => d.values))
  const w = Math.min(room(b), 900)
  const cell = Math.min(86, (w - 250) / cols)
  panel(b, w, data.length * cell + 190, (top) => {
    data.forEach((d, row) => {
      text(b, d.name, -w / 2 + 48, top + row * cell + cell / 2, 26, b.ink, 700, 'left')
      d.values.forEach((v, col) => {
        const k = back((b.t - 0.4 - (row + col) * 0.07) / 0.5)
        if (k <= 0) return
        const x = -w / 2 + 200 + col * cell + cell / 2
        const y = top + row * cell + cell / 2
        const size = Math.max(0, (cell - 8) * k)
        rect(b, x - size / 2, y - size / 2, size, size, 12, rgba(b.accent, 0.12 + 0.88 * (v / most)))
      })
    })
  })
}

DRAW['data-bubbles'] = (b) => {
  const data = rows(b, 6).sort((a, c) => c.value - a.value)
  const most = Math.max(1, ...data.map((d) => d.value))
  const w = Math.min(room(b), 900)
  panel(b, w, 700, (top) => {
    const middle = top + 270
    const spots: { x: number; y: number; r: number }[] = []
    data.forEach((d, i) => {
      const r = 42 + 82 * Math.sqrt(d.value / most)
      // Cada burbuja busca, en espiral, el primer sitio donde no pisa a las demás.
      let x = 0
      let y = middle
      for (let n = 0; n < 900; n++) {
        const a = n * 0.5
        x = Math.cos(a) * n * 0.75
        y = middle + Math.sin(a) * n * 0.6
        if (spots.every((s) => Math.hypot(s.x - x, s.y - y) >= s.r + r + 6)) break
      }
      spots.push({ x, y, r })
      const k = back((b.t - 0.4 - i * 0.18) / 0.7)
      if (k <= 0) return
      const float = Math.sin(b.t * 1.4 + i * 2) * 5
      dot(b, x, y + float, r * k, COLORS(b)[i % 6])
      if (k > 0.8) {
        text(b, d.name, x, y + float - 12, Math.min(30, r * 0.32), '#101113', 800)
        text(b, number(d.value), x, y + float + 24, Math.min(26, r * 0.28), 'rgba(16,17,19,0.7)', 700)
      }
    })
  })
}

DRAW['data-sunburst'] = (b) => {
  const data = rows(b, 6)
  const most = Math.max(1, ...data.map((d) => d.value))
  const w = Math.min(room(b), 760)
  panel(b, w, 760, (top) => {
    const y = top + 300
    for (let ring = 1; ring <= 3; ring++) {
      b.g.beginPath()
      b.g.arc(0, y, 60 + ring * 80, 0, TAU)
      b.g.strokeStyle = rgba(b.ink, 0.1)
      b.g.lineWidth = 3
      b.g.stroke()
    }
    // Gráfica polar: cada porción llega tan lejos como su valor.
    data.forEach((d, i) => {
      const k = back((b.t - 0.4 - i * 0.16) / 0.7)
      const from = (i / data.length) * TAU - Math.PI / 2
      const to = from + TAU / data.length - 0.04
      const far = 60 + (d.value / most) * 240 * Math.max(0, k)
      slice(b, 0, y, far, 60, from, to, COLORS(b)[i % 6])
      const mid = (from + to) / 2
      text(b, d.name, Math.cos(mid) * 322, y + Math.sin(mid) * 322, 24, b.ink, 700)
    })
  })
}

DRAW['data-roadmap'] = (b) => {
  const data = rows(b, 5)
  const w = Math.min(room(b), 960)
  const each = 116
  panel(b, w, data.length * each + 180, (top) => {
    const x = -w / 2 + 90
    const drawn = smooth((b.t - 0.3) / (data.length * 0.45))
    line(b, [[x, top + 30], [x, top + 30 + (data.length - 1) * each]], rgba(b.ink, 0.12), 8)
    line(b, [[x, top + 30], [x, top + 30 + (data.length - 1) * each * drawn]], b.accent, 8)
    data.forEach((d, i) => {
      const k = back((b.t - 0.4 - i * 0.45) / 0.5)
      if (k <= 0) return
      const y = top + 30 + i * each
      dot(b, x, y, 24 * k, b.accent)
      dot(b, x, y, 10 * k, b.panel)
      b.g.globalAlpha = Math.min(1, k)
      text(b, d.name, x + 60 + (1 - Math.min(1, k)) * 40, y - 16, 32, b.ink, 800, 'left')
      wrap(b, d.rest[0] ?? '', 24, w - 240).slice(0, 1).forEach((l) => text(b, l, x + 60, y + 22, 24, rgba(b.ink, 0.6), 600, 'left'))
      b.g.globalAlpha = 1
    })
  })
}

DRAW['data-versus'] = (b) => {
  const data = rows(b, 6).map((d) => ({ name: d.name, a: Number(d.rest[0]) || 0, z: Number(d.rest[1]) || 0 }))
  const [left = 'Antes', right = 'Ahora'] = b.title.text.includes('|') ? b.title.text.split('|') : ['Antes', 'Ahora']
  const most = Math.max(1, ...data.flatMap((d) => [d.a, d.z]))
  const w = Math.min(room(b), 960)
  const each = 100
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    const h = data.length * each + 170
    card(b, w, h, rounded(b, 48))
    text(b, left, -w / 4, -h / 2 + 66, 42, rgba(b.ink, 0.55), 800)
    text(b, right, w / 4, -h / 2 + 66, 42, b.accent, 800)
    const half = w / 2 - 150
    data.forEach((d, i) => {
      const y = -h / 2 + 140 + i * each
      const k = smooth((b.t - 0.4 - i * 0.18) / 0.8)
      text(b, d.name, 0, y, 24, b.ink, 700)
      const one = (d.a / most) * half * k
      const two = (d.z / most) * half * k
      rect(b, -90 - one, y + 20, Math.max(2, one), 34, 10, rgba(b.ink, 0.22))
      rect(b, 90, y + 20, Math.max(2, two), 34, 10, b.accent)
      text(b, number(d.a * k), -40, y + 38, 24, b.ink, 800)
      text(b, number(d.z * k), 40, y + 38, 24, b.ink, 800)
    })
  }
  b.g.restore()
}

DRAW['data-liquid'] = (b) => {
  const goal = Math.max(0, Math.min(100, b.value))
  const w = Math.min(room(b), 640)
  panel(b, w, 700, (top) => {
    const y = top + 240
    const r = 210
    const now = goal * smooth((b.t - 0.4) / 2)
    b.g.save()
    b.g.beginPath()
    b.g.arc(0, y, r, 0, TAU)
    b.g.fillStyle = rgba(b.ink, 0.08)
    b.g.fill()
    b.g.clip()
    // El líquido sube con dos olas desfasadas.
    for (const [shift, alpha, speed] of [[2.1, 0.45, 2.2], [0, 1, 3]]) {
      b.g.beginPath()
      b.g.moveTo(-r, y + r + 10)
      for (let i = 0; i <= 40; i++) {
        const x = -r + (i / 40) * r * 2
        b.g.lineTo(x, y + r - (now / 100) * r * 2 + Math.sin(i * 0.3 + b.t * speed + shift) * 14)
      }
      b.g.lineTo(r, y + r + 10)
      b.g.fillStyle = rgba(b.accent, alpha)
      b.g.fill()
    }
    b.g.restore()
    text(b, `${Math.round(now)} %`, 0, y, 96, b.ink, 800)
    text(b, b.second, 0, y + r + 56, 30, rgba(b.ink, 0.65), 600)
  })
}
