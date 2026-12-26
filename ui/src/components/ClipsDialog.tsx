/** Clips cortos: se escucha un video largo, se proponen sus mejores momentos y cada uno sale en su línea de tiempo. */
import { Play } from '../icons'
import { useState } from 'react'
import { crearClips, momentosDe } from '../creaciones'
import type { Momento } from '../model/momentos'
import type { Word } from '../model/words'
import { useStore } from '../store'
import { playTake } from '../takes'
import { clock } from './format'
import { Hearing, useHearing } from './Hearing'
import { Sheet } from './Sheet'

const CUANTOS = [3, 5, 8]
const DURACIONES = [15, 30, 60]

export function ClipsDialog() {
  const [cuantos, setCuantos] = useState(5)
  const [segundos, setSegundos] = useState(30)
  const [vertical, setVertical] = useState(true)
  const [captions, setCaptions] = useState(true)
  const [momentos, setMomentos] = useState<Momento[]>([])
  const [fuera, setFuera] = useState<ReadonlySet<number>>(new Set())
  const buscar = (words: Word[], n: number, s: number) => {
    setMomentos(momentosDe(words, n, s))
    setFuera(new Set())
  }
  const hearing = useHearing((words) => buscar(words, cuantos, segundos))
  const { words } = hearing
  const elegidos = momentos.filter((_, i) => !fuera.has(i))

  const opciones = (
    <div className="fields">
      <span id="clips-cuantos">Cuántos</span>
      <div className="segmented" role="group" aria-labelledby="clips-cuantos">
        {CUANTOS.map((n) => (
          <button key={n} type="button" aria-pressed={cuantos === n} onClick={() => (setCuantos(n), words && buscar(words, n, segundos))}>
            {n}
          </button>
        ))}
      </div>
      <span id="clips-duran">Duran unos</span>
      <div className="segmented" role="group" aria-labelledby="clips-duran">
        {DURACIONES.map((s) => (
          <button key={s} type="button" aria-pressed={segundos === s} onClick={() => (setSegundos(s), words && buscar(words, cuantos, s))}>
            {s} s
          </button>
        ))}
      </div>
      <label htmlFor="clips-vertical">Vertical, siguiendo a quien habla</label>
      <input id="clips-vertical" type="checkbox" role="switch" checked={vertical} onChange={(e) => setVertical(e.target.checked)} />
      <label htmlFor="clips-captions">Captions animados</label>
      <input id="clips-captions" type="checkbox" role="switch" checked={captions} onChange={(e) => setCaptions(e.target.checked)} />
    </div>
  )

  return (
    <Sheet
      title="Clips cortos"
      action={elegidos.length > 1 ? `Crear ${elegidos.length} clips` : 'Crear clip'}
      wide
      disabled={!words || !elegidos.length}
      aside={words && momentos.length ? 'Tu video se queda como está' : undefined}
      onSubmit={() => {
        useStore.setState({ dialog: null })
        void crearClips(elegidos, words!, { vertical, captions })
      }}
    >
      {opciones}
      {!words ? (
        <Hearing {...hearing} />
      ) : !momentos.length ? (
        <p className="note">No se ha oído ninguna palabra.</p>
      ) : (
        <ol className="clips-momentos">
          {momentos.map((m, i) => (
            <li key={m.from}>
              <button type="button" className="icon" aria-label={`Ver ${m.titulo}`} title="Ver" onClick={() => playTake({ from: m.from, to: m.to })}>
                <Play size={13} />
              </button>
              <label>
                <input
                  type="checkbox"
                  checked={!fuera.has(i)}
                  onChange={(e) => {
                    const next = new Set(fuera)
                    if (e.target.checked) next.delete(i)
                    else next.add(i)
                    setFuera(next)
                  }}
                />
                <span className="clips-titulo">{m.titulo}</span>
                <small>
                  {clock(m.from)} · {Math.round(m.to - m.from)} s
                </small>
              </label>
            </li>
          ))}
        </ol>
      )}
    </Sheet>
  )
}
