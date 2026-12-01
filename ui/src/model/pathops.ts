/**
 * Deformadores de forma, como los de After Effects: abultar, retorcer, hacer dientes, temblar y
 * redondear las esquinas. Trabajan sobre el trazado ya convertido en puntos (ver pathflat.ts).
 */
import type { Line, Point } from './pathflat.ts'

export interface Deform {
  /** Hacia fuera (positivo) o hacia dentro, de -1 a 1. */
  bloat?: number
  /** Grados que gira el centro respecto al borde. */
  twist?: number
  /** Alto de los dientes y cuántos lleva cada línea. */
  zigzag?: number
  zigzagRidges?: number
  /** Cuánto tiembla, con qué detalle y a qué velocidad. */
  wiggle?: number
  wiggleDetail?: number
  wiggleSpeed?: number
  /** Radio de las esquinas. */
  roundAll?: number
}

export const deforms = (shape: Deform) => Boolean(shape.bloat || shape.twist || shape.zigzag || shape.wiggle || shape.roundAll)

const walk = (line: Line): Point[] => (line.closed && line.points.length > 1 ? [...line.points, line.points[0]] : line.points)
const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1])
const between = (a: Point, b: Point, p: number): Point => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p]

/** El recorrido repartido en `count` tramos del mismo largo, con la distancia y la normal de cada punto. */
function resample(line: Line, count: number): { at: Point; normal: Point }[] {
  const points = walk(line)
  const lengths = points.slice(1).map((p, i) => distance(points[i], p))
  const total = lengths.reduce((a, b) => a + b, 0)
  if (!total) return points.map((at) => ({ at, normal: [0, 0] }))
  const out: { at: Point; normal: Point }[] = []
  let segment = 0
  let before = 0
  const last = line.closed ? count - 1 : count
  for (let i = 0; i <= last; i++) {
    const wanted = (total * i) / count
    while (segment < lengths.length - 1 && before + lengths[segment] < wanted) before += lengths[segment++]
    const [a, b] = [points[segment], points[segment + 1]]
    const long = lengths[segment] || 1
    out.push({ at: between(a, b, Math.max(0, Math.min(1, (wanted - before) / long))), normal: [(b[1] - a[1]) / long, (a[0] - b[0]) / long] })
  }
  return out
}

/** Para que un lado recto pueda curvarse: ningún tramo más largo que `most`. */
function subdivide(line: Line, most: number): Line {
  const points = walk(line)
  const out: Point[] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const pieces = Math.max(1, Math.min(200, Math.ceil(distance(points[i - 1], points[i]) / most)))
    for (let k = 1; k <= pieces; k++) out.push(between(points[i - 1], points[i], k / pieces))
  }
  if (line.closed) out.pop()
  return { points: out, closed: line.closed }
}

function centreOf(lines: Line[]): { centre: Point; near: number; far: number } {
  const all = lines.flatMap((l) => l.points)
  const xs = all.map((p) => p[0])
  const ys = all.map((p) => p[1])
  const centre: Point = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
  const reach = all.map((p) => distance(centre, p))
  return { centre, near: Math.min(...reach), far: Math.max(...reach, 1e-6) }
}

/** Número estable entre -1 y 1 para cada entero. */
const chance = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return (v - Math.floor(v)) * 2 - 1
}

/** Ruido suave: entre dos enteros se pasa poco a poco de uno a otro. */
const noise = (at: number, seed: number) => {
  const i = Math.floor(at)
  const p = at - i
  const soft = p * p * (3 - 2 * p)
  return chance(i + seed * 57) * (1 - soft) + chance(i + 1 + seed * 57) * soft
}

function rounded(line: Line, radius: number): Line {
  const points = line.points
  const n = points.length
  if (n < 3) return line
  const out: Point[] = []
  points.forEach((corner, i) => {
    if (!line.closed && (i === 0 || i === n - 1)) return void out.push(corner)
    const [a, b] = [points[(i - 1 + n) % n], points[(i + 1) % n]]
    const [ra, rb] = [distance(corner, a), distance(corner, b)]
    const [from, to] = [between(corner, a, Math.min(0.5, radius / (ra || 1))), between(corner, b, Math.min(0.5, radius / (rb || 1)))]
    for (let k = 0; k <= 8; k++) {
      const t = k / 8
      out.push(between(between(from, corner, t), between(corner, to, t), t))
    }
  })
  return { points: out, closed: line.closed }
}

/**
 * El trazado deformado. Las medidas van en las mismas unidades que los puntos (`unit` es el alto
 * del cuadro) y `time` mueve el temblor.
 */
export function deform(lines: Line[], shape: Deform, unit: number, time: number): Line[] {
  // Un círculo acaba donde empieza sin decir que está cerrado: si no se cierra aquí, al deformarlo se abre.
  let out = lines
    .filter((l) => l.points.length > 1)
    .map((l): Line => (!l.closed && l.points.length > 2 && distance(l.points[0], l.points.at(-1)!) < 0.5 ? { points: l.points.slice(0, -1), closed: true } : l))
  if (!out.length) return out
  if (shape.roundAll) out = out.map((l) => rounded(l, shape.roundAll! * unit))
  if (shape.bloat || shape.twist) {
    // Primero con puntos de sobra: en un rectángulo, medido solo por sus esquinas, no habría «en medio».
    const step = Math.max(1, centreOf(out).far / 40)
    out = out.map((line) => subdivide(line, step))
    const { centre, near, far } = centreOf(out)
    out = out.map((line) => {
      return {
        closed: line.closed,
        points: line.points.map(([x, y]): Point => {
          let [dx, dy] = [x - centre[0], y - centre[1]]
          const r = Math.hypot(dx, dy)
          if (shape.bloat && far - near > 1e-3) {
            // Las puntas se recogen y lo de en medio sale, o al revés.
            const k = Math.max(-1, Math.min(1, shape.bloat))
            const factor = 1 - k * 0.6 + k * 1.2 * ((far - r) / (far - near))
            ;[dx, dy] = [dx * factor, dy * factor]
          }
          if (shape.twist) {
            const turn = ((shape.twist * Math.PI) / 180) * Math.max(0, 1 - r / far)
            ;[dx, dy] = [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)]
          }
          return [centre[0] + dx, centre[1] + dy]
        }),
      }
    })
  }
  if (shape.zigzag) {
    const ridges = Math.max(1, Math.min(200, Math.round(shape.zigzagRidges ?? 24)))
    out = out.map((line) => ({
      closed: line.closed,
      points: resample(line, ridges * 2).map(({ at, normal }, i): Point => {
        const side = i % 2 ? 1 : -1
        return [at[0] + normal[0] * side * shape.zigzag! * unit * 0.5, at[1] + normal[1] * side * shape.zigzag! * unit * 0.5]
      }),
    }))
  }
  if (shape.wiggle) {
    const detail = Math.max(3, Math.min(120, Math.round(shape.wiggleDetail ?? 18)))
    const clock = time * (shape.wiggleSpeed ?? 2)
    out = out.map((line, l) => ({
      closed: line.closed,
      points: resample(line, detail * 4).map(({ at, normal }, i, all): Point => {
        // Cerrada, el ruido empalma: el principio y el final tiemblan igual.
        const along = (i / all.length) * detail
        const weave = line.closed ? noise(along, l) * (1 - i / all.length) + noise(along - detail, l) * (i / all.length) : noise(along, l)
        const move = weave * Math.cos(clock * 2.1) + (line.closed ? noise((i / all.length) * detail * 0.7, l + 9) : noise(along * 0.7, l + 9)) * Math.sin(clock * 1.7)
        return [at[0] + normal[0] * move * shape.wiggle! * unit, at[1] + normal[1] * move * shape.wiggle! * unit]
      }),
    }))
  }
  return out
}
