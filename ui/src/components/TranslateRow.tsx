/** Pasar los subtítulos puestos a otro idioma con la IA conectada: conservan su estilo y sus tiempos. */
import { useState } from 'react'
import { captionLook, setCaptions, useCaptions } from '../captionsUi'
import { TRANSLATIONS } from '../model/translate'
import { translateSubtitles } from '../store'

export function TranslateRow() {
  const to = useCaptions((s) => s.to)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await translateSubtitles(to, captionLook())
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <label htmlFor="caption-to">Traducir a</label>
      <select id="caption-to" value={to} onChange={(e) => setCaptions({ to: e.target.value })}>
        {TRANSLATIONS.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <button type="button" className="secondary caption-translate" disabled={busy} onClick={() => void run()} title="Con la IA que tengas en Agentes. Conserva el estilo y los tiempos.">
        {busy ? 'Traduciendo…' : 'Traducir'}
      </button>
    </>
  )
}
