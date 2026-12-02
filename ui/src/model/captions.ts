/**
 * Subtítulos palabra por palabra como capas: la tarjeta de una frase con los tiempos de cada palabra, y cómo se
 * cambia la plantilla de los que ya están puestos sin volver a escuchar el video (se conservan texto y tiempos).
 */
import { captionKind, isCaptionKind, placing } from './captionlooks.ts'
import { graphicTitle } from './graphics.ts'
import type { Title } from './title.ts'
import type { Item } from './connected.ts'
import { length } from './timeline.ts'

export interface CaptionStyle {
  /** Color de realce (la palabra que suena, la caja de color…). */
  accent: string
  /** Color del texto. */
  text: string
  /** Altura, de 0 (arriba) a 1 (abajo); sin él, la de la plantilla. */
  y?: number
}

export const CAPTION_DEFAULTS: CaptionStyle = { accent: '#c6f432', text: '#ffffff' }

/** «desde|hasta» por palabra, en segundos de la capa, una línea por palabra. */
export const timesOf = (words: { from: number; to: number }[], start: number): string => words.map((w) => `${(w.from - start).toFixed(2)}|${(w.to - start).toFixed(2)}`).join('\n')

/** Los mismos tiempos repartidos a partes iguales, para una frase de la que no se saben (un .srt, un texto a mano). */
export function evenTimes(text: string, seconds: number): string {
  const count = text.split(/\s+/).filter(Boolean).length
  if (!count) return ''
  const step = seconds / count
  return Array.from({ length: count }, (_, i) => `${(i * step).toFixed(2)}|${((i + 1) * step).toFixed(2)}`).join('\n')
}

/** La capa de texto de una tarjeta de subtítulos con la plantilla `kind`. */
export function captionTitle(kind: string, text: string, second: string, style: CaptionStyle, portrait: boolean): Title {
  const base = graphicTitle(kind)
  return {
    ...base,
    subtitle: true,
    text,
    y: style.y ?? placing(kind, portrait).y,
    graphic: { ...base.graphic!, colors: [style.accent, style.text, '#111312'], second },
  }
}

/**
 * Cambia la plantilla de todos los subtítulos de las capas. Si venían de una plantilla por palabra se conservan sus
 * tiempos; si eran frases normales (.srt, texto a mano), las palabras se reparten por igual en lo que dura la capa.
 */
export function restyleCaptions(items: Item[], kind: string, style: CaptionStyle, portrait: boolean): { items: Item[]; changed: number } {
  if (!isCaptionKind(kind)) throw new Error(`«${kind}» no es una plantilla de subtítulos.`)
  let changed = 0
  const result = items.map((item) => {
    if (!item.title?.subtitle) return item
    const old = item.title.graphic
    const keep = old && isCaptionKind(old.kind) && old.second ? old.second : evenTimes(item.title.text, length(item))
    changed++
    return { ...item, title: captionTitle(kind, item.title.text, keep, style, portrait) }
  })
  return { items: result, changed }
}

/** Las plantillas a las que se puede pasar, por su id corto («viral», «caja-oscura»…) o su tipo («sub-viral»). */
export const captionKindOf = (id: string): string | undefined => {
  const kind = id.startsWith('sub-') ? id : captionKind(id)
  return isCaptionKind(kind) ? kind : undefined
}
