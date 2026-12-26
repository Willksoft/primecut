/** Lo que se crea de un toque desde «Medios»: clips cortos de un video largo y un montaje al ritmo de la música. */
import { AudioLines, Scissors } from '../icons'
import { isBlank } from '../model/background'
import { hosted } from '../platform'
import { player, useStore } from '../store'

export function CrearSolo() {
  const vacio = useStore((s) => isBlank(s.clips, s.items))
  const nada = useStore((s) => s.order.length === 0)
  // La demo del navegador no escucha la voz ni lee la onda de una canción.
  if (nada || !(hosted || import.meta.env.DEV)) return null
  const abrir = (dialog: 'clips' | 'ritmo') => {
    player.pause()
    useStore.setState({ dialog })
  }
  return (
    <div className="crear-solo" role="group" aria-label="Crear de un toque">
      <button type="button" disabled={vacio} onClick={() => abrir('clips')} title={vacio ? 'Primero pon un video en el timeline' : 'Saca los mejores momentos de un video largo, en vertical y con captions'}>
        <Scissors size={16} aria-hidden />
        <span>Clips</span>
      </button>
      <button type="button" onClick={() => abrir('ritmo')} title="Monta tus videos y fotos con los cambios en los golpes de una canción">
        <AudioLines size={16} aria-hidden />
        <span>Ritmo</span>
      </button>
    </div>
  )
}
