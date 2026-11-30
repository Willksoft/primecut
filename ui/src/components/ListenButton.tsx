import { Pause, Play } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { previewing, watchPreview } from '../media/preview'
import { player } from '../store'

/** ▶ para oír algo antes de usarlo; mientras suena es ⏸. */
export function ListenButton({ id, name, listen, className = 'icon' }: { id: string; name: string; listen: () => void; className?: string }) {
  const playing = useSyncExternalStore(watchPreview, previewing) === id
  return (
    <button
      className={className}
      aria-pressed={playing}
      aria-label={`${playing ? 'Parar' : 'Oír'} ${name}`}
      title={playing ? 'Parar' : 'Oír antes de ponerlo'}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        // El video y la muestra a la vez no se entienden.
        player.pause()
        listen()
      }}
    >
      {playing ? <Pause size={13} /> : <Play size={13} />}
    </button>
  )
}
