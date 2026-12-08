/**
 * Subtítulos y captions como capas. No son lo mismo:
 * - Captions: palabras animadas al ritmo de la voz, en tarjetas cortas. Pueden ser una plantilla propia (`sub-…`, ver
 *   captionlooks.ts), un texto animado de la biblioteca con todo su aspecto (`texto:<id>`, ver textcaptions.ts:
 *   letra, degradado, resplandor, sombras, efectos y modo de fusión) o cualquier animación por palabras de la
 *   biblioteca de textos (`anim:<efecto>`).
 * - Subtítulos: la frase entera, quieta, con un estilo del grupo «Subtítulos» de la biblioteca de textos
 *   (`estilo:<id>`).
 * Aquí está la tarjeta de cada uno y cómo se cambia la plantilla de los que ya están puestos sin volver a escuchar el
 * video (se conservan texto y tiempos).
 */
import { KINDS, motionId } from './anim.ts'
import { captionKind, isCaptionKind, placing } from './captionlooks.ts'
import { graphicTitle } from './graphics.ts'
import { STYLES, styled, type Title } from './title.ts'
import type { Item } from './connected.ts'
import { length } from './timeline.ts'
import { textCaptionOf, textCaptionTitle } from './textcaptions.ts'

export interface CaptionStyle {
  /** Color de realce (la palabra que suena, la caja de color…). */
  accent: string
  /** Color del texto. */
  text: string
  /** Altura, de 0 (arriba) a 1 (abajo); sin él, la de la plantilla. */
  y?: number
}

export const CAPTION_DEFAULTS: CaptionStyle = { accent: '#c6f432', text: '#ffffff' }

/** Los estilos de subtítulos de frase: el grupo «Subtítulos» de la biblioteca de textos. */
export const SUBTITLE_STYLES = STYLES.filter((s) => s.group === 'Subtítulos')
/** Las animaciones de la biblioteca de textos que sirven de captions (todas, por palabras). */
export const TEXT_CAPTIONS = KINDS

export const styleKind = (id: string): string => `estilo:${id}`
export const animKind = (effect: string): string => `anim:${effect}`
const phraseStyle = (kind: string) => (kind.startsWith('estilo:') ? SUBTITLE_STYLES.find((s) => s.id === kind.slice(7)) : undefined)
const textEffect = (kind: string) => (kind.startsWith('anim:') ? TEXT_CAPTIONS.find((k) => k.id === kind.slice(5)) : undefined)

/** ¿Es un subtítulo de frase (no palabra por palabra)? */
export const isPhraseKind = (kind: string): boolean => Boolean(phraseStyle(kind))
/** ¿Se puede usar para subtítulos o captions? */
export const isSubtitleKind = (kind: string): boolean => isCaptionKind(kind) || Boolean(textEffect(kind)) || Boolean(phraseStyle(kind)) || Boolean(textCaptionOf(kind))

/** El modo de fusión que lleva la capa de una tarjeta (los textos animados de la biblioteca traen el suyo). */
export const captionBlend = (kind: string): string | undefined => textCaptionOf(kind)?.blend

/** «desde|hasta» por palabra, en segundos de la capa, una línea por palabra. */
export const timesOf = (words: { from: number; to: number }[], start: number): string => words.map((w) => `${(w.from - start).toFixed(2)}|${(w.to - start).toFixed(2)}`).join('\n')

/** Los mismos tiempos repartidos a partes iguales, para una frase de la que no se saben (un .srt, un texto a mano). */
export function evenTimes(text: string, seconds: number): string {
  const count = text.split(/\s+/).filter(Boolean).length
  if (!count) return ''
  const step = seconds / count
  return Array.from({ length: count }, (_, i) => `${(i * step).toFixed(2)}|${((i + 1) * step).toFixed(2)}`).join('\n')
}

/** La capa de texto de una tarjeta de captions con la plantilla `kind` (`sub-…`). */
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
 * La tarjeta de cualquier clase: plantilla de captions (`sub-…`), animación de la biblioteca de textos por palabras
 * (`anim:…`, entra palabra a palabra con la letra gruesa y el contorno de los captions) o subtítulo de frase
 * (`estilo:…`, el estilo tal cual).
 */
export function captionCard(kind: string, text: string, second: string, style: CaptionStyle, portrait: boolean): Title {
  const template = textCaptionOf(kind)
  if (template) return textCaptionTitle(template, text, portrait, style.y ?? placing('', portrait).y)
  const phrase = phraseStyle(kind)
  if (phrase) return { ...styled(phrase.id, text), subtitle: true, ...(style.y !== undefined ? { y: style.y } : {}) }
  const effect = textEffect(kind)
  if (effect)
    return {
      // La base es el subtítulo «Borde negro»: letra blanca con contorno.
      ...styled('subwhite', text),
      subtitle: true,
      size: portrait ? 0.085 : 0.07,
      color: style.text,
      bold: true,
      weight: 800,
      outline: '#000000',
      outlineWidth: 0.16,
      y: style.y ?? placing('', portrait).y,
      animIn: motionId(effect.id, 'word', 'forward'),
      animTime: 0.6,
    }
  return captionTitle(kind, text, second, style, portrait)
}

/**
 * Cambia la plantilla de todos los subtítulos y captions de las capas. Si venían de una plantilla por palabra se
 * conservan sus tiempos; si eran frases (.srt, texto a mano, un estilo de frase), las palabras se reparten por igual.
 */
export function restyleCaptions(items: Item[], kind: string, style: CaptionStyle, portrait: boolean): { items: Item[]; changed: number } {
  if (!isSubtitleKind(kind)) throw new Error(`«${kind}» no es una plantilla de subtítulos ni de captions.`)
  let changed = 0
  const result = items.map((item) => {
    if (!item.title?.subtitle) return item
    const old = item.title.graphic
    const keep = old && isCaptionKind(old.kind) && old.second ? old.second : evenTimes(item.title.text, length(item))
    changed++
    const blend = captionBlend(kind)
    const { blend: _old, ...rest } = item
    return { ...rest, ...(blend ? { blend } : {}), title: captionCard(kind, item.title.text, keep, style, portrait) }
  })
  return { items: result, changed }
}

/**
 * Las plantillas a las que se puede pasar: de captions por su id corto («viral», «caja-oscura»…) o su tipo
 * («sub-viral»), una animación de la biblioteca de textos («anim:<efecto>» o el efecto solo) o un estilo de subtítulo
 * de frase («estilo:<id>» o el id solo, como «subcine»).
 */
export const captionKindOf = (id: string): string | undefined => {
  const kind = id.startsWith('sub-') || id.includes(':') ? id : captionKind(id)
  if (isSubtitleKind(kind)) return kind
  if (isSubtitleKind(styleKind(id))) return styleKind(id)
  if (isSubtitleKind(animKind(id))) return animKind(id)
  return undefined
}
