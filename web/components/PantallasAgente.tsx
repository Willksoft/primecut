'use client'

import { useId, useRef, useState } from 'react'
import Image from 'next/image'
import { capturas, type Captura } from '@/lib/capturas'
import './pantallas-agente.css'

/** Las tres pantallas del agente (harness) tal como salen en la aplicación, de pedirlo a abrirlo en el editor. */
const PANTALLAS: { nombre: string; captura: Captura; nota: string; alt: string }[] = [
  {
    nombre: 'Pídelo',
    captura: 'agenteBienvenida',
    nota: 'Escribe el video que quieres. A la izquierda, tus conversaciones y tus proyectos; abajo, el modelo que trabaja.',
    alt: 'Pantalla Agente de Prime Cut Pro: la barra lateral con las conversaciones y el saludo «Hola de nuevo. ¿Por dónde seguimos?» sobre el campo para escribir el encargo.',
  },
  {
    nombre: 'Míralo trabajar',
    captura: 'agenteTrabajando',
    nota: 'Cuenta lo que hace en frases y enseña los cuadros que mira. A la derecha, lo último que miró y el timeline del video que monta.',
    alt: 'Pantalla Agente trabajando: la bitácora con «Partió de una plantilla», «Montó capas» y «Miró cómo queda» con sus cuadros, la vista previa y un timeline con las capas del video.',
  },
  {
    nombre: 'Ábrelo en el editor',
    captura: 'agenteListo',
    nota: 'Solo lo da por terminado después de mirarlo y pasar la revisión. Luego lo abres en el editor y lo retocas capa a capa.',
    alt: 'Pantalla Agente con el encargo terminado: «Revisión aprobada», «Listo y revisado» y los botones «Abrir en el editor» y «Descartar».',
  },
]

export function PantallasAgente() {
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
        <div className="segmentos" role="tablist" aria-label="Pantallas del agente">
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
          <span>Prime Cut Pro · Agente</span>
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
