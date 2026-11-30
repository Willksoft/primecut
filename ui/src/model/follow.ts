/** De dónde está algo en el video original a dónde cae en el cuadro, y al revés; y el reencuadre. */
import type { Geometry, Size } from './compose.ts'
import { simplify, type Keyframe } from './keyframes.ts'

/** De un punto del cuadro (fracciones) al punto del archivo que se ve ahí. */
export function toSource(g: Geometry, canvas: Size, x: number, y: number): [number, number] {
  const angle = (-g.rotate * Math.PI) / 180
  const dx = (x - g.x) * canvas.width
  const dy = (y - g.y) * canvas.height
  const u = (dx * Math.cos(angle) - dy * Math.sin(angle)) / (g.width * canvas.width) + 0.5
  const v = (dx * Math.sin(angle) + dy * Math.cos(angle)) / (g.height * canvas.height) + 0.5
  const [left, top, right, bottom] = g.crop
  return [left + u * (1 - left - right), top + v * (1 - top - bottom)]
}

export function toCanvas(g: Geometry, canvas: Size, x: number, y: number): [number, number] {
  const [left, top, right, bottom] = g.crop
  const dx = ((x - left) / (1 - left - right) - 0.5) * g.width * canvas.width
  const dy = ((y - top) / (1 - top - bottom) - 0.5) * g.height * canvas.height
  const angle = (g.rotate * Math.PI) / 180
  return [g.x + (dx * Math.cos(angle) - dy * Math.sin(angle)) / canvas.width, g.y + (dx * Math.sin(angle) + dy * Math.cos(angle)) / canvas.height]
}

const round = (v: number) => Math.round(v * 10000) / 10000

/**
 * Fotogramas clave que llevan el encuadre sobre el sujeto. `centres`: [segundos del original, centro de 0 a 1];
 * `width`: lo que mide la imagen a cuadro completo, en anchos del cuadro (más de 1: sobra por los lados).
 */
export function reframeKeys(centres: [number, number][], width: number): Keyframe[] {
  const spare = Math.max(0, (width - 1) / 2)
  const keys = centres.map(([at, centre]) => ({
    at: round(at),
    x: round(Math.max(-spare, Math.min(spare, (0.5 - centre) * width))),
    y: 0,
    zoom: 1,
    rotate: 0,
    opacity: 1,
  }))
  return simplify(keys, 0.006)
}
