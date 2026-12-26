/** Recorta el timeline a un tramo, para exportar solo esa parte. */
import { type Item } from './connected.ts'
import { entering, length, MIN_CLIP, place, ranged, sourceAt, speedOf, type Clip } from './timeline.ts'

/** Con `trimmed`, las animaciones de lo recortado siguen por donde iban en vez de volver a empezar (ver compose.ts). */
export function cropRange(clips: Clip[], items: Item[], a: number, b: number): { clips: Clip[]; items: Item[] } {
  /** La parte de un clip que empieza en `start` y cae dentro del tramo. */
  const inside = <T extends Clip>(clip: T, start: number): T | null => {
    const from = Math.max(0, a - start)
    const to = Math.min(length(clip), b - start)
    if (to - from < MIN_CLIP) return null
    const cut = from > 0.001 || to < length(clip) - 0.001
    const whole = clip.trimmed ?? { from: clip.from, rate: speedOf(clip), before: 0, whole: length(clip) }
    return {
      // Si se recorta el principio, ya no se entra por la transición.
      ...ranged(from > 0.001 ? entering(clip) : clip, sourceAt(clip, from), sourceAt(clip, to)),
      // Un borde recortado pierde su fundido: ahí no empieza ni acaba nada.
      fadeIn: from > 0.001 ? 0 : clip.fadeIn,
      fadeOut: to < length(clip) - 0.001 ? 0 : clip.fadeOut,
      ...(cut ? { trimmed: { ...whole, before: whole.before + from } } : {}),
      // Lo que se funde con su compuesto se cuenta desde que empieza la capa.
      ...(cut && clip.fadeGroup ? { fadeGroup: { ...clip.fadeGroup, keys: clip.fadeGroup.keys.map(([t, v]): [number, number] => [t - from, v]) } } : {}),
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
