import { RotateCcw } from '../icons'

/** Dejar algo como venía: solo el icono; el nombre se lee al pasar por encima. */
export function ResetButton({ label, onClick, disabled, hidden, className = 'icon reset-button' }: { label: string; onClick: () => void; disabled?: boolean; hidden?: boolean; className?: string }) {
  return (
    <button type="button" className={className} onClick={onClick} disabled={disabled} hidden={hidden} aria-label={label} title={label}>
      <RotateCcw size={14} aria-hidden />
    </button>
  )
}
