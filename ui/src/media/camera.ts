/**
 * Una pieza gráfica como la vería una cámara: con su entrada o salida y con desenfoque de
 * movimiento donde de verdad se mueve. Lo usan el visor y la exportación, así salen iguales.
 */
import type { Size } from '../model/compose'
import { CAPA_HTML } from '../model/htmllayer'
import { graphicClock, hasGlass } from '../model/graphics'
import { applyPose, poseAt, REST, type Posing } from '../model/poses'
import { DRAFT_MOST, DRAFT_SAMPLES, keenShutter, movingSamples, shutterOf, shutterSamples } from '../model/shutter'
import type { Title } from '../model/title'
import { average } from './average'
import { backdrop } from './backdrop'
import { drawGraphic } from './graphics'
import { alVolverGrafica } from './grafica.ts'

type G = OffscreenCanvasRenderingContext2D

/** Cuánto tiempo está abierto el «obturador» con el desenfoque normal, en segundos. */
const SHUTTER = 1 / 32

const spare = new Map<string, OffscreenCanvas>()
alVolverGrafica(() => spare.clear())
function work(name: string, width: number, height: number): G {
  let canvas = spare.get(name)
  if (!canvas || canvas.width !== width || canvas.height !== height) spare.set(name, (canvas = new OffscreenCanvas(width, height)))
  const g = canvas.getContext('2d', name.startsWith('probe') ? { willReadFrequently: true } : undefined)!
  g.reset()
  return g
}

/**
 * Cuánto cambia el dibujo entre los dos extremos de la exposición, visto en pequeño: la media de
 * todo el cuadro, la de los puntos que ocupa la pieza y cuántos cambian de verdad (una partícula
 * sola apenas mueve la media).
 */
function movement(title: Title, size: Size, clock: number, exposure: number): { mean: number; local: number; spots: number } {
  const width = 128
  const height = Math.max(2, Math.round((128 * size.height) / size.width))
  const look = (name: string, t: number) => {
    const g = work(name, width, height)
    drawGraphic(g, title, { width, height }, Math.max(0, t))
    return g.getImageData(0, 0, width, height).data
  }
  const a = look('probe-a', clock - exposure / 2)
  const b = look('probe-b', clock + exposure / 2)
  let sum = 0
  let spots = 0
  let covered = 0
  for (let i = 0; i < a.length; i += 4) {
    const change = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 3] - b[i + 3])
    sum += change
    if (change > 12) spots++
    if (a[i + 3] > 8 || b[i + 3] > 8) covered++
  }
  return { mean: sum / (a.length / 4), local: sum / Math.max(1, covered), spots }
}

/** En cuántos instantes hay que repartir este cuadro (1 = quieto o sin desenfoque). */
function instants(title: Title, size: Size, clock: number, amount: number): number {
  const graphic = title.graphic!
  if (!amount) return 1
  // Una capa HTML llega como imagen un poco después (ver htmllayer.ts): medirla y repartirla pediría varios cuadros
  // distintos en cada uno y nunca estarían todos. Se dibuja una vez por cuadro.
  if (graphic.kind === CAPA_HTML) return 1
  // Reproduciendo no se mide nada: medir cuesta casi tanto como dibujar.
  if (graphic.draft) return DRAFT_SAMPLES
  const moved = movement(title, size, clock, SHUTTER * amount)
  if (keenShutter(graphic)) return moved.spots > 2 ? shutterSamples(amount) : 1
  // En las demás, un brillo o un vaivén suave no cuentan: solo lo que de verdad corre.
  if (moved.mean < 3.5) return 1
  // El cristal es caro de dibujar: con él, menos instantes.
  return hasGlass(graphic.kind) ? 5 : movingSamples(moved.mean, moved.local)
}

/** El dibujo de la pieza en ese instante, repartido en el tiempo si se está moviendo. */
function own(title: Title, size: Size, clock: number, length: number): OffscreenCanvas {
  const asked = shutterOf(title.graphic!)
  const amount = title.graphic!.draft ? Math.min(asked, DRAFT_MOST) : asked
  const samples = instants(title, size, clock, amount)
  if (samples < 2) {
    const board = work('piece', size.width, size.height)
    drawGraphic(board, title, size, clock, length)
    return board.canvas
  }
  return average('instante', samples, size, (g, i) => drawGraphic(g, title, size, Math.max(0, clock + (i / (samples - 1) - 0.5) * SHUTTER * amount), length))
}

export function filmGraphic(title: Title, size: Size, time: number, length: number): OffscreenCanvas {
  const graphic = title.graphic!
  const out = new OffscreenCanvas(size.width, size.height)
  const g = out.getContext('2d')!
  const clock = graphicClock(title, time)
  const moving = (t: number) => poseAt(graphic as Posing, t, length)
  const now = moving(time)
  if (!now) {
    g.drawImage(own(title, size, clock, length), 0, 0)
    return out
  }
  // El fondo propio no entra ni sale con la pieza: si no, al encogerse se verían sus bordes.
  const piece = own(graphic.back ? { ...title, graphic: { ...graphic, back: '' } } : title, size, clock, length)
  // La entrada y la salida también dejan estela: la pieza se coloca varias veces repartidas.
  const amount = graphic.blur === false || graphic.shutter === 0 ? 0 : Math.max(1, shutterOf(graphic))
  const samples = !amount ? 1 : graphic.draft ? DRAFT_SAMPLES : 11
  const posed = average('pose', samples, size, (board, i) => {
    const at = samples === 1 ? now : (moving(Math.max(0, time + (i / (samples - 1) - 0.5) * SHUTTER * amount)) ?? REST)
    board.globalAlpha = at.alpha
    if (at.blur > 0.5) board.filter = `blur(${(at.blur * size.height) / 1000}px)`
    applyPose(board, title, size, at)
    board.drawImage(piece, 0, 0)
  })
  backdrop(g, title, size, clock)
  g.drawImage(posed, 0, 0)
  return out
}
