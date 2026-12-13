/** El cuadro «HTML» de una capa HTML: se escribe el HTML y su CSS, y se aplica si se puede pintar. */
import { useEffect, useState } from 'react'
import { commands } from '../commands'
import { EJEMPLO_HTML, limpiarHtml, revisarHtml } from '../model/htmllayer'
import type { Title } from '../model/title'
import { beginChange } from '../store'

export function HtmlCode({ title, ids }: { title: Title; ids: Set<number> }) {
  const guardado = title.graphic?.code ?? EJEMPLO_HTML
  const [draft, setDraft] = useState(guardado)
  const [error, setError] = useState('')
  const [avisos, setAvisos] = useState<string[]>([])

  useEffect(() => {
    setDraft(guardado)
    setError('')
    setAvisos([])
  }, [guardado])

  const aplicar = () => {
    const problema = revisarHtml(draft)
    if (problema) {
      setError(problema)
      setAvisos([])
      return
    }
    const done = beginChange()
    commands.setTitle(ids, { graphic: { ...title.graphic!, code: draft } })
    done()
    setError('')
    setAvisos(limpiarHtml(draft).avisos)
  }

  return (
    <div className="section-body">
      <label className="field">
        <span>HTML, CSS y JavaScript</span>
        <textarea
          rows={14}
          spellCheck={false}
          value={draft}
          aria-label="Código HTML de la capa"
          onChange={(e) => {
            setDraft(e.target.value)
            setError('')
            setAvisos([])
          }}
          style={{ fontFamily: 'Consolas, monospace', fontSize: 12, lineHeight: 1.35 }}
        />
      </label>
      {error && (
        <p className="hint error" role="alert">
          {error}
        </p>
      )}
      {avisos.map((aviso) => (
        <p key={aviso} className="hint">
          {aviso}
        </p>
      ))}
      <div className="row switch">
        <span>{error ? 'El visor sigue con el último HTML válido.' : 'Se escribe para 1080 de alto.'}</span>
        <button type="button" className="button primary" onClick={aplicar}>
          Aplicar HTML
        </button>
      </div>
      <p className="hint">Cada cuadro se pinta en su instante, también lo que mueve un guion de JavaScript (GSAP, anime.js…): se ve y se exporta igual. La guía: primecut_guia, tema «codigo».</p>
    </div>
  )
}
