/** Marcadores del timeline. Parte del almacén (store.ts, que lo vuelve a exportar). */
import type { Marker } from './model/project'
import { nextId } from './model/timeline'
import { ensureCanvas } from './additions'
import { get, player, set, snapTime, snapshot } from './store'

export function addMarker(): void {
  // Sin videos se pone antes el lienzo: un marcador también se puede poner.
  if (!get().clips.length) ensureCanvas()
  const { markers } = get()
  const at = snapTime(player.time)
  if (markers.some((m) => Math.abs(m.at - at) < 0.05)) return
  const before = snapshot()
  const marker = { id: nextId(), at, name: `Marcador ${markers.length + 1}` }
  set((s) => ({ markers: [...s.markers, marker].sort((a, b) => a.at - b.at), past: [...s.past, before], future: [] }))
}

const changeMarkers = (markers: Marker[]) => {
  const before = snapshot()
  set((s) => ({ markers, past: [...s.past, before], future: [], dialog: null, marker: null }))
}

export const renameMarker = (id: number, name: string) =>
  changeMarkers(get().markers.map((m) => (m.id === id ? { ...m, name } : m)))
export const removeMarker = (id: number) => changeMarkers(get().markers.filter((m) => m.id !== id))
