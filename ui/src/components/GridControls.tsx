/**
 * Los ajustes de la cuadrícula (ver model/gridwipe.ts) en el inspector, para cambiarlos después de aplicar el plugin:
 * el tamaño de la cuadrícula y el orden en que aparecen las baldosas.
 */
import { commands } from '../commands'
import { GRID_ORDERS, GRIDS } from '../model/gridwipe'

const GRID_TRANSITION = /^(k-gw-)(\w+)-(\w+)(~.*)?$/

/** Una transición de cuadrícula (`k-gw-3x3-spiral`), partida en tamaño y orden; null si es de otra clase. */
export const gridTransitionOf = (id: string): { size: string; order: string; rhythm: string } | null => {
  const found = GRID_TRANSITION.exec(id)
  return found ? { size: found[2], order: found[3], rhythm: found[4] ?? '' } : null
}

/** El tamaño y el orden de la transición de cuadrícula elegida; al cambiarlos se queda con su ritmo. */
export function GridTransitionControls({ id }: { id: string }) {
  const parts = gridTransitionOf(id)
  if (!parts) return null
  const set = (size: string, order: string) => commands.setTransition(`k-gw-${size}-${order}${parts.rhythm}`)
  return (
    <>
      <div className="row">
        <span className="label">Cuadrícula</span>
        <div className="segmented" role="radiogroup" aria-label="Cuadrícula">
          {GRIDS.map((g) => (
            <button key={g.id} role="radio" aria-checked={parts.size === g.id} aria-pressed={parts.size === g.id} onClick={() => set(g.id, parts.order)}>
              {`${g.cols}×${g.rows}`}
            </button>
          ))}
        </div>
      </div>
      <label className="row switch">
        <span>Orden</span>
        <select value={parts.order} onChange={(e) => set(parts.size, e.target.value)}>
          {GRID_ORDERS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
