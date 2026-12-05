/** El cuadro «Código» de una pieza propia: se aplica solo si el guion pasa la revisión. */
import { useEffect, useState } from 'react'
import { commands } from '../commands'
import { EJEMPLO_PIEZA, validarPieza } from '../model/ownpiece'
import type { Title } from '../model/title'
import { beginChange } from '../store'

export function OwnCode({ title, ids }: { title: Title; ids: Set<number> }) {
  const guardado = title.graphic?.code ?? EJEMPLO_PIEZA
  const [draft, setDraft] = useState(guardado)
  const [error, setError] = useState<{ mensaje: string; linea: number; columna: number } | null>(null)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    setDraft(guardado)
    setError(null)
    setAviso('')
  }, [guardado])

  const aplicar = () => {
    const problema = validarPieza(draft)
    if (problema) {
      setError(problema)
      setAviso('')
      return
    }
    const done = beginChange()
    commands.setTitle(ids, { graphic: { ...title.graphic!, code: draft } })
    done()
    setError(null)
    setAviso('Guion aplicado. La capa usa el último guion válido mientras escribes.')
  }

  return (
    <div className="section-body">
      <label className="field">
        <span>Guion que dibuja la pieza (JavaScript seguro)</span>
        <textarea
          rows={12}
          spellCheck={false}
          value={draft}
          aria-label="Código de la pieza propia"
          onChange={(e) => {
            setDraft(e.target.value)
            setError(null)
            setAviso('')
          }}
          style={{ fontFamily: 'Consolas, monospace', fontSize: 12, lineHeight: 1.35 }}
        />
      </label>
      {error && (
        <p className="hint error" role="alert">
          Línea {error.linea}, columna {error.columna}: {error.mensaje}
        </p>
      )}
      {aviso && <p className="hint">{aviso}</p>}
      <div className="row switch">
        <span>{error ? 'El visor sigue con el último guion válido.' : 'Al aplicarlo, se ve y se exporta igual que las piezas de fábrica.'}</span>
        <button type="button" className="button primary" onClick={aplicar}>
          Aplicar código
        </button>
      </div>
      <p className="hint">La guía trae variables, ayudas, unidades y tres ejemplos: primecut_guia, tema «crear».</p>
    </div>
  )
}
