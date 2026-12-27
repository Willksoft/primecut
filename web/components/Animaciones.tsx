'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Idioma } from '@/lib/i18n'
import type { Animacion } from '@/lib/modulos'
import { animaciones as animacionesEs } from '@/lib/modulos'
import { animaciones as animacionesEn } from '@/lib/en/modulos'
import { portada } from '@/lib/textos/portada'
import './modulos.css'

/** Clips que se ven antes de pulsar «Ver todas». */
const PRIMERAS = 9

/** Un clip de la galería: se carga al acercarse y solo se reproduce mientras se ve. */
function Clip({ lang, a, quieto }: { lang: Idioma; a: Animacion; quieto: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [cerca, setCerca] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const v = video.current
    if (!v) return
    const ojo = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting)
        if (e.isIntersecting) setCerca(true)
      },
      { rootMargin: '400px 0px' },
    )
    ojo.observe(v)
    return () => ojo.disconnect()
  }, [])

  // Solo se reproduce mientras se ve; el archivo se pide la primera vez que se acerca.
  useEffect(() => {
    const v = video.current
    if (!v || !cerca || quieto) return
    if (!visible) {
      v.pause()
      return
    }
    v.play().catch((error: unknown) => {
      // Al cambiar de filtro el clip se quita a medio arrancar: eso no es un fallo.
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.warn(portada[lang].animaciones.error, error)
    })
  }, [cerca, visible, quieto, lang])

  return (
    <figure className="clip-animado">
      <video
        ref={video}
        src={cerca ? `/media/animaciones/${a.id}.mp4` : undefined}
        poster={cerca ? `/media/animaciones/${a.id}.jpg` : undefined}
        muted
        loop
        playsInline
        preload="none"
        aria-label={portada[lang].animaciones.clip(a.nombre, a.categoria)}
      />
      <figcaption>
        <span className="clip-animado__nombre">{a.nombre}</span>
        <span className="clip-animado__categoria">{a.categoria}</span>
      </figcaption>
    </figure>
  )
}

/** Galería de piezas de Gráficos en bucle, con filtro por categoría. */
export function Animaciones({ lang }: { lang: Idioma }) {
  const animaciones = lang === 'en' ? animacionesEn : animacionesEs
  const x = portada[lang].animaciones
  const quieto = useReducedMotion() ?? false
  const [filtro, setFiltro] = useState<string | null>(null)
  const [todas, setTodas] = useState(false)
  const categorias = useMemo(() => [...new Set(animaciones.map((a) => a.categoria))], [animaciones])
  const filtradas = filtro === null ? animaciones : animaciones.filter((a) => a.categoria === filtro)
  const lista = todas ? filtradas : filtradas.slice(0, PRIMERAS)

  return (
    <>
      <div className="filtros" role="group" aria-label={x.filtrar}>
        <button type="button" className="filtro" aria-pressed={filtro === null} onClick={() => setFiltro(null)}>
          {x.todas}
        </button>
        {categorias.map((c) => (
          <button key={c} type="button" className="filtro" aria-pressed={c === filtro} onClick={() => setFiltro(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="clips-animados">
        {lista.map((a) => (
          <Clip key={a.id} lang={lang} a={a} quieto={quieto} />
        ))}
      </div>
      {lista.length < filtradas.length && (
        <p className="planes__nota">
          <button type="button" className="boton boton--borde" onClick={() => setTodas(true)}>
            {x.verTodas(filtradas.length)}
          </button>
        </p>
      )}
    </>
  )
}
