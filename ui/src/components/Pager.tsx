/** La paginación de los módulos: una sola secuencia para todo, con su página. */
import { useEffect, useState, type RefObject } from 'react'

/** Fichas por página en los catálogos. */
export const TILE_PAGE = 48
/** Sonidos por página: sus filas son más bajas. */
export const SOUND_PAGE = 100

/** El trozo de cada grupo que cae en la página, siempre con su título para saber dónde se está. */
export function pageGroups<T>(groups: [string, T[]][], from: number, to: number): [string, T[]][] {
  const out: [string, T[]][] = []
  let at = 0
  for (const [name, list] of groups) {
    const start = Math.max(from, at)
    const end = Math.min(to, at + list.length)
    if (end > start) out.push([name, list.slice(start - at, end - at)])
    at += list.length
  }
  return out
}

/** La página actual, cuántas hay y cómo pasar de una a otra. Al filtrar vuelve a la primera. */
export function usePager(total: number, size: number, resetKey: string, top?: RefObject<HTMLElement | null>) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(page, pages)

  useEffect(() => {
    setPage(1)
  }, [resetKey])

  const go = (next: number) => {
    const wanted = Math.min(Math.max(1, next), pages)
    setPage(wanted)
    top?.current?.scrollIntoView?.({ block: 'start' })
  }

  return { page: current, pages, go, from: (current - 1) * size, to: current * size }
}

/** ‹ Anterior · Página 2 de 28 · Siguiente ›, con un salto a la primera y a la última. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  // Con una sola página no hay nada que pasar.
  if (pages <= 1) return null
  const first = page === 1
  const last = page === pages
  return (
    <nav className="pager" aria-label="Páginas">
      <button type="button" className="secondary pager-edge" aria-label="Primera página" title="Primera página" disabled={first} onClick={() => onPage(1)}>
        «
      </button>
      <button type="button" className="secondary pager-step" disabled={first} onClick={() => onPage(page - 1)}>
        ‹ Anterior
      </button>
      <span className="pager-info" aria-live="polite">
        Página {page} de {pages}
      </span>
      <button type="button" className="secondary pager-step" disabled={last} onClick={() => onPage(page + 1)}>
        Siguiente ›
      </button>
      <button type="button" className="secondary pager-edge" aria-label="Última página" title="Última página" disabled={last} onClick={() => onPage(pages)}>
        »
      </button>
    </nav>
  )
}
