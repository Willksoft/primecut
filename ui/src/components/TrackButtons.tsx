/** Los botones de cada pista (ocultar, silenciar, bloquear) sobre la columna de nombres del timeline. */
import { Eye, EyeOff, Lock, LockOpen, Volume2, VolumeX } from '../icons'
import { namedTrack, type Item, type Tracks } from '../model/connected'
import { toggleTrack, useStore } from '../store'
import { layout, MAIN, rowHeight } from './timelineDraw'

/**
 * Van en todas las pistas, también en las vacías: así se puede silenciar u ocultar antes de poner algo. Con `soloVer`
 * (el timeline del agente) se dibujan igual que en el editor pero no son botones: ese timeline es para mirar.
 */
export function TrackButtons({ items, tracks, soloVer = false }: { items: Item[]; tracks: Tracks; soloVer?: boolean }) {
  const rows = layout(items)
  const used = [0, ...rows.lanes]
  return used.map((lane) => {
    const name = namedTrack(tracks, lane)
    const { muted, locked, hidden } = tracks[lane] ?? {}
    const style = { top: lane === 0 ? rows.main : rows.top(lane), height: lane === 0 ? MAIN : rowHeight(lane) }
    if (soloVer)
      return (
        <div key={lane} className="track-buttons" style={style} aria-hidden>
          {lane >= 0 && <span data-on={hidden || undefined}>{hidden ? <EyeOff size={13} /> : <Eye size={13} />}</span>}
          <span data-on={muted || undefined}>{muted ? <VolumeX size={13} /> : <Volume2 size={13} />}</span>
          <span data-on={locked || undefined}>{locked ? <Lock size={13} /> : <LockOpen size={13} />}</span>
        </div>
      )
    return (
      <div key={lane} className="track-buttons" style={style}>
        {lane >= 0 && (
          <button
            onClick={() => toggleTrack(lane, 'hidden')}
            aria-pressed={Boolean(hidden)}
            aria-label={`Ocultar ${name}`}
            title={hidden ? `Mostrar ${name}` : `Ocultar ${name}`}
          >
            {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        )}
        <button
          onClick={() => toggleTrack(lane, 'muted')}
          aria-pressed={Boolean(muted)}
          aria-label={`Silenciar ${name}`}
          title={muted ? `Activar el sonido de ${name}` : `Silenciar ${name}`}
        >
          {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
        </button>
        <button
          onClick={() => toggleTrack(lane, 'locked')}
          aria-pressed={Boolean(locked)}
          aria-label={`Bloquear ${name}`}
          title={locked ? `Desbloquear ${name}` : `Bloquear ${name}`}
        >
          {locked ? <Lock size={13} /> : <LockOpen size={13} />}
        </button>
      </div>
    )
  })
}

/** Los del editor: siguen al proyecto abierto. */
export function EditorTrackButtons() {
  const items = useStore((s) => s.items)
  const tracks = useStore((s) => s.tracks)
  return <TrackButtons items={items} tracks={tracks} />
}
