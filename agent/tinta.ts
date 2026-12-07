/**
 * La tinta de un texto en una zona del original y de lo tuyo: cuánta hay, dónde cae su centro y cuánto se reparte, a
 * subpíxel y sin depender del suavizado de los bordes (los momentos de la cobertura). Con eso un texto se corrige con
 * números y no a ojo: la razón de repartos verticales es la razón de tamaños de letra (con la misma tipografía), la
 * diferencia de centros es cuánto moverlo y el área frente al tamaño dice si el trazo es más grueso. Es lo que se medía a
 * mano en las recreaciones; aquí lo hace primecut_comparar con «tinta».
 */
import { spawnSync } from 'node:child_process'
import { tool } from './video.ts'

/** Lo que se mide de la tinta de una imagen, en píxeles del cuadro del proyecto. */
export interface Tinta {
  /** Píxeles de tinta: la cobertura sumada. */
  area: number
  /** Centro de la tinta. */
  x: number
  y: number
  /** Cuánto se reparte en horizontal y en vertical (raíz del momento de segundo orden). */
  dx: number
  dy: number
  /** El color de la tinta y el del fondo que se usaron. */
  color: string
  fondo: string
  /** La tinta llega al borde de la zona: el texto no cabe entero y la medida no vale. */
  cortada?: true
}

/** El texto del original frente al tuyo y lo que hay que cambiar en tu capa. */
export interface InkComparison {
  original: Tinta
  tuyo: Tinta
  /** Por cuánto multiplicar la «letra» de tu texto. */
  letra: number
  /** Lo que sumar a la x y la y de tu capa (unidades de capa) y lo mismo en píxeles del cuadro. */
  mover: { x: number; y: number; px: number; py: number }
  /** A igual tamaño, cuánto más ancho es el original: más de 1, más espaciado o una letra más ancha. */
  ancho: number
  /** Lo mismo en píxeles del cuadro: cuánto más ancho es el texto del original que el tuyo ya con su letra. */
  anchoPx: number
  /** A igual tamaño, cuánta más tinta tiene el original: más de 1, un trazo más grueso (más peso). */
  grosor: number
  /** Por qué estos números no valen (el texto no cabe en la zona). */
  aviso?: string
}

/** Una zona en partes del cuadro (0 a 1), como la de primecut_comparar. */
export interface InkZone {
  x: number
  y: number
  w: number
  h: number
}

/** Por debajo de esta diferencia con el fondo (0 a 255) no hay texto en la zona. */
const SIN_TINTA = 24
/** La cobertura que se tiene por ruido de compresión. */
const RUIDO = 0.04

const round = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits
const hex = (c: readonly number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
const luma = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** El fondo: la mediana de cada canal en el borde de la zona (la zona deja fondo alrededor del texto). */
function background(rgb: Uint8Array, w: number, h: number): number[] {
  const channels: number[][] = [[], [], []]
  const take = (x: number, y: number) => {
    const i = (y * w + x) * 3
    for (let c = 0; c < 3; c++) channels[c].push(rgb[i + c])
  }
  for (let x = 0; x < w; x++) {
    take(x, 0)
    take(x, h - 1)
  }
  for (let y = 1; y < h - 1; y++) {
    take(0, y)
    take(w - 1, y)
  }
  return channels.map(median)
}

/**
 * La cobertura de cada píxel: cuánto se aparta del fondo hacia la tinta (0 a 1). Texto oscuro sobre claro: cuenta el
 * canal más claro de cada píxel, para que un color claro detrás (un cristal, un degradado) no pase por tinta; texto claro
 * sobre oscuro, el más oscuro. Si la tinta es de color y esos canales no la separan, la proyección sobre la recta que va
 * del fondo a la tinta.
 */
function coverage(rgb: Uint8Array, bg: readonly number[], ink: readonly number[]): (i: number) => number {
  const span = Math.max(...ink.map((v, c) => Math.abs(v - bg[c])))
  const bgMax = Math.max(...bg)
  const bgMin = Math.min(...bg)
  const byMax = bgMax - Math.max(...ink)
  const byMin = Math.min(...ink) - bgMin
  if (luma(ink) < luma(bg) && byMax >= 0.6 * span) return (i) => (bgMax - Math.max(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2])) / byMax
  if (luma(ink) >= luma(bg) && byMin >= 0.6 * span) return (i) => (Math.min(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]) - bgMin) / byMin
  const axis = ink.map((v, c) => v - bg[c])
  const length2 = axis.reduce((s, v) => s + v * v, 0)
  return (i) => ((rgb[i * 3] - bg[0]) * axis[0] + (rgb[i * 3 + 1] - bg[1]) * axis[1] + (rgb[i * 3 + 2] - bg[2]) * axis[2]) / length2
}

/** La tinta de una imagen RGB (`w` × `h`) cuya esquina cae en `origin` del cuadro. Sin texto en ella, nada. */
export function inkOf(rgb: Uint8Array, w: number, h: number, origin: readonly [number, number] = [0, 0]): Tinta | undefined {
  const n = w * h
  if (w < 3 || h < 3 || rgb.length < n * 3) return undefined
  const bg = background(rgb, w, h)
  const far = new Float32Array(n)
  for (let i = 0; i < n; i++) far[i] = Math.max(Math.abs(rgb[i * 3] - bg[0]), Math.abs(rgb[i * 3 + 1] - bg[1]), Math.abs(rgb[i * 3 + 2] - bg[2]))
  // Lo más lejos del fondo (el 0,2 % de los píxeles, y al menos 3) da el color pleno de la tinta, sin el borde suavizado.
  const sorted = Float32Array.from(far).sort()
  const few = Math.max(3, Math.round(n * 0.002))
  let top = 0
  for (let i = n - few; i < n; i++) top += sorted[i]
  top /= few
  if (top < SIN_TINTA) return undefined
  const sum = [0, 0, 0]
  let count = 0
  for (let i = 0; i < n; i++) {
    if (far[i] < 0.85 * top) continue
    for (let c = 0; c < 3; c++) sum[c] += rgb[i * 3 + c]
    count++
  }
  const ink = sum.map((v) => v / count)
  const cover = coverage(rgb, bg, ink)
  // Momentos en coordenadas de la zona (el centro de cada píxel); la esquina se suma al final.
  let m = 0
  let sx = 0
  let sy = 0
  let sxx = 0
  let syy = 0
  // La tinta que cae en el borde de la zona: si es mucha, el texto no cabe entero.
  let edge = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = Math.min(1, cover(y * w + x))
      if (!(k >= RUIDO)) continue
      const px = x + 0.5
      const py = y + 0.5
      m += k
      sx += k * px
      sy += k * py
      sxx += k * px * px
      syy += k * py * py
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge += k
    }
  }
  if (m < 4) return undefined
  const cx = sx / m
  const cy = sy / m
  return {
    area: Math.round(m),
    x: round(origin[0] + cx),
    y: round(origin[1] + cy),
    dx: round(Math.sqrt(Math.max(0, sxx / m - cx * cx)), 3),
    dy: round(Math.sqrt(Math.max(0, syy / m - cy * cy)), 3),
    color: hex(ink),
    fondo: hex(bg),
    ...(edge > Math.max(2, m * 0.002) ? { cortada: true as const } : {}),
  }
}

const ratio = (a: number, b: number) => (b > 0 && a > 0 ? a / b : 1)

/** Lo que hay que cambiar en tu texto para que su tinta caiga en la del original (`size`: el cuadro en px). */
export function compareInk(original: Tinta, mine: Tinta, size: readonly [number, number]): InkComparison {
  const letra = ratio(original.dy, mine.dy)
  const px = original.x - mine.x
  const py = original.y - mine.y
  const cut = [original.cortada ? 'el original' : '', mine.cortada ? 'lo tuyo' : ''].filter(Boolean)
  return {
    original,
    tuyo: mine,
    letra: round(letra, 3),
    mover: { x: round(px / size[0], 4), y: round(py / size[1], 4), px: round(px, 1), py: round(py, 1) },
    ancho: round(ratio(original.dx, mine.dx) / letra, 3),
    // El ancho de una tira de tinta repartida por igual es su reparto por √12.
    anchoPx: round(Math.sqrt(12) * (original.dx - mine.dx * letra), 1),
    grosor: round(ratio(original.area, mine.area) / (letra * letra), 3),
    ...(cut.length ? { aviso: `En ${cut.join(' y en ')} el texto toca el borde de la zona: no vale. Amplía la zona para que quepa entero, con fondo alrededor y sin otra cosa dentro.` } : {}),
  }
}

/**
 * El cuadro del original y el tuyo, enteros y en RGB al tamaño del proyecto (`size`), para medir en sus píxeles.
 * `input`: los dos archivos ya con su salto (el original primero); `refChain`: el recorte del original, si lo hay.
 */
export function pairPixels(input: string[], refChain: string, size: readonly [number, number]): [Uint8Array, Uint8Array] | undefined {
  const [w, h] = size
  const fit = `scale=${w}:${h}:flags=bicubic,format=rgb24`
  const graph = `[0:v]trim=end_frame=1,${[refChain, fit].filter(Boolean).join(',')}[a];[1:v]trim=end_frame=1,${fit}[b];[a][b]vstack`
  const bytes = w * h * 3
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-v', 'error', ...input, '-filter_complex', graph, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 2 * bytes + (1 << 20) })
  if (out.status !== 0 || out.stdout.length < 2 * bytes) return undefined
  return [new Uint8Array(out.stdout.subarray(0, bytes)), new Uint8Array(out.stdout.subarray(bytes, 2 * bytes))]
}

/** La zona en píxeles enteros del cuadro (al menos 3 × 3 y dentro de él). */
export function zonePixels(zone: InkZone, size: readonly [number, number]): { x: number; y: number; w: number; h: number } {
  const [w, h] = size
  const x = Math.max(0, Math.min(w - 3, Math.round(zone.x * w)))
  const y = Math.max(0, Math.min(h - 3, Math.round(zone.y * h)))
  return { x, y, w: Math.max(3, Math.min(w - x, Math.round(zone.w * w))), h: Math.max(3, Math.min(h - y, Math.round(zone.h * h))) }
}

/** Esa zona de una imagen RGB entera de `width` px de ancho. */
export function cropRgb(rgb: Uint8Array, width: number, zone: { x: number; y: number; w: number; h: number }): Uint8Array {
  const out = new Uint8Array(zone.w * zone.h * 3)
  for (let y = 0; y < zone.h; y++) {
    const start = ((zone.y + y) * width + zone.x) * 3
    out.set(rgb.subarray(start, start + zone.w * 3), y * zone.w * 3)
  }
  return out
}

/** El texto de la zona en el original y en lo tuyo, comparados; o qué imagen no tiene texto en ella. */
export function inkPair(input: string[], refChain: string, size: readonly [number, number], zone: InkZone): InkComparison | { sinTinta: string } | undefined {
  const pixels = pairPixels(input, refChain, size)
  if (!pixels) return undefined
  const box = zonePixels(zone, size)
  const [original, mine] = pixels.map((rgb) => inkOf(cropRgb(rgb, size[0], box), box.w, box.h, [box.x, box.y]))
  if (original && mine) return compareInk(original, mine, size)
  return { sinTinta: !original && !mine ? 'los dos' : original ? 'tuyo' : 'original' }
}

/**
 * La mediana de cada medida entre los cuadros que tienen el texto entero en los dos: lo que hay que cambiar, una vez.
 * Los que tienen aviso no cuentan.
 */
export function inkSummary(all: readonly InkComparison[]) {
  const found = all.filter((c) => !c.aviso)
  if (!found.length) return undefined
  const mid = (pick: (c: InkComparison) => number, digits: number) => round(median(found.map(pick)), digits)
  return {
    cuadros: found.length,
    letra: mid((c) => c.letra, 3),
    mover: { x: mid((c) => c.mover.x, 4), y: mid((c) => c.mover.y, 4), px: mid((c) => c.mover.px, 1), py: mid((c) => c.mover.py, 1) },
    ancho: mid((c) => c.ancho, 3),
    anchoPx: mid((c) => c.anchoPx, 1),
    grosor: mid((c) => c.grosor, 3),
  }
}
