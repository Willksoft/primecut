/** Las líneas de tiempo del proyecto, en pestañas encima del timeline. Con una sola no se enseña nada. */
import { ArrowDownToLine, Copy, Plus, X } from '../icons'
import { addSequence, askRemoveSequence, insertSequence, openSequence } from '../sequences'
import { useStore } from '../store'

export function SequenceBar() {
  const sequences = useStore((s) => s.sequences)
  const active = useStore((s) => s.sequence)
  const inside = useStore((s) => s.nest.length > 0)
  if (sequences.length < 2 || inside) return null
  return (
    <div className="sequence-bar" role="group" aria-label="Líneas de tiempo del proyecto">
      {sequences.map((s) => {
        const on = s.id === active
        return (
          <div key={s.id} className="sequence" data-active={on || undefined}>
            <button
              aria-pressed={on}
              title={on ? 'Doble clic para cambiarle el nombre' : 'Abrir esta línea de tiempo'}
              onClick={() => openSequence(s.id)}
              onDoubleClick={() => useStore.setState({ dialog: 'rename', naming: { kind: 'sequence', id: s.id } })}
            >
              {s.name}
            </button>
            {!on && (
              <button className="icon" title="Poner aquí, en el cursor, como un clip compuesto" aria-label={`Poner «${s.name}» en esta línea de tiempo`} onClick={() => insertSequence(s.id)}>
                <ArrowDownToLine size={12} aria-hidden />
              </button>
            )}
            <button className="icon" title="Quitar esta línea de tiempo" aria-label={`Quitar «${s.name}»`} onClick={() => askRemoveSequence(s.id)}>
              <X size={12} aria-hidden />
            </button>
          </div>
        )
      })}
      <button className="icon" title="Nueva línea de tiempo" aria-label="Nueva línea de tiempo" onClick={() => addSequence()}>
        <Plus size={14} aria-hidden />
      </button>
      <button className="icon" title="Duplicar esta línea de tiempo" aria-label="Duplicar esta línea de tiempo" onClick={() => addSequence(true)}>
        <Copy size={14} aria-hidden />
      </button>
    </div>
  )
}
