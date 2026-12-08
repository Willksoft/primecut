'use client'

import { useId, useRef, useState } from 'react'
import Image from 'next/image'
import { capturas, type Captura } from '@/lib/capturas'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'
import './pantallas-agente.css'

/** Las capturas de las tres pantallas del agente, en el orden de sus textos (portada.pantallasAgente.pantallas). */
const CAPTURAS: Captura[] = ['agenteBienvenida', 'agenteTrabajando', 'agenteListo']

export function PantallasAgente({ lang }: { lang: Idioma }) {
  const x = portada[lang].pantallasAgente
  const PANTALLAS = x.pantallas.map((p, i) => ({ ...p, captura: CAPTURAS[i] }))
  const [activa, setActiva] = useState(1)
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])

  const ir = (i: number) => {
    const n = (i + PANTALLAS.length) % PANTALLAS.length
    setActiva(n)
    botones.current[n]?.focus()
  }

  return (
    <div className="pantallas">
      <div className="segmentos-centro">
        <div className="segmentos" role="tablist" aria-label={x.lista}>
          {PANTALLAS.map((p, i) => (
            <button
              key={p.nombre}
              ref={(el) => {
                botones.current[i] = el
              }}
              role="tab"
              id={`${id}-pestana-${i}`}
              aria-selected={i === activa}
              aria-controls={`${id}-panel`}
              tabIndex={i === activa ? 0 : -1}
              onClick={() => setActiva(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') ir(activa + 1)
                else if (e.key === 'ArrowLeft') ir(activa - 1)
                else if (e.key === 'Home') ir(0)
                else if (e.key === 'End') ir(PANTALLAS.length - 1)
              }}
            >
              {p.nombre}
            </button>
          ))}
        </div>
      </div>
      <figure className="ventana pantallas__ventana" id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-pestana-${activa}`}>
        <div className="ventana__barra" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{x.barra}</span>
        </div>
        <div className="pantallas__pila">
          {PANTALLAS.map((p, i) => (
            <Image
              key={p.captura}
              src={capturas[p.captura]}
              alt={i === activa ? p.alt : ''}
              aria-hidden={i !== activa}
              className={i === activa ? 'pantallas__imagen pantallas__imagen--vista' : 'pantallas__imagen'}
              sizes="(min-width: 1240px) 1200px, 96vw"
              placeholder="blur"
            />
          ))}
        </div>
      </figure>
      <p className="pantallas__nota" aria-live="polite">
        {PANTALLAS[activa].nota}
      </p>
    </div>
  )
}
