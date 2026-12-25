/**
 * Poner otro fondo detrás de un clip de la pista principal: el clip sube a la primera pista de arriba, en el mismo
 * momento, y su sitio lo ocupa el fondo nuevo (una foto quieta o un video, repetido si es más corto). La duración del
 * proyecto y todo lo demás no se mueven. Es puro.
 */
import { MAX_LANES, type Item } from './connected.ts'
import { isGap } from './gaps.ts'
import { length, MIN_CLIP, newClip, place, type Clip } from './timeline.ts'

export interface Backdrop {
  mediaId: string
  /** Lo que dura el video; null en una foto. */
  seconds: number | null
}

/** Un video más corto que esto en proporción se repetiría demasiadas veces. */
const MOST_REPEATS = 100

/** Los trozos del fondo nuevo que llenan `total` segundos, sin sonido: el que se oye es el del clip de delante. */
function pieces(source: Backdrop, total: number): Clip[] | null {
  const one = source.seconds ?? total
  if (one < MIN_CLIP || total / one > MOST_REPEATS) return null
  const made: Clip[] = []
  for (let left = total; left > (made.length ? MIN_CLIP : 0); left -= one) made.push({ ...newClip(source.mediaId, Math.min(one, left)), muted: true, look: { fill: true } })
  return made
}

const crosses = (a: Item, b: { at: number; end: number }) => a.at < b.end - 0.0005 && a.at + length(a) > b.at + 0.0005

/** Deja libre la pista 1 en ese tramo: lo que haya sube, y empuja a lo que se encuentre. Null si no caben. */
function raised(items: Item[], span: { at: number; end: number }): Item[] | null {
  const lanes = new Map(items.map((i) => [i.id, i.lane]))
  const push = (lane: number, zone: { at: number; end: number }, not: ReadonlySet<number>): boolean => {
    for (const item of items) {
      if (not.has(item.id) || lanes.get(item.id) !== lane || !crosses(item, zone)) continue
      if (lane + 1 > MAX_LANES) return false
      lanes.set(item.id, lane + 1)
      if (!push(lane + 1, { at: item.at, end: item.at + length(item) }, new Set([...not, item.id]))) return false
    }
    return true
  }
  if (!push(1, span, new Set())) return null
  return items.map((i) => (lanes.get(i.id) === i.lane ? i : { ...i, lane: lanes.get(i.id)! }))
}

/** Null si el clip no está en la principal o el fondo no puede llenar su tiempo. */
export function withBackdrop(clips: Clip[], items: Item[], id: number, source: Backdrop): { clips: Clip[]; items: Item[] } | null {
  const placed = place(clips).find((p) => p.clip.id === id)
  if (!placed || isGap(placed.clip)) return null
  const made = pieces(source, length(placed.clip))
  const rest = raised(items, { at: placed.start, end: placed.end })
  if (!made || !rest) return null
  // La transición es de la pista principal: se queda en ella, ahora en el fondo.
  const { transition, ...clip } = placed.clip
  if (transition) made[0] = { ...made[0], transition }
  return { clips: clips.toSpliced(placed.index, 1, ...made), items: [...rest, { ...clip, at: placed.start, lane: 1 }] }
}
