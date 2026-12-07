'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'

/** Un video en bucle y sin sonido que se pide al acercarse y solo se reproduce mientras se ve. */
export function ClipVisible({ src, poster, alt, className }: { src: string; poster: string; alt: string; className?: string }) {
  const video = useRef<HTMLVideoElement>(null)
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
  }, [quieto, cerca])

  return <video ref={video} className={className} src={cerca ? src : undefined} poster={poster} muted loop playsInline preload="none" aria-label={alt} />
}
