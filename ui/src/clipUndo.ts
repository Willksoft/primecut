/** «Deshacer en este clip»: vuelve atrás lo último que cambió en él sin tocar lo demás (el cálculo, en model/cliphistory.ts). */
import { previousClip } from './model/cliphistory'
import type { Clip } from './model/timeline'
import { commit, notify, player, snapshot, useStore } from './store'

/** Si ese clip tiene algo que deshacer. */
export const canUndoClip = (id: number): boolean => previousClip(useStore.getState().past, snapshot(), id) !== undefined

/** Deshace el último cambio de esos clips (o de los elegidos), en un paso que «Deshacer» también quita. Dice cuántos cambiaron. */
export function undoClips(ids: number[] = useStore.getState().selection): number {
  const { past } = useStore.getState()
  const now = snapshot()
  const back = new Map(
    ids.flatMap((id): [number, Clip][] => {
      const clip = previousClip(past, now, id)
      return clip ? [[id, clip]] : []
    }),
  )
  if (!back.size) {
    notify(ids.length ? 'No hay nada que deshacer en ese clip.' : 'Elige el clip en el que quieres deshacer.')
    return 0
  }
  const swap = <T extends Clip>(list: T[]): T[] => (list.some((c) => back.has(c.id)) ? list.map((c) => (back.get(c.id) as T | undefined) ?? c) : list)
  if (!commit(swap(now.clips), { items: swap(now.items), time: player.time })) return 0
  // Así el siguiente va un paso más atrás, en vez de volver a poner lo que se acaba de quitar.
  useStore.setState((s) => ({ past: [...s.past.slice(0, -1), { ...s.past.at(-1)!, only: [...back.keys()] }] }))
  return back.size
}
