import { useState } from 'react'
import { removeMarker, renameMarker, useStore } from '../store'
import { Sheet } from './Sheet'

/** Nombre de un marcador. */
export function MarkerDialog() {
  const id = useStore((s) => s.marker)
  const marker = useStore((s) => s.markers.find((m) => m.id === id))
  const [name, setName] = useState(marker?.name ?? '')
  if (!marker) return null
  return (
    <Sheet
      title="Marcador"
      action="Guardar"
      onSubmit={() => renameMarker(marker.id, name.trim() || marker.name)}
      aside={
        <button type="button" className="secondary" onClick={() => removeMarker(marker.id)}>
          Quitar marcador
        </button>
      }
    >
      <div className="fields">
        <label htmlFor="marker-name">Nombre</label>
        <div>
          <input id="marker-name" type="text" value={name} autoFocus maxLength={60} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
    </Sheet>
  )
}
