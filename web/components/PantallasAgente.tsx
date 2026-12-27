'use client'

import { useId, useRef, useState } from 'react'
import { useReproducirAlVer } from '@/components/ClipVisible'
import type { Idioma } from '@/lib/i18n'
import { capitulosAgente, medioDe } from '@/lib/medios'
import { portada } from '@/lib/textos/portada'
import './pantallas-agente.css'

/** Los capítulos del clip, en el orden de las pestañas (portada.pantallasAgente.pantallas). */
const CAPITULOS = ['bienvenida', 'trabajando', 'listo'] as const

/**
 * La pantalla del agente en movimiento: un solo clip en bucle (se escribe el encargo, el agente trabaja y entrega)
 * y tres pestañas que son sus capítulos: la elegida salta a su parte y, al seguir el clip, la pestaña va cambiando sola.
 */
export function PantallasAgente({ lang }: { lang: Idioma }) {
  const x = portada[lang].pantallasAgente
  const medio = medioDe('agentes-de-ia')
  const PANTALLAS = x.pantallas.map((p, i) => ({ ...p, desde: capitulosAgente[CAPITULOS[i]] }))
  const [activa, setActiva] = useState(0)
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const video = useRef<HTMLVideoElement>(null)
  const { cerca, quieto } = useReproducirAlVer(video)

  const ir = (i: number) => {
    const n = (i + PANTALLAS.length) % PANTALLAS.length
    elegir(n)
    botones.current[n]?.focus()
  }

  const elegir = (n: number) => {
    setActiva(n)
    const v = video.current
    if (!v) return
    v.currentTime = PANTALLAS[n].desde + 0.05
    if (!quieto) v.play().catch((e: unknown) => console.warn('El clip no siguió al cambiar de pantalla', e))
  }

  /** La pestaña de la parte del clip que se está viendo. */
  const alAvanzar = () => {
    const t = video.current?.currentTime ?? 0
    const n = PANTALLAS.reduce((vista, p, i) => (t + 0.01 >= p.desde ? i : vista), 0)
    setActiva((antes) => (antes === n ? antes : n))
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
              onClick={() => elegir(i)}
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
      <div className="ventana pantallas__ventana" id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-pestana-${activa}`}>
        <div className="ventana__barra" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{x.barra}</span>
        </div>
        <video
          ref={video}
          className="pantallas__video"
          src={cerca ? medio.src : undefined}
          poster={cerca ? medio.poster : undefined}
          style={{ aspectRatio: `${medio.ancho} / ${medio.alto}` }}
          muted
          loop
          playsInline
          preload="none"
          aria-label={PANTALLAS[activa].alt}
          onTimeUpdate={alAvanzar}
        />
      </div>
      <p className="pantallas__nota" aria-live="polite">
        {PANTALLAS[activa].nota}
      </p>
    </div>
  )
}
