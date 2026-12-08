'use client'

import { useEffect, useRef, useState } from 'react'
import type { Idioma } from '@/lib/i18n'
import { minutos, type Paso } from '@/lib/tutoriales'
import { textosTutoriales } from '@/lib/textos/tutoriales'

/**
 * El video de un tutorial con sus pasos al lado: el paso que se está viendo se marca y, al pulsar uno, el video salta a
 * ese momento. `?t=12` en la dirección empieza en el segundo 12 (los buscadores enlazan así a cada paso).
 */
export function Reproductor({ lang, titulo, video, portada, pasos }: { lang: Idioma; titulo: string; video: string; portada: string; pasos: Paso[] }) {
  const x = textosTutoriales[lang]
  const ref = useRef<HTMLVideoElement>(null)
  const [actual, setActual] = useState(0)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const t = Number(new URLSearchParams(window.location.search).get('t'))
    if (t > 0) {
      const saltar = () => {
        v.currentTime = t
      }
      if (v.readyState >= 1) saltar()
      else v.addEventListener('loadedmetadata', saltar, { once: true })
    }
    const alAvanzar = () => {
      let i = 0
      while (i + 1 < pasos.length && v.currentTime >= pasos[i + 1].t) i++
      setActual(i)
    }
    v.addEventListener('timeupdate', alAvanzar)
    return () => v.removeEventListener('timeupdate', alAvanzar)
  }, [pasos])

  const ir = (i: number) => {
    const v = ref.current
    if (!v) return
    v.currentTime = pasos[i].t
    setActual(i)
    v.play().catch(() => {
      // El navegador no deja reproducir sin un gesto: se queda en el momento elegido y la persona le da al play.
    })
  }

  return (
    <div className="tutorial">
      <div className="tutorial__video">
        {/* Sin sonido: son grabaciones de la pantalla. */}
        <video ref={ref} src={video} poster={portada} controls playsInline muted preload="metadata" aria-label={titulo} />
      </div>
      <div className="tutorial__pasos">
        <h2>{x.pasos}</h2>
        <ol>
          {pasos.map((p, i) => (
            <li key={p.id}>
              <button type="button" onClick={() => ir(i)} aria-current={i === actual ? 'step' : undefined}>
                <span className="tutorial__tiempo">{minutos(p.t)}</span>
                <span>{p[lang]}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
