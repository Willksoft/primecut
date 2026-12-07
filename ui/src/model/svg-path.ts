/**
 * Los trazados SVG convertidos a los puntos y tiradores que entiende la aplicación.
 * Admite todos los comandos (`M L H V C S Q T A Z`, en mayúsculas o relativos), con arcos
 * convertidos a curvas; cada subtrazado se guarda aparte para no perder los huecos de una letra.
 */

export type SvgPoint = [number, number]
/** [entrada x, entrada y, salida x, salida y] desde su punto; null = esquina. */
export type SvgHandle = [number, number, number, number] | null

export interface SvgContour {
  points: SvgPoint[]
  handles: SvgHandle[]
  closed: boolean
}

/** Transformación 2D: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Matrix = [number, number, number, number, number, number]

export class SvgPathError extends Error {}

const round = (v: number) => Math.round(v * 1e4) / 1e4
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9

interface Point {
  x: number
  y: number
}

const point = (x: number, y: number): Point => ({ x, y })
const plus = (a: Point, b: Point): Point => point(a.x + b.x, a.y + b.y)
const minus = (a: Point, b: Point): Point => point(a.x - b.x, a.y - b.y)

const COMMANDS = 'MmLlHhVvCcSsQqTtAaZz'
const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 }

/** Los trozos de curva de un subtrazado, para medir su caja de verdad. */
export function segments(contour: SvgContour): { a: SvgPoint; c1?: SvgPoint; c2?: SvgPoint; b: SvgPoint }[] {
  const { points, handles, closed } = contour
  const n = points.length
  if (n < 2) return []
  const out: { a: SvgPoint; c1?: SvgPoint; c2?: SvgPoint; b: SvgPoint }[] = []
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const b = points[(i + 1) % n]
    const a = points[i]
    const one = handles[i]
    const two = handles[(i + 1) % n]
    if (!one && !two) out.push({ a, b })
    else
      out.push({
        a,
        b,
        c1: [a[0] + (one?.[2] ?? 0), a[1] + (one?.[3] ?? 0)],
        c2: [b[0] + (two?.[0] ?? 0), b[1] + (two?.[1] ?? 0)],
      })
  }
  return out
}

/** Las raíces de la derivada de una curva de Bézier dentro del tramo. */
function extrema(p0: number, c1: number, c2: number, p1: number): number[] {
  const d = -p0 + 3 * c1 - 3 * c2 + p1
  const e = 2 * (p0 - 2 * c1 + c2)
  const f = c1 - p0
  const roots: number[] = []
  if (Math.abs(d) < 1e-12) {
    if (Math.abs(e) > 1e-12) roots.push(-f / e)
  } else {
    const disc = e * e - 4 * d * f
    if (disc >= 0) {
      const root = Math.sqrt(disc)
      roots.push((-e + root) / (2 * d), (-e - root) / (2 * d))
    }
  }
  return roots.filter((t) => t > 1e-9 && t < 1 - 1e-9)
}

const bezier = (p0: number, c1: number, c2: number, p1: number, t: number) => {
  const u = 1 - t
  return u * u * u * p0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * p1
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

/** La caja que ocupan los trazados, curva a curva (los tiradores no la agrandan de más). */
export function pathBounds(contours: SvgContour[]): Bounds | null {
  let found = false
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  const see = (x: number, y: number) => {
    found = true
    box.minX = Math.min(box.minX, x)
    box.minY = Math.min(box.minY, y)
    box.maxX = Math.max(box.maxX, x)
    box.maxY = Math.max(box.maxY, y)
  }
  for (const contour of contours) {
    for (const s of segments(contour)) {
      see(s.a[0], s.a[1])
      see(s.b[0], s.b[1])
      if (!s.c1 || !s.c2) continue
      for (const t of extrema(s.a[0], s.c1[0], s.c2[0], s.b[0])) see(bezier(s.a[0], s.c1[0], s.c2[0], s.b[0], t), bezier(s.a[1], s.c1[1], s.c2[1], s.b[1], t))
      for (const t of extrema(s.a[1], s.c1[1], s.c2[1], s.b[1])) see(bezier(s.a[0], s.c1[0], s.c2[0], s.b[0], t), bezier(s.a[1], s.c1[1], s.c2[1], s.b[1], t))
    }
  }
  return found ? box : null
}

/** El trazado con la transformación puesta (los tiradores se mueven como vectores). */
export function transformContours(contours: SvgContour[], m: Matrix): SvgContour[] {
  const [a, b, c, d, e, f] = m
  const p = (v: SvgPoint): SvgPoint => [round(a * v[0] + c * v[1] + e), round(b * v[0] + d * v[1] + f)]
  const v = (h: SvgHandle): SvgHandle => (h ? [round(a * h[0] + c * h[1]), round(b * h[0] + d * h[1]), round(a * h[2] + c * h[3]), round(b * h[2] + d * h[3])] : null)
  return contours.map((contour) => ({ points: contour.points.map(p), handles: contour.handles.map(v), closed: contour.closed }))
}

/** El trazado llevado a su propia caja, de -0,5 a 0,5, y esas medidas en las mismas unidades. */
export function normalizeContours(contours: SvgContour[], box: Bounds): { contours: SvgContour[]; width: number; height: number; center: SvgPoint } {
  const width = Math.max(1e-6, box.maxX - box.minX)
  const height = Math.max(1e-6, box.maxY - box.minY)
  const cx = (box.minX + box.maxX) / 2
  const cy = (box.minY + box.maxY) / 2
  const p = (v: SvgPoint): SvgPoint => [round((v[0] - cx) / width), round((v[1] - cy) / height)]
  const h = (v: SvgHandle): SvgHandle => (v ? [round(v[0] / width), round(v[1] / height), round(v[2] / width), round(v[3] / height)] : null)
  return {
    contours: contours.map((contour) => ({ points: contour.points.map(p), handles: contour.handles.map(h), closed: contour.closed })),
    width,
    height,
    center: [cx, cy],
  }
}

/** Un arco de elipse, convertido en curvas de Bézier (como hace el navegador al dibujarlo). */
function arcCubics(from: Point, rxRaw: number, ryRaw: number, angle: number, large: boolean, sweep: boolean, to: Point): [Point, Point, Point][] {
  const rx = Math.abs(rxRaw)
  const ry = Math.abs(ryRaw)
  if (!rx || !ry || (same(from.x, to.x) && same(from.y, to.y))) return []
  const phi = (angle * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const dx = (from.x - to.x) / 2
  const dy = (from.y - to.y) / 2
  const x1 = cos * dx + sin * dy
  const y1 = -sin * dx + cos * dy
  // Si los radios no llegan, se agrandan hasta que toquen los dos puntos.
  const scale = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
  const [crx, cry] = scale > 1 ? [rx * Math.sqrt(scale), ry * Math.sqrt(scale)] : [rx, ry]
  const numerator = crx * crx * cry * cry - crx * crx * y1 * y1 - cry * cry * x1 * x1
  const denominator = crx * crx * y1 * y1 + cry * cry * x1 * x1
  const factor = (large !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, numerator / denominator))
  const cxp = (factor * crx * y1) / cry
  const cyp = (-factor * cry * x1) / crx
  const cx = cos * cxp - sin * cyp + (from.x + to.x) / 2
  const cy = sin * cxp + cos * cyp + (from.y + to.y) / 2
  const angleOf = (ux: number, uy: number) => Math.atan2(uy, ux)
  const start = angleOf((x1 - cxp) / crx, (y1 - cyp) / cry)
  let span = angleOf((-x1 - cxp) / crx, (-y1 - cyp) / cry) - start
  if (!sweep && span > 0) span -= Math.PI * 2
  if (sweep && span < 0) span += Math.PI * 2
  const count = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2) - 1e-9))
  const step = span / count
  const at = (t: number): Point => point(cx + crx * Math.cos(t) * cos - cry * Math.sin(t) * sin, cy + crx * Math.cos(t) * sin + cry * Math.sin(t) * cos)
  const derivative = (t: number): Point => point(-crx * Math.sin(t) * cos - cry * Math.cos(t) * sin, -crx * Math.sin(t) * sin + cry * Math.cos(t) * cos)
  const out: [Point, Point, Point][] = []
  let begin = start
  let p0 = from
  for (let i = 0; i < count; i++) {
    const end = begin + step
    const p1 = i === count - 1 ? to : at(end)
    const alpha = (4 / 3) * Math.tan((end - begin) / 4)
    const d0 = derivative(begin)
    const d1 = derivative(end)
    out.push([plus(p0, point(d0.x * alpha, d0.y * alpha)), minus(p1, point(d1.x * alpha, d1.y * alpha)), p1])
    p0 = p1
    begin = end
  }
  return out
}

/** Convierte un atributo `d` en subtrazados con puntos y tiradores. */
export function parsePathData(d: string): SvgContour[] {
  if (typeof d !== 'string') throw new SvgPathError('El trazado no es texto.')
  const text = d
  const contours: SvgContour[] = []
  let anchors: SvgPoint[] = []
  let handles: SvgHandle[] = []
  let start = point(0, 0)
  let current = point(0, 0)
  let lastCubic: Point | null = null
  let lastQuad: Point | null = null
  let at = 0

  const skip = () => {
    while (at < text.length && /[\s,]/.test(text[at])) at++
  }
  const command = (): string => {
    skip()
    if (at >= text.length) return ''
    const letter = text[at]
    if (!COMMANDS.includes(letter)) throw new SvgPathError(`El trazado usa un comando que no existe: «${letter}».`)
    at++
    return letter
  }
  const number = (): number => {
    skip()
    const match = /^[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/.exec(text.slice(at))
    if (!match) throw new SvgPathError(`Al trazado le falta un número o está mal escrito: «${text.slice(at, at + 12)}».`)
    at += match[0].length
    const value = Number(match[0])
    if (!Number.isFinite(value)) throw new SvgPathError(`El trazado tiene un número mal escrito: «${match[0]}».`)
    return value
  }
  /** Los arcos pueden escribir sus dos banderas pegadas («00», «11»). */
  const flag = (): number => {
    skip()
    const char = text[at]
    if (char === '0' || char === '1') {
      at++
      return char === '1' ? 1 : 0
    }
    throw new SvgPathError('Un arco del trazado no dice bien sus banderas (0 o 1).')
  }
  const more = (): boolean => {
    skip()
    return at < text.length && !/[A-Za-z]/.test(text[at])
  }

  const begin = (p: Point) => {
    anchors = [[round(p.x), round(p.y)]]
    handles = [null]
    start = p
    current = p
  }
  const ensure = () => {
    if (!anchors.length) begin(current)
  }
  const merge = (position: number, inside: [number, number] | null, outside: [number, number] | null) => {
    const old = handles[position]
    const base: [number, number, number, number] = old ? [old[0], old[1], old[2], old[3]] : [0, 0, 0, 0]
    if (inside) [base[0], base[1]] = inside
    if (outside) [base[2], base[3]] = outside
    handles[position] = base.some((v) => Math.abs(v) > 1e-9) ? [round(base[0]), round(base[1]), round(base[2]), round(base[3])] : null
  }
  const line = (p: Point) => {
    ensure()
    anchors.push([round(p.x), round(p.y)])
    handles.push(null)
    current = p
  }
  const cubic = (c1: Point, c2: Point, p: Point) => {
    ensure()
    merge(anchors.length - 1, null, [c1.x - current.x, c1.y - current.y])
    anchors.push([round(p.x), round(p.y)])
    handles.push([round(c2.x - p.x), round(c2.y - p.y), 0, 0])
    current = p
  }
  const finish = (closed: boolean) => {
    if (anchors.length >= 2) contours.push({ points: anchors, handles, closed })
    anchors = []
    handles = []
  }

  while (at < text.length) {
    const letter = command()
    if (!letter) break
    const firstUpper = letter.toUpperCase()
    if (firstUpper === 'Z') {
      finish(true)
      current = start
      lastCubic = null
      lastQuad = null
      continue
    }
    let first = true
    let mode = letter
    do {
      const upper = mode.toUpperCase()
      const values: number[] = []
      if (upper === 'A') {
        values.push(number(), number(), number(), flag(), flag(), number(), number())
      } else {
        const count = ARGS[upper]
        if (count === undefined) throw new SvgPathError(`El comando «${mode}» no se entiende.`)
        for (let i = 0; i < count; i++) values.push(number())
      }
      const local = mode === mode.toLowerCase()
      const p = (x: number, y: number) => point(local ? current.x + x : x, local ? current.y + y : y)
      if (upper === 'M' && first) {
        begin(p(values[0], values[1]))
        lastCubic = null
        lastQuad = null
      } else if (upper === 'M' || upper === 'L') {
        line(p(values[0], values[1]))
        lastCubic = null
        lastQuad = null
      } else if (upper === 'H') {
        line(point(local ? current.x + values[0] : values[0], current.y))
        lastCubic = null
        lastQuad = null
      } else if (upper === 'V') {
        line(point(current.x, local ? current.y + values[0] : values[0]))
        lastCubic = null
        lastQuad = null
      } else if (upper === 'C') {
        const c1 = p(values[0], values[1])
        const c2 = p(values[2], values[3])
        const end = p(values[4], values[5])
        cubic(c1, c2, end)
        lastCubic = c2
        lastQuad = null
      } else if (upper === 'S') {
        const c1 = lastCubic ? point(2 * current.x - lastCubic.x, 2 * current.y - lastCubic.y) : current
        const c2 = p(values[0], values[1])
        const end = p(values[2], values[3])
        cubic(c1, c2, end)
        lastCubic = c2
        lastQuad = null
      } else if (upper === 'Q') {
        const q = p(values[0], values[1])
        const end = p(values[2], values[3])
        cubic(point(current.x + (2 / 3) * (q.x - current.x), current.y + (2 / 3) * (q.y - current.y)), point(end.x + (2 / 3) * (q.x - end.x), end.y + (2 / 3) * (q.y - end.y)), end)
        lastQuad = q
        lastCubic = null
      } else if (upper === 'T') {
        const q: Point = lastQuad ? point(2 * current.x - lastQuad.x, 2 * current.y - lastQuad.y) : current
        const end = p(values[0], values[1])
        cubic(point(current.x + (2 / 3) * (q.x - current.x), current.y + (2 / 3) * (q.y - current.y)), point(end.x + (2 / 3) * (q.x - end.x), end.y + (2 / 3) * (q.y - end.y)), end)
        lastQuad = q
        lastCubic = null
      } else if (upper === 'A') {
        const [rx, ry, rotation, large, sweep, x, y] = values
        const end = p(x, y)
        const parts = arcCubics(current, rx, ry, rotation, large !== 0, sweep !== 0, end)
        if (!parts.length) line(end)
        else for (const [c1, c2, b] of parts) cubic(c1, c2, b)
        lastCubic = null
        lastQuad = null
      }
      first = false
      if (upper === 'M') mode = local ? 'l' : 'L'
    } while (more())
  }
  finish(false)
  return contours
}
