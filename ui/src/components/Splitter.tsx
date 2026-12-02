import { useRef, type PointerEvent } from 'react'
import { panelLimits, setPanel, useLayout, type Panel } from '../layout'

/**
 * Borde que se arrastra para cambiar el tamaño de un panel. Con el teclado, las
 * flechas; doble clic vuelve al tamaño original.
 */
export function Splitter({ panel, label, after }: { panel: Panel; label: string; after?: boolean }) {
  const horizontal = panel === 'timeline'
  // Un panel a la derecha del borde (o el timeline) crece al arrastrar hacia su lado contrario.
  const next = panel === 'timeline' ? true : (after ?? panel === 'inspector')
  const direction = next ? -1 : 1
  const size = useLayout((s) => s[panel])
  const drag = useRef<{ start: number; size: number } | null>(null)
  const element = useRef<HTMLDivElement>(null)

  /** Si aún no se ha tocado, se parte del tamaño que tiene en pantalla. */
  const current = () => {
    if (size !== null) return size
    const sibling = (next ? element.current!.nextElementSibling : element.current!.previousElementSibling) as HTMLElement
    const target = horizontal ? (element.current!.nextElementSibling!.querySelector('.timeline') as HTMLElement) : sibling
    const box = target.getBoundingClientRect()
    return horizontal ? box.height : box.width
  }

  const move = (e: PointerEvent) => {
    if (!drag.current) return
    const position = horizontal ? e.clientY : e.clientX
    setPanel(panel, drag.current.size + (position - drag.current.start) * direction)
  }

  const [minimum, maximum] = panelLimits(panel)

  return (
    <div
      ref={element}
      className={horizontal ? 'splitter horizontal' : 'splitter'}
      role="separator"
      aria-orientation={horizontal ? 'horizontal' : 'vertical'}
      aria-label={label}
      aria-valuenow={Math.round(size ?? 0)}
      aria-valuemin={minimum}
      aria-valuemax={maximum}
      tabIndex={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { start: horizontal ? e.clientY : e.clientX, size: current() }
      }}
      onPointerMove={move}
      onPointerUp={() => (drag.current = null)}
      onDoubleClick={() => setPanel(panel, null)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -16, ArrowUp: -16, ArrowRight: 16, ArrowDown: 16 }[e.key]
        if (step === undefined) return
        e.preventDefault()
        e.stopPropagation()
        setPanel(panel, current() + step * direction)
      }}
    />
  )
}
