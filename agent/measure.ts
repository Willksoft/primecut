/**
 * Medir una referencia (video o imagen) sin adivinar: separa del fondo lo que se distingue y dice,
 * para cada elemento, dónde está, cuánto mide (en las unidades de las capas) y de qué color es.
 * Los píxeles se leen crudos con FFmpeg: sin dependencias y sin abrir ninguna ventana.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { UsageError } from './core.ts'
import { cropFilter, fpsOf, seekArgs, tool, videoInfo, workFolder } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}
const round = (v: number, digits = 4) => Math.round(v * 10 ** digits) / 10 ** digits

export type Shape = 'circulo' | 'tarjeta' | 'linea' | 'texto' | 'forma'

export interface Found {
  n: number
  x: number
  y: number
  ancho: number
  alto: number
  colorMedio: string
  colorDominante: string
  esquinas: number
  tipo: Shape
  /** El número de la tarjeta o caja que lo contiene. */
  dentroDe?: number
  /** Sin filo: un resplandor o una mancha desenfocada (su tamaño depende de dónde se corte). */
  suave?: true
}

export interface MeasureResult {
  archivo: string
  en: number
  ancho: number
  alto: number
  fondo: string
  elementos: Found[]
  imagenes: string[]
  nota: string
}

interface Region {
  /** Su número en la lista de `regions` (el de la primera, si se juntaron letras). */
  id: number
  minX: number
  maxX: number
  minY: number
  maxY: number
  count: number
  r: number
  g: number
  b: number
  parts: number
  hist: Map<number, number>
}

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`

const bin = (r: number, g: number, b: number) => ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
const binColor = (value: number) => [(value >> 8) * 17, ((value >> 4) & 15) * 17, (value & 15) * 17] as const

/** Cuánto tiene que cambiar un píxel: [suma de los tres canales, canal que más cambia]. */
type Threshold = readonly [number, number]
type Color = readonly [number, number, number]
/** Sobre un fondo con degradado o ruido hace falta un cambio claro. */
const STRICT: Threshold = [42, 22]
/** Sobre un color liso se ven también las tarjetas blancas sobre gris claro. */
const SOFT: Threshold = [24, 9]
/** Dentro de una tarjeta el color es uniforme: una caja apenas más oscura ya cuenta. */
const INNER: Threshold = [16, 5]

/** Un píxel se distingue de un color cuando cambia bastante (no por una sombra suave). */
const different = (r: number, g: number, b: number, base: readonly [number, number, number], [sum, one]: Threshold) => {
  const dr = Math.abs(r - base[0])
  const dg = Math.abs(g - base[1])
  const db = Math.abs(b - base[2])
  return dr + dg + db > sum && Math.max(dr, dg, db) > one
}

/** ¿El borde del cuadro es de un color liso? */
function flatBorder(data: Buffer, width: number, height: number, base: readonly [number, number, number]): boolean {
  const border = Math.max(1, Math.round(Math.min(width, height) * 0.035))
  let all = 0
  let same = 0
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (x >= border && y >= border && x < width - border && y < height - border) continue
      const at = (y * width + x) * 3
      all++
      if (Math.abs(data[at] - base[0]) <= 4 && Math.abs(data[at + 1] - base[1]) <= 4 && Math.abs(data[at + 2] - base[2]) <= 4) same++
    }
  return same >= all * 0.8
}

/** El color que más se repite en el borde (el fondo suele seguir por los lados). */
function background(data: Buffer, width: number, height: number): [number, number, number] {
  const border = Math.max(1, Math.round(Math.min(width, height) * 0.035))
  const count = new Map<number, { n: number; r: number; g: number; b: number }>()
  const add = (at: number) => {
    const r = data[at]
    const g = data[at + 1]
    const b = data[at + 2]
    const key = bin(r, g, b)
    const found = count.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    found.n++
    found.r += r
    found.g += g
    found.b += b
    count.set(key, found)
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) if (x < border || y < border || x >= width - border || y >= height - border) add((y * width + x) * 3)
  const best = [...count.values()].sort((a, b) => b.n - a.n)[0]
  return best ? [best.r / best.n, best.g / best.n, best.b / best.n] : [0, 0, 0]
}

/** Los grupos de píxeles que se tocan, con su caja y su color; en `labels`, el de cada píxel (`id + 1`). */
function regions(mask: Uint8Array, width: number, height: number, data: Buffer, labels?: Int32Array): Region[] {
  const seen = new Uint8Array(mask.length)
  const found: Region[] = []
  const stack: number[] = []
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue
    const region: Region = { id: found.length, minX: width, maxX: -1, minY: height, maxY: -1, count: 0, r: 0, g: 0, b: 0, parts: 1, hist: new Map() }
    seen[start] = 1
    stack.push(start)
    while (stack.length) {
      const at = stack.pop()!
      const x = at % width
      const y = (at - x) / width
      if (labels) labels[at] = region.id + 1
      region.count++
      region.minX = Math.min(region.minX, x)
      region.maxX = Math.max(region.maxX, x)
      region.minY = Math.min(region.minY, y)
      region.maxY = Math.max(region.maxY, y)
      const r = data[at * 3]
      const g = data[at * 3 + 1]
      const b = data[at * 3 + 2]
      region.r += r
      region.g += g
      region.b += b
      const key = bin(r, g, b)
      region.hist.set(key, (region.hist.get(key) ?? 0) + 1)
      const near = [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, y > 0 ? at - width : -1, y < height - 1 ? at + width : -1]
      for (const next of near) {
        if (next >= 0 && mask[next] && !seen[next]) {
          seen[next] = 1
          stack.push(next)
        }
      }
    }
    found.push(region)
  }
  return found
}

const widthOf = (r: Region) => r.maxX - r.minX + 1
const heightOf = (r: Region) => r.maxY - r.minY + 1
const areaOf = (r: Region) => widthOf(r) * heightOf(r)

/** Las letras sueltas de una misma línea se juntan en una caja de texto. */
function mergeText(regions_: Region[], width: number, height: number): Region[] {
  const parent = regions_.map((_, i) => i)
  const root = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  const join = (a: number, b: number) => {
    const [ra, rb] = [root(a), root(b)]
    if (ra !== rb) parent[rb] = ra
  }
  // Una línea de texto es baja (letras o palabras enteras); un titular grande solo se junta letra a letra.
  const low = (r: Region) => heightOf(r) <= height * 0.06
  const letters = regions_.map((r) => r.count <= width * height * 0.02 && (low(r) || (heightOf(r) <= height * 0.2 && widthOf(r) <= Math.min(width * 0.2, heightOf(r) * 2.5))))
  for (let i = 0; i < regions_.length; i++) {
    if (!letters[i]) continue
    for (let j = i + 1; j < regions_.length; j++) {
      if (!letters[j]) continue
      const a = regions_[i]
      const b = regions_[j]
      const [ha, hb] = [heightOf(a), heightOf(b)]
      if (Math.min(ha, hb) / Math.max(ha, hb) < 0.45) continue
      const overlap = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY) + 1
      if (overlap < Math.min(ha, hb) * 0.5) continue
      const gap = a.maxX < b.minX ? b.minX - a.maxX : a.minX > b.maxX ? a.minX - b.maxX : 0
      if (gap > Math.max(ha, hb) * (low(a) && low(b) ? 0.9 : 0.8)) continue
      join(i, j)
    }
  }
  const groups = new Map<number, Region>()
  regions_.forEach((region, i) => {
    const at = root(i)
    const into = groups.get(at)
    if (!into) {
      groups.set(at, { ...region, hist: new Map(region.hist) })
      return
    }
    into.minX = Math.min(into.minX, region.minX)
    into.maxX = Math.max(into.maxX, region.maxX)
    into.minY = Math.min(into.minY, region.minY)
    into.maxY = Math.max(into.maxY, region.maxY)
    into.count += region.count
    into.r += region.r
    into.g += region.g
    into.b += region.b
    into.parts += region.parts
    for (const [key, n] of region.hist) into.hist.set(key, (into.hist.get(key) ?? 0) + n)
  })
  return [...groups.values()]
}

/**
 * Lo que hay dentro de una tarjeta o caja lisa: los píxeles que se distinguen de su color. Se
 * rellena cada fila de lado a lado (así entra el texto del color del fondo) y se deja fuera el filo.
 * Dentro de un resplandor (`glow`, el color de su orilla) solo cuenta lo que se distingue de verdad y
 * tiene filo: su degradado no es una forma.
 */
function inside(parent: Region, mask: Uint8Array, data: Buffer, width: number, height: number, minimum: number, glow?: Color): { regions: Region[]; mask: Uint8Array } {
  const color = glow ?? fillOf(parent, mask, data, width)
  const threshold = glow ? STRICT : INNER
  const spans: [number, number][] = []
  for (let y = parent.minY; y <= parent.maxY; y++) {
    let left = -1
    let right = -2
    for (let x = parent.minX; x <= parent.maxX; x++) {
      if (!mask[y * width + x]) continue
      if (left < 0) left = x
      right = x
    }
    spans.push([left, right])
  }
  const edge = 3
  const sub = new Uint8Array(mask.length)
  for (let row = edge; row < spans.length - edge; row++) {
    const near = [spans[row - edge], spans[row], spans[row + edge]]
    if (near.some(([left]) => left < 0)) continue
    const from = Math.max(...near.map(([left]) => left)) + edge
    const to = Math.min(...near.map(([, right]) => right)) - edge
    for (let x = from; x <= to; x++) {
      const at = (parent.minY + row) * width + x
      if (different(data[at * 3], data[at * 3 + 1], data[at * 3 + 2], color, threshold)) sub[at] = 1
    }
  }
  const labels = glow ? new Int32Array(mask.length) : undefined
  const found = mergeText(regions(sub, width, height, data, labels).filter((r) => r.count >= 3), width, height)
  const sharp = (r: Region) => !labels || r.parts > 1 || areaOf(r) < width * height * 0.01 || edgeOf(r, labels, data, width, height, STRICT).sharpness >= SOFT_EDGE
  return { regions: found.filter((r) => r.count >= minimum && sharp(r)), mask: sub }
}

/**
 * El color exacto de una región: el que más se repite en ella. Con «behind» (textos y líneas), el
 * de la tinta: lo que más pesa contando cuánto contrasta con lo que hay detrás.
 */
function fillOf(region: Region, mask: Uint8Array, data: Buffer, width: number, behind?: readonly [number, number, number]): [number, number, number] {
  const weight = ([key, count]: [number, number]) => {
    if (!behind) return count
    const [r, g, b] = binColor(key)
    return count * ((r - behind[0]) ** 2 + (g - behind[1]) ** 2 + (b - behind[2]) ** 2)
  }
  const chosen = [...region.hist.entries()].sort((a, b) => weight(b) - weight(a))[0]?.[0] ?? 0
  const sum = [0, 0, 0, 0]
  for (let y = region.minY; y <= region.maxY; y++)
    for (let x = region.minX; x <= region.maxX; x++) {
      const at = y * width + x
      if (!mask[at] || bin(data[at * 3], data[at * 3 + 1], data[at * 3 + 2]) !== chosen) continue
      sum[0] += data[at * 3]
      sum[1] += data[at * 3 + 1]
      sum[2] += data[at * 3 + 2]
      sum[3]++
    }
  return sum[3] ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]] : [...binColor(chosen)]
}

/** Radio de las esquinas: cuánto hay que entrar desde la esquina hasta tocar el relleno. */
function cornerRadius(mask: Uint8Array, width: number, region: Region): number {
  const [w, h] = [widthOf(region), heightOf(region)]
  const side = Math.max(2, Math.round(Math.min(w, h) / 2))
  const at = (x: number, y: number) => Boolean(mask[y * width + x])
  const diagonal = (fromX: number, fromY: number, dx: number, dy: number) => {
    for (let i = 0; i < side; i++) if (at(fromX + dx * i, fromY + dy * i)) return i
    return side
  }
  const distances = [
    diagonal(region.minX, region.minY, 1, 1),
    diagonal(region.maxX, region.minY, -1, 1),
    diagonal(region.minX, region.maxY, 1, -1),
    diagonal(region.maxX, region.maxY, -1, -1),
  ]
  const average = distances.reduce((a, b) => a + b, 0) / distances.length
  return Math.max(0, Math.min(1, average / 0.2929 / Math.max(1, Math.min(w, h))))
}

const OUTWARD = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
/** Por debajo de esto, la mancha no tiene filo. */
const SOFT_EDGE = 0.3

/**
 * Cuánto filo tiene una mancha (`sharpness`): lo que cambia el color al cruzar su borde de fuera (de
 * tres píxeles dentro a tres fuera), en partes del cambio con que se separa del fondo (`threshold`).
 * Una tarjeta o un círculo cambian de golpe (1 o más); un resplandor o algo desenfocado cruzan el
 * umbral poco a poco. `rim` es su color justo por dentro de ese borde. `labels` dice de qué mancha
 * es cada píxel (la de `region.id` lleva `id + 1`).
 */
function edgeOf(region: Pick<Region, 'id' | 'minX' | 'maxX' | 'minY' | 'maxY'>, labels: Int32Array, data: Uint8Array, width: number, height: number, threshold: Threshold): { sharpness: number; rim: Color } {
  const own = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && labels[y * width + x] === region.id + 1
  // Lo de fuera es lo que se alcanza desde el borde de su caja: los huecos de dentro (una tarjeta clara
  // sobre un resplandor) tienen su propio filo y no cuentan.
  const left = region.minX - 1
  const top = region.minY - 1
  const w = region.maxX - region.minX + 3
  const h = region.maxY - region.minY + 3
  const outside = new Uint8Array(w * h)
  const stack = [0]
  outside[0] = 1
  while (stack.length) {
    const p = stack.pop()!
    const px = p % w
    const py = (p - px) / w
    for (const [dx, dy] of OUTWARD) {
      const [nx, ny] = [px + dx, py + dy]
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || outside[ny * w + nx] || own(left + nx, top + ny)) continue
      outside[ny * w + nx] = 1
      stack.push(ny * w + nx)
    }
  }
  const at = (x: number, y: number) => (Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))) * 3
  const steps: number[] = []
  const rim: [number[], number[], number[]] = [[], [], []]
  for (let y = region.minY; y <= region.maxY; y++)
    for (let x = region.minX; x <= region.maxX; x++) {
      if (!own(x, y)) continue
      const out = OUTWARD.find(([dx, dy]) => outside[(y + dy - top) * w + (x + dx - left)] === 1)
      // Donde la corta el borde del cuadro no hay filo que medir.
      if (!out || x + out[0] < 0 || y + out[1] < 0 || x + out[0] >= width || y + out[1] >= height) continue
      const a = at(x - out[0] * 3, y - out[1] * 3)
      const b = at(x + out[0] * 3, y + out[1] * 3)
      steps.push(Math.abs(data[a] - data[b]) + Math.abs(data[a + 1] - data[b + 1]) + Math.abs(data[a + 2] - data[b + 2]))
      for (let c = 0; c < 3; c++) rim[c].push(data[a + c])
    }
  if (!steps.length) return { sharpness: 1, rim: [0, 0, 0] }
  // Medianas: un trozo de tarjeta oscura en la orilla no cambia el color del resplandor.
  const middle = (list: number[]) => list.sort((p, q) => p - q)[Math.floor(list.length / 2)]
  return { sharpness: middle(steps) / threshold[0], rim: [middle(rim[0]), middle(rim[1]), middle(rim[2])] }
}

function describe(region: Region, mask: Uint8Array, width: number, regionHeight: number): Shape {
  const [w, h] = [widthOf(region), heightOf(region)]
  const ratio = w / Math.max(1, h)
  const fill = region.count / Math.max(1, areaOf(region))
  const rounded = cornerRadius(mask, width, region)
  if (region.parts > 1 || (fill < 0.5 && ratio >= 1.5 && h <= regionHeight * 0.12)) return 'texto'
  if (ratio >= 0.78 && ratio <= 1.28 && rounded >= 0.28 && fill >= 0.55 && fill <= 0.9) return 'circulo'
  if ((ratio >= 6 || ratio <= 1 / 6) && fill >= 0.55 && rounded < 0.4) return 'linea'
  if (fill >= 0.5 && rounded < 0.35) return 'tarjeta'
  return 'forma'
}

/** Una hoja pequeña con las cajas numeradas, para mirar lo medido. */
function numbered(reference: string, at: number, elements: Found[], source: { width: number; height: number }): string {
  const folder = workFolder(reference)
  const target = join(folder, `medida-${at.toFixed(2)}.jpg`.replaceAll(' ', ''))
  const outWidth = Math.min(720, Math.max(240, source.width))
  const outHeight = Math.max(2, Math.round((source.height * outWidth) / Math.max(1, source.width) / 2) * 2)
  const boxes = elements.map((e) => {
    const w = Math.max(2, Math.round(e.ancho * outHeight))
    const h = Math.max(2, Math.round(e.alto * outHeight))
    const x = Math.max(0, Math.min(outWidth - 1, Math.round(e.x * outWidth - w / 2)))
    const y = Math.max(0, Math.min(outHeight - 1, Math.round(e.y * outHeight - h / 2)))
    return { ...e, px: x, py: y, pw: w, ph: h }
  })
  const draw = (words: boolean) =>
    [
      `scale=${outWidth}:${outHeight}`,
      ...boxes.flatMap((b) => [
        `drawbox=x=${b.px}:y=${b.py}:w=${Math.min(b.pw, outWidth - b.px)}:h=${Math.min(b.ph, outHeight - b.py)}:color=yellow@0.9:t=2`,
        ...(words ? [`drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${b.n}':x=${b.px + 3}:y=${b.py + 3}:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.7:boxborderw=2`] : []),
      ]),
    ].join(',')
  const args = (words: boolean) => ['-hide_banner', '-nostdin', '-y', ...seekArgs(at, fpsOf(reference)), '-i', reference, '-frames:v', '1', '-vf', draw(words), target]
  const attempt = spawnSync(tool('ffmpeg'), args(true), { stdio: 'ignore' })
  if (attempt.status !== 0 || !existsSync(target)) spawnSync(tool('ffmpeg'), args(false), { stdio: 'ignore' })
  return target
}

/**
 * Las manchas de los píxeles que cumplen `test`, estén sobre el fondo que estén: sirve para las
 * tarjetas blancas sobre un degradado y para los dibujos de un color de marca.
 */
export function blobs(data: Buffer, width: number, height: number, frame: Frame, test: (r: number, g: number, b: number) => boolean, areaMinima = 0.001): { elementos: Found[]; llenos: number[] } {
  const mask = new Uint8Array(width * height)
  for (let i = 0; i < mask.length; i++) if (test(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])) mask[i] = 1
  const found = regions(mask, width, height, data)
    .filter((r) => r.count >= areaMinima * width * height)
    .sort((a, b) => areaOf(b) - areaOf(a))
    .slice(0, 20)
  const elementos = found.map((region, i): Found => {
    const [w, h] = [widthOf(region), heightOf(region)]
    const color = fillOf(region, mask, data, width)
    return {
      n: i + 1,
      x: round(frame.x0 + ((region.minX + region.maxX + 1) / 2 / width) * frame.cw),
      y: round(frame.y0 + ((region.minY + region.maxY + 1) / 2 / height) * frame.ch),
      ancho: round(((w / width) * frame.cropWidth) / frame.fullHeight),
      alto: round(((h / height) * frame.cropHeight) / frame.fullHeight),
      colorMedio: hex(region.r / region.count, region.g / region.count, region.b / region.count),
      colorDominante: hex(color[0], color[1], color[2]),
      esquinas: round(Math.min(1, 2 * cornerRadius(mask, width, region)), 2),
      tipo: describe(region, mask, width, height),
    }
  })
  return { elementos, llenos: found.map((region) => round(region.count / Math.max(1, areaOf(region)), 2)) }
}

/**
 * Lo que se distingue del fondo en un segundo de la referencia. `areaMinima` es la parte del cuadro
 * que tiene que ocupar un elemento (0,0003 por defecto) y `maximo` cuántos devolver (30).
 */
export function measure(reference: string, how: { en?: number; recorte?: string; areaMinima?: number; maximo?: number; sinHoja?: boolean } = {}): MeasureResult {
  const full = resolve(reference)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  const info = videoInfo(full)
  const at = Math.max(0, Math.min(Math.max(0, info.segundosDeImagen - 0.05), how.en ?? 0))
  const crop = how.recorte?.split(',').map(Number)
  const [x0, y0, cw, ch] = crop && crop.length === 4 && crop.every(Number.isFinite) ? crop : [0, 0, 1, 1]
  if (cw <= 0 || ch <= 0 || x0 < 0 || y0 < 0 || x0 + cw > 1.001 || y0 + ch > 1.001) fail('El recorte es «x,y,ancho,alto» en partes del cuadro, de 0 a 1.')
  const cropWidth = Math.max(2, Math.round(info.ancho * cw))
  const cropHeight = Math.max(2, Math.round(info.alto * ch))
  const analysisWidth = Math.max(120, Math.min(480, cropWidth))
  const analysisHeight = Math.max(2, Math.round((analysisWidth * cropHeight) / cropWidth / 2) * 2)
  const filters = [
    ...(how.recorte ? cropFilter(how.recorte) : []),
    `scale=${analysisWidth}:${analysisHeight}`,
  ].join(',')
  const isImage = /\.(png|jpe?g|webp|avif|bmp|tiff?|svg)$/i.test(extname(full))
  const out = spawnSync(
    tool('ffmpeg'),
    ['-hide_banner', '-nostdin', ...(isImage ? [] : seekArgs(at, info.fotogramasPorSegundo)), '-i', full, '-frames:v', '1', '-vf', filters, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
    { maxBuffer: 256 * 1024 * 1024 },
  )
  if (out.status !== 0 || out.stdout.length < analysisWidth * analysisHeight * 3) fail(`No pude leer un cuadro de ${full} en el segundo ${at}.`)
  const { fondo, elementos: elements } = analyze(out.stdout, analysisWidth, analysisHeight, { x0, y0, cw, ch, cropWidth, cropHeight, fullHeight: info.alto }, how)
  const image = how.sinHoja ? undefined : numbered(full, at, elements, { width: info.ancho, height: info.alto })
  return {
    archivo: full,
    en: round(at, 2),
    ancho: info.ancho,
    alto: info.alto,
    fondo,
    elementos: elements,
    imagenes: image ? [image] : [],
    nota: 'x e y son el centro (0 a 1 del ancho y del alto); ancho y alto van en fracción del ALTO del cuadro, como en una capa. «suave»: sin filo, un resplandor (su caja depende de dónde se corte; hazlo con desenfoque grande) y lo de encima va dentro. La hoja lleva las cajas numeradas.',
  }
}

/** Qué parte del video entero es el cuadro que se mira, para dar las medidas en sus unidades. */
export interface Frame {
  x0: number
  y0: number
  cw: number
  ch: number
  cropWidth: number
  cropHeight: number
  fullHeight: number
}

export interface Analysis {
  fondo: string
  elementos: Found[]
  /** Cuánto llena cada elemento su caja, de 0 a 1 (en el mismo orden). */
  llenos: number[]
  /** Puntos sueltos diminutos: delatan campos de puntos y estrellas. */
  motas: number
}

/** Lo que hay en un cuadro ya leído en crudo (RGB). */
export function analyze(data: Buffer, analysisWidth: number, analysisHeight: number, frame: Frame, how: { areaMinima?: number; maximo?: number } = {}): Analysis {
  const { x0, y0, cw, ch, cropWidth, cropHeight, fullHeight } = frame
  const base = background(data, analysisWidth, analysisHeight)
  const mask = new Uint8Array(analysisWidth * analysisHeight)
  const threshold = flatBorder(data, analysisWidth, analysisHeight, base) ? SOFT : STRICT
  for (let i = 0; i < mask.length; i++) {
    const at3 = i * 3
    if (different(data[at3], data[at3 + 1], data[at3 + 2], base, threshold)) mask[i] = 1
  }
  const minimum = Math.max(3, (how.areaMinima ?? 0.0003) * analysisWidth * analysisHeight)
  // Primero se juntan las letras y después se descarta lo diminuto: si no, se pierden letras sueltas.
  const labels = new Int32Array(mask.length)
  const loose = regions(mask, analysisWidth, analysisHeight, data, labels)
  const motas = loose.filter((r) => r.count >= 2 && r.count <= analysisWidth * analysisHeight * 0.0004 && Math.max(widthOf(r), heightOf(r)) <= Math.min(widthOf(r), heightOf(r)) * 2).length
  const top = mergeText(loose.filter((r) => r.count >= 3), analysisWidth, analysisHeight)
  interface Entry {
    region: Region
    mask: Uint8Array
    depth: number
    parent?: Entry
    /** Si es una mancha grande sin filo (un resplandor detrás de algo), el color de su orilla. */
    glow?: Color
  }
  const glowOf = (region: Region): Color | undefined => {
    if (region.parts > 1 || areaOf(region) < analysisWidth * analysisHeight * 0.01) return undefined
    const edge = edgeOf(region, labels, data, analysisWidth, analysisHeight, threshold)
    return edge.sharpness < SOFT_EDGE ? edge.rim : undefined
  }
  const entries: Entry[] = top.filter((r) => r.count >= minimum).map((region) => ({ region, mask, depth: 0, glow: glowOf(region) }))
  // Dentro de cada tarjeta o caja lisa, y de cada resplandor, se vuelve a mirar (hasta dos niveles).
  for (let i = 0; i < entries.length; i++) {
    const { region, depth, mask: own, glow } = entries[i]
    const solid = region.parts === 1 && region.count >= areaOf(region) * 0.75 && areaOf(region) >= analysisWidth * analysisHeight * 0.008
    const whole = widthOf(region) >= analysisWidth * 0.98 && heightOf(region) >= analysisHeight * 0.98
    if ((!solid && !glow) || whole || depth >= 2) continue
    const found = inside(region, own, data, analysisWidth, analysisHeight, minimum, glow)
    for (const child of found.regions) entries.push({ region: child, mask: found.mask, depth: depth + 1, parent: entries[i] })
  }
  const max = Math.max(1, Math.min(60, Math.round(how.maximo ?? 30)))
  const chosen = entries.sort((a, b) => a.depth - b.depth || areaOf(b.region) - areaOf(a.region)).slice(0, max)
  const elements = chosen.map(({ region, mask: own, parent, glow }, i): Found => {
    const [w, h] = [widthOf(region), heightOf(region)]
    const shape = describe(region, own, analysisWidth, analysisHeight)
    const behind = parent ? fillOf(parent.region, parent.mask, data, analysisWidth) : base
    // En letras y trazos vale el color de la tinta; una barra maciza es su relleno, aunque lleve letras.
    const strokes = shape === 'texto' || (shape === 'linea' && region.count < areaOf(region) * 0.75)
    const color = strokes ? fillOf(region, own, data, analysisWidth, behind) : fillOf(region, own, data, analysisWidth)
    const toFullX = (px: number) => x0 + (px / analysisWidth) * cw
    const toFullY = (py: number) => y0 + (py / analysisHeight) * ch
    const widthPx = (w / analysisWidth) * cropWidth
    const heightPx = (h / analysisHeight) * cropHeight
    return {
      n: i + 1,
      x: round(toFullX((region.minX + region.maxX + 1) / 2)),
      y: round(toFullY((region.minY + region.maxY + 1) / 2)),
      ancho: round(widthPx / fullHeight),
      alto: round(heightPx / fullHeight),
      colorMedio: hex(region.r / region.count, region.g / region.count, region.b / region.count),
      colorDominante: hex(color[0], color[1], color[2]),
      // En la escala de una capa (0 recto, 1 píldora o círculo), para copiarlo tal cual.
      esquinas: round(Math.min(1, 2 * cornerRadius(own, analysisWidth, region)), 2),
      tipo: shape,
      ...(parent ? { dentroDe: chosen.indexOf(parent) + 1 } : {}),
      ...(glow ? { suave: true as const } : {}),
    }
  })
  const llenos = chosen.map(({ region }) => round(region.count / Math.max(1, areaOf(region)), 2))
  return { fondo: hex(base[0], base[1], base[2]), elementos: elements, llenos, motas }
}
