'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from '@/components/glifos'

/** Fila que se desliza, con flechas que se apagan en los extremos. */
export function Carrusel({ titulo, children }: { titulo: React.ReactNode; children: React.ReactNode }) {
  const fila = useRef<HTMLDivElement>(null)
  const [inicio, setInicio] = useState(true)
  const [fin, setFin] = useState(false)

  const medir = useCallback(() => {
    const el = fila.current
    if (!el) return
    setInicio(el.scrollLeft < 8)
    setFin(el.scrollLeft + el.clientWidth > el.scrollWidth - 8)
  }, [])

  useEffect(() => {
    medir()
    const el = fila.current
    el?.addEventListener('scroll', medir, { passive: true })
    window.addEventListener('resize', medir)
    return () => {
      el?.removeEventListener('scroll', medir)
      window.removeEventListener('resize', medir)
    }
  }, [medir])

  const mover = (dir: 1 | -1) => {
    const el = fila.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <>
      <div className="seccion__cabeza seccion__cabeza--fila">
        {titulo}
        <div className="carrusel__flechas">
          <button className="flecha" onClick={() => mover(-1)} disabled={inicio} aria-label="Anteriores">
            <ChevronLeft aria-hidden="true" />
          </button>
          <button className="flecha" onClick={() => mover(1)} disabled={fin} aria-label="Siguientes">
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="carrusel" ref={fila}>
        {children}
      </div>
    </>
  )
}
