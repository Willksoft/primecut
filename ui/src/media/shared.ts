/** Miniaturas compartidas entre el timeline y la biblioteca. */
import { player } from '../store'
import { Thumbnails } from './thumbnails'

const listeners = new Set<() => void>()

export const thumbnails = new Thumbnails(
  () => player.playing,
  () => {
    for (const listener of listeners) listener()
  },
)

export function onThumbnail(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
