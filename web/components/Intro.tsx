'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { Logo } from './Logo'
import { EtiquetaPro } from './EtiquetaPro'
import { CLAVE_INTRO } from '@/lib/intro'
import './intro.css'

const LADO = 16
const TAPA_COLUMNAS = 18
const TAPA_FILAS = 4

/** Rejilla de pantalla: cada cuadrito se enciende cuando le llega la onda (retraso según la distancia al centro). */
const rejilla = Array.from({ length: LADO * LADO }, (_, i) => {
  const x = (i % LADO) - (LADO - 1) / 2
  const y = Math.floor(i / LADO) - (LADO - 1) / 2
  const distancia = Math.hypot(x, y) / Math.hypot(LADO / 2, LADO / 2)
  const angulo = (Math.atan2(y, x) * 180) / Math.PI
  return { retraso: 0.22 + distancia * 0.75, tono: Math.round(angulo + 360) % 360 }
})

/** Tapa del logo: cuadritos negros que se encienden y desaparecen en desorden para descubrirlo poco a poco. */
const tapa = Array.from({ length: TAPA_COLUMNAS * TAPA_FILAS }, (_, i) => {
  const columna = i % TAPA_COLUMNAS
  const fila = Math.floor(i / TAPA_COLUMNAS)
  const orden = (columna * 7 + fila * 11 + ((columna * fila) % 7)) % 23
  return { retraso: 1.2 + (orden / 23) * 0.8 + columna * 0.012, tono: 200 + columna * 14 + fila * 25 }
})

const variables = (retraso: number, tono: number) => ({ '--retraso': `${retraso.toFixed(3)}s`, '--tono': tono }) as CSSProperties

/** Intro al entrar: onda de choque, rejilla holográfica y el logo que aparece por píxeles. */
export function Intro() {
  const [visible, setVisible] = useState(true)
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    // Si ya se vio en esta visita (o se piden menos animaciones), el CSS la oculta desde antes de pintar.
    if (document.documentElement.dataset.intro === 'no') return
    try {
      sessionStorage.setItem(CLAVE_INTRO, '1')
    } catch (error) {
      // Sin almacenamiento la intro se repetirá en la próxima página; no impide navegar.
      console.warn('No se pudo recordar la intro', error)
    }
    const saltar = () => setSaliendo(true)
    window.addEventListener('keydown', saltar, { once: true })
    window.addEventListener('wheel', saltar, { once: true, passive: true })
    window.addEventListener('touchmove', saltar, { once: true, passive: true })
    return () => {
      window.removeEventListener('keydown', saltar)
      window.removeEventListener('wheel', saltar)
      window.removeEventListener('touchmove', saltar)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      className={saliendo ? 'intro intro--fuera' : 'intro'}
      aria-hidden="true"
      onClick={() => setSaliendo(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      <div className="intro__rejilla">
        {rejilla.map((c, i) => (
          <i key={i} style={variables(c.retraso, c.tono)} />
        ))}
      </div>
      <span className="intro__destello" />
      <span className="intro__onda" />
      <span className="intro__onda intro__onda--eco" />
      <div className="intro__marca">
        <Logo />
        <span className="marca__texto">
          Prime Cut <EtiquetaPro />
        </span>
        <span className="intro__tapa">
          {tapa.map((c, i) => (
            <i key={i} style={variables(c.retraso, c.tono)} />
          ))}
        </span>
      </div>
    </div>
  )
}
