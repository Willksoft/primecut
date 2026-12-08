'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { useReducedMotion } from 'motion/react'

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
      { rootMargin: '200px 0px', threshold: 0 },
    )
    ojo.observe(v)
    return () => ojo.disconnect()
  }, [video, quieto, cerca])

  return { cerca, quieto: Boolean(quieto) }
}

/** Un video en bucle y sin sonido que se pide al acercarse y solo se reproduce mientras se ve. */
export function ClipVisible({ src, poster, alt, className }: { src: string; poster: string; alt: string; className?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const { cerca } = useReproducirAlVer(video)
  return <video ref={video} className={className} src={cerca ? src : undefined} poster={poster} muted loop playsInline preload="none" aria-label={alt} />
}
