'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'

/** Hasta este ancho van la imagen y el video ligeros. */
const MOVIL = '(max-width: 700px)'

/**
 * La portada: la ventana de Prime Cut Pro reproduciendo la plantilla «Que el trabajo fluya», con el visor arriba y las
 * pistas del timeline abajo. Primero se ve su imagen, y el video se pide cuando la página ya ha cargado, para no
 * retrasarla; en el móvil va uno más ligero. Solo se reproduce mientras se ve.
 */
export function VideoPortada({ lang }: { lang: Idioma }) {
  const x = portada[lang].video
  const video = useRef<HTMLVideoElement>(null)
  const quieto = useReducedMotion()
  const [fuente, setFuente] = useState<string>()
  const [andando, setAndando] = useState(false)

  useEffect(() => {
    if (quieto) return
    const pedir = () => setFuente(matchMedia(MOVIL).matches ? '/media/hero-movil.mp4' : '/media/hero.mp4')
    if (document.readyState === 'complete') {
      const espera = setTimeout(pedir)
      return () => clearTimeout(espera)
    }
    addEventListener('load', pedir, { once: true })
    return () => removeEventListener('load', pedir)
  }, [quieto])

  useEffect(() => {
    const v = video.current
    if (!v || !fuente) return
    if (quieto) {
      v.pause()
      return
    }
    const ojo = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return v.pause()
      v.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.warn(x.error, error)
      })
    })
    ojo.observe(v)
    return () => ojo.disconnect()
  }, [fuente, quieto, x.error])

  return (
    <div className="ventana__medio">
      <picture>
        <source media={MOVIL} srcSet="/media/hero-movil.webp" />
        <img src="/media/hero.webp" width={1440} height={880} alt={x.alt} fetchPriority="high" />
      </picture>
      <video ref={video} src={fuente} data-andando={andando || undefined} muted loop playsInline preload="none" aria-hidden="true" onPlaying={() => setAndando(true)} />
    </div>
  )
}
