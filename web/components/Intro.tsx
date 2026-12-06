'use client'

import { useEffect, useRef, useState } from 'react'
import { TRAZO_LOGO } from '@/lib/logo'
import { ALTO, ANCHO, DURACION_ONDA, ETIQUETA, ICONO, PULSO, TEXTO } from './introLogo'
import { dibujarCapas, prepararOnda } from './introOnda'
import './intro.css'

const PARADAS_HOLO = ['#c9b8ff', '#9fd8ff', '#b8ffe4', '#ffe9b0', '#ffc2ea', '#b9a6ff']

/** Intro de la página principal: una luz holográfica revela el logo, una onda gravitacional lo deforma y queda el nombre. */
export function Intro() {
  const [visible, setVisible] = useState(true)
  const [saliendo, setSaliendo] = useState(false)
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
    document.fonts.ready
      .then(() => {
        const svg = logo.current
        const lona = lienzo.current
        if (!vigente || !svg || !lona) return
        try {
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          lona.width = Math.round(innerWidth * dpr)
          lona.height = Math.round(innerHeight * dpr)
          const dibujar = prepararOnda(lona, dibujarCapas(svg.getBoundingClientRect(), lona.width, lona.height, dpr))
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

  const icono = `translate(0 ${ICONO.y}) scale(${ICONO.alto / 260})`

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
          {/* Versión sencilla de la onda (sin WebGL): el ruido desplaza el logo y vuelve a su sitio. */}
          <filter id="intro-onda" x="-15%" y="-60%" width="130%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.05" numOctaves="2" seed="7" result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale="0" xChannelSelector="R" yChannelSelector="G">
              <animate attributeName="scale" values="0;38;-14;0" keyTimes="0;0.3;0.65;1" dur="1.1s" begin={`${PULSO}s`} fill="freeze" />
            </feDisplacementMap>
          </filter>
          <filter id="intro-brillo" x="-20%" y="-60%" width="140%" height="220%">
            <feGaussianBlur stdDeviation="5" result="halo" />
            <feMerge>
              <feMergeNode in="halo" />
              <feMergeNode in="halo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="intro-holo" x1="0" y1="0" x2="1" y2="0.6">
            {PARADAS_HOLO.map((color, i) => (
              <stop key={color} offset={[0, 0.22, 0.4, 0.55, 0.72, 0.88][i]} stopColor={color} />
            ))}
          </linearGradient>
          {/* Cortina del revelado: opaca a la izquierda y con un borde suave que avanza hacia la derecha. */}
          <linearGradient id="intro-cortina">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.88" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          {/* Luz holográfica que va delante del borde del revelado. */}
          <linearGradient id="intro-luz">
            <stop offset="0" stopColor="#c9b8ff" stopOpacity="0" />
            <stop offset="0.25" stopColor="#9fd8ff" stopOpacity="0.55" />
            <stop offset="0.42" stopColor="#b8ffe4" stopOpacity="0.9" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="0.6" stopColor="#ffe9b0" stopOpacity="0.9" />
            <stop offset="0.78" stopColor="#ffc2ea" stopOpacity="0.5" />
            <stop offset="1" stopColor="#b9a6ff" stopOpacity="0" />
          </linearGradient>
          <mask id="intro-revelado" maskUnits="userSpaceOnUse" x="-10" y="-10" width={ANCHO + 20} height={ALTO + 20}>
            <rect className="intro__cortina" x="-1170" y="-10" width="1160" height={ALTO + 20} fill="url(#intro-cortina)" />
          </mask>
          {/* Silueta del logo: la luz solo se ve sobre las letras. */}
          <mask id="intro-silueta" maskUnits="userSpaceOnUse" x="-10" y="-10" width={ANCHO + 20} height={ALTO + 20}>
            <g fill="#fff">
              <path d={TRAZO_LOGO} transform={icono} />
              <text x={TEXTO.x} y={TEXTO.base} fontSize="100" fontWeight="700" textLength={TEXTO.ancho} lengthAdjust="spacingAndGlyphs">
                Prime Cut
              </text>
              <rect x={ETIQUETA.x} y={ETIQUETA.y} width={ETIQUETA.ancho} height={ETIQUETA.alto} rx={ETIQUETA.radio} />
            </g>
          </mask>
        </defs>

        <g className="intro__deformable" filter="url(#intro-onda)">
          <g className="intro__nitido" mask="url(#intro-revelado)">
            <path d={TRAZO_LOGO} fill="#fff" transform={icono} />
            <text x={TEXTO.x} y={TEXTO.base} fontSize="100" fontWeight="700" textLength={TEXTO.ancho} lengthAdjust="spacingAndGlyphs" fill="#fff">
              Prime Cut
            </text>
            <rect x={ETIQUETA.x} y={ETIQUETA.y} width={ETIQUETA.ancho} height={ETIQUETA.alto} rx={ETIQUETA.radio} fill="url(#intro-holo)" />
            <text x={ETIQUETA.x + ETIQUETA.ancho / 2} y={ETIQUETA.y + 52} fontSize="50" fontWeight="800" letterSpacing="4" textAnchor="middle" fill="#1a1236">
              PRO
            </text>
          </g>
          <g filter="url(#intro-brillo)">
            <g mask="url(#intro-silueta)">
              <rect className="intro__luz" x="-220" y="-10" width="280" height={ALTO + 20} fill="url(#intro-luz)" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
