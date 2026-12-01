/**
 * Un trazado convertido en puntos, para poder medirlo y quedarse con un trozo («recortar trazos»
 * de After Effects). `Recorder` se hace pasar por un `Path2D`: se le dan las mismas órdenes.
 */

export type Point = [number, number]

export interface Line {
  points: Point[]
  closed: boolean
}

/** Tramos rectos en que se parte cada curva. */
const STEPS = 24

export class Recorder {
  lines: Line[] = []

  private get line(): Line | undefined {
    return this.lines.at(-1)
  }

  private get last(): Point | undefined {
    return this.line?.points.at(-1)
  }

  moveTo(x: number, y: number): void {
    this.lines.push({ points: [[x, y]], closed: false })
  }

  lineTo(x: number, y: number): void {
    if (!this.line || this.line.closed) this.moveTo(...(this.line?.points[0] ?? [x, y]))
    const [px, py] = this.last!
    if (Math.abs(px - x) > 1e-6 || Math.abs(py - y) > 1e-6) this.line!.points.push([x, y])
  }

  closePath(): void {
    if (this.line) this.line.closed = true
  }

  private curve(at: (t: number) => Point): void {
    for (let i = 1; i <= STEPS; i++) this.lineTo(...at(i / STEPS))
  }

  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    const [ax, ay] = this.last ?? [cx, cy]
    this.curve((t) => {
      const u = 1 - t
      return [u * u * ax + 2 * u * t * cx + t * t * x, u * u * ay + 2 * u * t * cy + t * t * y]
    })
  }

  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void {
    const [ax, ay] = this.last ?? [c1x, c1y]
    this.curve((t) => {
      const u = 1 - t
      const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
      return [a * ax + b * c1x + c * c2x + d * x, a * ay + b * c1y + c * c2y + d * y]
    })
  }

  ellipse(x: number, y: number, rx: number, ry: number, rotation: number, start: number, end: number, anticlockwise = false): void {
    const full = Math.PI * 2
    let sweep = end - start
    if (!anticlockwise) sweep = sweep >= full ? full : ((sweep % full) + full) % full
    else sweep = -sweep >= full ? -full : -(((-sweep % full) + full) % full)
    const at = (angle: number): Point => {
      const [px, py] = [Math.cos(angle) * rx, Math.sin(angle) * ry]
      return [x + px * Math.cos(rotation) - py * Math.sin(rotation), y + px * Math.sin(rotation) + py * Math.cos(rotation)]
    }
    if (!this.line || this.line.closed) this.moveTo(...at(start))
    else this.lineTo(...at(start))
    const steps = Math.max(2, Math.ceil((Math.abs(sweep) / full) * 96))
    for (let i = 1; i <= steps; i++) this.lineTo(...at(start + (sweep * i) / steps))
  }

  arc(x: number, y: number, r: number, start: number, end: number, anticlockwise = false): void {
    this.ellipse(x, y, r, r, 0, start, end, anticlockwise)
  }

  arcTo(x1: number, y1: number, x2: number, y2: number, r: number): void {
    const [x0, y0] = this.last ?? [x1, y1]
    const a = Math.atan2(y0 - y1, x0 - x1)
    const b = Math.atan2(y2 - y1, x2 - x1)
    let between = b - a
    while (between > Math.PI) between -= Math.PI * 2
    while (between < -Math.PI) between += Math.PI * 2
    if (!r || Math.abs(between) < 1e-4 || Math.abs(Math.abs(between) - Math.PI) < 1e-4) return this.lineTo(x1, y1)
    const reach = r / Math.tan(Math.abs(between) / 2)
    const start: Point = [x1 + Math.cos(a) * reach, y1 + Math.sin(a) * reach]
    const end: Point = [x1 + Math.cos(b) * reach, y1 + Math.sin(b) * reach]
    const middle = a + between / 2
    const away = r / Math.sin(Math.abs(between) / 2)
    const [cx, cy] = [x1 + Math.cos(middle) * away, y1 + Math.sin(middle) * away]
    this.lineTo(...start)
    const from = Math.atan2(start[1] - cy, start[0] - cx)
    let turn = Math.atan2(end[1] - cy, end[0] - cx) - from
    while (turn > Math.PI) turn -= Math.PI * 2
    while (turn < -Math.PI) turn += Math.PI * 2
    for (let i = 1; i <= STEPS; i++) this.lineTo(cx + Math.cos(from + (turn * i) / STEPS) * r, cy + Math.sin(from + (turn * i) / STEPS) * r)
  }

  rect(x: number, y: number, w: number, h: number): void {
    this.moveTo(x, y)
    this.lineTo(x + w, y)
    this.lineTo(x + w, y + h)
    this.lineTo(x, y + h)
    this.closePath()
  }

  roundRect(x: number, y: number, w: number, h: number, radii: number | number[] = 0): void {
    const list = Array.isArray(radii) ? radii : [radii]
    // Como en el lienzo: arriba izquierda, arriba derecha, abajo derecha y abajo izquierda.
    const [tl, tr = tl, br = tl, bl = tr] = list
    const most = Math.min(Math.abs(w), Math.abs(h)) / 2
    const [a, b, c, d] = [tl, tr, br, bl].map((r) => Math.max(0, Math.min(most, r)))
    this.moveTo(x + a, y)
    this.lineTo(x + w - b, y)
    if (b) this.arc(x + w - b, y + b, b, -Math.PI / 2, 0)
    this.lineTo(x + w, y + h - c)
    if (c) this.arc(x + w - c, y + h - c, c, 0, Math.PI / 2)
    this.lineTo(x + d, y + h)
    if (d) this.arc(x + d, y + h - d, d, Math.PI / 2, Math.PI)
    this.lineTo(x, y + a)
    if (a) this.arc(x + a, y + a, a, Math.PI, Math.PI * 1.5)
    this.closePath()
  }
}

/** El recorrido de cada línea, contando el cierre. */
const walk = (line: Line): Point[] => (line.closed && line.points.length > 1 ? [...line.points, line.points[0]] : line.points)

const lengthOf = (points: Point[]) => points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0)

/** Lo que queda de un recorrido entre dos distancias desde su principio. */
function cut(points: Point[], from: number, to: number): Point[] {
  const out: Point[] = []
  let gone = 0
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [start, end] = [Math.max(from, gone), Math.min(to, gone + long)]
    if (end > start && long > 0) {
      const at = (d: number): Point => [a[0] + ((b[0] - a[0]) * (d - gone)) / long, a[1] + ((b[1] - a[1]) * (d - gone)) / long]
      if (!out.length) out.push(at(start))
      out.push(at(end))
    }
    gone += long
  }
  return out
}

/**
 * El trozo de `start` a `end` (de 0 a 1 del largo total), corrido `offset` vueltas. Cada línea
 * cuenta con su largo, una detrás de otra; lo que se pasa del final sigue por el principio.
 */
export function trimmed(lines: Line[], start: number, end: number, offset = 0): Line[] {
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  const [low, high] = [Math.min(clamp(start), clamp(end)), Math.max(clamp(start), clamp(end))]
  if (high - low >= 0.9999) return lines
  if (high - low <= 0.0001) return []
  const paths = lines.map(walk)
  const lengths = paths.map(lengthOf)
  const total = lengths.reduce((a, b) => a + b, 0)
  if (!total) return []
  const shift = ((offset % 1) + 1) % 1
  const from = (low + shift) % 1
  const span = high - low
  const windows: [number, number][] = from + span <= 1 ? [[from * total, (from + span) * total]] : [[from * total, total], [0, (from + span - 1) * total]]
  const out: Line[] = []
  for (const [a, b] of windows) {
    let before = 0
    paths.forEach((points, i) => {
      const part = cut(points, a - before, b - before)
      if (part.length > 1) out.push({ points: part, closed: false })
      before += lengths[i]
    })
  }
  return out
}
