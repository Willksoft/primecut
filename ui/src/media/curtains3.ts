/** Cortinas de la segunda tanda: tapan el cuadro entero a los 0,6 s y lo destapan antes de 1,2 s. */
import { DRAW, hash, rgba, TAU, type Brush } from './elements'
import { expoInOut, expoOut, mixed, overshoot, phase } from './stage'

const LONG = 1.2
const HALF = 0.6
const live = (b: Brush) => b.t >= 0 && b.t <= LONG
/** Sube a 1 mientras tapa y vuelve a 0 al destapar; `delay` retrasa a las piezas de atrás. */
const cover = (b: Brush, delay = 0) => (b.t < HALF ? expoInOut(phase(b.t, delay, HALF - delay)) : 1 - expoInOut(phase(b.t, HALF + delay, HALF - delay)))
const whole = (b: Brush) => {
  const { x, y, w, h } = b.frame
  return { x: x - 4, y: y - 4, w: w + 8, h: h + 8, cx: x + w / 2, cy: y + h / 2, far: Math.hypot(w, h) / 2 + 40 }
}
const poly = (b: Brush, points: [number, number][], fill: string) => {
  b.g.beginPath()
  points.forEach(([x, y], i) => (i ? b.g.lineTo(x, y) : b.g.moveTo(x, y)))
  b.g.closePath()
  b.g.fillStyle = fill
  b.g.fill()
}
/** El segundo color: el de la tarjeta. */
const two = (b: Brush, i: number) => (i % 2 ? b.panel : b.accent)

const curtain = (draw: (b: Brush) => void) => (b: Brush) => {
  if (live(b)) draw(b)
}

DRAW['ct-honeycomb'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const r = Math.max(w, h) / 12
  const tall = r * Math.sqrt(3)
  for (let col = 0; col * r * 1.5 < w + r * 2; col++)
    for (let row = 0; row * tall < h + tall * 2; row++) {
      const cx = x + col * r * 1.5
      const cy = y + row * tall + (col % 2 ? tall / 2 : 0)
      // Una ola en diagonal: cada celda empieza un poco después que la anterior.
      const k = cover(b, ((cx - x) / w + (cy - y) / h) * 0.12)
      if (k <= 0) continue
      const s = r * 1.04 * k
      poly(b, Array.from({ length: 6 }, (_, i): [number, number] => [cx + Math.cos((i / 6) * TAU) * s, cy + Math.sin((i / 6) * TAU) * s]), two(b, (col + row) % 3 === 0 ? 1 : 0))
    }
})

DRAW['ct-bubblegrid'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const cell = Math.max(w, h) / 9
  const cols = Math.ceil(w / cell)
  const rows = Math.ceil(h / cell)
  for (let col = 0; col <= cols; col++)
    for (let row = 0; row <= rows; row++) {
      const k = cover(b, hash(col * 31 + row) * 0.22)
      if (k <= 0) continue
      b.g.beginPath()
      b.g.arc(x + col * cell, y + row * cell, cell * 0.76 * k, 0, TAU)
      b.g.fillStyle = two(b, col + row)
      b.g.fill()
    }
})

DRAW['ct-fliptiles'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const cols = w > h ? 8 : 5
  const rows = w > h ? 5 : 8
  for (let col = 0; col < cols; col++)
    for (let row = 0; row < rows; row++) {
      const k = cover(b, ((col + row) / (cols + rows)) * 0.3)
      if (k <= 0) continue
      // Cada azulejo gira sobre su eje: de canto no se ve, de frente tapa.
      const wide = (w / cols + 4) * Math.sin((k * Math.PI) / 2)
      const cx = x + ((col + 0.5) * w) / cols
      b.g.fillStyle = k < 0.7 ? b.panel : two(b, (col + row) % 2)
      b.g.fillRect(cx - wide / 2, y + (row * h) / rows - 1, wide, h / rows + 4)
    }
})

DRAW['ct-brush'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const strokes = 5
  const thick = h / strokes
  for (let i = 0; i < strokes; i++) {
    const into = expoInOut(phase(b.t, i * 0.05, HALF - i * 0.05))
    const away = expoInOut(phase(b.t, HALF + i * 0.05, HALF - i * 0.05))
    const side = i % 2 ? -1 : 1
    const from = side > 0 ? x - w * 0.15 : x + w * 1.15
    const head = from + side * into * w * 1.3
    const tail = from + side * away * w * 1.3
    if (Math.abs(head - tail) < 2) continue
    const top = y + i * thick - thick * 0.18
    b.g.fillStyle = two(b, i)
    // El cuerpo y, en las puntas, las cerdas.
    for (let n = 0; n < 14; n++) {
      const line = top + (n * thick * 1.36) / 14
      const a = head + side * (hash(i * 20 + n) - 0.35) * w * 0.12
      const z = tail + side * (hash(i * 40 + n) - 0.65) * w * 0.12
      b.g.beginPath()
      b.g.roundRect(Math.min(a, z), line, Math.abs(a - z), thick * 0.14, thick * 0.07)
      b.g.fill()
    }
  }
})

DRAW['ct-zipper'] = curtain((b) => {
  const { x, y, w, h, cx } = whole(b)
  const k = cover(b)
  if (k <= 0) return
  // Las dos hojas entran y la cremallera las cierra de arriba abajo.
  const gap = (1 - k) * w * 0.6
  const slider = y + h * expoInOut(b.t < HALF ? phase(b.t, 0.1, 0.5) : 1 - phase(b.t, HALF, 0.5))
  for (const side of [-1, 1]) {
    const edge = cx + side * gap
    const open = side * w * 0.14 * (1 - k)
    poly(b, [[side < 0 ? x : x + w, y], [edge, y], [edge, slider], [edge + open, y + h], [side < 0 ? x : x + w, y + h]], side < 0 ? b.accent : b.accent)
  }
  const tooth = h / 36
  b.g.fillStyle = b.panel
  for (let i = 0; i * tooth < slider - y; i++) b.g.fillRect(cx - gap - (i % 2 ? 0 : tooth), y + i * tooth, tooth, tooth * 0.7)
  b.g.beginPath()
  b.g.roundRect(cx - tooth * 1.4, slider - tooth, tooth * 2.8, tooth * 3, tooth * 0.8)
  b.g.fill()
  b.g.beginPath()
  b.g.roundRect(cx - tooth * 0.5, slider + tooth * 1.4, tooth, tooth * 3.4, tooth * 0.5)
  b.g.fill()
})

DRAW['ct-fan'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const px = x + w / 2
  const py = y + h
  const far = Math.hypot(w / 2, h) + 60
  const blades = 9
  for (let i = 0; i < blades; i++) {
    const k = cover(b, i * 0.025)
    if (k <= 0) continue
    // Cada varilla sale de la izquierda y se coloca en su abanico.
    const from = -Math.PI + (i / blades) * Math.PI * k
    const to = from + (Math.PI / blades + 0.012) * Math.max(0.001, k)
    b.g.beginPath()
    b.g.moveTo(px, py)
    b.g.arc(px, py, far, from, to)
    b.g.closePath()
    b.g.fillStyle = two(b, i)
    b.g.fill()
  }
})

DRAW['ct-blockfall'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const cols = 6
  const rows = 9
  for (let col = 0; col < cols; col++)
    for (let row = 0; row < rows; row++) {
      // Caen los de abajo primero, como piezas que se amontonan.
      const delay = (rows - 1 - row) * 0.022 + hash(col * 7 + row) * 0.06
      const into = expoOut(phase(b.t, delay, 0.32))
      const away = expoInOut(phase(b.t, HALF + delay, 0.3))
      if (into <= 0) continue
      const top = y + (row * h) / rows - (1 - into) * (h + 80) + away * (h + 80)
      b.g.fillStyle = two(b, hash(col * 13 + row * 3) > 0.72 ? 1 : 0)
      b.g.fillRect(x + (col * w) / cols - 1, top - 1, w / cols + 4, h / rows + 4)
    }
})

DRAW['ct-comb'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const teeth = 10
  const k = cover(b)
  if (k <= 0) return
  for (let i = 0; i < teeth; i++) {
    const long = (w + 80) * k
    b.g.fillStyle = two(b, i)
    b.g.beginPath()
    b.g.roundRect(i % 2 ? x + w - long : x, y + (i * h) / teeth - 1, long, h / teeth + 4, k < 0.98 ? h / teeth / 2 : 0)
    b.g.fill()
  }
})

DRAW['ct-bolt'] = curtain((b) => {
  const { x, y, w, h, cx } = whole(b)
  const k = cover(b)
  if (k <= 0) return
  // Dos mitades con el filo en forma de rayo que encajan.
  const edge: [number, number][] = [[0.1, 0], [-0.12, 0.34], [0.05, 0.4], [-0.15, 0.72], [0.02, 0.74], [-0.1, 1]]
  const points = edge.map(([dx, dy]): [number, number] => [cx + dx * w, y + dy * h])
  const shift = (1 - k) * (w * 0.75)
  poly(b, [[x - shift, y], ...points.map(([px, py]): [number, number] => [px - shift + 1, py]), [x - shift, y + h]], b.accent)
  poly(b, [[x + w + shift, y], ...points.map(([px, py]): [number, number] => [px + shift - 1, py]), [x + w + shift, y + h]], b.panel)
  if (k > 0.9) {
    b.g.beginPath()
    points.forEach(([px, py], i) => (i ? b.g.lineTo(px, py) : b.g.moveTo(px, py)))
    b.g.strokeStyle = rgba('#ffffff', 1 - Math.abs(b.t - HALF) * 6)
    b.g.lineWidth = 14
    b.g.stroke()
  }
})

DRAW['ct-echo'] = curtain((b) => {
  const { cx, cy, far } = whole(b)
  // Anillos que se turnan de color: salen del centro y al final se vacían por dentro.
  const into = expoInOut(phase(b.t, 0, HALF))
  const away = expoInOut(phase(b.t, HALF, HALF))
  const rings = 7
  for (let i = rings; i >= 1; i--) {
    const r = Math.min(far, far * (i / rings) * into * 1.9)
    const hole = far * away * 1.05
    if (r <= hole) continue
    b.g.beginPath()
    b.g.arc(cx, cy, r, 0, TAU)
    if (hole > 0) b.g.arc(cx, cy, hole, 0, TAU, true)
    b.g.fillStyle = two(b, i)
    b.g.fill()
  }
})

DRAW['ct-page'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  // Una hoja cruza de derecha a izquierda, doblando su borde.
  const into = expoInOut(phase(b.t, 0, HALF))
  const away = expoInOut(phase(b.t, HALF, HALF))
  const front = x + w * 1.25 * (1 - into) - (into >= 1 ? w * 0.25 : 0)
  const back = x + w * 1.25 * (1 - away) + (away > 0 ? 0 : w)
  const lean = w * 0.16
  if (into <= 0) return
  const left = Math.min(front, x + w)
  const right = away > 0 ? back : x + w + lean * 2
  poly(b, [[left, y], [right + lean, y], [right - lean, y + h], [left - lean * 0.6, y + h]], b.accent)
  const fold = away > 0 ? right : left
  const shade = b.g.createLinearGradient(fold - lean, 0, fold + lean, 0)
  shade.addColorStop(0, 'rgba(0,0,0,0.35)')
  shade.addColorStop(0.5, b.panel)
  shade.addColorStop(1, 'rgba(255,255,255,0.7)')
  const tilt = away > 0 ? lean : -lean * 0.8
  b.g.beginPath()
  b.g.moveTo(fold + Math.max(0, tilt), y)
  b.g.quadraticCurveTo(fold + w * 0.14, y + h / 2, fold - Math.abs(tilt), y + h)
  b.g.lineTo(fold - Math.abs(tilt) - w * 0.04, y + h)
  b.g.closePath()
  b.g.fillStyle = shade
  b.g.fill()
})

DRAW['ct-ribbons'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const count = 8
  const wide = w / count
  for (let i = 0; i < count; i++) {
    const delay = Math.abs(i - (count - 1) / 2) * 0.03
    const into = expoInOut(phase(b.t, delay, HALF - delay))
    const away = expoInOut(phase(b.t, HALF + delay, HALF - delay))
    const bottom = y + (h + wide) * into
    const top = y - wide + (h + wide * 2) * away
    if (bottom <= top || into <= 0) continue
    b.g.fillStyle = two(b, i)
    b.g.beginPath()
    b.g.roundRect(x + i * wide - 2, into >= 1 && away <= 0 ? y - wide : top, wide + 4, into >= 1 && away <= 0 ? h + wide * 2 : bottom - top, into >= 1 && away <= 0 ? 0 : [0, 0, wide / 2, wide / 2])
    b.g.fill()
  }
})

DRAW['ct-trimosaic'] = curtain((b) => {
  const { x, y, w, h } = whole(b)
  const side = Math.max(w, h) / 8
  for (let col = 0; col * side < w; col++)
    for (let row = 0; row * side < h; row++)
      for (let half = 0; half < 2; half++) {
        const k = cover(b, (col / (w / side) + half * 0.4) * 0.16 + hash(col * 17 + row * 5 + half) * 0.08)
        if (k <= 0) continue
        const l = x + col * side
        const t = y + row * side
        const corners: [number, number][] = half ? [[l + side, t], [l + side, t + side], [l, t + side]] : [[l, t], [l + side, t], [l, t + side]]
        const mid: [number, number] = [(corners[0][0] + corners[1][0] + corners[2][0]) / 3, (corners[0][1] + corners[1][1] + corners[2][1]) / 3]
        const grow = k * 1.06
        const turn = (1 - k) * Math.PI
        poly(b, corners.map(([px, py]): [number, number] => {
          const dx = (px - mid[0]) * grow
          const dy = (py - mid[1]) * grow
          return [mid[0] + dx * Math.cos(turn) - dy * Math.sin(turn), mid[1] + dx * Math.sin(turn) + dy * Math.cos(turn)]
        }), two(b, half))
      }
})

DRAW['ct-pinwheel'] = curtain((b) => {
  const { cx, cy, far } = whole(b)
  const k = cover(b)
  if (k <= 0) return
  const blades = 6
  const spin = mixed(-1.6, 1.6, expoInOut(phase(b.t, 0, LONG)))
  for (let i = 0; i < blades; i++) {
    const from = (i / blades) * TAU + spin
    const to = from + (TAU / blades) * Math.min(1, k * 1.02) + 0.01
    b.g.beginPath()
    b.g.moveTo(cx, cy)
    b.g.arc(cx, cy, far, from, to)
    b.g.closePath()
    b.g.fillStyle = two(b, i)
    b.g.fill()
  }
  b.g.beginPath()
  b.g.arc(cx, cy, 46 * overshoot(k), 0, TAU)
  b.g.fillStyle = b.ink
  b.g.fill()
})
