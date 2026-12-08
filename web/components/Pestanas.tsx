'use client'

import { useId, useRef, useState } from 'react'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'

/**
 * Control segmentado con sus paneles. Los paneles llegan ya pintados desde el servidor (todos están en el HTML para
 * los buscadores); aquí solo se elige cuál se ve. Flechas, Inicio y Fin mueven entre pestañas.
 */
export function Pestanas({ lang, pestanas }: { lang: Idioma; pestanas: { nombre: string; panel: React.ReactNode }[] }) {
  const [activa, setActiva] = useState(0)
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])

  const ir = (i: number) => {
    const n = (i + pestanas.length) % pestanas.length
    setActiva(n)
    botones.current[n]?.focus()
  }

  return (
    <>
      <div className="segmentos-centro">
        <div className="segmentos" role="tablist" aria-label={portada[lang].pestanas.etiqueta}>
          {pestanas.map((p, i) => (
            <button
              key={p.nombre}
              ref={(el) => {
                botones.current[i] = el
              }}
              role="tab"
              id={`${id}-pestana-${i}`}
              aria-selected={i === activa}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={i === activa ? 0 : -1}
              onClick={() => setActiva(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') ir(activa + 1)
                else if (e.key === 'ArrowLeft') ir(activa - 1)
                else if (e.key === 'Home') ir(0)
                else if (e.key === 'End') ir(pestanas.length - 1)
              }}
            >
              {p.nombre}
            </button>
          ))}
        </div>
      </div>
      {pestanas.map((p, i) => (
        <div key={p.nombre} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-pestana-${i}`} hidden={i !== activa}>
          {p.panel}
        </div>
      ))}
    </>
  )
}
