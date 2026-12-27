'use client'

import { useEffect, useRef, useState } from 'react'
import { Logo } from './Logo'
import { EtiquetaPro } from './EtiquetaPro'
import { DURACION_VUELO, FIN_VIDRIO, RITMO, VUELO } from './introLogo'
import { dibujarCapas, prepararVidrio } from './introVidrio'
import './intro.css'

/** Brillo del logo grande de la intro; en la cabecera no lleva, así que se apaga durante el vuelo. */
const BRILLO = 'drop-shadow(0 0 2.4px rgb(190 170 255 / 0.55))'
const SIN_BRILLO = 'drop-shadow(0 0 0 rgb(190 170 255 / 0))'

/** Escala del logo grande: la marca de la cabecera agrandada hasta casi el ancho de la pantalla. */
function escalaGrande(clon: HTMLElement) {
  return Math.min(innerWidth * 0.86, 900) / clon.offsetWidth
}

/**
 * Lleva el logo de la intro a la cabecera: primero se aleja y luego vuela hasta allí mientras se aclara el fondo.
 * El logo grande es la misma marca de la cabecera agrandada, así que al llegar queda idéntico encima de ella.
 */
function volar(clon: HTMLElement, fondo: HTMLDivElement, escala: number) {
  const marca = document.querySelector('.cabecera .marca')?.getBoundingClientRect()
  const aclarar = fondo.animate([{ backgroundColor: '#000' }, { backgroundColor: 'rgb(0 0 0 / 0)' }], {
    duration: DURACION_VUELO * 700,
    easing: 'ease-in-out',
    fill: 'forwards',
  })
  const tiempo = { duration: DURACION_VUELO * 1000, fill: 'forwards' } as const
  const centrado = 'translate(-50%, -50%)'
  // Sin cabecera a la vista (por ejemplo, con la página bajada) el logo solo se aleja y se desvanece.
  if (!marca || marca.bottom < 0 || marca.width === 0) {
    return clon
      .animate(
        [
          { transform: `${centrado} scale(${escala})`, opacity: 1 },
          { transform: `${centrado} scale(${escala * 0.6})`, opacity: 0 },
        ],
        { ...tiempo, easing: 'ease-in' },
      )
      .finished.then(() => aclarar.finished)
  }
  const caja = clon.getBoundingClientRect()
  const dx = marca.left + marca.width / 2 - (caja.left + caja.width / 2)
  const dy = marca.top + marca.height / 2 - (caja.top + caja.height / 2)
  const final = marca.width / clon.offsetWidth
  return clon
    .animate(
      [
        { transform: `${centrado} scale(${escala})`, filter: BRILLO, easing: 'cubic-bezier(0.45, 0, 0.35, 1)' },
        { transform: `${centrado} scale(${escala * 0.78})`, filter: BRILLO, offset: 0.32, easing: 'cubic-bezier(0.65, 0, 0.2, 1)' },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${final})`, filter: SIN_BRILLO },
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
  const [lista, setLista] = useState(false)
  const [conVidrio, setConVidrio] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const marca = useRef<HTMLSpanElement>(null)

  // Al cargar o recargar la portada se empieza arriba, donde está la intro, y no donde se dejó la página
  // (salvo que el enlace lleve a una sección, como «/#demo»). Navegando dentro de la web ya lo hace Next.
  useEffect(() => {
    if (document.documentElement.dataset.navegado || location.hash) return
    history.scrollRestoration = 'manual'
    scrollTo(0, 0)
    return () => {
      history.scrollRestoration = 'auto'
    }
  }, [])

  useEffect(() => {
    // Llegando desde otra página de la web (o con menos animaciones) el CSS la oculta y no hace falta prepararla.
    const html = document.documentElement
    if (!visible || html.dataset.navegado || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Mientras dura la intro, el logo de la cabecera espera escondido a que llegue el de la intro.
    html.dataset.intro = 'si'
    let vigente = true
    let cuadro = 0
    let escala = 1
    let dibujar: ((t: number) => void) | null = null
    // Último instante dibujado en el lienzo: siempre se llega a dibujar el final aunque el reloj salte.
    let dibujado = -1
    let apagado = false
    let volado = false
    // Reloj de la intro: el de su animación de CSS, que arrancó con la página.
    const animacion = raiz.current?.getAnimations()[0]
    const reloj = () => {
      const t = animacion?.currentTime
      return typeof t === 'number' ? (t / 1000) * RITMO : 0
    }

    const animar = () => {
      if (!vigente) return
      const t = reloj()
      const lona = lienzo.current
      if (dibujar && dibujado < FIN_VIDRIO) {
        dibujado = Math.min(t, FIN_VIDRIO)
        dibujar(dibujado)
      }
      // Al acabar el vidrio, el lienzo se funde y deja ver la marca de verdad, que es la que vuela.
      if (t >= FIN_VIDRIO && !apagado && lona) {
        apagado = true
        lona.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' })
      }
      const clon = marca.current
      const fondo = raiz.current
      if (t >= VUELO && !volado && clon && fondo) {
        volado = true
        volar(clon, fondo, escala)
          .then(() => {
            if (!vigente) return
            // Aterriza encima de la marca de la cabecera, que aparece debajo; luego se quita la intro.
            delete html.dataset.intro
            return new Promise((listo) => setTimeout(listo, 380))
          })
          .then(() => {
            if (vigente) setVisible(false)
          })
          .catch((error: unknown) => console.warn('No se pudo terminar la intro', error))
        return
      }
      cuadro = requestAnimationFrame(animar)
    }

    document.fonts.ready
      .then(() => {
        const clon = marca.current
        const lona = lienzo.current
        if (!vigente || !clon || !lona) return
        escala = escalaGrande(clon)
        clon.style.transform = `translate(-50%, -50%) scale(${escala})`
        setLista(true)
        cuadro = requestAnimationFrame(animar)
        // En el móvil, el revelado sencillo: preparar el vidrio le cuesta demasiado.
        if (matchMedia('(max-width: 700px)').matches) return
        try {
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          lona.width = Math.round(innerWidth * dpr)
          lona.height = Math.round(innerHeight * dpr)
          dibujar = prepararVidrio(lona, dibujarCapas(clon, lona.width, lona.height, dpr), dpr)
          if (!dibujar) return
          // El lienzo se enseña cuando ya tiene el primer cuadro dibujado.
          dibujado = Math.min(reloj(), FIN_VIDRIO)
          dibujar(dibujado)
          setConVidrio(true)
        } catch (error) {
          // Sin WebGL se queda el revelado sencillo de la marca.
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
      className={['intro', lista && 'intro--lista', conVidrio && 'intro--gl', saliendo && 'intro--fuera'].filter(Boolean).join(' ')}
      aria-hidden="true"
      onClick={() => {
        delete document.documentElement.dataset.intro
        setSaliendo(true)
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      {/* Sin JavaScript no hay intro: la página se ve directamente. */}
      <noscript>
        <style>{'.intro { display: none; }'}</style>
      </noscript>
      <div className="intro__escena">
        {/* La misma marca de la cabecera, agrandada: al volar se encoge hasta quedar idéntica encima de ella. */}
        <span ref={marca} className="marca intro__marca">
          <Logo />
          <span className="marca__texto">
            PrimeCut <EtiquetaPro />
          </span>
        </span>
      </div>
      <canvas ref={lienzo} className="intro__vidrio" />
    </div>
  )
}
