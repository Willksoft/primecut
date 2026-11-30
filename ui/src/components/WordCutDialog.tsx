/** Cortar por el texto: se escucha el video y lo que se tache desaparece del timeline. */
import { Mic } from 'lucide-react'
import { useEffect, useState } from 'react'
import { removeRanges, total } from '../model/silence'
import { cutRanges, fillerIndexes, pauses, type Word } from '../model/words'
import { platform } from '../platform'
import { commit, listen, notify, snap, useStore } from '../store'
import { timecode } from './format'
import { Sheet } from './Sheet'

export function WordCutDialog() {
  const clips = useStore((s) => s.clips)
  const [language, setLanguage] = useState('es')
  const [ready, setReady] = useState<boolean | null>(null)
  const [heard, setHeard] = useState<{ words: Word[]; clips: unknown } | null>(null)
  const [busy, setBusy] = useState(false)
  const [marked, setMarked] = useState<Set<number>>(new Set())
  const [silences, setSilences] = useState(false)

  useEffect(() => {
    void platform.speechModel().then((m) => setReady(m.ready))
  }, [])

  // Si el timeline cambió mientras tanto, los instantes ya no valen.
  const words = heard && heard.clips === clips ? heard.words : null
  const ranges = words ? cutRanges(words, marked, silences ? pauses(words) : []) : []

  const hear = async () => {
    setBusy(true)
    try {
      const found = await listen(language)
      setHeard({ words: found, clips: useStore.getState().clips })
      setMarked(new Set())
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
    } finally {
      setBusy(false)
    }
  }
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
      {ready === false && <p className="note">Hace falta el modelo de voz: descárgalo en Texto → Subtítulos.</p>}
      {!words ? (
        <>
          <p className="note">Primero se escucha el video, en tu equipo. Tarda cerca del doble de lo que dura.</p>
          <div className="fields">
            <label htmlFor="cut-language">Idioma de la voz</label>
            <select id="cut-language" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="es">Español</option>
              <option value="en">Inglés</option>
              <option value="pt">Portugués</option>
              <option value="auto">Detectar</option>
            </select>
          </div>
          <button type="button" className="secondary" disabled={!ready || busy || !clips.length} onClick={() => void hear()}>
            <Mic size={14} /> {busy ? 'Escuchando…' : 'Escuchar el video'}
          </button>
        </>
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
