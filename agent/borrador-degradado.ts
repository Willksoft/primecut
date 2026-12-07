/**
 * Un fondo que no es un color ni un degradado de dos: manchas suaves que se mueven. Se mide la
 * pantalla por casillas en cada cuadro y con eso la pieza «nv-mesh» lo vuelve a pintar.
 */
import type { Figura } from './borrador-figuras.ts'
import { STILL_PIECE } from './borrador-figuras.ts'
import type { Spec } from './layers-common.ts'
import { colorDistance, frameBytes, hexOf, luminance, simplify, type Cuadros, type Fondo, type Puntos } from './rastreo.ts'

/** Casillas por lado. */
const SIDE = 5
const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits

/** El color de en medio de cada casilla: lo que ocupa menos de la mitad (un rótulo, una burbuja) no cuenta. */
export function colorGrid(c: Cuadros, i: number): string[] {
  const data = frameBytes(c, i)
  return Array.from({ length: SIDE * SIDE }, (_, cell) => {
    const [col, row] = [cell % SIDE, Math.floor(cell / SIDE)]
    const channels: number[][] = [[], [], []]
    for (let y = Math.floor((row * c.height) / SIDE); y < Math.floor(((row + 1) * c.height) / SIDE); y += 3)
      for (let x = Math.floor((col * c.width) / SIDE); x < Math.floor(((col + 1) * c.width) / SIDE); x += 3) {
        const at = (y * c.width + x) * 3
        for (let k = 0; k < 3; k++) channels[k].push(data[at + k])
      }
    const [r, g, b] = channels.map((list) => list.sort((p, q) => p - q)[list.length >> 1] ?? 0)
    return hexOf(r, g, b)
  })
}

/** Casi blanco: una tarjeta o una burbuja encima del fondo, no el fondo. */
const card = (color: string) => luminance(color) > 240

const neighbours = (i: number) => [
  ...(i % SIDE > 0 ? [i - 1] : []),
  ...(i % SIDE < SIDE - 1 ? [i + 1] : []),
  ...(i >= SIDE ? [i - SIDE] : []),
  ...(i < SIDE * (SIDE - 1) ? [i + SIDE] : []),
]

/** ¿Hay colores distintos que se funden unos en otros, sin bordes de tarjeta? Las casillas blancas no cuentan. */
export function isFluid(grid: string[]): boolean {
  const back = grid.filter((color) => !card(color))
  if (back.length < grid.length / 2) return false
  const most = Math.max(...back.flatMap((a, i) => back.slice(i + 1).map((b) => colorDistance(a, b))))
  if (most < 30 || back.reduce((sum, color) => sum + luminance(color), 0) / back.length < 60) return false
  const steps = grid.flatMap((a, i) => neighbours(i).filter((n) => n > i && !card(a) && !card(grid[n])).map((n) => colorDistance(a, grid[n])))
  steps.sort((p, q) => p - q)
  return steps[Math.floor(steps.length * 0.9)] < 105
}

/** Las casillas que en ese momento tapa una esfera: su color no es del fondo. */
export function underSpheres(figures: Figura[], at: number, aspect: number): boolean[] {
  const spheres = figures
    .filter((f) => f.clase === 'esfera' && at >= f.desde - 0.1 && at <= f.hasta + 0.1)
    .map((f) => f.puntos.reduce((near, p) => (Math.abs(p.en - at) < Math.abs(near.en - at) ? p : near)))
  return Array.from({ length: SIDE * SIDE }, (_, cell) => {
    const [x, y] = [((cell % SIDE) + 0.5) / SIDE, (Math.floor(cell / SIDE) + 0.5) / SIDE]
    return spheres.some((s) => Math.hypot((x - s.x) * aspect, y - s.y) < s.alto / 2 + 0.03)
  })
}

/** Las casillas tapadas por algo blanco (o marcadas) toman el color de sus vecinas: lo de encima ya tiene su capa. */
export function withoutCards(grid: string[], hidden: boolean[] = []): string[] {
  let out = grid.map((color, i) => (card(color) || hidden[i] ? undefined : color))
  if (out.every((color) => color === undefined)) return grid
  while (out.some((color) => color === undefined))
    out = out.map((color, i) => {
      if (color !== undefined) return color
      const near = neighbours(i).flatMap((n) => out[n] ?? [])
      if (!near.length) return undefined
      const mean = [1, 3, 5].map((at) => near.reduce((sum, c) => sum + parseInt(c.slice(at, at + 2), 16), 0) / near.length)
      return hexOf(mean[0], mean[1], mean[2])
    })
  return out as string[]
}

const framesIn = (c: Cuadros, from: number, to: number) => Array.from({ length: c.count }, (_, i) => i).filter((i) => i / c.fps >= from - 0.001 && i / c.fps < to - 0.001)

/** Los tramos de fondo que son un degradado vivo (casi siempre que se miran). */
export function fluidSpans(c: Cuadros, fondos: Fondo[], dots: Puntos[]): Fondo[] {
  return fondos.filter((f) => {
    if (dots.some((d) => Math.min(d.hasta, f.hasta) - Math.max(d.desde, f.desde) > (f.hasta - f.desde) * 0.5)) return false
    const frames = framesIn(c, f.desde, f.hasta)
    return frames.length >= 2 && frames.filter((i) => isFluid(colorGrid(c, i))).length >= frames.length * 0.6
  })
}

/** La capa que lo repite: una clave de colores por cada cambio que se note. */
export function meshLayer(c: Cuadros, f: Fondo, name: string, figures: Figura[] = []): Spec {
  const series = framesIn(c, f.desde, f.hasta).map((i) => ({
    en: round(Math.max(0, i / c.fps - f.desde), 2),
    v: withoutCards(colorGrid(c, i), underSpheres(figures, i / c.fps, c.aspect)).flatMap((color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))),
  }))
  const keys = simplify(series, 5).map((k) => `${round(k.en, 2)}:${Array.from({ length: SIDE * SIDE }, (_, cell) => hexOf(k.v[cell * 3], k.v[cell * 3 + 1], k.v[cell * 3 + 2]).slice(1)).join('')}`)
  return { tipo: 'pieza', pieza: 'nv-mesh', ...STILL_PIECE, estela: 0, nombre: name, en: f.desde, hasta: f.hasta, segundoTexto: [`${SIDE}x${SIDE}`, ...keys].join(';') }
}

/** Las manchas y los trozos grandes de color que el degradado medido ya pinta: sobran como capas. */
export function paintedByMesh(c: Cuadros, figure: Figura, spans: Fondo[]): boolean {
  const span = spans.find((f) => Math.min(f.hasta, figure.hasta) - Math.max(f.desde, figure.desde) >= (figure.hasta - figure.desde) * 0.6)
  if (!span || figure.clase === 'esfera' || figure.clase === 'icono') return false
  if (figure.clase === 'mancha') return true
  if (figure.ancho * figure.alto < 0.08 || luminance(figure.color) > 232) return false
  const grid = colorGrid(c, Math.round(((Math.max(span.desde, figure.desde) + Math.min(span.hasta, figure.hasta)) / 2) * c.fps))
  const cell = Math.min(SIDE - 1, Math.max(0, Math.floor(figure.y * SIDE))) * SIDE + Math.min(SIDE - 1, Math.max(0, Math.floor(figure.x * SIDE)))
  return colorDistance(grid[cell], figure.color) < 45
}
