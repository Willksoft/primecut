/** La barra vertical, solo con iconos: el nombre de cada botón sale al lado al pasar por encima o al llegar con el teclado. */
import { useState, type ReactNode, type SyntheticEvent } from 'react'

interface Tip {
  text: string
  top: number
  left: number
  /** La barra está a la derecha de la ventana: el nombre sale hacia dentro. */
  flip: boolean
}

export function IconRail({ label, children }: { label: string; children: ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const show = (e: SyntheticEvent) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-tip]')
    if (!button) return setTip(null)
    const box = button.getBoundingClientRect()
    const flip = box.left > window.innerWidth / 2
    setTip({ text: button.dataset.tip ?? '', top: box.top + box.height / 2, left: flip ? box.left - 10 : box.right + 10, flip })
  }
  const hide = () => setTip(null)
  return (
    <aside className="rail-bar" aria-label={label} onPointerOver={show} onPointerLeave={hide} onFocus={show} onBlur={hide} onPointerDown={hide} onScroll={hide}>
      {children}
      {tip && (
        <span className="rail-tip" role="tooltip" data-flip={tip.flip || undefined} style={{ top: tip.top, left: tip.left }}>
          {tip.text}
        </span>
      )}
    </aside>
  )
}
