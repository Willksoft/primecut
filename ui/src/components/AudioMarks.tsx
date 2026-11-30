/** El botón de la barra que marca en la regla los puntos altos o el ritmo de un audio. */
import { Activity } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { clearAudioMarks, markRhythm } from '../store'

const CHOICES: [id: number | 'peaks', name: string, note: string][] = [
  ['peaks', 'Picos (puntos altos)', 'Donde el sonido sube de golpe'],
  [1, 'Cada golpe', 'Para música con ritmo'],
  [2, 'Cada 2 golpes', ''],
  [4, 'Cada 4 golpes', ''],
]

export function AudioMarks({ disabled }: { disabled: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLSpanElement>(null)

  // Un clic fuera o Escape lo cierra.
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !box.current!.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', out)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', out)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  const choose = (run: () => void) => {
    setOpen(false)
    run()
  }

  return (
    <span className="audio-marks" ref={box}>
      <button
        className="tool"
        disabled={disabled}
        data-tip="Marcar picos o ritmo del audio"
        aria-label="Marcar picos o ritmo del audio"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <Activity size={15} />
      </button>
      {open && (
        <div className="audio-marks-menu" role="menu">
          {CHOICES.map(([id, name, note]) => (
            <button key={name} role="menuitem" onClick={() => choose(() => markRhythm(id))}>
              <strong>{name}</strong>
              {note && <small>{note}</small>}
            </button>
          ))}
          <button role="menuitem" onClick={() => choose(clearAudioMarks)}>
            <strong>Quitar estas marcas</strong>
          </button>
          <p>Usa el audio elegido en las pistas; si no hay ninguno, el más largo.</p>
        </div>
      )}
    </span>
  )
}
