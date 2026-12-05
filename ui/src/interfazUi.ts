/** Poner componentes de interfaz, cambiar su tema y aplicar gestos desde la aplicación. Parte del almacén. */
import type { Item } from './model/connected'
import { MAX_LANES } from './model/connected'
import { duration } from './model/timeline'
import { aplicarTema, construirComponente, type InterfazTema, type PonerComponente } from './model/interfaz'
import { aplicarGesto, type GestoId, type GestoOpciones } from './model/interfaz-gestos'
import { laneAbove } from './additions'
import { commit, ensureCanvas, get, notify, player, projectCanvas, set, snapTime } from './store'

/** Pone un componente con todas sus capas, agrupadas, en el cursor. */
export function ponerComponente(id: string, how: PonerComponente = {}): boolean {
  ensureCanvas()
  const { clips, items, tema } = get()
  const size = projectCanvas()
  const at = snapTime(Math.min(player.time, Math.max(0, duration(clips) - 0.1)))
  const seconds = how.seconds ?? 5
  const built = construirComponente(id, tema, { ...how, at, seconds, aspecto: size.width / size.height })
  if (!built.length) return false
  const base = laneAbove(items, at, at + seconds)
  if (base + built.length - 1 > MAX_LANES) {
    notify('No quedan pistas libres para el componente.', { kind: 'error' })
    return false
  }
  const group = 1 + Math.max(0, ...items.map((i) => i.group ?? 0))
  const added: Item[] = built.map((item, i) => ({ ...item, lane: base + i, group }))
  if (!commit(clips, { items: [...items, ...added], selection: added.map((i) => i.id), time: at })) return false
  notify(`${added.length} capas puestas. Con clic derecho en una: «Gesto».`, { key: 'interfaz' })
  return true
}

/** Cambia el tema del proyecto y recolorea solo las capas de componente. */
export function ponerTema(tema: InterfazTema): void {
  const { clips, items } = get()
  const next = aplicarTema(items, tema)
  set({ tema })
  if (next !== items) commit(clips, { items: next, time: player.time })
}

/** Aplica un gesto a lo elegido (o a las capas dadas). */
export function ponerGesto(gesto: GestoId, ids = get().selection, how: GestoOpciones = {}): boolean {
  if (!ids.length) {
    notify('Elige primero la capa o el grupo del componente.', { kind: 'error' })
    return false
  }
  const { clips, items, tema } = get()
  const result = aplicarGesto(items, ids, gesto, player.time, { ...how, tema })
  const added = result.added.map((item) => ({ ...item, lane: Math.min(MAX_LANES, Math.max(1, item.lane)) }))
  if (!commit(clips, { items: result.items, selection: [...ids, ...added.map((i) => i.id)], time: player.time })) return false
  return true
}
