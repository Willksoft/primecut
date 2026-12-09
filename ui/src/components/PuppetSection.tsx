/** Marioneta en el panel: clavar puntos en el video y quitarlos. */
import { useEffect } from 'react'
import { commands } from '../commands'
import type { Clip } from '../model/timeline'
import { useStore } from '../store'

export function PuppetSection({ clip }: { clip: Clip }) {
  const editing = useStore((s) => s.puppetEdit === clip.id)
  const pins = clip.puppet?.pins ?? []
  // Al elegir otra cosa, los puntos dejan de estar a mano.
  useEffect(() => () => useStore.setState({ puppetEdit: null }), [clip.id])
  return (
    <div className="section-body">
      <button className="secondary" aria-pressed={editing} onClick={() => useStore.setState({ puppetEdit: editing ? null : clip.id, cornerEdit: null })}>
        {editing ? 'Terminar' : 'Poner puntos'}
      </button>
      <p className="note">
        Pulsa en el video para clavar puntos. Mueve el cursor del tiempo y arrastra un punto: la imagen se dobla con él y queda animada. Los que no muevas
        la sujetan. Doble clic quita un punto.
      </p>
      {pins.length > 0 && (
        <button className="secondary" onClick={() => commands.setPuppet(clip.id, undefined)}>
          Quitar marioneta ({pins.length})
        </button>
      )}
    </div>
  )
}
