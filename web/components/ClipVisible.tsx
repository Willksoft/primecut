'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { useReducedMotion } from 'motion/react'

/** Se prepara antes de verse. scrollMargin es lo mismo para lo que pasa de lado, como el carrusel (los navegadores viejos lo ignoran). */
const MARGEN: IntersectionObserverInit & { scrollMargin?: string } = { rootMargin: '400px 0px', scrollMargin: '0px 300px', threshold: 0 }

/**
 * Hace que un video en bucle se pida al acercarse a la pantalla y solo se reproduzca mientras se ve.
 * Devuelve si ya está cerca (para ponerle entonces su `src`) y si la persona pidió menos movimiento.
 */
export function useReproducirAlVer(video: RefObject<HTMLVideoElement | null>) {
  const quieto = useReducedMotion()
  const [cerca, setCerca] = useState(false)

  useEffect(() => {
    const v = video.current
    if (!v) return
    const ojo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setCerca(true)
        if (!e.isIntersecting || quieto) return v.pause()
        v.play().catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          console.warn('El clip no arrancó solo', error)
        })
      },
      MARGEN,
    )
    ojo.observe(v)
    return () => ojo.disconnect()
  }, [video, quieto, cerca])

  return { cerca, quieto: Boolean(quieto) }
}

/**
 * Un video en bucle y sin sonido que se pide al acercarse y solo se reproduce mientras se ve. Su imagen también espera,
 * salvo con `primero`: el que se ve nada más abrir la página.
 */
export function ClipVisible({ src, poster, alt, className, primero }: { src: string; poster: string; alt: string; className?: string; primero?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const { cerca } = useReproducirAlVer(video)
  return <video ref={video} className={className} src={cerca ? src : undefined} poster={cerca || primero ? poster : undefined} muted loop playsInline preload="none" aria-label={alt} />
}
