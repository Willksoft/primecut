import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { leaveAllCompounds, leaveCompound, useStore } from '../store'

/** Sobre el timeline mientras se edita dentro de un compuesto: dónde se está y cómo volver. */
export function CompoundBar() {
  const depth = useStore((s) => s.nest.length)
  const context = useStore((s) => s.nestContext)
  if (!depth) return null
  return (
    <div className="compound-bar" role="status">
      <button onClick={leaveCompound}>
        <ArrowLeft size={14} aria-hidden />
        <span>Volver</span>
      </button>
      <span>
        Editando dentro de un compuesto{depth > 1 ? ` (${depth} niveles)` : ''}. Los cambios se guardan en él.
      </span>
      <button
        className="context"
        aria-pressed={context}
        title="Enseña en el visor lo que hay detrás y la posición y los efectos del compuesto"
        onClick={() => useStore.setState({ nestContext: !context, cornerEdit: null, maskEdit: null, penEdit: null })}
      >
        {context ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
        <span>Ver con lo de fuera</span>
      </button>
      {depth > 1 && <button onClick={leaveAllCompounds}>Salir del todo</button>}
    </div>
  )
}
