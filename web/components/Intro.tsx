'use client'

import { useEffect, useRef, useState } from 'react'
import { TRAZO_LOGO } from '@/lib/logo'
import { ALTO, ANCHO, ETIQUETA, FIN_VIDRIO, ICONO, TEXTO } from './introLogo'
import { dibujarCapas, prepararVidrio } from './introVidrio'
import './intro.css'

const PARADAS_HOLO = ['#c9b8ff', '#9fd8ff', '#b8ffe4', '#ffe9b0', '#ffc2ea', '#b9a6ff']

/** Intro de la página principal: una gota de vidrio líquido crece, refracta el logo, se sale de la ventana y deja el nombre. */
export function Intro() {
  const [visible, setVisible] = useState(true)
  const [saliendo, setSaliendo] = useState(false)
  const [conVidrio, setConVidrio] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const logo = useRef<SVGSVGElement>(null)

  useEffect(() => {
    // Llegando desde otra página de la web (o con menos animaciones) el CSS la oculta y no hace falta prepararla.
    if (!visible || document.documentElement.dataset.navegado || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let vigente = true
    let cuadro = 0
    // Reloj de la intro: el de su animación de CSS, que arrancó con la página.
    const reloj = () => {
      const t = raiz.current?.getAnimations()[0]?.currentTime
      return typeof t === 'number' ? t / 1000 : 0
    }
    document.fonts.ready
      .then(() => {
        const svg = logo.current
        const lona = lienzo.current
        if (!vigente || !svg || !lona) return
        try {
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          lona.width = Math.round(innerWidth * dpr)
          lona.height = Math.round(innerHeight * dpr)
          // Caja del logo sin la escala de su animación de respaldo: está centrado en la pantalla.
          const estilo = getComputedStyle(svg)
          const ancho = parseFloat(estilo.width)
          const caja = { left: (innerWidth - ancho) / 2, top: (innerHeight - parseFloat(estilo.height)) / 2, width: ancho }
          const dibujar = prepararVidrio(lona, dibujarCapas(caja, lona.width, lona.height, dpr), dpr)
          if (!dibujar) return
          const animar = () => {
            const t = reloj()
            dibujar(Math.min(t, FIN_VIDRIO))
            if (vigente && t < FIN_VIDRIO) cuadro = requestAnimationFrame(animar)
          }
          // El lienzo toma el relevo del SVG cuando ya tiene el primer cuadro dibujado.
          animar()
          setConVidrio(true)
        } catch (error) {
          // Sin WebGL se queda el revelado sencillo del SVG.
          console.warn('El vidrio de la intro usa la versión sencilla', error)
        }
      })
      .catch((error: unknown) => console.warn('No se pudo preparar la intro', error))
    const saltar = () => setSaliendo(true)
    window.addEventListener('keydown', saltar, { once: true })
    window.addEventListener('wheel', saltar, { once: true, passive: true })
    window.addEventListener('touchmove', saltar, { once: true, passive: true })
    return () => {
      vigente = false
      cancelAnimationFrame(cuadro)
      window.removeEventListener('keydown', saltar)
      window.removeEventListener('wheel', saltar)
      window.removeEventListener('touchmove', saltar)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      ref={raiz}
      className={['intro', conVidrio && 'intro--gl', saliendo && 'intro--fuera'].filter(Boolean).join(' ')}
      aria-hidden="true"
      onClick={() => setSaliendo(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      <canvas ref={lienzo} className="intro__vidrio" />

      {/* Logo en SVG: sirve de medida para el lienzo y de revelado sencillo si no hay WebGL. */}
      <svg ref={logo} className="intro__logo" viewBox={`-10 -10 ${ANCHO + 20} ${ALTO + 20}`}>
        <defs>
          <linearGradient id="intro-holo" x1="0" y1="0" x2="1" y2="0.6">
            {PARADAS_HOLO.map((color, i) => (
              <stop key={color} offset={[0, 0.22, 0.4, 0.55, 0.72, 0.88][i]} stopColor={color} />
            ))}
          </linearGradient>
        </defs>
        <path d={TRAZO_LOGO} fill="#fff" transform={`translate(0 ${ICONO.y}) scale(${ICONO.alto / 260})`} />
        <text x={TEXTO.x} y={TEXTO.base} fontSize="100" fontWeight="700" textLength={TEXTO.ancho} lengthAdjust="spacingAndGlyphs" fill="#fff">
          Prime Cut
        </text>
        <rect x={ETIQUETA.x} y={ETIQUETA.y} width={ETIQUETA.ancho} height={ETIQUETA.alto} rx={ETIQUETA.radio} fill="url(#intro-holo)" />
        <text x={ETIQUETA.x + ETIQUETA.ancho / 2} y={ETIQUETA.y + 52} fontSize="50" fontWeight="800" letterSpacing="4" textAnchor="middle" fill="#1a1236">
          PRO
        </text>
      </svg>
    </div>
  )
}
