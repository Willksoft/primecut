import { X } from '../icons'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useFarewell } from '../farewell'
import { useStore } from '../store'

/** Diálogo modal translúcido: Esc lo cierra y Enter confirma. */
export function Sheet({
  title,
  action,
  disabled,
  wide,
  aside,
  only,
  onSubmit,
  onClose,
  children,
}: {
  title: string
  action: string
  disabled?: boolean
  wide?: boolean
  /** Información a la izquierda de los botones. */
  aside?: ReactNode
  /** Los cambios ya están hechos: solo se ofrece cerrar. */
  only?: boolean
  onSubmit: () => void
  /** Al cerrarse; sin él, se quita el diálogo del almacén. */
  onClose?: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const confirm = useRef<HTMLButtonElement>(null)
  const close = onClose ?? (() => useStore.setState({ dialog: null }))
  const heading = useId()
  useFarewell(dialog)

  useEffect(() => {
    dialog.current!.showModal()
    confirm.current!.focus()
  }, [])

  return (
    <dialog ref={dialog} className={wide ? 'sheet glass wide' : 'sheet glass'} aria-labelledby={heading} onClose={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <div className="sheet-title">
          <h2 id={heading}>{title}</h2>
          <button type="button" className="icon" onClick={close} aria-label="Cerrar">
            <X size={15} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        <footer>
          <div className="sheet-aside">{aside}</div>
          {!only && (
            <button type="button" className="secondary" onClick={close}>
              Cancelar
            </button>
          )}
          <button ref={confirm} type="submit" className="primary" disabled={disabled}>
            {action}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
