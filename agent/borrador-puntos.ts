/**
 * La malla de un campo de puntos: en cada momento, cuánto separa un punto de sus vecinos, hacia
 * dónde se inclinan las filas y dónde está. Con eso la pieza los pone donde los pone el video.
 */
import { frameBytes, simplify, type Cuadros } from './rastreo.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)] ?? 0

export type Vec = [number, number]

export const dotsIn = (c: Cuadros, i: number): Vec[] => spotsIn(c, i).map((s) => s.at)

/** Los puntos claros y pequeños de un cuadro, en altos del cuadro desde su centro, y cuánta luz suma cada uno. */
function spotsIn(c: Cuadros, i: number): { at: Vec; force: number }[] {
  const data = frameBytes(c, i)
  const [w, h] = [c.width, c.height]
  const light = new Float32Array(w * h)
  for (let p = 0; p < w * h; p++) light[p] = 0.299 * data[p * 3] + 0.587 * data[p * 3 + 1] + 0.114 * data[p * 3 + 2]
  // Suma acumulada: la media de alrededor de cada píxel sale en cuatro lecturas.
  const sum = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sum[(y + 1) * (w + 1) + x + 1] = light[y * w + x] + sum[y * (w + 1) + x + 1] + sum[(y + 1) * (w + 1) + x] - sum[y * (w + 1) + x]
  const reach = Math.max(4, Math.round(h * 0.02))
  const around = (x: number, y: number) => {
    const [x0, x1, y0, y1] = [Math.max(0, x - reach), Math.min(w, x + reach + 1), Math.max(0, y - reach), Math.min(h, y + reach + 1)]
    return (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0))
  }
  const lit = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (light[y * w + x] > 60 && light[y * w + x] - around(x, y) > 28) lit[y * w + x] = 1
  const found: { at: Vec; force: number }[] = []
  const most = (h * 0.03) ** 2
  for (let start = 0; start < w * h; start++) {
    if (!lit[start]) continue
    lit[start] = 0
    const queue = [start]
    let [sx, sy, left, right, top, bottom, force] = [0, 0, w, 0, h, 0, 0]
    for (let k = 0; k < queue.length; k++) {
      const [x, y] = [queue[k] % w, Math.floor(queue[k] / w)]
      sx += x
      sy += y
      force += light[queue[k]] - around(x, y)
      ;[left, right, top, bottom] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(bottom, y)]
      for (const next of [x > 0 ? queue[k] - 1 : -1, x < w - 1 ? queue[k] + 1 : -1, queue[k] - w, queue[k] + w]) {
        if (next >= 0 && next < w * h && lit[next]) {
          lit[next] = 0
          queue.push(next)
        }
      }
    }
    const [wide, tall] = [right - left + 1, bottom - top + 1]
    if (queue.length < 3 || queue.length > most || wide > tall * 2.2 || tall > wide * 2.2) continue
    found.push({ at: [((sx / queue.length + 0.5) / w - 0.5) * c.aspect, (sy / queue.length + 0.5) / h - 0.5], force })
  }
  return found
}

/** Los dos pasos de una rejilla de puntos: hacia la derecha (u) y hacia abajo (v). */
export function lattice(dots: Vec[]): { u: Vec; v: Vec } | undefined {
  if (dots.length < 10) return undefined
  const across: Vec[] = []
  const down: Vec[] = []
  for (const [x, y] of dots) {
    let right: Vec | undefined
    let below: Vec | undefined
    for (const [ox, oy] of dots) {
      const [dx, dy] = [ox - x, oy - y]
      const far = Math.hypot(dx, dy)
      if (far < 0.02 || far > 0.34) continue
      // Un vecino de columna va casi en horizontal; uno de fila, casi en vertical.
      if (dx > 0 && Math.abs(dy) < dx * 0.7 && (!right || far < Math.hypot(...right))) right = [dx, dy]
      if (dy > 0 && Math.abs(dx) < dy * 0.7 && (!below || far < Math.hypot(...below))) below = [dx, dy]
    }
    if (right) across.push(right)
    if (below) down.push(below)
  }
  if (across.length < 6 || down.length < 6) return undefined
  const mid = (list: Vec[]): Vec => [median(list.map((p) => p[0])), median(list.map((p) => p[1]))]
  const [u, v] = [mid(across), mid(down)]
  // Si los vecinos no se parecen entre sí, son puntos sueltos y no una rejilla.
  const agree = (list: Vec[], step: Vec) => list.filter(([dx, dy]) => Math.hypot(dx - step[0], dy - step[1]) < Math.hypot(...step) * 0.28).length / list.length
  return agree(across, u) >= 0.5 && agree(down, v) >= 0.5 ? { u, v } : undefined
}

/** Casillas por lado de la nube de luz que hay detrás de los puntos. */
const CLOUD = 7
/** Cada cuánto se mira la nube. */
const CLOUD_EVERY = 0.4

/** La nube de un cuadro: el color de cada casilla sin sus puntos (la mediana), en base64. */
export function cloudOf(c: Cuadros, i: number): string {
  const data = frameBytes(c, i)
  const out = Buffer.alloc(CLOUD * CLOUD * 3)
  for (let row = 0; row < CLOUD; row++) {
    for (let column = 0; column < CLOUD; column++) {
      const channels: number[][] = [[], [], []]
      for (let y = Math.floor((row * c.height) / CLOUD); y < Math.floor(((row + 1) * c.height) / CLOUD); y += 3) {
        for (let x = Math.floor((column * c.width) / CLOUD); x < Math.floor(((column + 1) * c.width) / CLOUD); x += 3) {
          const at = (y * c.width + x) * 3
          channels.forEach((list, k) => list.push(data[at + k]))
        }
      }
      channels.forEach((list, k) => (out[(row * CLOUD + column) * 3 + k] = median(list)))
    }
  }
  return out.toString('base64')
}

/**
 * Las claves de la malla para la pieza («en ux uy vx vy ox oy luz tamaño», con «;»), o nada si lo que
 * hay no es una rejilla la mayor parte del tramo.
 */
export function latticeTrack(c: Cuadros, from: number, to: number, light: { en: number; luz: number }[]): string | undefined {
  const first = Math.max(0, Math.round(from * c.fps))
  const last = Math.min(c.count - 1, Math.round(to * c.fps))
  const found: { en: number; dots: Vec[]; force: number; u: Vec; v: Vec }[] = []
  for (let i = first; i <= last; i++) {
    const spots = spotsIn(c, i)
    const dots = spots.map((s) => s.at)
    const grid = lattice(dots)
    if (grid) found.push({ en: i / c.fps, dots, force: median(spots.map((s) => s.force)), ...grid })
  }
  if (found.length < Math.max(3, (last - first + 1) * 0.5)) return undefined
  const usual = median(found.map((f) => f.force))
  let origin: Vec = [0, 0]
  const keys = found.map((frame, k) => {
    // El mismo punto de la rejilla de un cuadro al siguiente: el más cercano al de antes.
    origin = frame.dots.reduce((best, dot) => (Math.hypot(dot[0] - origin[0], dot[1] - origin[1]) < Math.hypot(best[0] - origin[0], best[1] - origin[1]) ? dot : best))
    // Con la mediana de tres cuadros, un punto mal visto no hace saltar la rejilla.
    const near = found.slice(Math.max(0, k - 1), k + 2)
    const smooth = (pick: (f: (typeof found)[number]) => number) => median(near.map(pick))
    const lit = light.reduce((best, l) => (Math.abs(l.en - frame.en) < Math.abs(best.en - frame.en) ? l : best), light[0] ?? { en: 0, luz: 0 })
    // Los puntos encogen al apagarse: su tamaño sale de la luz que suman.
    const size = Math.max(0.2, Math.min(1.15, Math.sqrt(frame.force / Math.max(1, usual))))
    return { en: round(frame.en - from, 2), v: [smooth((f) => f.u[0]), smooth((f) => f.u[1]), smooth((f) => f.v[0]), smooth((f) => f.v[1]), origin[0], origin[1], Math.max(0, Math.min(1, (lit.luz - 12) / 70)) * 0.1, size * 0.1] }
  })
  // Si la rejilla deja de verse antes de acabar el tramo, es que sus puntos se han apagado.
  const end = keys[keys.length - 1]
  if (to - from - end.en > 1.5 / c.fps) keys.push({ en: round(end.en + 1 / c.fps, 2), v: [...end.v.slice(0, 7), 0] })
  const grid = simplify(keys, 0.005).map((k) => [k.en, ...k.v.slice(0, 6).map((n) => round(n)), round(k.v[6] * 10, 2), round(k.v[7] * 10, 2)].join(' '))
  const clouds: string[] = []
  for (let en = 0; en < to - from; en += CLOUD_EVERY) clouds.push(`n ${round(en, 2)} ${cloudOf(c, Math.min(last, Math.round((from + en) * c.fps)))}`)
  clouds.push(`n ${round(to - from, 2)} ${cloudOf(c, Math.max(first, last - 1))}`)
  return [...grid, ...clouds].join(';')
}
