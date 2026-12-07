/**
 * El decorado de una pantalla grabada (un portátil o un móvil filmados): lo que no cambia en todo el
 * video —la pared, el marco, el teclado, la mesa— se mide una sola vez en la mediana de cada píxel y
 * se monta con unas pocas formas, en franjas. Lo que el medidor ve fuera de la pantalla escena a
 * escena es la luz de la pantalla sobre lo de alrededor: no son figuras.
 */
import type { Cuadros } from './rastreo.ts'
import { hexOf } from './rastreo.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits

/** La mediana de cada píxel en unos cuantos cuadros repartidos por todo el video: lo que no cambia. */
export function stillFrame(c: Cuadros, most = 41): Cuadros {
  const size = c.width * c.height * 3
  const n = Math.max(1, Math.min(most, c.count))
  const picks = Array.from({ length: n }, (_, k) => Math.min(c.count - 1, Math.floor(((k + 0.5) * c.count) / n)))
  const data = Buffer.alloc(size)
  const values = new Uint8Array(n)
  for (let j = 0; j < size; j++) {
    for (let k = 0; k < n; k++) values[k] = c.data[picks[k] * size + j]
    values.sort()
    data[j] = values[n >> 1]
  }
  return { ...c, data, count: 1 }
}

/** Un rectángulo en partes del cuadro, de 0 a 1 en cada eje. */
export interface Hueco {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** Un trozo del decorado: liso o, con `color2`, en degradado de arriba abajo. */
export interface Trozo extends Hueco {
  color: string
  color2?: string
}

type Rgb = [number, number, number]

const far = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

function average(list: Rgb[]): Rgb | undefined {
  if (!list.length) return undefined
  const sum = list.reduce((s, c) => [s[0] + c[0], s[1] + c[1], s[2] + c[2]], [0, 0, 0])
  return [sum[0] / list.length, sum[1] / list.length, sum[2] / list.length]
}

/** El color de cada celda de una rejilla (la mediana, que no se deja llevar por letras ni teclas); en un hueco, nada. */
export function cellColors(still: Cuadros, holes: Hueco[], columns: number, rows: number): (Rgb | undefined)[][] {
  const { width, height, data } = still
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: columns }, (_, k) => {
      const [cx, cy] = [(k + 0.5) / columns, (r + 0.5) / rows]
      if (holes.some((h) => cx >= h.x0 && cx <= h.x1 && cy >= h.y0 && cy <= h.y1)) return undefined
      const channels: number[][] = [[], [], []]
      for (let y = Math.floor((r * height) / rows); y < Math.floor(((r + 1) * height) / rows); y++)
        for (let x = Math.floor((k * width) / columns); x < Math.floor(((k + 1) * width) / columns); x++) for (let j = 0; j < 3; j++) channels[j].push(data[(y * width + x) * 3 + j])
      if (!channels[0].length) return undefined
      return channels.map((values) => values.sort((a, b) => a - b)[values.length >> 1]) as Rgb
    }),
  )
}

/** Cuánto se separa una fila de la franja: la diferencia media y la parte de celdas muy distintas. */
function apart(row: (Rgb | undefined)[], band: (Rgb | undefined)[]): { media: number; distintas: number } {
  const gaps = row.flatMap((cell, k) => (cell && band[k] ? [far(cell, band[k])] : []))
  if (!gaps.length) return { media: 0, distintas: 0 }
  return { media: gaps.reduce((a, b) => a + b, 0) / gaps.length, distintas: gaps.filter((g) => g > 45).length / gaps.length }
}

interface Franja {
  from: number
  to: number
}

/** Las columnas de una franja, cada una con su color medio (sin las celdas de los huecos). */
const columnsOf = (cells: (Rgb | undefined)[][], band: Franja) =>
  cells[0].map((_, k) => average(cells.slice(band.from, band.to + 1).flatMap((row) => (row[k] ? [row[k]] : []))))

/**
 * El decorado en trozos: la imagen quieta en una rejilla, las filas parecidas en franjas y cada franja
 * en tramos de color parecido. Lo que cae en un hueco (la pantalla, un rótulo fijo) no cuenta: vale lo
 * de alrededor. Se devuelven los `most` más grandes, el primero el mayor.
 */
export function decorPieces(still: Cuadros, holes: Hueco[], options: { columnas?: number; filas?: number; most?: number } = {}): Trozo[] {
  const [columns, rows] = [options.columnas ?? 32, options.filas ?? 64]
  const cells = cellColors(still, holes, columns, rows)
  // Franjas: una fila nueva sigue en la franja mientras se parezca a lo que ya lleva.
  const bands: Franja[] = []
  for (let r = 0; r < rows; r++) {
    const band = bands.at(-1)
    const gap = band ? apart(cells[r], columnsOf(cells, band)) : undefined
    if (band && gap && gap.media < 26 && gap.distintas < 0.25) band.to = r
    else bands.push({ from: r, to: r })
  }
  // Una franja de una sola fila es un borde o una línea fina: se junta con la vecina más parecida.
  for (let i = 0; i < bands.length && bands.length > 1; i++) {
    if (bands[i].to > bands[i].from) continue
    const mine = average(columnsOf(cells, bands[i]).flatMap((c) => (c ? [c] : [])))
    const [up, down] = [bands[i - 1], bands[i + 1]].map((b) => (b ? average(columnsOf(cells, b).flatMap((c) => (c ? [c] : []))) : undefined))
    const toUp = !down || (up && mine && down && far(mine, up) <= far(mine, down))
    if (toUp && bands[i - 1]) bands[i - 1].to = bands[i].to
    else bands[i + 1].from = bands[i].from
    bands.splice(i--, 1)
  }
  const pieces: Trozo[] = []
  for (const band of bands) {
    const colors = columnsOf(cells, band)
    // Tramos de columnas de color parecido; las de un hueco siguen el tramo en que caen.
    const spans: { from: number; to: number }[] = []
    let current: Rgb[] = []
    colors.forEach((color, k) => {
      const span = spans.at(-1)
      const mean = average(current)
      if (span && (!color || !mean || far(color, mean) <= 30)) {
        span.to = k
        if (color) current.push(color)
        return
      }
      spans.push({ from: k, to: k })
      current = color ? [color] : []
    })
    // Un tramo de una sola columna es un borde: se junta con el de al lado.
    for (let i = 0; i < spans.length && spans.length > 1; i++) {
      if (spans[i].to > spans[i].from) continue
      if (i > 0) spans[i - 1].to = spans[i].to
      else spans[i + 1].from = spans[i].from
      spans.splice(i--, 1)
    }
    // Muchos tramos en una franja fina son una textura (los iconos del dock, una fila de teclas): un solo color.
    if (spans.length > 3 && band.to - band.from < 3) spans.splice(0, spans.length, { from: 0, to: columns - 1 })
    const third = Math.max(1, Math.round((band.to - band.from + 1) / 3))
    for (const span of spans) {
      const part = (from: number, to: number) => average(cells.slice(from, to + 1).flatMap((row) => row.slice(span.from, span.to + 1).flatMap((c) => (c ? [c] : []))))
      const whole = part(band.from, band.to)
      if (!whole) continue
      const [top, bottom] = [part(band.from, band.from + third - 1) ?? whole, part(band.to - third + 1, band.to) ?? whole]
      const gradient = far(top, bottom) > 18
      pieces.push({
        x0: round(span.from / columns), x1: round((span.to + 1) / columns), y0: round(band.from / rows), y1: round((band.to + 1) / rows),
        color: hexOf(...(gradient ? top : whole)),
        ...(gradient ? { color2: hexOf(...bottom) } : {}),
      })
    }
  }
  const area = (p: Hueco) => (p.x1 - p.x0) * (p.y1 - p.y0)
  return pieces.sort((a, b) => area(b) - area(a)).slice(0, options.most ?? 12)
}

/** El hueco de un rótulo fijo, con el margen de su caja. */
export function textHole(t: { x: number; y: number; ancho: number; alto: number }, aspect: number): Hueco {
  const half = t.ancho / aspect / 2 + 0.04
  return { x0: round(t.x - half), x1: round(t.x + half), y0: round(t.y - t.alto * 0.9), y1: round(t.y + t.alto * 0.9) }
}
