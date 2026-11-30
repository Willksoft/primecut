/**
 * Una pieza gráfica como la vería una cámara: con su entrada o salida y con desenfoque de
 * movimiento donde de verdad se mueve. Lo usan el visor y la exportación, así salen iguales.
 */
import type { Size } from '../model/compose'
import { graphicClock, hasGlass, isBackground } from '../model/graphics'
import { applyPose, poseAt, REST, type Posing } from '../model/poses'
import type { Title } from '../model/title'
import { backdrop } from './backdrop'
import { drawGraphic } from './graphics'

type G = OffscreenCanvasRenderingContext2D

/** Cuánto tiempo está abierto el «obturador», en segundos. */
const SHUTTER = 1 / 32

const spare = new Map<string, OffscreenCanvas>()
function work(name: string, width: number, height: number): G {
  let canvas = spare.get(name)
  if (!canvas || canvas.width !== width || canvas.height !== height) spare.set(name, (canvas = new OffscreenCanvas(width, height)))
  const g = canvas.getContext('2d', name.startsWith('probe') ? { willReadFrequently: true } : undefined)!
  g.reset()
  return g
}

/** Cuánto cambia el dibujo entre dos instantes muy seguidos, visto en pequeño. */
function movement(title: Title, size: Size, clock: number): number {
  const width = 128
  const height = Math.max(2, Math.round((128 * size.height) / size.width))
  const look = (name: string, t: number) => {
    const g = work(name, width, height)
    drawGraphic(g, title, { width, height }, Math.max(0, t))
    return g.getImageData(0, 0, width, height).data
  }
  const a = look('probe-a', clock - SHUTTER / 2)
  const b = look('probe-b', clock + SHUTTER / 2)
  let sum = 0
  for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 3] - b[i + 3])
  return sum / (a.length / 4)
}

/** El dibujo de la pieza en ese instante, repartido en el tiempo si se está moviendo. */
function own(title: Title, size: Size, clock: number): OffscreenCanvas {
  const board = work('piece', size.width, size.height)
  const blurred = title.graphic!.blur !== false && !isBackground(title.graphic!.kind) && !title.graphic!.kind.startsWith('sub-') &&
    // El anuncio enseña la interfaz: emborronarla al acercarse la deja ilegible (y duplica el trabajo).
    !/^(pc|sz|gl|fm|dk|pn|mu|on)-/.test(title.graphic!.kind)
  const moved = blurred ? movement(title, size, clock) : 0
  // Un brillo o un vaivén suave no cuentan: solo lo que de verdad corre.
  if (moved < 3.5) {
    drawGraphic(board, title, size, clock)
    return board.canvas
  }
  // Cuanto más corre, más instantes: con pocos se verían copias sueltas.
  // El cristal es caro de dibujar: con él, menos instantes.
  const samples = hasGlass(title.graphic!.kind) ? 5 : moved > 18 ? 12 : moved > 8 ? 8 : 5
  const one = work('instant', size.width, size.height)
  board.globalCompositeOperation = 'lighter'
  board.globalAlpha = 1 / samples
  for (let i = 0; i < samples; i++) {
    one.reset()
    drawGraphic(one, title, size, Math.max(0, clock + (i / (samples - 1) - 0.5) * SHUTTER))
    board.drawImage(one.canvas, 0, 0)
  }
  return board.canvas
}

export function filmGraphic(title: Title, size: Size, time: number, length: number): OffscreenCanvas {
  const graphic = title.graphic!
  const out = new OffscreenCanvas(size.width, size.height)
  const g = out.getContext('2d')!
  const clock = graphicClock(title, time)
  const moving = (t: number) => poseAt(graphic as Posing, t, length)
  const now = moving(time)
  if (!now) {
    g.drawImage(own(title, size, clock), 0, 0)
    return out
  }
  // El fondo propio no entra ni sale con la pieza: si no, al encogerse se verían sus bordes.
  const piece = own(graphic.back ? { ...title, graphic: { ...graphic, back: '' } } : title, size, clock)
  const posed = work('posed', size.width, size.height)
  // La entrada y la salida también dejan estela: la pieza se coloca varias veces repartidas.
  const samples = graphic.blur === false ? 1 : 11
  posed.globalCompositeOperation = samples > 1 ? 'lighter' : 'source-over'
  for (let i = 0; i < samples; i++) {
    const at = samples === 1 ? now : (moving(Math.max(0, time + (i / (samples - 1) - 0.5) * SHUTTER)) ?? REST)
    posed.save()
    posed.globalAlpha = at.alpha / samples
    if (at.blur > 0.5) posed.filter = `blur(${(at.blur * size.height) / 1000}px)`
    applyPose(posed, title, size, at)
    posed.drawImage(piece, 0, 0)
    posed.restore()
  }
  backdrop(g, title, size, clock)
  g.drawImage(posed.canvas, 0, 0)
  return out
}
