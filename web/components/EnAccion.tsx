'use client'

import { useId, useRef, useState } from 'react'
import { useReproducirAlVer } from '@/components/ClipVisible'
import { avanzadoDe } from '@/lib/datos'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'
import './en-accion.css'

/**
 * Funciones grabadas de la aplicación: a un lado la lista y al otro el clip de la elegida. Al acabar un clip pasa al
 * siguiente, y solo se descarga el que se está viendo. `publicada` es la última versión que se puede descargar: lo que
 * estrena una posterior lleva su número al lado.
 */
export function EnAccion({ lang, ids, publicada }: { lang: Idioma; ids?: string[]; publicada: string }) {
  const todos = avanzadoDe(lang).enAccion
  const clips = ids ? todos.filter((c) => ids.includes(c.id)) : todos
  const x = portada[lang].enAccion
  const [activa, setActiva] = useState(0)
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const video = useRef<HTMLVideoElement>(null)
  const { cerca, quieto } = useReproducirAlVer(video)
  const clip = clips[activa]

  const ir = (i: number) => {
    const n = (i + clips.length) % clips.length
    setActiva(n)
    botones.current[n]?.focus()
  }

  return (
    <div className="en-accion">
      <div className="en-accion__lista" role="tablist" aria-label={x.lista} aria-orientation="vertical">
        {clips.map(({ id: cual, titulo, texto, Icono, desde }, i) => (
          <button
            key={cual}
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
              const paso = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
              if (!paso) return
              e.preventDefault()
              ir(activa + paso)
            }}
          >
            <Icono className="glyph-holo" aria-hidden="true" />
            <span className="en-accion__nombre">
              {titulo}{' '}
              {desde && desde.localeCompare(publicada, 'en', { numeric: true }) > 0 && <small>{x.pronto(desde.replace(/\.0$/, ''))}</small>}
            </span>
            <span className="en-accion__texto">{texto}</span>
          </button>
        ))}
      </div>
      <div className="en-accion__ventana" id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-pestana-${activa}`}>
        <div className="ventana__barra" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{x.barra}</span>
        </div>
        <video
          ref={video}
          src={cerca ? `/media/avanzado/${clip.id}.mp4` : undefined}
          poster={cerca ? `/media/avanzado/${clip.id}.jpg` : undefined}
          autoPlay={cerca && !quieto}
          muted
          playsInline
          preload="none"
          aria-label={clip.alt}
          onEnded={() => setActiva((n) => (n + 1) % clips.length)}
        />
        <p className="en-accion__pie">{clip.texto}</p>
      </div>
    </div>
  )
}
