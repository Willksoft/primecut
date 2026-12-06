'use client'

import { useEffect, useRef, useState } from 'react'
import { TRAZO_LOGO } from '@/lib/logo'
import { ALTO, ANCHO, DURACION_VUELO, ETIQUETA, FIN_VIDRIO, ICONO, TEXTO, VUELO } from './introLogo'
import { dibujarCapas, prepararVidrio } from './introVidrio'
import './intro.css'

const PARADAS_HOLO = ['#c9b8ff', '#9fd8ff', '#b8ffe4', '#ffe9b0', '#ffc2ea', '#b9a6ff']

/** Caja del logo sin las escalas de sus animaciones: está centrado en la pantalla. */
function cajaLogo(svg: SVGSVGElement) {
  const estilo = getComputedStyle(svg)
  const width = parseFloat(estilo.width)
  const height = parseFloat(estilo.height)
  return { left: (innerWidth - width) / 2, top: (innerHeight - height) / 2, width, height }
}

/** Lleva el logo de la intro a su sitio en la cabecera: primero se aleja y luego vuela hasta allí mientras se aclara el fondo. */
function volar(svg: SVGSVGElement, fondo: HTMLDivElement) {
  const caja = cajaLogo(svg)
  const marca = document.querySelector('.cabecera .marca')
  const rectMarca = marca?.getBoundingClientRect()
  const aclarar = fondo.animate([{ backgroundColor: '#000' }, { backgroundColor: 'rgb(0 0 0 / 0)' }], {
    duration: DURACION_VUELO * 600,
    delay: DURACION_VUELO * 400,
    easing: 'ease-in-out',
    fill: 'forwards',
  })
  // Sin cabecera a la vista (por ejemplo, con la página bajada) el logo solo se aleja y se desvanece.
  if (!marca || !rectMarca || rectMarca.bottom < 0 || rectMarca.width === 0) {
    return svg.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0.6)', opacity: 0 }], {
      duration: DURACION_VUELO * 1000,
      easing: 'ease-in',
      fill: 'forwards',
    }).finished.then(() => aclarar.finished)
  }
  // Se hace coincidir el texto «Prime Cut», que es lo que más se nota; el icono y PRO quedan casi encima.
  const unidad = caja.width / (ANCHO + 20)
  const nodo = marca.querySelector('.marca__texto')?.firstChild
  let destino = { x: rectMarca.left + rectMarca.width / 2, ancho: rectMarca.width, origen: (ANCHO - 6) / 2, unidades: ANCHO - 6 }
  if (nodo?.nodeType === Node.TEXT_NODE) {
    const rango = document.createRange()
    rango.setStart(nodo, 0)
    rango.setEnd(nodo, Math.min('Prime Cut'.length, nodo.textContent?.length ?? 0))
    const r = rango.getBoundingClientRect()
    if (r.width > 0) destino = { x: r.left + r.width / 2, ancho: r.width, origen: TEXTO.x + TEXTO.ancho / 2, unidades: TEXTO.ancho }
  }
  const escala = destino.ancho / (destino.unidades * unidad)
  const cx = caja.left + caja.width / 2
  const cy = caja.top + caja.height / 2
  // La transformación escala desde el centro de la caja: se corrige para que el punto elegido caiga en su destino.
  const dx = destino.x - cx - escala * (caja.left + (10 + destino.origen) * unidad - cx)
  const dy = rectMarca.top + rectMarca.height / 2 - cy - escala * (caja.top + (10 + ALTO / 2) * unidad - cy)
  const tiempo = { duration: DURACION_VUELO * 1000, fill: 'forwards' } as const
  const llegada = 'cubic-bezier(0.65, 0, 0.2, 1)'

  // El icono de la cabecera es algo más grande que en el logo de la intro: se ajusta aparte para que caiga justo encima.
  const icono = svg.querySelector('.intro__icono')
  const rectIcono = marca.querySelector('svg')?.getBoundingClientRect()
  if (icono && rectIcono && rectIcono.width > 0) {
    // Al final, un punto U del SVG (en unidades) queda en pantalla en origen + paso · U.
    const paso = escala * unidad
    const origenX = cx + escala * (caja.left + 10 * unidad - cx) + dx
    const origenY = cy + escala * (caja.top + 10 * unidad - cy) + dy
    // El trazo mide 260 de alto: en la intro se dibuja a ICONO.alto unidades y en la cabecera al alto de su caja.
    const k = rectIcono.height / 260 / ((ICONO.alto / 260) * paso)
    const tx = (rectIcono.left - origenX) / paso
    const ty = (rectIcono.top - origenY) / paso - k * ICONO.y
    icono.animate(
      [{ transform: 'none' }, { transform: 'none', offset: 0.32, easing: llegada }, { transform: `translate(${tx}px, ${ty}px) scale(${k})` }],
      tiempo,
    )
  }

  return svg
    .animate(
      [
        { transform: 'none', easing: 'cubic-bezier(0.45, 0, 0.35, 1)' },
        { transform: 'scale(0.78)', offset: 0.32, easing: llegada },
        { transform: `translate(${dx}px, ${dy}px) scale(${escala})` },
      ],
      tiempo,
    )
    .finished.then(() => aclarar.finished)
}

/**
 * Intro de la página principal: una gota de vidrio líquido crece, refracta el logo y se sale de la ventana; luego el logo
 * se aleja y vuela a su sitio en la cabecera.
 */
export function Intro() {
  const [visible, setVisible] = useState(true)
  const [saliendo, setSaliendo] = useState(false)
  const [conVidrio, setConVidrio] = useState(false)
  const [volando, setVolando] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const logo = useRef<SVGSVGElement>(null)

  useEffect(() => {
    // Llegando desde otra página de la web (o con menos animaciones) el CSS la oculta y no hace falta prepararla.
    const html = document.documentElement
    if (!visible || html.dataset.navegado || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Mientras dura la intro, el logo de la cabecera espera escondido a que llegue el de la intro.
    html.dataset.intro = 'si'
    let vigente = true
    let cuadro = 0
    let dibujar: ((t: number) => void) | null = null
    let volado = false
    // Último instante dibujado en el lienzo: siempre se llega a dibujar el final aunque el reloj salte.
    let dibujado = -1
    // Reloj de la intro: el de su animación de CSS, que arrancó con la página.
    const animacion = raiz.current?.getAnimations()[0]
    const reloj = () => {
      const t = animacion?.currentTime
      return typeof t === 'number' ? t / 1000 : 0
    }

    const animar = () => {
      if (!vigente) return
      const t = reloj()
      if (dibujar && dibujado < FIN_VIDRIO) {
        dibujado = Math.min(t, FIN_VIDRIO)
        dibujar(dibujado)
      }
      const svg = logo.current
      const fondo = raiz.current
      if (t >= VUELO && !volado && svg && fondo) {
        volado = true
        setVolando(true)
        volar(svg, fondo)
          .then(() => {
            if (!vigente) return
            // Aterriza: aparece el logo de la cabecera y se va el de la intro.
            delete html.dataset.intro
            return svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished
          })
          .then(() => {
            if (vigente) setVisible(false)
          })
          .catch((error: unknown) => console.warn('No se pudo terminar la intro', error))
        return
      }
      cuadro = requestAnimationFrame(animar)
    }
    cuadro = requestAnimationFrame(animar)

    document.fonts.ready
      .then(() => {
        const svg = logo.current
        const lona = lienzo.current
        if (!vigente || !svg || !lona) return
        try {
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          lona.width = Math.round(innerWidth * dpr)
          lona.height = Math.round(innerHeight * dpr)
          dibujar = prepararVidrio(lona, dibujarCapas(cajaLogo(svg), lona.width, lona.height, dpr), dpr)
          if (!dibujar) return
          // El lienzo toma el relevo del SVG cuando ya tiene el primer cuadro dibujado.
          dibujado = Math.min(reloj(), FIN_VIDRIO)
          dibujar(dibujado)
          setConVidrio(true)
        } catch (error) {
          // Sin WebGL se queda el revelado sencillo del SVG.
          console.warn('El vidrio de la intro usa la versión sencilla', error)
        }
      })
      .catch((error: unknown) => console.warn('No se pudo preparar la intro', error))
    const saltar = () => {
      delete html.dataset.intro
      setSaliendo(true)
    }
    window.addEventListener('keydown', saltar, { once: true })
    window.addEventListener('wheel', saltar, { once: true, passive: true })
    window.addEventListener('touchmove', saltar, { once: true, passive: true })
    return () => {
      vigente = false
      cancelAnimationFrame(cuadro)
      delete html.dataset.intro
      window.removeEventListener('keydown', saltar)
      window.removeEventListener('wheel', saltar)
      window.removeEventListener('touchmove', saltar)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      ref={raiz}
      className={['intro', conVidrio && 'intro--gl', volando && 'intro--vuelo', saliendo && 'intro--fuera'].filter(Boolean).join(' ')}
      aria-hidden="true"
      onClick={() => {
        delete document.documentElement.dataset.intro
        setSaliendo(true)
      }}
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
        <g className="intro__icono">
          <path d={TRAZO_LOGO} fill="#fff" transform={`translate(0 ${ICONO.y}) scale(${ICONO.alto / 260})`} />
        </g>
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
