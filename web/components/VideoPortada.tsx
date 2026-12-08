'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'

/**
 * La portada: la ventana de Prime Cut Pro reproduciendo la plantilla «Que el trabajo fluya», con el visor arriba y las
 * pistas del timeline abajo. En el móvil va una versión más ligera. Solo se reproduce mientras se ve.
 */
export function VideoPortada({ lang }: { lang: Idioma }) {
  const x = portada[lang].video
  const video = useRef<HTMLVideoElement>(null)
  const quieto = useReducedMotion()

  useEffect(() => {
    const v = video.current
    if (!v) return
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
  }, [quieto, x.error])

  return (
    <video
      ref={video}
      className="ventana__video"
      poster="/media/hero.jpg"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-label={x.alt}
    >
      <source src="/media/hero-movil.mp4" type="video/mp4" media="(max-width: 700px)" />
      <source src="/media/hero.mp4" type="video/mp4" />
    </video>
  )
}
