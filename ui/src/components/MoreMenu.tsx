/** El menú de tres puntos de la cabecera del panel: lo que se usa de vez en cuando. */
import { Ellipsis } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function MoreMenu({ items }: { items: { label: string; run: () => void }[] }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Se cierra al hacer clic fuera o con Esc.
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', escape, true)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', escape, true)
    }
  }, [open])

  return (
    <div className="more-menu" ref={box}>
      <button className="icon" aria-haspopup="menu" aria-expanded={open} aria-label="Más acciones" title="Más acciones" onClick={() => setOpen(!open)}>
        <Ellipsis size={15} />
      </button>
      {open && (
        <div role="menu" className="glass">
          {items.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              onClick={() => {
                setOpen(false)
                item.run()
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
