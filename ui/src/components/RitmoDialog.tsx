/** Video al ritmo: una canción, tus videos y fotos, y los cambios de plano caen en los golpes. */
import { Music } from '../icons'
import { useState } from 'react'
import { commands } from '../commands'
import { materialDelRitmo, montarAlRitmo } from '../creaciones'
import type { Ritmo } from '../model/ritmo'
import { notify, useStore } from '../store'
import { Poster } from './MediaPanel'
import { Sheet } from './Sheet'

const RITMOS: { id: Ritmo; nombre: string }[] = [
  { id: 'tranquilo', nombre: 'Tranquilo' },
  { id: 'normal', nombre: 'Normal' },
  { id: 'rapido', nombre: 'Rápido' },
]
const DURACIONES = [15, 30, 60, 0]

export function RitmoDialog() {
  const media = useStore((s) => s.media)
  // Al llegar archivos nuevos se vuelve a mirar qué hay.
  useStore((s) => s.order)
  const { planos, canciones } = materialDelRitmo()
  const [elegida, setElegida] = useState<string>()
  const [fuera, setFuera] = useState<ReadonlySet<string>>(new Set())
  const [ritmo, setRitmo] = useState<Ritmo>('normal')
  const [segundos, setSegundos] = useState(30)
  const [movimiento, setMovimiento] = useState(true)
  const cancion = elegida && canciones.includes(elegida) ? elegida : canciones[0]
  const van = planos.filter((id) => !fuera.has(id))

  return (
    <Sheet
      title="Video al ritmo"
      action="Montar"
      wide
      disabled={!cancion || !van.length || !media[cancion]?.peaks}
      aside={planos.length ? `${van.length} de ${planos.length} archivos` : undefined}
      onSubmit={() => {
        try {
          montarAlRitmo({ cancion, planos: van, ritmo, segundos, movimiento })
          useStore.setState({ dialog: null })
        } catch (e) {
          notify((e as Error).message, { kind: 'error' })
        }
      }}
    >
      <div className="fields">
        <label htmlFor="ritmo-cancion">Canción</label>
        {canciones.length ? (
          <select id="ritmo-cancion" value={cancion} onChange={(e) => setElegida(e.target.value)}>
            {canciones.map((id) => (
              <option key={id} value={id}>
                {media[id].info.name}
              </option>
            ))}
          </select>
        ) : (
          <button id="ritmo-cancion" type="button" className="secondary" onClick={commands.importVideos}>
            <Music size={14} /> Añadir canción
          </button>
        )}
        <span id="ritmo-cambios">Cambios</span>
        <div className="segmented" role="group" aria-labelledby="ritmo-cambios">
          {RITMOS.map(({ id, nombre }) => (
            <button key={id} type="button" aria-pressed={ritmo === id} onClick={() => setRitmo(id)}>
              {nombre}
            </button>
          ))}
        </div>
        <span id="ritmo-dura">Dura</span>
        <div className="segmented" role="group" aria-labelledby="ritmo-dura">
          {DURACIONES.map((s) => (
            <button key={s} type="button" aria-pressed={segundos === s} onClick={() => setSegundos(s)}>
              {s ? `${s} s` : 'Entera'}
            </button>
          ))}
        </div>
        <label htmlFor="ritmo-camara">Golpe de cámara en cada cambio</label>
        <input id="ritmo-camara" type="checkbox" role="switch" checked={movimiento} onChange={(e) => setMovimiento(e.target.checked)} />
      </div>
      {planos.length ? (
        <ul className="ritmo-planos">
          {planos.map((id) => (
            <li key={id}>
              <label title={media[id].info.name}>
                <input
                  type="checkbox"
                  checked={!fuera.has(id)}
                  onChange={(e) => {
                    const next = new Set(fuera)
                    if (e.target.checked) next.delete(id)
                    else next.add(id)
                    setFuera(next)
                  }}
                />
                <Poster media={media[id]} />
                <span className="ritmo-nombre">{media[id].info.name}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">Añade tus videos y fotos en Medios.</p>
      )}
    </Sheet>
  )
}
