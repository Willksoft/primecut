/**
 * Seguir lo que se ve en el video de referencia cuadro a cuadro: se leen varios cuadros por segundo
 * de una sola pasada, se miden y cada figura se enlaza con la del cuadro anterior. De ahí salen las
 * pistas (cuándo entra, por dónde pasa, cuándo se va), los fondos por tramos y los campos de puntos.
 */
import { spawnSync } from 'node:child_process'
import { UsageError } from './core.ts'
import { analyze, blobs, type Analysis, type Found, type Frame, type Shape } from './measure.ts'
import { cropFilter, fpsOf, seekArgs, tool, videoInfo } from './video.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)] ?? 0

export interface Cuadros {
  fps: number
  width: number
  height: number
  /** Ancho / alto de lo que se mira: una unidad de «ancho» o «alto» es el alto entero. */
  aspect: number
  frame: Frame
  data: Buffer
  count: number
}

/** Todos los cuadros que hacen falta, en crudo y de una sola pasada de FFmpeg. */
export function readFrames(reference: string, options: { recorte?: string; fps?: number; ancho?: number; desde?: number; segundos?: number } = {}): Cuadros {
  const info = videoInfo(reference)
  const parts = options.recorte?.split(',').map(Number)
  const [cw, ch] = parts && parts.length === 4 && parts.every(Number.isFinite) ? [parts[2], parts[3]] : [1, 1]
  const cropWidth = Math.max(2, Math.round(info.ancho * cw))
  const cropHeight = Math.max(2, Math.round(info.alto * ch))
  const length = Math.max(0.2, info.segundosDeImagen)
  // En un video largo se miran menos cuadros por segundo: la memoria no crece sin freno.
  const fps = options.fps ?? Math.max(1.5, Math.min(6, 420 / length))
  const width = Math.max(120, Math.min(options.ancho ?? 400, cropWidth))
  const height = Math.max(2, Math.round((width * cropHeight) / cropWidth / 2) * 2)
  const filters = [...(options.recorte ? cropFilter(options.recorte) : []), `fps=${fps}:round=up`, `scale=${width}:${height}`].join(',')
  const window_ = options.desde === undefined ? [] : [...seekArgs(options.desde, info.fotogramasPorSegundo), '-t', String(options.segundos ?? 1)]
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', ...window_, '-i', reference, '-an', '-vf', filters, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 1024 * 1024 * 1024 })
  const size = width * height * 3
  const count = Math.floor((out.stdout?.length ?? 0) / size)
  if (out.status !== 0 || !count) throw new UsageError(`No pude leer los cuadros de ${reference}.`)
  const frame: Frame = { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth, cropHeight, fullHeight: cropHeight }
  return { fps, width, height, aspect: cropWidth / cropHeight, frame, data: out.stdout, count }
}

/** Un solo cuadro (de una imagen, o del segundo `at` de un video) a todo su tamaño, para ver el detalle. */
export function readImage(file: string, like: Cuadros, at?: number, recorte?: string): Cuadros {
  const filters = [...(recorte ? cropFilter(recorte) : []), `scale=${like.width}:${like.height}`].join(',')
  const seek = at === undefined ? [] : seekArgs(at, fpsOf(file))
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', ...seek, '-i', file, '-frames:v', '1', '-vf', filters, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 64 * 1024 * 1024 })
  if (out.status !== 0 || (out.stdout?.length ?? 0) < like.width * like.height * 3) throw new UsageError(`No pude leer ${file}.`)
  return { ...like, data: out.stdout, count: 1 }
}

export const frameBytes = (c: Cuadros, i: number): Buffer => {
  const size = c.width * c.height * 3
  const at = Math.max(0, Math.min(c.count - 1, i))
  return c.data.subarray(at * size, (at + 1) * size)
}

/** Cuánto cambia de un cuadro a otro (media por canal, de 0 a 255). */
export function frameDifference(c: Cuadros, a: number, b: number): number {
  const x = frameBytes(c, a)
  const y = frameBytes(c, b)
  let sum = 0
  let n = 0
  for (let i = 0; i < x.length; i += 12) {
    sum += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2])
    n += 3
  }
  return sum / Math.max(1, n)
}

export const rgbOf = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
export const hexOf = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
export const colorDistance = (a: string, b: string) => {
  const [x, y] = [rgbOf(a), rgbOf(b)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}
export const luminance = (color: string) => {
  const [r, g, b] = rgbOf(color)
  return 0.299 * r + 0.587 * g + 0.114 * b
}

export interface Muestra extends Analysis {
  en: number
}

/**
 * Sobre un fondo de color o degradado las tarjetas blancas no se separan solas: se buscan aparte y
 * se añaden a lo medido.
 */
function withWhites(c: Cuadros, i: number, found: Analysis): Analysis {
  if (luminance(found.fondo) > 222) return found
  const white = blobs(frameBytes(c, i), c.width, c.height, c.frame, (r, g, b) => r > 240 && g > 240 && b > 240, 0.003)
  white.elementos.forEach((e, k) => {
    if (white.llenos[k] < 0.6 || e.ancho * e.alto > 0.5) return
    if (found.elementos.some((o) => Math.abs(o.x - e.x) < 0.025 && Math.abs(o.y - e.y) < 0.025 && Math.abs(o.alto - e.alto) < e.alto * 0.25)) return
    found.elementos.push({ ...e, n: found.elementos.length + 1 })
    found.llenos.push(white.llenos[k])
  })
  return found
}

export function samples(c: Cuadros): Muestra[] {
  return Array.from({ length: c.count }, (_, i) => ({ en: round(i / c.fps), ...withWhites(c, i, analyze(frameBytes(c, i), c.width, c.height, c.frame, { areaMinima: 0.0006, maximo: 40 })) }))
}

export interface Punto {
  en: number
  x: number
  y: number
  ancho: number
  alto: number
  color: string
  /** Cuánto contrasta con el fondo: baja mientras entra o se va fundiendo. */
  fuerza: number
  esquinas: number
  lleno: number
  tipo: Shape
  /** Estaba dentro de otra figura. */
  dentro: boolean
}

export interface Pista {
  puntos: Punto[]
}

const pointOf = (m: Muestra, e: Found, i: number): Punto => ({
  en: m.en, x: e.x, y: e.y, ancho: e.ancho, alto: e.alto, color: e.colorDominante,
  fuerza: round(colorDistance(e.colorDominante, m.fondo), 1), esquinas: e.esquinas, lleno: m.llenos[i] ?? 1, tipo: e.tipo, dentro: e.dentroDe !== undefined,
})

/** Cuánto se parecen dos apariciones (menos es más); `undefined` si no pueden ser la misma figura. */
function cost(last: Punto, next: Punto, aspect: number, reach: number): number | undefined {
  const distance = Math.hypot((next.x - last.x) * aspect, next.y - last.y)
  const scale = Math.max(0.06, (last.ancho + last.alto) / 2)
  if (distance > Math.max(reach, scale * 0.6)) return undefined
  const sizes = Math.abs(Math.log(next.ancho / Math.max(0.001, last.ancho))) + Math.abs(Math.log(next.alto / Math.max(0.001, last.alto)))
  if (sizes > 1.1) return undefined
  const color = colorDistance(last.color, next.color)
  // Una letra negra y la tarjeta blanca que la envuelve comparten centro, pero no son lo mismo.
  if (color > 150 || (color > 70 && sizes > 0.6)) return undefined
  return distance / scale + sizes + color / 150
}

/**
 * Cuánto se ha desplazado todo a la vez (una lista que se desliza): el salto en el que coinciden
 * tres figuras o más del mismo tamaño y color, siempre que sean más que las que no se han movido.
 */
export function sharedShift(before: Punto[], after: Punto[], aspect: number): { x: number; y: number } | undefined {
  const moves = before.flatMap((last, a) =>
    after.flatMap((next, b) => {
      const alike = colorDistance(last.color, next.color) < 25 && Math.abs(Math.log(next.ancho / Math.max(0.001, last.ancho))) + Math.abs(Math.log(next.alto / Math.max(0.001, last.alto))) < 0.25
      const move = { a, b, x: next.x - last.x, y: next.y - last.y }
      return alike && Math.hypot(move.x * aspect, move.y) < 0.35 ? [move] : []
    }),
  )
  const supporters = (x: number, y: number) => {
    const near = moves.filter((m) => Math.hypot((m.x - x) * aspect, m.y - y) < 0.015)
    return Math.min(new Set(near.map((m) => m.a)).size, new Set(near.map((m) => m.b)).size)
  }
  const still = supporters(0, 0)
  let best: { x: number; y: number; n: number } | undefined
  for (const move of moves) {
    if (Math.hypot(move.x * aspect, move.y) < 0.03) continue
    const n = supporters(move.x, move.y)
    if (n >= 3 && n > still && n > (best?.n ?? 0)) best = { x: move.x, y: move.y, n }
  }
  return best && { x: best.x, y: best.y }
}

/** Enlaza las figuras de un cuadro con las del anterior; se perdona un cuadro sin verla. */
export function followShapes(list: Muestra[], aspect: number, how: { alcance?: number; breves?: boolean } = {}): Pista[] {
  const done: Pista[] = []
  let open: { track: Pista; seen: number }[] = []
  list.forEach((sample, index) => {
    const found = sample.elementos
      .map((e, i) => ({ e, i }))
      // Lo que llena casi todo el cuadro es el fondo (o su degradado), no una figura.
      .filter(({ e }) => e.tipo !== 'texto' && e.ancho * e.alto >= 0.0012 && !(e.ancho >= aspect * 0.93 && e.alto >= 0.83))
      .map(({ e, i }) => pointOf(sample, e, i))
    const shift = sharedShift(open.map((entry) => entry.track.puntos.at(-1)!), found, aspect)
    // Se prueba donde estaba y, si todo se desliza, donde le tocaría estar.
    const linked = (last: Punto, next: Punto) => {
      const spots = shift ? [last, { ...last, x: last.x + shift.x, y: last.y + shift.y }] : [last]
      const values = spots.map((spot) => cost(spot, next, aspect, how.alcance ?? 0.12)).filter((v): v is number => v !== undefined)
      return values.length ? Math.min(...values) : undefined
    }
    const pairs = open
      .flatMap((entry, a) => found.map((point, b) => ({ a, b, value: linked(entry.track.puntos.at(-1)!, point) })))
      .filter((p): p is { a: number; b: number; value: number } => p.value !== undefined)
      .sort((x, y) => x.value - y.value)
    const used = new Set<number>()
    const taken = new Set<number>()
    for (const { a, b } of pairs) {
      if (used.has(a) || taken.has(b)) continue
      used.add(a)
      taken.add(b)
      open[a].track.puntos.push(found[b])
      open[a].seen = index
    }
    found.forEach((point, b) => {
      if (!taken.has(b)) open.push({ track: { puntos: [point] }, seen: index })
    })
    done.push(...open.filter((entry) => index - entry.seen > 1).map((entry) => entry.track))
    open = open.filter((entry) => index - entry.seen <= 1)
  })
  done.push(...open.map((entry) => entry.track))
  // Lo visto un instante es ruido, salvo que sea grande (y, si salió en un solo cuadro, macizo).
  return done.filter((t) => {
    const [first] = t.puntos
    const area = first.ancho * first.alto
    return t.puntos.length >= 3 || (t.puntos.length === 2 && (how.breves || area >= 0.012)) || (area >= 0.05 && first.lleno >= 0.8)
  })
}

/** El color de una esquina del cuadro (0 o 1 en cada eje). */
function cornerColor(c: Cuadros, i: number, right: number, down: number): string {
  const data = frameBytes(c, i)
  const [w, h] = [Math.max(2, Math.round(c.width * 0.08)), Math.max(2, Math.round(c.height * 0.08))]
  const channels: number[][] = [[], [], []]
  for (let y = down ? c.height - h : 0; y < (down ? c.height : h); y++)
    for (let x = right ? c.width - w : 0; x < (right ? c.width : w); x++) {
      const at = (y * c.width + x) * 3
      for (let k = 0; k < 3; k++) channels[k].push(data[at + k])
    }
  return hexOf(median(channels[0]), median(channels[1]), median(channels[2]))
}

const mixed = (a: string, b: string) => {
  const [x, y] = [rgbOf(a), rgbOf(b)]
  return hexOf((x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2)
}

/** Los dos colores y el ángulo del degradado que mejor explica las cuatro esquinas. */
function gradient(c: Cuadros, i: number): { color: string; color2: string; angulo: number } | undefined {
  const [tl, tr, bl, br] = [cornerColor(c, i, 0, 0), cornerColor(c, i, 1, 0), cornerColor(c, i, 0, 1), cornerColor(c, i, 1, 1)]
  const options = [
    { color: mixed(tl, tr), color2: mixed(bl, br), angulo: 90 },
    { color: mixed(tl, bl), color2: mixed(tr, br), angulo: 0 },
    { color: tl, color2: br, angulo: 45 },
    { color: tr, color2: bl, angulo: 135 },
  ].sort((a, b) => colorDistance(b.color, b.color2) - colorDistance(a.color, a.color2))
  return colorDistance(options[0].color, options[0].color2) > 28 ? options[0] : undefined
}

export interface Fondo {
  desde: number
  hasta: number
  color: string
  /** El otro color y el ángulo, si el fondo es un degradado. */
  color2?: string
  angulo?: number
}

/** El fondo por tramos: se corta cuando cambia de color; lo que dura un suspiro se pega al siguiente. */
export function backgrounds(list: Muestra[], c: Cuadros, total: number): Fondo[] {
  const runs: { from: number; to: number }[] = []
  for (let i = 0; i < list.length; i++) {
    const run = runs.at(-1)
    if (run && colorDistance(list[Math.floor((run.from + run.to) / 2)].fondo, list[i].fondo) < 26) run.to = i
    else runs.push({ from: i, to: i })
  }
  for (let i = 0; i < runs.length && runs.length > 1; i++) {
    if (runs[i].to - runs[i].from + 1 >= Math.max(2, c.fps * 0.4)) continue
    if (i + 1 < runs.length) runs[i + 1].from = runs[i].from
    else runs[i - 1].to = runs[i].to
    runs.splice(i--, 1)
  }
  const out: Fondo[] = []
  runs.forEach((run, n) => {
    const middle = Math.floor((run.from + run.to) / 2)
    const made: Fondo = {
      // El cambio cae entre el último cuadro de un fondo y el primero del siguiente.
      desde: n ? round((run.from - 0.5) / c.fps, 2) : 0,
      hasta: n === runs.length - 1 ? round(total, 2) : round((run.to + 0.5) / c.fps, 2),
      ...(gradient(c, middle) ?? { color: list[middle].fondo }),
    }
    const last = out.at(-1)
    if (last && !last.color2 && !made.color2 && colorDistance(last.color, made.color) < 14) last.hasta = made.hasta
    else out.push(made)
  })
  return out
}

/** Cuánto antes y después del corte medido se mira cuadro a cuadro. */
const AROUND = 0.25

/**
 * El segundo del primer cuadro de la escena nueva cerca de `near`, mirando 30 cuadros por segundo.
 * Solo responde si hay un salto claro: en un fundido o un barrido se queda con lo medido.
 */
export function exactCut(reference: string, near: number, recorte?: string): number | undefined {
  const fps = 30
  const start = Math.max(0, Math.floor((near - AROUND) * fps) / fps)
  const c = readFrames(reference, { recorte, fps, ancho: 120, desde: start, segundos: AROUND * 2 })
  const jumps = Array.from({ length: Math.max(0, c.count - 1) }, (_, i) => frameDifference(c, i, i + 1))
  const most = Math.max(0, ...jumps)
  if (most < 20 || most < median(jumps) * 4) return undefined
  let first = jumps.indexOf(most) + 1
  // El salto mayor puede ser algo que entra después: manda el primer cuadro cuyas esquinas ya son las nuevas.
  const corners = (i: number) => [0, 1].flatMap((right) => [0, 1].map((down) => cornerColor(c, i, right, down)))
  const apart = (a: string[], b: string[]) => a.reduce((sum, color, k) => sum + colorDistance(color, b[k]), 0)
  const [old, next] = [corners(0), corners(c.count - 1)]
  if (apart(old, next) >= 60) {
    const turned = Array.from({ length: c.count }, (_, i) => i).find((i) => apart(corners(i), next) < apart(corners(i), old))
    if (turned !== undefined && turned > 0) first = Math.min(first, turned)
  }
  // Hacia abajo: la capa que empieza ahí ya se ve en ese cuadro.
  return Math.floor((start + first / fps) * 100 + 0.01) / 100
}

/** Afina los cortes de los fondos al cuadro; devuelve los que se movieron. */
export function sharpenCuts(reference: string, fondos: Fondo[], recorte?: string): { antes: number; ahora: number }[] {
  const moved: { antes: number; ahora: number }[] = []
  for (let i = 1; i < fondos.length; i++) {
    const before = fondos[i].desde
    const found = exactCut(reference, before, recorte)
    if (found === undefined || found === before || Math.abs(found - before) > 0.2 || found <= fondos[i - 1].desde || found >= fondos[i].hasta) continue
    fondos[i].desde = found
    fondos[i - 1].hasta = found
    moved.push({ antes: before, ahora: found })
  }
  return moved
}

/** Donde acababa algo en un corte que se afinó hacia antes, acaba ahora en él: no tapa la escena nueva. */
export function endAt(end: number, moved: { antes: number; ahora: number }[]): number {
  const cut = moved.find((m) => m.ahora < m.antes && end > m.ahora && end <= m.antes + 0.01)
  return cut ? cut.ahora : end
}

export interface Puntos {
  desde: number
  hasta: number
  /** Con una nube de luz detrás (o casi a oscuras). */
  nube: boolean
  /** Cuánta luz hay en el centro en cada momento: la nube se enciende y se apaga. */
  luz: { en: number; luz: number }[]
}

/** Tramos con muchos puntos sueltos sobre oscuro: un campo de puntos o un cielo de estrellas. */
export function dotSpans(list: Muestra[], c: Cuadros): Puntos[] {
  const found: (Puntos & { most: number })[] = []
  list.forEach((sample, i) => {
    // Con pocos puntos el tramo sigue; para contar como campo, alguna vez tiene que haber muchos.
    if (sample.motas < 8 || luminance(sample.fondo) > 70) return
    const middle = tones(c, i, { x: 0.5, y: 0.5, ancho: c.aspect * 0.4, alto: 0.4 })
    const light = round(middle.reduce((sum, t) => sum + luminance(t.color) * t.n, 0) / Math.max(1, middle.reduce((sum, t) => sum + t.n, 0)), 1)
    const until = round(sample.en + 0.5 / c.fps, 2)
    let span = found.at(-1)
    if (!span || sample.en - span.hasta > 0.6) {
      span = { desde: round(Math.max(0, sample.en - 0.5 / c.fps), 2), hasta: until, nube: false, luz: [], most: 0 }
      found.push(span)
    }
    span.hasta = until
    span.luz.push({ en: sample.en, luz: light })
    span.most = Math.max(span.most, sample.motas)
  })
  return found.filter((span) => span.hasta - span.desde >= 0.8 && span.most >= 25).map(({ most: _, ...span }) => ({ ...span, nube: span.luz.some((l) => l.luz >= 30) }))
}

export interface Caja {
  x: number
  y: number
  ancho: number
  alto: number
}

/** Los límites en píxeles de una caja dada en las unidades de las capas. */
function pixels(c: Cuadros, box: Caja) {
  const w = (box.ancho / c.aspect) * c.width
  const h = box.alto * c.height
  const clamp = (v: number, most: number) => Math.max(0, Math.min(most, Math.round(v)))
  return { left: clamp(box.x * c.width - w / 2, c.width - 1), right: clamp(box.x * c.width + w / 2, c.width), top: clamp(box.y * c.height - h / 2, c.height - 1), bottom: clamp(box.y * c.height + h / 2, c.height) }
}

interface Tono {
  color: string
  n: number
}

/** Los colores de una caja, agrupados (de más a menos presente). Con `redonda`, solo su círculo. */
export function tones(c: Cuadros, i: number, box: Caja, round_ = false): Tono[] {
  const data = frameBytes(c, i)
  const p = pixels(c, box)
  const found = new Map<number, { n: number; r: number; g: number; b: number }>()
  const [cx, cy, rx, ry] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2, Math.max(1, (p.right - p.left) / 2), Math.max(1, (p.bottom - p.top) / 2)]
  for (let y = p.top; y < p.bottom; y++)
    for (let x = p.left; x < p.right; x++) {
      if (round_ && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 0.85) continue
      const at = (y * c.width + x) * 3
      const key = ((data[at] >> 5) << 6) | ((data[at + 1] >> 5) << 3) | (data[at + 2] >> 5)
      const tone = found.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
      tone.n++
      tone.r += data[at]
      tone.g += data[at + 1]
      tone.b += data[at + 2]
      found.set(key, tone)
    }
  return [...found.values()].sort((a, b) => b.n - a.n).map((t) => ({ color: hexOf(t.r / t.n, t.g / t.n, t.b / t.n), n: t.n }))
}

/** El color de la letra dentro de una caja de texto y cuánto la llena (para saber lo gruesa que es). */
export function inkOf(c: Cuadros, i: number, box: Caja): { color: string; densidad: number; detras: string } {
  const around = tones(c, i, { ...box, ancho: box.ancho * 1.12, alto: box.alto * 1.5 })
  const behind = around[0]?.color ?? '#000000'
  const inside = tones(c, i, box)
  const total = inside.reduce((sum, t) => sum + t.n, 0)
  const marked = inside.filter((t) => colorDistance(t.color, behind) > 60)
  const best = [...marked].sort((a, b) => b.n * colorDistance(b.color, behind) ** 3 - a.n * colorDistance(a.color, behind) ** 3)[0]
  const dense = marked.reduce((sum, t) => sum + t.n, 0) / Math.max(1, total)
  return { color: best?.color ?? (luminance(behind) > 128 ? '#111111' : '#ffffff'), densidad: round(dense, 2), detras: behind }
}

/**
 * El color de la caja de un rótulo con fondo propio (como los de Instagram o TikTok: una caja lisa
 * justo detrás de cada línea), si la tiene: detrás de la letra manda un color que a los dos lados,
 * pasado el margen de la caja, ya no está.
 */
export function boxBehind(c: Cuadros, i: number, box: Caja): string | undefined {
  const near = tones(c, i, { ...box, ancho: box.ancho * 1.08, alto: box.alto * 1.3 })
  const total = near.reduce((sum, t) => sum + t.n, 0)
  const behind = near[0]
  if (!behind || behind.n < total * 0.45) return undefined
  // A una letra de distancia del borde del texto: fuera del margen de la caja, si la hay.
  const step = box.ancho / 2 + box.alto * 1.1
  const sides = [-1, 1]
    .map((k) => ({ x: box.x + (k * step) / c.aspect, y: box.y, ancho: box.alto * 0.6, alto: box.alto * 0.8 }))
    .filter((s) => s.x - s.ancho / c.aspect / 2 > 0 && s.x + s.ancho / c.aspect / 2 < 1)
  const outside = sides.flatMap((s) => tones(c, i, s).slice(0, 1).map((t) => t.color))
  return outside.length && outside.every((color) => colorDistance(color, behind.color) > 70) ? behind.color : undefined
}

/**
 * El grosor del trazo de un rótulo respecto a la altura de su tinta: área entre contorno, contando
 * los bordes suavizados. No depende del ancho de la letra ni de lo holgada que sea la caja leída, y
 * un cuadro algo borroso mide lo mismo. 0 si no hay contraste para medir.
 */
export function strokeOf(c: Cuadros, i: number, box: Caja): number {
  const { color, detras } = inkOf(c, i, box)
  const [ink, behind] = [rgbOf(color), rgbOf(detras)]
  const contrast = Math.hypot(ink[0] - behind[0], ink[1] - behind[1], ink[2] - behind[2])
  if (contrast < 50) return 0
  const data = frameBytes(c, i)
  const p = pixels(c, box)
  const [w, h] = [p.right - p.left, p.bottom - p.top]
  if (w < 3 || h < 3) return 0
  const cover = new Float32Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const at = ((y + p.top) * c.width + x + p.left) * 3
      const far = Math.hypot(data[at] - behind[0], data[at + 1] - behind[1], data[at + 2] - behind[2])
      cover[y * w + x] = Math.min(1, far / contrast)
    }
  let area = 0
  let edge = 0
  let top = h
  let bottom = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = cover[y * w + x]
      area += v
      edge += Math.abs(v - (x ? cover[y * w + x - 1] : 0)) + Math.abs(v - (y ? cover[(y - 1) * w + x] : 0))
      if (v < 0.5) continue
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  return edge > 0 && bottom > top ? area / edge / (bottom - top + 1) : 0
}

/** Los tramos rectos de una serie: quita los puntos que la recta entre sus vecinos ya explica. */
export function simplify(series: { en: number; v: number[] }[], tolerance: number): { en: number; v: number[] }[] {
  if (series.length <= 2) return series
  const first = series[0]
  const last = series.at(-1)!
  let worst = 0
  let at = 0
  for (let i = 1; i < series.length - 1; i++) {
    const k = (series[i].en - first.en) / Math.max(1e-6, last.en - first.en)
    const off = Math.max(...series[i].v.map((v, j) => Math.abs(v - (first.v[j] + (last.v[j] - first.v[j]) * k))))
    if (off > worst) {
      worst = off
      at = i
    }
  }
  if (worst <= tolerance) return [first, last]
  return [...simplify(series.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(series.slice(at), tolerance)]
}
