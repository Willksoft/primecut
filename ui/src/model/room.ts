/**
 * Lo que se pone encima del video no se recorta: si pasa del final, la pista principal
 * crece con un lienzo negro, y ese lienzo se encoge cuando ya no hace falta.
 */
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import { duration, length, MIN_CLIP, type Clip } from './timeline.ts'

/** El lienzo no pasa de una hora. */
const LONGEST = 3600

/** Solo lo que se ve encima: la música más larga que el video se sigue cortando al final. */
const shown = (i: Item) => i.lane > 0 && i.mediaId !== ADJUSTMENT
const end = (items: Item[]) => items.filter(shown).reduce((most, i) => Math.max(most, i.at + length(i)), 0)

/** Si para que quepa lo cambiado hay que añadir un lienzo nuevo al final. */
export const needsCanvas = (clips: Clip[], changed: Item[]): boolean =>
  clips.length > 0 && clips.at(-1)!.canvas === undefined && end(changed) > duration(clips) + 0.02

/**
 * La pista principal después de poner, mover o alargar `changed`. `blank` da un clip negro
 * nuevo; solo se usa si `needsCanvas`. Devuelve la misma lista si no cambia nada.
 */
export function room(clips: Clip[], items: Item[], changed: Item[], blank: () => Clip): Clip[] {
  const last = clips.at(-1)
  if (!last) return clips
  if (last.canvas === undefined) {
    if (!needsCanvas(clips, changed)) return clips
    const extra = Math.min(LONGEST, end(changed) - duration(clips))
    return [...clips, { ...blank(), from: 0, to: extra, muted: true, canvas: 0 }]
  }
  const before = duration(clips) - length(last)
  const wanted = Math.min(LONGEST, Math.max(last.canvas, end(items) - before, 0))
  if (wanted < MIN_CLIP && clips.length > 1) return clips.slice(0, -1)
  if (Math.abs(wanted - length(last)) < 0.001) return clips
  return [...clips.slice(0, -1), { ...last, to: last.from + Math.max(MIN_CLIP, wanted) }]
}
