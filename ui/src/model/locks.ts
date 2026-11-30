/** Pistas bloqueadas: lo que hay en ellas no se puede tocar. */
import { type Item, type Tracks } from './connected.ts'
import { type Clip } from './timeline.ts'

const same = (a: Item, b: Item) => JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 })

/**
 * Revisa una edición. Devuelve los conectados que deben quedar, o null si toca
 * algo bloqueado. Si lo bloqueado solo se habría desplazado porque cambió la
 * principal, se queda donde estaba.
 */
export function respectLocks(
  tracks: Tracks,
  before: { clips: Clip[]; items: Item[] },
  after: { clips: Clip[]; items: Item[] },
): Item[] | null {
  const locked = (lane: number) => Boolean(tracks[lane]?.locked)
  if (locked(0) && after.clips !== before.clips) return null
  if (before.items === after.items) return after.items

  const previous = new Map(before.items.map((i) => [i.id, i]))
  const next = new Map(after.items.map((i) => [i.id, i]))
  for (const item of before.items) {
    if (!locked(item.lane)) continue
    const now = next.get(item.id)
    if (!now || !same(item, now)) return null
  }
  // Tampoco se puede meter nada nuevo en una pista bloqueada.
  if (after.items.some((i) => locked(i.lane) && previous.get(i.id)?.lane !== i.lane)) return null

  const kept = after.items.map((i) => (locked(i.lane) ? previous.get(i.id)! : i))
  return kept.every((item, n) => item === after.items[n]) ? after.items : kept
}

/** Coloca algo como si las pistas bloqueadas estuvieran llenas, para no caer en ellas. */
export function avoiding<T extends { items: Item[] } | null>(tracks: Tracks, items: Item[], place: (items: Item[]) => T): T {
  const blockers: Item[] = Object.entries(tracks)
    .filter(([lane, track]) => track.locked && Number(lane) !== 0)
    .map(([lane]) => ({ id: -100 - Number(lane), mediaId: '', from: 0, to: 1e9, at: 0, lane: Number(lane), volume: 0, muted: true }))
  if (!blockers.length) return place(items)
  const result = place([...items, ...blockers])
  return result && { ...result, items: result.items.filter((i) => i.id > -50) }
}
