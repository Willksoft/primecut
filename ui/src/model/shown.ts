/** El ojo de cada pista: lo oculto no se ve ni se exporta, pero sigue sonando. */
import type { Item, Tracks } from './connected.ts'
import { gap, isGap } from './gaps.ts'
import { length, type Clip } from './timeline.ts'

export const anyHidden = (tracks: Tracks) => Object.values(tracks).some((t) => t.hidden)

/** Lo que de verdad se ve: la principal oculta queda en negro y las demás desaparecen. */
export function shown(clips: Clip[], items: Item[], tracks: Tracks): { clips: Clip[]; items: Item[] } {
  if (!anyHidden(tracks)) return { clips, items }
  return {
    clips: tracks[0]?.hidden ? clips.map((c) => (isGap(c) ? c : gap(length(c), c.id))) : clips,
    items: items.filter((i) => i.lane < 0 || !tracks[i.lane]?.hidden),
  }
}
