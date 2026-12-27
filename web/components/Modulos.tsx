'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import type { Idioma } from '@/lib/i18n'
import { modulos as modulosEs } from '@/lib/modulos'
import { modulos as modulosEn } from '@/lib/en/modulos'
import { portada } from '@/lib/textos/portada'
import './modulos.css'

/** Segundos que se queda cada módulo cuando avanza solo. */
const TURNO = 7

/**
 * Explorador de la barra de módulos de Prime Cut Pro: a la izquierda los módulos, como en la aplicación; a la derecha
 * el panel de verdad en movimiento y qué trae. Mientras se ve, avanza solo; al elegir uno, se queda quieto.
 */
export function Modulos({ lang }: { lang: Idioma }) {
  const modulos = lang === 'en' ? modulosEn : modulosEs
  const x = portada[lang].modulos
  const [activo, setActivo] = useState(0)
  const [elegido, setElegido] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const visto = useInView(caja, { amount: 0.4 })
  const cerca = useInView(caja, { once: true, margin: '400px 0px' })
  const quieto = useReducedMotion()
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const avanza = visto && !elegido && !quieto

  useEffect(() => {
    if (!avanza) return
    const espera = setTimeout(() => setActivo((a) => (a + 1) % modulos.length), TURNO * 1000)
    return () => clearTimeout(espera)
  }, [avanza, activo, modulos.length])

  // En móvil la fila de módulos se desliza: el elegido queda a la vista.
  useEffect(() => {
    const boton = botones.current[activo]
    const fila = boton?.parentElement
    if (!boton || !fila || fila.scrollWidth <= fila.clientWidth) return
    fila.scrollTo({ left: boton.offsetLeft - fila.clientWidth / 2 + boton.clientWidth / 2, behavior: 'smooth' })
  }, [activo])

  const elegir = (i: number, foco = false) => {
    const n = (i + modulos.length) % modulos.length
    setActivo(n)
    setElegido(true)
    if (foco) botones.current[n]?.focus()
  }

  const m = modulos[activo]

  return (
    <div className="modulos" ref={caja}>
      <div className="modulos__barra" role="tablist" aria-label={x.barra} aria-orientation="vertical">
        {modulos.map((x, i) => {
          const Icono = x.icono
          return (
            <button
              key={x.id}
              ref={(el) => {
                botones.current[i] = el
              }}
              role="tab"
              id={`${id}-${x.id}`}
              aria-selected={i === activo}
              aria-controls={`${id}-panel`}
              tabIndex={i === activo ? 0 : -1}
              className="modulo-boton"
              onClick={() => elegir(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') elegir(activo + 1, true)
                else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') elegir(activo - 1, true)
                else if (e.key === 'Home') elegir(0, true)
                else if (e.key === 'End') elegir(modulos.length - 1, true)
                else return
                e.preventDefault()
              }}
            >
              <Icono className="glyph-holo" />
              <span className="modulo-boton__nombre">{x.nombre}</span>
              <span className="modulo-boton__cifra">{x.cifra}</span>
              {i === activo && avanza && <i className="modulo-boton__tiempo" style={{ animationDuration: `${TURNO}s` }} aria-hidden="true" />}
            </button>
          )
        })}
      </div>

      <div className="modulos__escena" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${m.id}`}>
        <div className="modulos__panel">
          <video
            key={m.id}
            src={cerca ? `/media/modulos/${m.id}.mp4` : undefined}
            poster={cerca ? `/media/modulos/${m.id}.jpg` : undefined}
            autoPlay={!quieto}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={x.video(m.nombre)}
          />
        </div>
        <div className="modulos__texto" key={`t-${m.id}`}>
          <p className="modulos__cifra texto-holo">{m.cifra}</p>
          <h3>{m.titulo}</h3>
          <p>{m.texto}</p>
          <ul className="modulos__partes" aria-label={x.dentro}>
            {m.partes.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
