'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useInView, useReducedMotion } from 'motion/react'
import { sitio } from '@/lib/sitio'

const { capitulos, segundos } = sitio.promo

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/**
 * La promo: se reproduce sin sonido mientras se ve (con movimiento reducido, solo cuando se pulsa),
 * con barra para saltar y capítulos. Un enlace con ?t=segundos#promo la abre en ese momento.
 */
export function Promo() {
  const video = useRef<HTMLVideoElement>(null)
  const visto = useInView(video, { amount: 0.35 })
  const quieto = useReducedMotion()
  const [sonando, setSonando] = useState(false)
  const [pausado, setPausado] = useState(true)
  const [tiempo, setTiempo] = useState(0)
  const [elegido, setElegido] = useState(false)

  const reproducir = (v: HTMLVideoElement) => {
    v.play().catch(() => setPausado(true)) // El navegador puede negarse: quedan los botones.
  }

  useEffect(() => {
    const t = Number(new URLSearchParams(window.location.search).get('t'))
    const v = video.current
    if (!v || !Number.isFinite(t) || t <= 0) return
    v.currentTime = Math.min(t, segundos - 1)
    setElegido(true)
  }, [])

  useEffect(() => {
    const v = video.current
    if (!v || quieto) return
    if (visto) reproducir(v)
    else v.pause()
  }, [visto, quieto])

  const alternar = () => {
    const v = video.current
    if (!v) return
    if (v.paused) reproducir(v)
    else v.pause()
  }

  const sonido = () => {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    setSonando(!v.muted)
    if (!v.muted) {
      if (!elegido) v.currentTime = 0
      reproducir(v)
    }
  }

  const ir = (s: number) => {
    const v = video.current
    if (!v) return
    v.currentTime = s
    setTiempo(s)
    setElegido(true)
    reproducir(v)
  }

  const actual = capitulos.findLastIndex((c) => c.desde <= tiempo + 0.05)

  return (
    <div className="promo-caja">
      <div className="promo">
        <video
          ref={video}
          src={sitio.promo.video}
          poster={sitio.promo.poster}
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPausado(false)}
          onPause={() => setPausado(true)}
          onTimeUpdate={(e) => setTiempo(e.currentTarget.currentTime)}
          aria-label="Promo de Prime Cut Pro: la aplicación en uso, al ritmo de la música, del corte a la exportación."
        />
        <div className="promo__barra">
          <button className="boton boton--fantasma boton--chico" onClick={alternar}>
            {pausado ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            <span>{pausado ? 'Reproducir' : 'Pausar'}</span>
          </button>
          <span className="promo__reloj" aria-hidden="true">
            {reloj(tiempo)} / {reloj(segundos)}
          </span>
          <button className="boton boton--fantasma boton--chico" onClick={sonido} aria-pressed={sonando}>
            {sonando ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            <span>{sonando ? 'Quitar sonido' : 'Activar sonido'}</span>
          </button>
        </div>
        <input
          className="promo__progreso"
          type="range"
          min={0}
          max={segundos}
          step={0.1}
          value={tiempo}
          onChange={(e) => ir(Number(e.target.value))}
          aria-label="Posición de la promo"
          aria-valuetext={`${reloj(tiempo)} de ${reloj(segundos)}`}
          style={{ '--avance': `${(tiempo / segundos) * 100}%` } as React.CSSProperties}
        />
      </div>
      <ol className="capitulos" aria-label="Capítulos de la promo">
        {capitulos.map((c, i) => (
          <li key={c.desde}>
            <button className="capitulo" aria-current={i === actual ? 'true' : undefined} onClick={() => ir(c.desde)}>
              <span className="capitulo__tiempo">{reloj(c.desde)}</span>
              {c.titulo}
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
