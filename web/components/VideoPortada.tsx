'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

/**
 * La portada: la plantilla «Motor de voz» de Prime Cut Pro en horizontal (16:9), tal como la pinta su visor cuadro a
 * cuadro. En el móvil va una versión más ligera. Solo se reproduce mientras se ve.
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
      aria-label="La plantilla «Motor de voz» de Prime Cut Pro en horizontal: una conversación con un agente de voz, sus orbes animados, el esquema del motor y el cierre con la marca."
    >
      <source src="/media/hero-movil.mp4" type="video/mp4" media="(max-width: 700px)" />
      <source src="/media/hero.mp4" type="video/mp4" />
    </video>
  )
}
