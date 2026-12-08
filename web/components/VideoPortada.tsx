'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

/**
 * La portada: la ventana de Prime Cut Pro reproduciendo la plantilla «Que el trabajo fluya», con el visor arriba y las
 * pistas del timeline abajo. En el móvil va una versión más ligera. Solo se reproduce mientras se ve.
 */
export function VideoPortada() {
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
        console.warn('El video de la portada no arrancó solo', error)
      })
    })
    ojo.observe(v)
    return () => ojo.disconnect()
  }, [quieto])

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
      aria-label="El editor de Prime Cut Pro reproduciendo la plantilla «Que el trabajo fluya»: el visor con el video y, debajo, el timeline con sus pistas de capas, textos y fondos."
    >
      <source src="/media/hero-movil.mp4" type="video/mp4" media="(max-width: 700px)" />
      <source src="/media/hero.mp4" type="video/mp4" />
    </video>
  )
}
