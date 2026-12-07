/**
 * Ajustes con números sobre cuadros exactos de la referencia: lo que a ojo sale aproximado, medido sale exacto y en las
 * unidades de las capas (x, y de 0 a 1; tamaños en altos del cuadro; colores en hex; desenfoque como el de
 * `propiedades.desenfoque`, la sigma de la gaussiana en altos del cuadro).
 * - degradado: el color medio de cada fila (o columna) de una zona, en tramos lineales (Douglas-Peucker y mínimos
 *   cuadrados): sus paradas y las capas que lo montan. Con varios cuadros, cuánto se estira y se desplaza ese perfil.
 * - circulo: el círculo que sigue un borde (RANSAC y mínimos cuadrados geométricos, a subpíxel), lo difuminado de ese
 *   borde y el degradado de dentro en tres colores.
 * - lineas: las líneas finas más claras u oscuras que su entorno (una retícula), con su opacidad y su largo.
 * - bordes: los saltos de color a lo largo de una zona (el borde de una tarjeta), con lo difuminado de cada uno.
 * Sin dependencias: píxeles con FFmpeg. Las posiciones son continuas: el píxel 0 va de 0 a 1 y su centro es 0,5.
 */
import { spawnSync } from 'node:child_process'
import { UsageError } from './core.ts'
import { fpsOf, frameNumber, seekArgs, tool, videoInfo } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}
const round = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits
const hex = (c: number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
const median = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b)
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN
}

/** Lo que ya trae de ancho un borde nítido (por el suavizado y la compresión), en sigma de una gaussiana y en píxeles. */
const NITIDO = 0.6
/** Ancho 10-90 % de un escalón desenfocado con una gaussiana de sigma 1. */
const ANCHO_10_90 = 2.5631
/** La sigma del desenfoque que deja un borde con ese ancho 10-90 %. */
const sigmaOf = (width: number) => Math.sqrt(Math.max(0, (width / ANCHO_10_90) ** 2 - NITIDO ** 2))
/** Cuadros que se leen como mucho de una vez. */
const MAS_CUADROS = 120

export const QUE = ['degradado', 'circulo', 'lineas', 'bordes'] as const
export type Que = (typeof QUE)[number]
const CANALES = ['luz', 'rojo', 'verde', 'azul'] as const
type Canal = (typeof CANALES)[number]

export interface Cuadro {
  data: Buffer
  width: number
  height: number
  cuadro: number
  segundo: number
}

/** Un cuadro exacto en RGB, a su tamaño. En una imagen, la imagen. */
export function rgbFrame(file: string, cuadro: number, known?: { ancho: number; alto: number }): Cuadro {
  const { ancho, alto } = known ?? videoInfo(file)
  const fps = fpsOf(file)
  const segundo = fps > 0 ? cuadro / fps : 0
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', ...(fps > 0 ? seekArgs(segundo, fps) : []), '-i', file, '-frames:v', '1', '-an', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {
    maxBuffer: 512 * 1024 * 1024,
  })
  if (out.error) fail('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  const size = ancho * alto * 3
  if (out.status !== 0) fail(`No pude leer el cuadro ${cuadro} de ${file}: ${out.stderr.toString().trim().split('\n').at(-1) ?? ''}`)
  if (out.stdout.length < size) fail(`El cuadro ${cuadro} no está en ${file} (¿pasa del final?).`)
  return { data: out.stdout.subarray(0, size), width: ancho, height: alto, cuadro, segundo: round(segundo, 4) }
}

/** Una zona en píxeles: [x0, x1) × [y0, y1). */
interface Caja {
  x0: number
  y0: number
  x1: number
  y1: number
}

function zoneOf(zona: string | undefined, f: Cuadro): Caja {
  if (!zona) return { x0: 0, y0: 0, x1: f.width, y1: f.height }
  const [x, y, w, h] = zona.split(',').map(Number)
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > 1.001 || y + h > 1.001)
    fail('«zona» es «x,y,ancho,alto» en partes del cuadro, de 0 a 1 (p. ej. 0,0,0.05,1 para una franja a la izquierda).')
  const x0 = Math.min(f.width - 1, Math.floor(x * f.width))
  const y0 = Math.min(f.height - 1, Math.floor(y * f.height))
  return { x0, y0, x1: Math.max(x0 + 1, Math.min(f.width, Math.round((x + w) * f.width))), y1: Math.max(y0 + 1, Math.min(f.height, Math.round((y + h) * f.height))) }
}

const valueOf = (canal: Canal) => (d: Buffer, p: number) =>
  canal === 'rojo' ? d[p] : canal === 'verde' ? d[p + 1] : canal === 'azul' ? d[p + 2] : 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2]

/** El valor de un canal en un punto continuo (bilineal entre centros de píxel); NaN fuera del cuadro. */
function sampler(f: Cuadro, canal: Canal): (x: number, y: number) => number {
  const value = valueOf(canal)
  return (x, y) => {
    const fx = x - 0.5
    const fy = y - 0.5
    if (fx < 0 || fy < 0 || fx > f.width - 1 || fy > f.height - 1) return NaN
    const i = Math.min(f.width - 2, Math.floor(fx))
    const j = Math.min(f.height - 2, Math.floor(fy))
    const tx = fx - i
    const ty = fy - j
    const at = (a: number, b: number) => value(f.data, (b * f.width + a) * 3)
    return (at(i, j) * (1 - tx) + at(i + 1, j) * tx) * (1 - ty) + (at(i, j + 1) * (1 - tx) + at(i + 1, j + 1) * tx) * ty
  }
}

/** El color medio (RGB) de cada fila (al recorrer en vertical) o de cada columna de la zona. */
function profile(f: Cuadro, box: Caja, vertical: boolean): number[][] {
  const [a0, a1, b0, b1] = vertical ? [box.y0, box.y1, box.x0, box.x1] : [box.x0, box.x1, box.y0, box.y1]
  const out: number[][] = []
  for (let a = a0; a < a1; a++) {
    const sum = [0, 0, 0]
    for (let b = b0; b < b1; b++) {
      const p = (vertical ? a * f.width + b : b * f.width + a) * 3
      sum[0] += f.data[p]
      sum[1] += f.data[p + 1]
      sum[2] += f.data[p + 2]
    }
    out.push(sum.map((s) => s / (b1 - b0)))
  }
  return out
}

const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
const channelOfColor = (canal: Canal) => (c: number[]) => (canal === 'rojo' ? c[0] : canal === 'verde' ? c[1] : canal === 'azul' ? c[2] : luma(c))

/** Suavizado gaussiano de una serie de vectores; en los extremos se repite el último valor. */
function smoothRows(values: number[][], sigma: number): number[][] {
  if (sigma <= 0 || values.length < 3) return values.map((v) => [...v])
  const radius = Math.ceil(sigma * 3)
  const weights = Array.from({ length: 2 * radius + 1 }, (_, i) => Math.exp(-((i - radius) ** 2) / (2 * sigma * sigma)))
  const total = weights.reduce((a, b) => a + b, 0)
  return values.map((_, i) => {
    const acc = new Array<number>(values[0].length).fill(0)
    weights.forEach((w, k) => {
      const v = values[Math.max(0, Math.min(values.length - 1, i + k - radius))]
      for (let c = 0; c < v.length; c++) acc[c] += (w * v[c]) / total
    })
    return acc
  })
}

/** Mediana corrida de una serie (ventana impar): quita lo fino (una línea, un borde de letra) y deja lo ancho. */
function runningMedian(values: number[], window: number): number[] {
  const half = Math.floor(window / 2)
  return values.map((_, i) => median(values.slice(Math.max(0, i - half), Math.min(values.length, i + half + 1))))
}

/** Gauss con pivote para A·X = B (B con varias columnas). */
function solve(a: number[][], b: number[][]): number[][] {
  const n = a.length
  const m = a.map((row, i) => [...row, ...b[i]])
  for (let c = 0; c < n; c++) {
    let pivot = c
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r
    ;[m[c], m[pivot]] = [m[pivot], m[c]]
    const d = m[c][c] || 1e-12
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const k = m[r][c] / d
      if (k) for (let j = c; j < m[r].length; j++) m[r][j] -= k * m[c][j]
    }
  }
  return m.map((row, i) => row.slice(n).map((v) => v / (m[i][i] || 1e-12)))
}

/** Los puntos de corte que dejan cada tramo lineal a menos de `tolerance` del perfil (Douglas-Peucker). */
function breakpoints(values: number[][], tolerance: number): number[] {
  const keep = new Set([0, values.length - 1])
  const split = (i: number, j: number) => {
    if (j - i < 2) return
    let worst = 0
    let at = -1
    for (let k = i + 1; k < j; k++) {
      const t = (k - i) / (j - i)
      let d = 0
      for (let c = 0; c < values[k].length; c++) d = Math.max(d, Math.abs(values[k][c] - (values[i][c] * (1 - t) + values[j][c] * t)))
      if (d > worst) {
        worst = d
        at = k
      }
    }
    if (worst > tolerance) {
      keep.add(at)
      split(i, at)
      split(at, j)
    }
  }
  split(0, values.length - 1)
  return [...keep].sort((a, b) => a - b)
}

/** El tramo de `knots` en que cae `u` y cuánto ha avanzado en él (fuera de los extremos, se alarga el tramo de la punta). */
function segmentOf(u: number, knots: number[]): [number, number] {
  let s = 0
  while (s < knots.length - 2 && u > knots[s + 1]) s++
  return [s, (u - knots[s]) / (knots[s + 1] - knots[s] || 1)]
}

/** Los colores de las paradas que mejor siguen el perfil con tramos lineales entre ellas (mínimos cuadrados). */
function fitStops(us: number[], values: number[][], knots: number[]): number[][] {
  const m = knots.length
  const ata = Array.from({ length: m }, () => new Array<number>(m).fill(0))
  const atb = Array.from({ length: m }, () => new Array<number>(values[0].length).fill(0))
  us.forEach((u, i) => {
    const [s, t] = segmentOf(u, knots)
    const parts: [number, number][] = [
      [s, 1 - t],
      [s + 1, t],
    ]
    for (const [p, wp] of parts) {
      for (const [q, wq] of parts) ata[p][q] += wp * wq
      values[i].forEach((v, c) => (atb[p][c] += wp * v))
    }
  })
  // Una pizca de regularización: una parada sin muestras cerca no se dispara.
  for (let i = 0; i < m; i++) ata[i][i] += 1e-6
  return solve(ata, atb)
}

const colorAt = (u: number, knots: number[], colors: number[][]) => {
  const [s, t] = segmentOf(u, knots)
  return colors[s].map((c, i) => c * (1 - t) + colors[s + 1][i] * t)
}

function meanError(us: number[], values: number[][], knots: number[], colors: number[][]): number {
  let sum = 0
  us.forEach((u, i) => {
    const c = colorAt(u, knots, colors)
    sum += Math.max(...values[i].map((v, k) => Math.abs(v - c[k])))
  })
  return sum / Math.max(1, us.length)
}

// ─────────────── Degradado ───────────────

interface Bandas {
  /** Posiciones continuas (en píxeles del cuadro) de cada parada y su color. */
  at: number[]
  colors: number[][]
  error: number
}

/** Lo más que se aparta el ajuste del perfil, con cada desvío promediado en 5 px: un píxel suelto (ruido) no cuenta. */
function worstDeviation(us: number[], values: number[][], knots: number[], colors: number[][]): number {
  const dev = us.map((u, i) => {
    const c = colorAt(u, knots, colors)
    return Math.max(...values[i].map((v, k) => Math.abs(v - c[k])))
  })
  let worst = 0
  for (let i = 0; i < dev.length; i++) {
    const near = dev.slice(Math.max(0, i - 2), i + 3)
    worst = Math.max(worst, near.reduce((a, b) => a + b, 0) / near.length)
  }
  return worst
}

function squaredError(us: number[], values: number[][], knots: number[], colors: number[][]): number {
  let sum = 0
  us.forEach((u, i) => {
    const c = colorAt(u, knots, colors)
    for (let k = 0; k < c.length; k++) sum += (values[i][k] - c[k]) ** 2
  })
  return sum
}

/**
 * Las paradas de un perfil: Douglas-Peucker sobre el perfil algo suavizado da de más (suavizar redondea las esquinas);
 * luego se quitan las que sobran mientras el ajuste por mínimos cuadrados siga a menos de `tolerance`, y cada una se
 * corre a donde menos se aparta (hasta un cuarto de píxel).
 */
function knotsOf(raw: number[][], tolerance: number, most: number): { knots: number[]; colors: number[][] } {
  const us = raw.map((_, i) => i)
  let knots = breakpoints(smoothRows(raw, 1.5), tolerance * 0.75)
  let colors = fitStops(us, raw, knots)
  for (;;) {
    let best: { knots: number[]; colors: number[][]; error: number } | null = null
    for (let k = 1; k < knots.length - 1; k++) {
      const fewer = knots.filter((_, i) => i !== k)
      const fitted = fitStops(us, raw, fewer)
      const error = worstDeviation(us, raw, fewer, fitted)
      if (!best || error < best.error) best = { knots: fewer, colors: fitted, error }
    }
    if (!best || (best.error > tolerance && knots.length - 1 <= most)) break
    ;({ knots, colors } = best)
  }
  for (const step of [2, 1, 0.5, 0.25])
    for (let k = 1; k < knots.length - 1; k++) {
      let current = squaredError(us, raw, knots, colors)
      for (const move of [-step, step]) {
        const moved = [...knots]
        moved[k] += move
        if (moved[k] <= moved[k - 1] || moved[k] >= moved[k + 1]) continue
        const fitted = fitStops(us, raw, moved)
        const error = squaredError(us, raw, moved, fitted)
        if (error < current) [knots, colors, current] = [moved, fitted, error]
      }
    }
  return { knots, colors }
}

/**
 * El perfil de un fondo sin lo fino que lo cruza (líneas de una retícula, el borde de una letra): una mediana de 7 que
 * deja el degradado. En las puntas la ventana se encoge por igual a los dos lados: torcida, correría los colores de una rampa.
 */
function backgroundProfile(f: Cuadro, box: Caja, vertical: boolean): number[][] {
  const measured = profile(f, box, vertical)
  const centered = (list: number[]) => list.map((_, i) => median(list.slice(i - Math.min(3, i, list.length - 1 - i), i + Math.min(3, i, list.length - 1 - i) + 1)))
  const channels = [0, 1, 2].map((c) => centered(measured.map((v) => v[c])))
  return measured.map((_, i) => channels.map((c) => c[i]))
}

function bandsOf(f: Cuadro, box: Caja, vertical: boolean, tolerance: number, most: number): Bandas {
  const raw = backgroundProfile(f, box, vertical)
  if (raw.length < 2) fail('La zona del degradado tiene que medir al menos dos píxeles a lo largo.')
  const { knots, colors } = knotsOf(raw, tolerance, most)
  const start = vertical ? box.y0 : box.x0
  return { at: knots.map((k) => start + k + 0.5), colors, error: meanError(raw.map((_, i) => i), raw, knots, colors) }
}

/** Cuánto se estira (a) y se desplaza (b) el perfil de `other` respecto del de referencia: other(y) ≈ ref(a·y + b). */
function profileMotion(ref: number[][], other: number[][], start: number): { a: number; b: number; error: number; inside: number } {
  const n = ref.length
  /** Dónde cae el píxel i del otro cuadro en el perfil de referencia (en índices), o -1 si se sale. */
  const where = (a: number, b: number, i: number) => {
    const u = a * (start + i + 0.5) + b - start - 0.5
    return u < 0 || u > n - 1 ? -1 : u
  }
  const cost = (a: number, b: number, step: number): number => {
    let sum = 0
    let count = 0
    for (let i = 0; i < other.length; i += step) {
      const u = where(a, b, i)
      if (u < 0) continue
      const k = Math.min(n - 2, Math.floor(u))
      const t = u - k
      const [r0, r1, o] = [ref[k], ref[k + 1], other[i]]
      sum += (r0[0] + (r1[0] - r0[0]) * t - o[0]) ** 2 + (r0[1] + (r1[1] - r0[1]) * t - o[1]) ** 2 + (r0[2] + (r1[2] - r0[2]) * t - o[2]) ** 2
      count++
    }
    // Hace falta que se solapen al menos la mitad: si no, cualquier trozo parecido valdría.
    return count * step < other.length / 2 ? Infinity : sum / count
  }
  let best = { a: 1, b: 0, c: cost(1, 0, 1) }
  // Primero a grandes rasgos (unas 180 muestras y 720 desplazamientos), luego fino con todas.
  const [sampleStep, shiftStep] = [Math.max(4, Math.round(n / 180)), Math.max(2, n / 360)]
  for (let a = 0.5; a <= 2.0001; a += 0.02)
    for (let b = -n; b <= n; b += shiftStep) {
      // b alrededor de lo que deja quieto el centro de la zona
      const shifted = b + (1 - a) * (start + n / 2)
      const c = cost(a, shifted, sampleStep)
      if (c < best.c) best = { a, b: shifted, c }
    }
  let [a, b] = [best.a, best.b]
  let c = cost(a, b, 1)
  for (let [da, db] = [0.01, 1]; da > 1e-5; da /= 2, db /= 2) {
    let moved = true
    while (moved) {
      moved = false
      for (const [na, nb] of [
        [a + da, b - da * (start + n / 2)],
        [a - da, b + da * (start + n / 2)],
        [a, b + db],
        [a, b - db],
      ]) {
        const nc = cost(na, nb, 1)
        if (nc < c) [a, b, c, moved] = [na, nb, nc, true]
      }
    }
  }
  let inside = 0
  for (let i = 0; i < other.length; i++) if (where(a, b, i) >= 0) inside++
  return { a, b, error: Math.sqrt(c / 3), inside: inside / other.length }
}

function gradientFit(frames: Cuadro[], zona: string | undefined, vertical: boolean, tolerance: number, most: number, paso: Paso) {
  const [first] = frames
  const box = zoneOf(zona, first)
  const size = vertical ? first.height : first.width
  const bands = bandsOf(first, box, vertical, tolerance, most)
  const [start, end] = vertical ? [box.y0, box.y1] : [box.x0, box.x1]
  const other = vertical ? (box.x0 + box.x1) / 2 / first.width : (box.y0 + box.y1) / 2 / first.height
  const across = vertical ? (box.x1 - box.x0) / first.height : (box.y1 - box.y0) / first.height
  const ref = backgroundProfile(first, box, vertical)
  const motion = frames.slice(1).map((f) => ({ f, ...profileMotion(ref, backgroundProfile(f, box, vertical), start) }))
  const avisos: string[] = []
  for (const m of motion) {
    if (m.error > 12) avisos.push(`En el cuadro ${m.f.cuadro} el perfil no se parece al de referencia (error ${round(m.error, 1)}): ¿hay algo delante o es otro fondo?`)
    const top = m.a * start + m.b
    const bottom = m.a * end + m.b
    if (top < start - 1 || bottom > end + 1)
      avisos.push(`En el cuadro ${m.f.cuadro} se ve ${round(Math.max(0, start - top) + Math.max(0, bottom - end), 0)} px de fondo que no está en el de referencia: alarga la primera o la última banda.`)
  }
  // Las bandas del cuadro de referencia, de borde a borde de la zona; cada una pisa 1 px la siguiente para que no se vea la costura.
  const layers = bands.at.slice(0, -1).map((p0, j) => {
    const p1 = bands.at[j + 1]
    const last = j === bands.at.length - 2
    const from = j === 0 ? start : p0
    const to = last ? end : p1 + 1
    const at = (p: number) => bands.colors[j].map((c, k) => c + ((bands.colors[j + 1][k] - c) * (p - p0)) / (p1 - p0 || 1))
    const [c0, c1] = [at(from), at(to)]
    const center = (from + to) / 2
    const flat = Math.max(...c0.map((v, k) => Math.abs(v - c1[k]))) < 1.5
    const place = vertical ? { x: round(other, 5), y: round(center / size, 5), ancho: round(across, 5), alto: round((to - from) / first.height, 5) } : { x: round(center / size, 5), y: round(other, 5), ancho: round((to - from) / first.height, 5), alto: round(across, 5) }
    const keys = motion.length
      ? {
          claves: [
            { en: paso.en(first), ...(vertical ? { y: place.y } : { x: place.x }), escala: 1 },
            ...motion.map((m) => ({ en: paso.en(m.f), ...(vertical ? { y: round((center - m.b) / m.a / size, 5) } : { x: round((center - m.b) / m.a / size, 5) }), escala: round(1 / m.a, 5) })),
          ],
          curva: paso.curva,
          desenfoqueDeClaves: false,
        }
      : {}
    return {
      tipo: 'forma',
      nombre: `Degradado: banda ${j + 1}`,
      forma: 'rect',
      ...place,
      color: hex(c0),
      ...(flat ? {} : { relleno: 'degradado', angulo: vertical ? 90 : 0, color2: hex(c1) }),
      ...keys,
    }
  })
  return {
    que: 'degradado',
    direccion: vertical ? 'vertical' : 'horizontal',
    cuadro: first.cuadro,
    paradas: bands.at.map((p, i) => ({ en: round(p / size, 5), px: round(p, 1), color: hex(bands.colors[i]) })),
    error: round(bands.error, 2),
    capas: layers,
    ...(motion.length
      ? {
          movimiento: motion.map((m) => ({ cuadro: m.f.cuadro, segundo: m.f.segundo, escala: round(1 / m.a, 5), desplaza: round(-m.b / m.a / size, 5), error: round(m.error, 2) })),
        }
      : {}),
    ...(avisos.length ? { avisos } : {}),
    uso: `Las capas cubren la zona en el cuadro ${first.cuadro}: añade «en» y «hasta» y ponlas al fondo (la primera, más abajo). «error» es lo que se aparta de media (0 a 255). Con varios cuadros, cada banda lleva sus claves: en cada imagen y = y·escala + desplaza.`,
  }
}

// ─────────────── Círculo ───────────────

interface Punto {
  x: number
  y: number
  gx: number
  gy: number
}

/** La mediana de 5 de una imagen a lo largo de un eje (`dx`, `dy`): una raya de 1 o 2 px que lo cruza desaparece. */
function median5(src: Float32Array, w: number, h: number, dx: number, dy: number): Float32Array {
  const out = new Float32Array(w * h)
  const v = [0, 0, 0, 0, 0]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      for (let k = 0; k < 5; k++) {
        const xx = Math.max(0, Math.min(w - 1, x + (k - 2) * dx))
        const yy = Math.max(0, Math.min(h - 1, y + (k - 2) * dy))
        v[k] = src[yy * w + xx]
      }
      v.sort((a, b) => a - b)
      out[y * w + x] = v[2]
    }
  return out
}

/**
 * Los puntos de borde de una zona: máximos de la pendiente fila a fila y columna a columna, a subpíxel. Con `sinRayas`,
 * antes se pasa una mediana de 5 en vertical y otra en horizontal: las líneas finas de una retícula (y los trazos de
 * 1 o 2 px) dejan de dar bordes, y los bordes anchos de una esfera o una tarjeta siguen en su sitio.
 */
function edgePoints(f: Cuadro, box: Caja, canal: Canal, threshold?: number, sinRayas = false): Punto[] {
  const w = box.x1 - box.x0
  const h = box.y1 - box.y0
  const value = valueOf(canal)
  let raw: Float32Array = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * w + x] = value(f.data, ((box.y0 + y) * f.width + box.x0 + x) * 3)
  if (sinRayas) raw = median5(median5(raw, w, h, 0, 1), w, h, 1, 0)
  // Suavizado gaussiano separable (sigma 1,2): el ruido no hace bordes.
  const kernel = [-3, -2, -1, 0, 1, 2, 3].map((d) => Math.exp(-(d * d) / (2 * 1.2 * 1.2)))
  const total = kernel.reduce((a, b) => a + b, 0)
  const pass = (src: Float32Array, dx: number, dy: number) => {
    const out = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let acc = 0
        kernel.forEach((k, i) => {
          const xx = Math.max(0, Math.min(w - 1, x + (i - 3) * dx))
          const yy = Math.max(0, Math.min(h - 1, y + (i - 3) * dy))
          acc += k * src[yy * w + xx]
        })
        out[y * w + x] = acc / total
      }
    return out
  }
  const s = pass(pass(raw, 1, 0), 0, 1)
  const gx = new Float32Array(w * h)
  const gy = new Float32Array(w * h)
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      gx[y * w + x] = (s[y * w + x + 1] - s[y * w + x - 1]) / 2
      gy[y * w + x] = (s[(y + 1) * w + x] - s[(y - 1) * w + x]) / 2
    }
  const strengths: number[] = []
  for (let i = 0; i < w * h; i += 7) strengths.push(Math.max(Math.abs(gx[i]), Math.abs(gy[i])))
  strengths.sort((a, b) => a - b)
  // Bajo: unas letras blancas y nítidas tienen cinco o diez veces la pendiente del borde blando de una esfera, y con un
  // umbral alto ese borde se quedaba fuera. Los puntos de más no estorban: el RANSAC se queda con el contorno que más junta.
  const limit = threshold ?? Math.max(1.5, 0.1 * strengths[Math.floor(strengths.length * 0.995)])
  const points: Punto[] = []
  const peak = (a: number, b: number, c: number) => {
    const d = a - 2 * b + c
    return d ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * d))) : 0
  }
  for (let y = 1; y < h - 1; y++)
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x
      const m = Math.abs(gx[i])
      if (m >= limit && m >= Math.abs(gx[i - 1]) && m > Math.abs(gx[i + 1]))
        points.push({ x: box.x0 + x + 0.5 + peak(Math.abs(gx[i - 1]), m, Math.abs(gx[i + 1])), y: box.y0 + y + 0.5, gx: gx[i], gy: gy[i] })
    }
  for (let x = 1; x < w - 1; x++)
    for (let y = 2; y < h - 2; y++) {
      const i = y * w + x
      const m = Math.abs(gy[i])
      if (m >= limit && m >= Math.abs(gy[i - w]) && m > Math.abs(gy[i + w]))
        points.push({ x: box.x0 + x + 0.5, y: box.y0 + y + 0.5 + peak(Math.abs(gy[i - w]), m, Math.abs(gy[i + w])), gx: gx[i], gy: gy[i] })
    }
  // Con demasiados, uno de cada tantos (siempre los mismos).
  const step = Math.ceil(points.length / 6000)
  return step > 1 ? points.filter((_, i) => i % step === 0) : points
}

/** Números al azar que salen siempre iguales (mulberry32). */
function random(seed: number): () => number {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Circulo = [cx: number, cy: number, r: number]

function through(a: Punto, b: Punto, c: Punto): Circulo | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-6) return null
  const [a2, b2, c2] = [a, b, c].map((p) => p.x * p.x + p.y * p.y)
  const cx = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d
  const cy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d
  return [cx, cy, Math.hypot(a.x - cx, a.y - cy)]
}

/** Si el punto está en el círculo y su pendiente apunta al centro (o desde él). */
const fits = (p: Punto, [cx, cy, r]: Circulo, tolerance: number) => {
  const dx = p.x - cx
  const dy = p.y - cy
  const d = Math.hypot(dx, dy)
  if (Math.abs(d - r) > tolerance) return false
  const g = Math.hypot(p.gx, p.gy)
  return g > 0 && Math.abs(p.gx * dx + p.gy * dy) / (g * (d || 1)) > 0.8
}

/** Mínimos cuadrados geométricos (Gauss-Newton): la distancia de cada punto al círculo. */
function refine(points: Punto[], start: Circulo): Circulo {
  let [cx, cy, r] = start
  for (let it = 0; it < 30; it++) {
    const a = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]
    const g = [[0], [0], [0]]
    for (const p of points) {
      const dx = p.x - cx
      const dy = p.y - cy
      const d = Math.hypot(dx, dy) || 1e-9
      const j = [-dx / d, -dy / d, -1]
      const res = d - r
      for (let u = 0; u < 3; u++) {
        g[u][0] -= j[u] * res
        for (let v = 0; v < 3; v++) a[u][v] += j[u] * j[v]
      }
    }
    const [[sx], [sy], [sr]] = solve(a, g)
    cx += sx
    cy += sy
    r += sr
    if (Math.hypot(sx, sy, sr) < 1e-7) break
  }
  return [cx, cy, r]
}

/** El círculo con más puntos de borde encima (RANSAC con semilla fija: sale siempre igual). */
function ransac(points: Punto[], most: number): { c: Circulo; n: number } {
  const rand = random(7)
  let best: { c: Circulo; n: number } = { c: [0, 0, 0], n: 0 }
  if (points.length < 12) return best
  for (let it = 0; it < 2500; it++) {
    const pick = () => points[Math.floor(rand() * points.length)]
    const c = through(pick(), pick(), pick())
    if (!c || c[2] < 6 || c[2] > most) continue
    let n = 0
    for (const p of points) if (fits(p, c, 1.5)) n++
    if (n > best.n) best = { c, n }
  }
  return best
}

function circleOf(f: Cuadro, box: Caja, canal: Canal, threshold?: number) {
  // Un círculo más grande que el cuadro no es una esfera sino una recta: así salían las líneas de una retícula.
  const most = Math.max(f.width, f.height)
  // Primero sin las rayas finas (una retícula delante engaña al RANSAC); si así no queda ninguno, puede ser un anillo
  // fino, que la mediana también borra: se busca otra vez con todo.
  let points = edgePoints(f, box, canal, threshold, true)
  let best = ransac(points, most)
  if (best.n < 12) {
    points = edgePoints(f, box, canal, threshold)
    best = ransac(points, most)
  }
  if (points.length < 12) fail(`En el cuadro ${f.cuadro} no hay bordes en la zona: amplía «zona» o baja «umbral».`)
  if (best.n < 12) fail(`En el cuadro ${f.cuadro} no encuentro un círculo en la zona: acércala al borde o elige otro «canal».`)
  let circle = refine(points.filter((p) => fits(p, best.c, 2)), best.c)
  let inliers = points.filter((p) => fits(p, circle, 1))
  if (inliers.length >= 12) circle = refine(inliers, circle)
  inliers = points.filter((p) => fits(p, circle, 1))
  const [cx, cy, r] = circle
  const residual = median(inliers.map((p) => Math.abs(Math.hypot(p.x - cx, p.y - cy) - r)))
  // Qué parte del contorno que se ve tiene puntos: un arco corto da un radio poco fiable.
  const bins = 72
  const filled = new Set(inliers.map((p) => Math.floor(((Math.atan2(p.y - cy, p.x - cx) + Math.PI) / (2 * Math.PI)) * bins) % bins))
  let visible = 0
  for (let k = 0; k < bins; k++) {
    const t = ((k + 0.5) / bins) * 2 * Math.PI - Math.PI
    const [x, y] = [cx + r * Math.cos(t), cy + r * Math.sin(t)]
    if (x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1) visible++
  }
  // Lo difuminado: el ancho 10-90 % del borde, recorriéndolo hacia fuera en cada arco con puntos.
  const sample = sampler(f, canal)
  const measured: { w: number; contrast: number }[] = []
  for (const k of filled) {
    // De 20 px por dentro a 20 por fuera; los 5 px de cada punta son lo de dentro y lo de fuera. Cinco rayos por arco y
    // su mediana en cada paso: una raya fina o una letra que cruce uno de ellos no cuenta.
    const reach = Math.min(20, r * 0.6)
    const steps = Array.from({ length: Math.floor((2 * reach) / 0.5) + 1 }, (_, i) => -reach + i * 0.5)
    if (steps.length < 30) continue
    const rays = [-2, -1, 0, 1, 2].map((j) => {
      const t = ((k + 0.5 + j / 5) / bins) * 2 * Math.PI - Math.PI
      return steps.map((d) => sample(cx + (r + d) * Math.cos(t), cy + (r + d) * Math.sin(t)))
    })
    const values = steps.map((_, i) => median(rays.map((ray) => ray[i]).filter((v) => !Number.isNaN(v))))
    if (values.some(Number.isNaN)) continue
    const inner = values.slice(0, 10).reduce((a, b) => a + b, 0) / 10
    const outer = values.slice(-10).reduce((a, b) => a + b, 0) / 10
    if (Math.abs(outer - inner) < 8) continue
    const norm = values.map((v) => (v - inner) / (outer - inner))
    const cross = (level: number) => {
      for (let i = 0; i < norm.length - 1; i++)
        if ((norm[i] - level) * (norm[i + 1] - level) <= 0 && norm[i] !== norm[i + 1]) return steps[i] + ((level - norm[i]) / (norm[i + 1] - norm[i])) * 0.5
      return NaN
    }
    const w = Math.abs(cross(0.9) - cross(0.1))
    if (Number.isFinite(w)) measured.push({ w, contrast: Math.abs(outer - inner) })
  }
  // Solo los arcos con buen contraste: donde la esfera se parece al fondo, el 10-90 % sale ancho aunque el borde no lo sea.
  const strong = measured.length ? 0.6 * [...measured.map((m) => m.contrast)].sort((a, b) => a - b)[Math.floor(measured.length * 0.8)] : 0
  const widths = measured.filter((m) => m.contrast >= strong).map((m) => m.w)
  const soft = widths.length ? median(widths) : NaN
  // El relleno: tres columnas verticales por dentro (la mediana de las tres quita lo que pase por delante de una).
  const margin = (Number.isFinite(soft) ? soft : 2) + 2
  const rgb = (x: number, y: number) => {
    const i = Math.max(0, Math.min(f.width - 1, Math.floor(x)))
    const j = Math.max(0, Math.min(f.height - 1, Math.floor(y)))
    const p = (j * f.width + i) * 3
    return [f.data[p], f.data[p + 1], f.data[p + 2]]
  }
  const us: number[] = []
  const colors: number[][] = []
  for (let y = Math.max(0.5, cy - r + margin); y <= Math.min(f.height - 0.5, cy + r - margin); y += 1) {
    const half = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2))
    const columns = [cx - half / 3, cx, cx + half / 3].filter((x) => x >= 0 && x < f.width).map((x) => rgb(x, y))
    if (!columns.length) continue
    us.push((y - (cy - r)) / (2 * r))
    colors.push([0, 1, 2].map((c) => median(columns.map((v) => v[c]))))
  }
  const smoothColors = colors.length > 9 ? [0, 1, 2].map((c) => runningMedian(colors.map((v) => v[c]), 7)) : null
  const fillValues = smoothColors ? colors.map((_, i) => [smoothColors[0][i], smoothColors[1][i], smoothColors[2][i]]) : colors
  const stops = fillValues.length >= 3 ? fitStops(us, fillValues, [0, 0.5, 1]) : null
  const sigma = Number.isFinite(soft) ? sigmaOf(soft) : 0
  return {
    cuadro: f.cuadro,
    segundo: f.segundo,
    x: round(cx / f.width, 5),
    y: round(cy / f.height, 5),
    diametro: round((2 * r) / f.height, 5),
    centroPx: [round(cx), round(cy)],
    radioPx: round(r),
    error: round(residual, 3),
    puntos: inliers.length,
    cubierto: round(filled.size / Math.max(1, visible), 2),
    ...(Number.isFinite(soft) ? { difuminadoPx: round(soft, 1), desenfoque: round(sigma / f.height, 5) } : {}),
    ...(stops ? { relleno: { color: hex(stops[0]), color3: hex(stops[1]), color2: hex(stops[2]), error: round(meanError(us, fillValues, [0, 0.5, 1], stops), 1) } } : {}),
  }
}

function circleFit(frames: Cuadro[], zona: string | undefined, canal: Canal, paso: Paso, threshold?: number) {
  const found = frames.map((f) => circleOf(f, zoneOf(zona, f), canal, threshold))
  const [first] = found
  const avisos = found.filter((c) => c.cubierto < 0.25).map((c) => `En el cuadro ${c.cuadro} solo se ve el ${Math.round(c.cubierto * 100)} % del contorno: el radio puede no ser fiable.`)
  const layer = {
    tipo: 'forma',
    nombre: 'Círculo',
    forma: 'circle',
    x: first.x,
    y: first.y,
    ancho: first.diametro,
    alto: first.diametro,
    color: first.relleno?.color ?? '#ffffff',
    ...(first.relleno && first.relleno.error < 40 ? { relleno: 'degradado', angulo: 90, color3: first.relleno.color3, color2: first.relleno.color2 } : {}),
    ...(first.desenfoque && first.desenfoque >= 0.0005 ? { propiedades: { desenfoque: first.desenfoque } } : {}),
    ...(found.length > 1
      ? { claves: found.map((c) => ({ en: paso.en(c), x: c.x, y: c.y, escala: round(c.diametro / first.diametro, 5) })), curva: paso.curva, desenfoqueDeClaves: false }
      : {}),
  }
  return {
    que: 'circulo',
    circulos: found,
    capa: layer,
    ...(avisos.length ? { avisos } : {}),
    uso: '«error» es la distancia mediana de los puntos al círculo, en píxeles; «cubierto», qué parte del contorno visible tiene borde. «desenfoque» va en propiedades.desenfoque. El relleno son tres colores de arriba abajo (color, color3 en medio, color2). Añade «en» y «hasta» a la capa.',
  }
}

// ─────────────── Líneas ───────────────

interface Linea {
  x?: number
  y?: number
  px: number
  clara: boolean
  contraste: number
  opacidad: number
  desde: number
  hasta: number
  cubre: number
}

function linesOf(f: Cuadro, box: Caja, horizontal: boolean, threshold: number, width: number): { found: Linea[]; short: number } {
  // Las horizontales se encuentran recorriendo de arriba abajo la media de cada fila.
  const lum = profile(f, box, horizontal).map(luma)
  const base = runningMedian(lum, 2 * width + 7)
  const d = lum.map((v, i) => v - base[i])
  const start = horizontal ? box.y0 : box.x0
  const size = horizontal ? f.height : f.width
  const [b0, b1] = horizontal ? [box.x0, box.x1] : [box.y0, box.y1]
  const value = valueOf('luz')
  const lineAt = (a: number, b: number) => value(f.data, (horizontal ? a * f.width + b : b * f.width + a) * 3)
  const found: Linea[] = []
  let short = 0
  for (let i = 1; i < d.length - 1; i++) {
    const bright = d[i] > threshold && d[i] >= d[i - 1] && d[i] >= d[i + 1]
    const dark = d[i] < -threshold && d[i] <= d[i - 1] && d[i] <= d[i + 1]
    if (!bright && !dark) continue
    const sign = bright ? 1 : -1
    const parts = [i - 1, i, i + 1].map((k) => Math.max(0, sign * d[k]))
    const mass = parts.reduce((a, b) => a + b, 0)
    const pos = start + i + 0.5 + (parts[2] - parts[0]) / (mass || 1)
    // Su largo: por tramos de 16 px, si la línea sigue ahí.
    const chunks = Math.max(1, Math.floor((b1 - b0) / 16))
    const present: number[] = []
    for (let c = 0; c < chunks; c++) {
      const from = b0 + Math.floor(((b1 - b0) * c) / chunks)
      const to = b0 + Math.floor(((b1 - b0) * (c + 1)) / chunks)
      const meanAt = (a: number) => {
        if (a < 0 || a >= size) return NaN
        let s = 0
        for (let b = from; b < to; b++) s += lineAt(a, b)
        return s / (to - from)
      }
      const a = start + i
      const line = sign > 0 ? Math.max(meanAt(a - 1), meanAt(a), meanAt(a + 1)) : Math.min(meanAt(a - 1), meanAt(a), meanAt(a + 1))
      const around = [meanAt(a - width - 2), meanAt(a + width + 2)].filter(Number.isFinite)
      if (around.length && sign * (line - around.reduce((x, y) => x + y, 0) / around.length) >= threshold / 2) present.push(c)
    }
    const covers = present.length / chunks
    if (covers < 0.5) {
      short++
      continue
    }
    const across = horizontal ? f.width : f.height
    const span = (c: number, end: boolean) => (b0 + ((b1 - b0) * (c + (end ? 1 : 0))) / chunks) / across
    const level = base[i]
    found.push({
      ...(horizontal ? { y: round(pos / size, 5) } : { x: round(pos / size, 5) }),
      px: round(pos),
      clara: bright,
      contraste: round(mass, 1),
      // Si es blanca (o negra) y de 1 px, la opacidad que da ese contraste sobre lo de alrededor.
      opacidad: round(Math.min(1, bright ? mass / Math.max(1, 255 - level) : mass / Math.max(1, level)), 3),
      desde: round(span(present[0], false), 4),
      hasta: round(span(present[present.length - 1], true), 4),
      cubre: round(covers, 2),
    })
  }
  return { found, short }
}

function linesFit(frames: Cuadro[], zona: string | undefined, direction: string | undefined, threshold: number, width: number) {
  const each = frames.map((f) => {
    const box = zoneOf(zona, f)
    // Aquí «direccion» es la de las líneas que se buscan; sin ella, las dos.
    const h = direction === 'vertical' ? null : linesOf(f, box, true, threshold, width)
    const v = direction === 'horizontal' ? null : linesOf(f, box, false, threshold, width)
    return {
      cuadro: f.cuadro,
      segundo: f.segundo,
      ...(h ? { horizontales: h.found } : {}),
      ...(v ? { verticales: v.found } : {}),
      ...((h?.short ?? 0) + (v?.short ?? 0) ? { cortas: (h?.short ?? 0) + (v?.short ?? 0) } : {}),
    }
  })
  return {
    que: 'lineas',
    cuadros: each,
    uso: 'Posiciones de 0 a 1 (y de las horizontales, x de las verticales) del centro de la línea; «desde» y «hasta», su largo en el otro eje. «opacidad» supone una línea blanca (o negra si no es clara) de 1 px: una forma rect de alto 1/alto del cuadro con esa opacidad. Las que cubren menos de la mitad de la zona (letras, bordes) se cuentan en «cortas» y no salen.',
  }
}

// ─────────────── Bordes ───────────────

function edgesOf(f: Cuadro, box: Caja, vertical: boolean, canal: Canal, threshold: number) {
  const colors = profile(f, box, vertical)
  const raw = colors.map(channelOfColor(canal))
  const smooth = smoothRows(
    raw.map((v) => [v]),
    0.7,
  ).map((v) => v[0])
  const start = vertical ? box.y0 : box.x0
  const size = vertical ? f.height : f.width
  const window = (i: number, from: number, to: number) => raw.slice(Math.max(0, i + from), Math.max(0, Math.min(raw.length, i + to)))
  const colorWindow = (i: number, from: number, to: number) => colors.slice(Math.max(0, i + from), Math.max(0, Math.min(colors.length, i + to)))
  const found: { i: number; pos: number; step: number; w: number; de: string; a: string }[] = []
  for (let i = 1; i < raw.length - 1; i++) {
    const g = (smooth[i + 1] - smooth[i - 1]) / 2
    const g0 = i > 1 ? Math.abs(smooth[i] - smooth[i - 2]) / 2 : 0
    const g1 = i < raw.length - 2 ? Math.abs(smooth[i + 2] - smooth[i]) / 2 : 0
    if (Math.abs(g) < 2 || Math.abs(g) < g0 || Math.abs(g) < g1) continue
    const before = window(i, -12, -4)
    const after = window(i, 5, 13)
    if (before.length < 3 || after.length < 3) continue
    const [lo, hi] = [median(before), median(after)]
    const step = hi - lo
    if (Math.abs(step) < threshold) continue
    const cross = (level: number, near: number) => {
      let best = NaN
      for (let j = Math.max(0, i - 10); j < Math.min(raw.length - 1, i + 10); j++)
        if ((raw[j] - level) * (raw[j + 1] - level) <= 0 && raw[j] !== raw[j + 1]) {
          const p = j + (level - raw[j]) / (raw[j + 1] - raw[j])
          if (Number.isNaN(best) || Math.abs(p - near) < Math.abs(best - near)) best = p
        }
      return best
    }
    const mid = cross(lo + step / 2, i)
    if (Number.isNaN(mid)) continue
    const w = Math.abs(cross(lo + 0.9 * step, mid + 1) - cross(lo + 0.1 * step, mid - 1))
    const mean = (list: number[][]) => [0, 1, 2].map((c) => median(list.map((v) => v[c])))
    found.push({ i, pos: start + mid + 0.5, step, w, de: hex(mean(colorWindow(i, -12, -4))), a: hex(mean(colorWindow(i, 5, 13))) })
  }
  // Un mismo borde se ve en varios píxeles seguidos: se queda el salto más grande de cada grupo.
  const kept = found.filter((e) => !found.some((o) => o !== e && Math.abs(o.pos - e.pos) < 4 && (Math.abs(o.step) > Math.abs(e.step) || (Math.abs(o.step) === Math.abs(e.step) && o.i < e.i))))
  return kept
    .sort((a, b) => Math.abs(b.step) - Math.abs(a.step))
    .slice(0, 30)
    .sort((a, b) => a.pos - b.pos)
    .map((e) => ({
      en: round(e.pos / size, 5),
      px: round(e.pos),
      de: e.de,
      a: e.a,
      salto: round(e.step, 1),
      ...(Number.isFinite(e.w) ? { difuminadoPx: round(e.w, 1), desenfoque: round(sigmaOf(e.w) / f.height, 5) } : {}),
    }))
}

function edgesFit(frames: Cuadro[], zona: string | undefined, vertical: boolean, canal: Canal, threshold: number) {
  return {
    que: 'bordes',
    direccion: vertical ? 'vertical' : 'horizontal',
    cuadros: frames.map((f) => ({ cuadro: f.cuadro, segundo: f.segundo, bordes: edgesOf(f, zoneOf(zona, f), vertical, canal, threshold) })),
    uso: `«en» es la posición del borde de 0 a 1 (${vertical ? 'y' : 'x'}), donde el color pasa por la mitad del salto; «de» y «a», los colores a cada lado. «desenfoque» va en propiedades.desenfoque de la capa que hace ese borde. Para un borde concreto, una zona estrecha que lo cruce (p. ej. una columna de 0,02 de ancho).`,
  }
}

// ─────────────── La herramienta ───────────────

export interface Pedido {
  que?: string
  cuadros?: number[]
  segundos?: number[]
  zona?: string
  direccion?: string
  canal?: string
  tolerancia?: number
  umbral?: number
  maximo?: number
  grosor?: number
  curva?: string
}

/** Cómo pasan las claves de un cuadro medido al siguiente. */
interface Paso {
  curva: 'mantener' | 'constante'
  /** El segundo de la clave de un cuadro medido. */
  en: (f: Pick<Cuadro, 'cuadro' | 'segundo'>) => number
}

const PASOS = ['mantener', 'constante'] as const

export function fit(file: string, how: Pedido): unknown {
  const que = (how.que ?? '') as Que
  if (!QUE.includes(que)) fail(`«que» es ${QUE.join(', ')}.`)
  const canal = (how.canal ?? 'luz') as Canal
  if (!CANALES.includes(canal)) fail(`«canal» es ${CANALES.join(', ')}.`)
  if (how.direccion !== undefined && !['vertical', 'horizontal'].includes(how.direccion)) fail('«direccion» es vertical (de arriba abajo) u horizontal (de izquierda a derecha).')
  const fps = fpsOf(file)
  const numbers = how.cuadros ?? (how.segundos ?? []).map((s) => frameNumber(s, fps))
  const list = [...new Set(numbers.length ? numbers : [0])].map((n) => Math.round(n))
  if (list.some((n) => n < 0)) fail('Los cuadros se cuentan desde 0.')
  if (list.length > MAS_CUADROS) fail(`Como mucho ${MAS_CUADROS} cuadros de una vez: usa los de primecut_cadencia (uno por imagen).`)
  const curva = (how.curva ?? 'mantener') as Paso['curva']
  if (!PASOS.includes(curva)) fail('«curva» es mantener (cada imagen quieta hasta la siguiente, para los cuadros de primecut_cadencia) o constante (repartido entre cuadros sueltos de un movimiento continuo).')
  // «mantener» salta medio cuadro antes de cada imagen: así cada cuadro entero cae dentro de la suya aunque el segundo se redondee.
  const paso: Paso = { curva, en: (f) => (curva === 'mantener' && fps > 0 ? round(Math.max(0, (f.cuadro - 0.5) / fps), 4) : f.segundo) }
  const size = videoInfo(file)
  const frames = list.map((n) => rgbFrame(file, n, size))
  const vertical = how.direccion !== 'horizontal'
  if (que === 'degradado') return gradientFit(frames, how.zona, vertical, how.tolerancia ?? 2, Math.max(1, Math.round(how.maximo ?? 12)), paso)
  if (que === 'circulo') return circleFit(frames, how.zona, canal, paso, how.umbral)
  if (que === 'lineas') return linesFit(frames, how.zona, how.direccion, how.umbral ?? 3, Math.max(1, Math.round(how.grosor ?? 3)))
  return edgesFit(frames, how.zona, vertical, canal, how.umbral ?? 16)
}
