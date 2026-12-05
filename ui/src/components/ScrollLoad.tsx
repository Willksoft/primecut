/** La carga al bajar de los módulos: se enseña un tramo y, al acercarse al final, llega el siguiente. */
import { useCallback, useEffect, useRef, useState } from 'react'

/** Fichas que llegan de cada vez en los catálogos. */
export const TILE_STEP = 48
/** Sonidos de cada vez: sus filas son más bajas. */
export const SOUND_STEP = 100
/** A cuánto del final se pide el tramo siguiente, para que no se note la espera. */
const AHEAD = '600px'

/** Los primeros `count` de una lista repartida en grupos, cada trozo con su título para saber dónde se está. */
export function firstOfGroups<T>(groups: [string, T[]][], count: number): [string, T[]][] {
  const out: [string, T[]][] = []
  let left = count
  for (const [name, list] of groups) {
    if (left <= 0) break
    out.push([name, list.slice(0, left)])
    left -= list.length
  }
  return out
}

/** Cuántos se enseñan y cómo pedir más. Al filtrar vuelve al primer tramo. */
export function useScrollLoad(total: number, step: number, resetKey: string) {
  const [steps, setSteps] = useState(1)

  useEffect(() => {
    setSteps(1)
  }, [resetKey])

  const more = useCallback(() => setSteps((n) => n + 1), [])
  return { shown: Math.min(total, steps * step), total, more }
}

/** El contenedor que se desplaza alrededor de un elemento, si lo hay. */
function scroller(node: HTMLElement): HTMLElement | null {
  for (let at = node.parentElement; at; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at
  }
  return null
}

/** El final de la lista: al asomar pide lo siguiente; también se puede pulsar. */
export function LoadMore({ shown, total, more }: { shown: number; total: number; more: () => void }) {
  const mark = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = mark.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    // Se vigila de nuevo tras cada tramo: si el final sigue a la vista, llega otro.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        more()
      },
      { root: scroller(node), rootMargin: AHEAD },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [shown, total, more])

  if (shown >= total) return null
  return (
    <div ref={mark} className="load-more">
      <button type="button" className="link" onClick={more}>
        Cargar más ({shown} de {total})
      </button>
    </div>
  )
}
