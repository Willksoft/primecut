/** Las categorías de un módulo como pestañas subrayadas, con los favoritos delante y flechas si no caben. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Star } from '../icons'
import { MARKED } from './Catalog'
import type { Choice } from './Dropdown'

export function ModuleTabs({ label, options, value, onPick }: { label: string; options: Choice[]; value: string; onPick: (id: string) => void }) {
  const strip = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState(false)
  const favorites = options.find((option) => option.id === MARKED)
  const rest = options.filter((option) => option.id !== MARKED)

  useLayoutEffect(() => {
    const row = strip.current
    if (!row) return
    const check = () => setOver(row.scrollWidth > row.clientWidth + 1)
    check()
    if (typeof ResizeObserver === 'undefined') return
    const watcher = new ResizeObserver(check)
    watcher.observe(row)
    return () => watcher.disconnect()
  }, [rest.length])

  // La elegida (desde la lista de filtros, por ejemplo) siempre queda a la vista.
  useEffect(() => {
    const row = strip.current
    const chosen = row?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!row || !chosen) return
    const [outer, inner] = [row.getBoundingClientRect(), chosen.getBoundingClientRect()]
    if (inner.left < outer.left || inner.right > outer.right) row.scrollLeft += inner.left - outer.left - 8
  }, [value])

  const page = (way: 1 | -1) => strip.current?.scrollBy({ left: way * strip.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <div className="module-tabs">
      {favorites && (
        <button type="button" className="module-star" aria-pressed={value === MARKED} aria-label="Favoritos" title="Favoritos" onClick={() => onPick(MARKED)}>
          <Star size={14} aria-hidden />
        </button>
      )}
      <div className="module-strip" ref={strip} role="tablist" aria-label={label}>
        {rest.map((option) => (
          <button key={option.id} type="button" role="tab" aria-selected={value === option.id} onClick={() => onPick(option.id)}>
            {option.label}
          </button>
        ))}
      </div>
      {over && (
        <span className="module-pages">
          <button type="button" aria-label="Categorías anteriores" onClick={() => page(-1)}>
            <ChevronLeft size={13} aria-hidden />
          </button>
          <button type="button" aria-label="Más categorías" onClick={() => page(1)}>
            <ChevronRight size={13} aria-hidden />
          </button>
        </span>
      )}
    </div>
  )
}
