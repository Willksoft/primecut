/** Cortar por el texto: se escucha el video y lo que se tache desaparece del timeline. */
import { useState } from 'react'
import { removeRanges, total } from '../model/silence'
import { cutRanges, fillerIndexes, pauses } from '../model/words'
import { commit, notify, snap, useStore } from '../store'
import { timecode } from './format'
import { Hearing, useHearing } from './Hearing'
import { Sheet } from './Sheet'

export function WordCutDialog() {
  const clips = useStore((s) => s.clips)
  const [marked, setMarked] = useState<Set<number>>(new Set())
  const [silences, setSilences] = useState(false)

  const hearing = useHearing(() => setMarked(new Set()))
  const { words } = hearing
  const ranges = words ? cutRanges(words, marked, silences ? pauses(words) : []) : []

  const toggle = (i: number) => {
    const next = new Set(marked)
    if (!next.delete(i)) next.add(i)
    setMarked(next)
  }

  return (
    <Sheet
      title="Cortar por el texto"
      action="Quitar lo marcado"
      wide
      disabled={!ranges.length}
      aside={ranges.length ? `Se quitarán ${timecode(total(ranges))}` : undefined}
      onSubmit={() => {
        const done = commit(removeRanges(clips, ranges, snap), { selection: [], time: 0 })
        useStore.setState({ dialog: null })
        if (done) notify(`Quitados ${ranges.length} trozos (${timecode(total(ranges))}). Ctrl+Z lo deshace.`)
      }}
    >
      {!words ? (
        <Hearing {...hearing} />
      ) : !words.length ? (
        <p className="note">No se ha oído ninguna palabra.</p>
      ) : (
        <>
          <div className="fx-actions">
            <button type="button" className="secondary" onClick={() => setMarked(new Set([...marked, ...fillerIndexes(words)]))}>
              Marcar muletillas ({fillerIndexes(words).length})
            </button>
            <button type="button" className="secondary" aria-pressed={silences} onClick={() => setSilences(!silences)}>
              {silences ? 'Se quitan las pausas largas' : `Quitar pausas largas (${pauses(words).length})`}
            </button>
            <button type="button" className="secondary" disabled={!marked.size} onClick={() => setMarked(new Set())}>
              Desmarcar
            </button>
          </div>
          <p className="note">Haz clic en las palabras que sobran. El texto puede tener errores.</p>
          <div className="transcript">
            {words.map((w, i) => (
              <button type="button" key={i} aria-pressed={marked.has(i)} title={timecode(w.from)} onClick={() => toggle(i)}>
                {w.text}
              </button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}
