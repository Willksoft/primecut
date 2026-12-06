'use client'

import { useEffect, useRef, useState } from 'react'
import { TRAZO_LOGO } from '@/lib/logo'
import { ALTO, ANCHO, CELDA, DURACION_ONDA, ETIQUETA, ICONO, INICIO_BARRIDO, PULSO, TEXTO, pixelesDelLogo, variables, type Pixel } from './introLogo'
import { dibujarCapas, prepararOnda } from './introOnda'
import './intro.css'

/** Intro de la página principal: un barrido de píxeles holográficos forma el logo, un pulso lo deforma y queda el nombre. */
export function Intro() {
  const [visible, setVisible] = useState(true)
  const [saliendo, setSaliendo] = useState(false)
  const [pixeles, setPixeles] = useState<Pixel[]>([])
  const [desfase, setDesfase] = useState(0)
  const [conOnda, setConOnda] = useState(false)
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
    pixelesDelLogo()
      .then((lista) => {
        if (!vigente) return
        // Las animaciones de CSS arrancaron con la página: se descuenta lo que ya pasó para no ir con retraso.
        setDesfase(reloj())
        setPixeles(lista)
        const svg = logo.current
        const lona = lienzo.current
        if (!svg || !lona) return
        try {
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          lona.width = Math.round(innerWidth * dpr)
          lona.height = Math.round(innerHeight * dpr)
          const dibujar = prepararOnda(lona, dibujarCapas(lista, svg.getBoundingClientRect(), lona.width, lona.height, dpr))
          if (!dibujar) return
          setConOnda(true)
          const animar = () => {
            const t = reloj() - PULSO
            dibujar(Math.min(Math.max(t, 0), DURACION_ONDA))
            if (vigente && t < DURACION_ONDA) cuadro = requestAnimationFrame(animar)
          }
          cuadro = requestAnimationFrame(animar)
        } catch (error) {
          // Sin WebGL se queda la deformación sencilla del SVG.
          console.warn('La onda de la intro usa la versión sencilla', error)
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
      className={['intro', conOnda && 'intro--gl', saliendo && 'intro--fuera'].filter(Boolean).join(' ')}
      aria-hidden="true"
      onClick={() => setSaliendo(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      <span className="intro__pulso" />
      <canvas ref={lienzo} className="intro__onda" />

      <svg ref={logo} className="intro__logo" viewBox={`-10 -10 ${ANCHO + 20} ${ALTO + 20}`}>
        <defs>
          {/* Pulso: el ruido desplaza el logo y vuelve a su sitio, como una onda que deforma la imagen. */}
          <filter id="intro-onda" x="-15%" y="-60%" width="130%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.05" numOctaves="2" seed="7" result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale="0" xChannelSelector="R" yChannelSelector="G">
              <animate attributeName="scale" values="0;38;-14;0" keyTimes="0;0.3;0.65;1" dur="1.1s" begin={`${PULSO}s`} fill="freeze" />
            </feDisplacementMap>
          </filter>
          <filter id="intro-brillo" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="halo" />
            <feMerge>
              <feMergeNode in="halo" />
              <feMergeNode in="halo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="intro-holo" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0" stopColor="#c9b8ff" />
            <stop offset="0.22" stopColor="#9fd8ff" />
            <stop offset="0.4" stopColor="#b8ffe4" />
            <stop offset="0.55" stopColor="#ffe9b0" />
            <stop offset="0.72" stopColor="#ffc2ea" />
            <stop offset="0.88" stopColor="#b9a6ff" />
          </linearGradient>
        </defs>

        <g filter="url(#intro-onda)">
          <g className="intro__pixeles" filter="url(#intro-brillo)">
            {pixeles.map((p) => (
              <rect
                key={`${p.x}-${p.y}`}
                x={p.x + 0.6}
                y={p.y + 0.6}
                width={CELDA - 1.2}
                height={CELDA - 1.2}
                rx="1.2"
                style={variables(INICIO_BARRIDO + p.retraso - desfase, p.color)}
              />
            ))}
          </g>

          <g className="intro__nitido">
            <path d={TRAZO_LOGO} fill="#fff" transform={`translate(0 ${ICONO.y}) scale(${ICONO.alto / 260})`} />
            <text x={TEXTO.x} y={TEXTO.base} fontSize="100" fontWeight="700" textLength={TEXTO.ancho} lengthAdjust="spacingAndGlyphs" fill="#fff">
              Prime Cut
            </text>
            <rect x={ETIQUETA.x} y={ETIQUETA.y} width={ETIQUETA.ancho} height={ETIQUETA.alto} rx={ETIQUETA.radio} fill="url(#intro-holo)" />
            <text x={ETIQUETA.x + ETIQUETA.ancho / 2} y={ETIQUETA.y + 52} fontSize="50" fontWeight="800" letterSpacing="4" textAnchor="middle" fill="#1a1236">
              PRO
            </text>
          </g>
        </g>
      </svg>
    </div>
  )
}
