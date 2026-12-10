/** Escuchar el video para trabajar con lo que se dice: lo usan «Cortar por el texto» y «Elegir la mejor toma». */
import { Mic } from '../icons'
import { useEffect, useState } from 'react'
import type { Word } from '../model/words'
import { platform } from '../platform'
import { listen, notify, useStore } from '../store'

/** Las palabras que se oyen; si el timeline cambia mientras tanto, dejan de valer. */
export function useHearing(after: (words: Word[]) => void, hearWords: (language: string) => Promise<Word[]> = listen) {
  const clips = useStore((s) => s.clips)
  const [language, setLanguage] = useState('es')
  const [ready, setReady] = useState<boolean | null>(null)
  const [heard, setHeard] = useState<{ words: Word[]; clips: unknown } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void platform.speechModel().then((m) => setReady(m.ready))
  }, [])

  const hear = async () => {
    setBusy(true)
    try {
      const found = await hearWords(language)
      setHeard({ words: found, clips: useStore.getState().clips })
      after(found)
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
    } finally {
      setBusy(false)
    }
  }
  return { words: heard && heard.clips === clips ? heard.words : null, language, setLanguage, ready, busy, hear, empty: !clips.length }
}

export function Hearing({ language, setLanguage, ready, busy, hear, empty }: ReturnType<typeof useHearing>) {
  return (
    <>
      {ready === false && <p className="note">Hace falta el modelo de voz: descárgalo en Texto → Subtítulos.</p>}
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
      <button type="button" className="secondary" disabled={!ready || busy || empty} onClick={() => void hear()}>
        <Mic size={14} /> {busy ? 'Escuchando…' : 'Escuchar el video'}
      </button>
    </>
  )
}
