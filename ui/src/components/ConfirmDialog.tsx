import { TriangleAlert } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useFarewell } from '../farewell'
import { useStore, type Confirm } from '../store'

function Question({ question }: { question: Confirm }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const safe = useRef<HTMLButtonElement>(null)
  const yes = useRef<HTMLButtonElement>(null)
  useFarewell(dialog)

  useEffect(() => {
    dialog.current!.showModal()
    // Si se descarta algo, el foco empieza en la opción segura.
    ;(question.danger ? safe : yes).current!.focus()
  }, [question])

  return (
    <dialog
      ref={dialog}
      className="glass confirm"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      // Esc equivale a cancelar.
      onClose={() => question.resolve(false)}
    >
      <div className={question.danger ? 'confirm-icon danger' : 'confirm-icon'}>
        <TriangleAlert size={22} />
      </div>
      <h2 id="confirm-title">{question.title}</h2>
      <p id="confirm-text">{question.text}</p>
      <div className="confirm-buttons">
        <button ref={safe} className="secondary" onClick={() => question.resolve(false)}>
          Cancelar
        </button>
        {question.other && (
          <button className="secondary" onClick={() => question.resolve('other')}>
            {question.other}
          </button>
        )}
        <button ref={yes} className={question.danger ? 'primary danger' : 'primary'} onClick={() => question.resolve(true)}>
          {question.action}
        </button>
      </div>
    </dialog>
  )
}

export function ConfirmDialog() {
  const question = useStore((s) => s.confirm)
  return question ? <Question question={question} /> : null
}
