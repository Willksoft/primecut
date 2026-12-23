/**
 * La media de varios instantes de un mismo cuadro (desenfoque de movimiento), juntados por
 * parejas. Sumando muchas copias muy tenues, cada una se redondea a 8 bits antes de sumarse:
 * los degradados salían a franjas y los brillos suaves se perdían.
 */
import { alVolverGrafica } from './grafica.ts'

type G = OffscreenCanvasRenderingContext2D

const spare = new Map<string, OffscreenCanvas>()
alVolverGrafica(() => spare.clear())
function board(name: string, width: number, height: number): G {
  let canvas = spare.get(name)
  if (!canvas || canvas.width !== width || canvas.height !== height) spare.set(name, (canvas = new OffscreenCanvas(width, height)))
  const g = canvas.getContext('2d')!
  g.reset()
  return g
}

/** Varios instantes ya promediados en un lienzo, y cuántos son. */
interface Blend {
  g: G
  count: number
}

/** La media de dos grupos de instantes, cada uno según cuántos lleva; queda en el lienzo del primero. */
function joined(a: Blend, b: Blend, tag: string): Blend {
  const { width, height } = a.g.canvas
  const count = a.count + b.count
  const mean = board(`${tag}-media`, width, height)
  mean.globalCompositeOperation = 'lighter'
  mean.globalAlpha = a.count / count
  mean.drawImage(a.g.canvas, 0, 0)
  mean.globalAlpha = b.count / count
  mean.drawImage(b.g.canvas, 0, 0)
  a.g.reset()
  a.g.drawImage(mean.canvas, 0, 0)
  return { g: a.g, count }
}

/**
 * Pinta `count` instantes con `paint` (cada uno en un lienzo transparente) y devuelve su media.
 * El lienzo devuelto vale hasta la siguiente llamada con el mismo `tag`.
 */
export function average(tag: string, count: number, size: { width: number; height: number }, paint: (g: G, i: number) => void): OffscreenCanvas {
  const stack: Blend[] = []
  for (let i = 0; i < Math.max(1, count); i++) {
    const g = board(`${tag}-${stack.length}`, size.width, size.height)
    paint(g, i)
    let next: Blend = { g, count: 1 }
    while (stack.length && stack[stack.length - 1].count === next.count) next = joined(stack.pop()!, next, tag)
    stack.push(next)
  }
  while (stack.length > 1) {
    const last = stack.pop()!
    stack.push(joined(stack.pop()!, last, tag))
  }
  return stack[0].g.canvas
}
