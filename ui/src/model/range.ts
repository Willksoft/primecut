/** Recorta el timeline a un tramo, para exportar solo esa parte. */
import { type Item } from './connected.ts'
import { entering, length, MIN_CLIP, place, ranged, sourceAt, type Clip } from './timeline.ts'

export function cropRange(clips: Clip[], items: Item[], a: number, b: number): { clips: Clip[]; items: Item[] } {
  /** La parte de un clip que empieza en `start` y cae dentro del tramo. */
  const inside = <T extends Clip>(clip: T, start: number): T | null => {
    const from = Math.max(0, a - start)
    const to = Math.min(length(clip), b - start)
    if (to - from < MIN_CLIP) return null
    return {
      // Si se recorta el principio, ya no se entra por la transición.
      ...ranged(from > 0.001 ? entering(clip) : clip, sourceAt(clip, from), sourceAt(clip, to)),
      // Un borde recortado pierde su fundido: ahí no empieza ni acaba nada.
      fadeIn: from > 0.001 ? 0 : clip.fadeIn,
      fadeOut: to < length(clip) - 0.001 ? 0 : clip.fadeOut,
    }
  }
  return {
    clips: place(clips).flatMap(({ clip, start }) => inside(clip, start) ?? []),
    items: items.flatMap((item) => {
      const part = inside(item, item.at)
      return part ? [{ ...part, at: Math.max(0, item.at - a) }] : []
    }),
  }
}
