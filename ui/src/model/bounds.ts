/**
 * Dónde queda y cuánto ocupa una capa en un instante, en fracciones del cuadro.
 * Para textos, formas y piezas se estima con sus medidas; en la interfaz, cuando se
 * puede dibujar, se mide de verdad (ver media/hittest.ts). Es lo que usan alinear,
 * repartir y la transición entre estados.
 */
import { ownPlacement } from './links.ts'
import { length, type Clip } from './timeline.ts'
import type { Title } from './title.ts'
import { chosenSize } from './graphics.ts'

export interface Frame {
  width: number
  height: number
}

/** La caja de una capa: centro, tamaño y giro, todo en fracciones del cuadro. */
export interface Bounds {
  x: number
  y: number
  width: number
  height: number
  rotate: number
}

/** Lo que mide un archivo de imagen o video, si se conoce. */
export interface Source {
  width: number
  height: number
}

const fit = (source: Source, frame: Frame): { width: number; height: number } => {
  if (!source.width || !source.height) return { width: 1, height: 1 }
  const scale = Math.min(frame.width / source.width, frame.height / source.height)
  return { width: (source.width * scale) / frame.width, height: (source.height * scale) / frame.height }
}

const longestLine = (text: string): number => Math.max(0, ...text.split('\n').map((line) => line.length))

/** Medidas estimadas de un texto: alto de letra, líneas y ancho del bloque. */
export function textBounds(title: Title, _frame: Frame): { width: number; height: number } {
  const lines = Math.max(1, title.text.split('\n').length)
  const letter = Math.max(0.001, title.size)
  const leading = title.leading ?? 1.25
  const height = letter * leading * lines
  const wide = Math.min(title.blockWidth ?? 0.9, longestLine(title.text) * letter * 0.56 + (title.spacing ?? 0) * letter * 6)
  return { width: Math.max(letter * 0.5, wide), height }
}

/** Medidas estimadas de una forma, una pieza o un fondo. */
export function drawnBounds(title: Title, frame: Frame): { width: number; height: number } {
  if (title.shape) {
    // Las formas miden en fracciones del alto: el ancho se pasa al del cuadro.
    return { width: title.shape.width * (frame.height / Math.max(1, frame.width)), height: title.shape.height }
  }
  if (title.graphic) {
    const size = chosenSize(title.graphic)
    // Las pantallas y las cajas grandes ocupan más; el resto, una tarjeta.
    const wide = /^(sc|bg|wf|dk|fm)-/.test(title.graphic.kind) ? 0.86 : 0.68
    return { width: Math.max(0.02, wide * size), height: Math.max(0.02, (wide === 0.86 ? 0.58 : 0.42) * size) }
  }
  return textBounds(title, frame)
}

/**
 * La caja de una capa en ese instante del timeline. `source` son las medidas del
 * archivo cuando la capa es un video o una foto; sin ellas se toma el cuadro entero.
 */
export function layerBounds(clip: Clip, start: number, time: number, frame: Frame, source?: Source): Bounds {
  const placement = ownPlacement(clip, start, time)
  let width = 1
  let height = 1
  if (clip.title) {
    const own = drawnBounds(clip.title, frame)
    width = own.width
    height = own.height
  } else if (source) {
    const fitted = fit(source, frame)
    width = fitted.width
    height = fitted.height
  }
  // Un texto sujeto por un borde tiene en x ese borde: su centro queda medio ancho hacia dentro.
  const pin = clip.title && !clip.title.shape && !clip.title.graphic ? clip.title.pin : undefined
  const shift = pin ? ((pin === 'left' ? 1 : -1) * width * placement.zoom) / 2 : 0
  return {
    x: placement.x + shift,
    y: placement.y,
    width: Math.max(0.001, width * placement.zoom),
    height: Math.max(0.001, height * placement.zoom),
    rotate: placement.rotate,
  }
}

/** El instante de la capa que interesa: el cursor si cae dentro; si no, su principio. */
export function insideTime(clip: Clip, start: number, wanted: number): number {
  return start + Math.max(0, Math.min(length(clip), wanted - start))
}
