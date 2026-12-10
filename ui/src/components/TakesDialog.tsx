/** Elegir la mejor toma: las frases que se dicen más de una vez, con sus intentos, y cuál se queda. */
import { Play } from '../icons'
import { useState } from 'react'
import { total } from '../model/silence'
import { FLAWS, repeated, type Line } from '../model/takes'
import { duration } from '../model/timeline'
import { player, notify, useStore } from '../store'
import { applyTakes, listenTakes, playTake, takesKept, takesOf } from '../takes'
import { timecode } from './format'
import { Hearing, useHearing } from './Hearing'
import { Sheet } from './Sheet'

export function TakesDialog() {
  const clips = useStore((s) => s.clips)
  const [script, setScript] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const hearing = useHearing((words) => setLines(takesOf(words, script)), listenTakes)
  const { words } = hearing
  const guided = Boolean(script.trim())
  const ranges = words ? takesKept(lines, words, script) : []
  const choice = guided ? lines : repeated(lines)
  const missing = lines.filter((l) => !l.takes.length)
  // Con lo elegido, ¿cambia algo?
  const changes = ranges.length > 1 || (ranges.length === 1 && total(ranges) < duration(clips) - 0.05)

  const pick = (line: Line, take: number) => setLines(lines.map((l) => (l === line ? { ...l, pick: take } : l)))

  return (
    <Sheet
      title="Elegir la mejor toma"
      action="Montar con las elegidas"
      wide
      disabled={!changes}
      aside={words && changes ? `Quedarán ${timecode(total(ranges))} de ${timecode(duration(clips))}` : undefined}
      onSubmit={() => {
        player.pause()
        const left = applyTakes(lines, words!, script)
        useStore.setState({ dialog: null })
        if (left !== null) notify(`Montado con las mejores tomas (${timecode(left)}). Ctrl+Z lo deshace.`, { kind: 'success' })
      }}
    >
      {!words ? (
        <>
          <p className="note">Pon todas las tomas en el timeline. Se buscan las frases que dices más de una vez y se propone la mejor de cada una: la más completa, sin trabarse y sin muletillas.</p>
          <label className="takes-script">
            <span>Guion (si lo tienes)</span>
            <textarea rows={4} value={script} onChange={(e) => setScript(e.target.value)} placeholder="Una frase por línea. Con guion se monta en ese orden y lo demás se quita." />
          </label>
          <Hearing {...hearing} />
        </>
      ) : !words.length ? (
        <p className="note">No se ha oído ninguna palabra.</p>
      ) : !choice.length ? (
        <p className="note">No hay frases repetidas: cada una se dice una sola vez.</p>
      ) : (
        <>
          <p className="note">{guided ? `${lines.length - missing.length} de ${lines.length} frases del guion encontradas.` : `${choice.length} frases dichas más de una vez.`} Escucha cada intento y cambia el que quieras.</p>
          <ol className="takes">
            {choice.map((line) => (
              <li key={lines.indexOf(line)}>
                {line.takes.length ? (
                  <fieldset>
                    <legend>{line.text}</legend>
                    {line.takes.map((take, i) => (
                      <div className="take" key={take.first}>
                        <button type="button" className="icon" aria-label={`Oír la toma ${i + 1}`} title="Oír" onClick={() => playTake(take)}>
                          <Play size={13} />
                        </button>
                        <label>
                          <input type="radio" name={`take-${lines.indexOf(line)}`} checked={line.pick === i} onChange={() => pick(line, i)} />
                          <span className="take-at">{timecode(take.from)}</span>
                          <span className="take-text">{take.text}</span>
                          {take.flaws.map((f) => (
                            <small key={f}>{FLAWS[f]}</small>
                          ))}
                        </label>
                      </div>
                    ))}
                    <div className="take">
                      <label>
                        <input type="radio" name={`take-${lines.indexOf(line)}`} checked={line.pick < 0} onChange={() => pick(line, -1)} />
                        <span className="take-text">Quitar esta frase</span>
                      </label>
                    </div>
                  </fieldset>
                ) : (
                  <p className="take-missing">
                    {line.text} <small>No se dice</small>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </Sheet>
  )
}
