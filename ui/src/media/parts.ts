/**
 * Las partes de una pieza. Cada sitio del código que pinta algo es una parte: mientras la
 * pieza se dibuja se atienden sus pinceladas, y a cada una se le puede decir que no salga,
 * que salga de otro color o con otro texto. La animación sigue siendo la de la pieza, y el
 * visor y la exportación hacen lo mismo porque dibujan por aquí.
 */

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

export type Method = 'fill' | 'stroke' | 'fillRect' | 'strokeRect' | 'fillText' | 'strokeText' | 'drawImage'
const METHODS: Method[] = ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage']

export interface Verdict {
  skip?: boolean
  color?: string
}

export interface Handler {
  /** `site`: desde dónde se pinta; `style`: con qué color; `text`: lo que escribe. */
  paint: (site: string, method: Method, style: string | null, text: string | null, args?: unknown[]) => Verdict
  /** Texto cambiado a mano, por el que traía la pieza. */
  word: (text: string) => string
}

let busy = false
/** Cuántos marcos de la pila quedan por encima de `through`, y la parte impuesta por `unit`. */
let above = 0
let forced: string | null = null
/** Pinceladas que han salido: el cristal lo mira para no desenfocar lo que está oculto. */
let painted = 0
export const paintCount = () => painted
export const inParts = () => busy

const siteOf = (lines: string[]) => lines.slice(2, lines.length - above - 1).join('|')

/**
 * Todo lo que pinte `draw` es una sola parte: una esfera, un cristal o un icono se hacen
 * con muchas pinceladas y se ocultan o se sacan enteros.
 */
export function unit<T>(draw: () => T): T {
  if (!busy || forced !== null) return draw()
  forced = siteOf(new Error().stack!.split('\n'))
  try {
    return draw()
  } finally {
    forced = null
  }
}

/** El color nuevo con la transparencia que llevaba el de antes. */
function tinted(style: unknown, hex: string): string {
  const alpha = typeof style === 'string' && style.startsWith('rgba') ? Number(style.slice(style.lastIndexOf(',') + 1, -1)) : 1
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${alpha})`
}

/** Dibuja atendiendo cada pincelada sobre `g`. Dentro de otra, dibuja sin más. */
export function through(g: G, handler: Handler, draw: () => void): void {
  if (busy) return draw()
  const errors = Error as unknown as { stackTraceLimit: number }
  const limit = errors.stackTraceLimit
  errors.stackTraceLimit = 200
  // Lo que hay por encima de aquí cambia según quién pida el dibujo: no cuenta para saber el sitio.
  above = new Error().stack!.split('\n').length - 2
  const target = g as unknown as Record<string, (...args: unknown[]) => unknown>
  busy = true
  for (const name of METHODS) {
    const original = target[name]
    target[name] = function (...args: unknown[]) {
      const site = forced ?? siteOf(new Error().stack!.split('\n'))
      const stroke = name.startsWith('stroke')
      const text = name === 'fillText' || name === 'strokeText' ? String(args[0]) : null
      const style = name === 'drawImage' ? null : stroke ? g.strokeStyle : g.fillStyle
      const now = typeof style === 'string' ? style : null
      const verdict = handler.paint(site, name, now, text, args)
      if (verdict.skip) {
        // Lo que se rellenaba para recortar o dar sombra a lo siguiente no hace falta.
        return
      }
      painted++
      if (text !== null) args[0] = handler.word(text)
      // Dentro de una unidad, las luces y sombras en degradado se dejan: si no, quedaría plana.
      if (!verdict.color || name === 'drawImage' || (forced !== null && now === null)) return original.apply(g, args)
      if (stroke) g.strokeStyle = tinted(style, verdict.color)
      else g.fillStyle = tinted(style, verdict.color)
      original.apply(g, args)
      if (stroke) g.strokeStyle = style!
      else g.fillStyle = style!
    }
  }
  // Con el texto cambiado, medirlo también: así se vuelve a centrar solo.
  const measure = target.measureText
  target.measureText = (...args: unknown[]) => measure.call(g, handler.word(String(args[0])))
  try {
    draw()
  } finally {
    for (const name of [...METHODS, 'measureText']) delete target[name]
    busy = false
    errors.stackTraceLimit = limit
  }
}
