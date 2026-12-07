/**
 * La intro de la web (web/components/Intro.tsx), tal cual, al abrir la aplicación: una gota de vidrio líquido crece,
 * refracta el logo y se sale de la ventana; luego el logo se aleja y vuela a su sitio en la portada. Un clic, una tecla
 * o la rueda la saltan. No sale en las ventanas que trabajan solas (pruebas, cuadros, tareas de un agente) ni con
 * menos movimiento. Estilos en styles/32-intro.css.
 */
import { useEffect, useRef, useState } from 'react'
import { EtiquetaPro, Logo } from './Logo'
import { DURACION_VUELO, FIN_VIDRIO, VUELO } from './introLogo'
import { dibujarCapas, prepararVidrio } from './introVidrio'

/** Brillo del logo grande de la intro; en la portada no lleva, así que se apaga durante el vuelo. */
const BRILLO = 'drop-shadow(0 0 2.4px rgb(190 170 255 / 0.55))'
const SIN_BRILLO = 'drop-shadow(0 0 0 rgb(190 170 255 / 0))'

/** Las ventanas de pruebas, cuadros y tareas (main.tsx) no enseñan nada a nadie; quien pide menos movimiento tampoco la ve. */
function conIntro() {
  if (typeof matchMedia !== 'function' || typeof document.fonts === 'undefined') return false
  return !/selftest|cuadros|tarea/.test(location.search) && !matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Escala del logo grande: la marca de la portada agrandada hasta casi el ancho de la ventana. */
function escalaGrande(clon: HTMLElement) {
  return Math.min(innerWidth * 0.86, 900) / clon.offsetWidth
}

/**
 * Lleva el logo de la intro a la portada: primero se aleja y luego vuela hasta allí mientras se aclara el fondo. El logo
 * grande es la misma marca de la portada agrandada, así que al llegar queda idéntico encima de ella; en el tema claro
 * va tomando por el camino el color de la portada.
 */
function volar(clon: HTMLElement, fondo: HTMLDivElement, escala: number) {
  const destino = document.querySelector('.home-bar .marca')
  const marca = destino?.getBoundingClientRect()
  const aclarar = fondo.animate([{ backgroundColor: '#000' }, { backgroundColor: 'rgb(0 0 0 / 0)' }], {
    duration: DURACION_VUELO * 600,
    delay: DURACION_VUELO * 400,
    easing: 'ease-in-out',
    fill: 'forwards',
  })
  const tiempo = { duration: DURACION_VUELO * 1000, fill: 'forwards' } as const
  const centrado = 'translate(-50%, -50%)'
  // Sin portada a la vista (se abrió un proyecto al arrancar) el logo solo se aleja y se desvanece.
  if (!destino || !marca || marca.bottom < 0 || marca.width === 0) {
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
  const color = getComputedStyle(destino).color
  const caja = clon.getBoundingClientRect()
  const dx = marca.left + marca.width / 2 - (caja.left + caja.width / 2)
  const dy = marca.top + marca.height / 2 - (caja.top + caja.height / 2)
  const final = marca.width / clon.offsetWidth
  return clon
    .animate(
      [
        { transform: `${centrado} scale(${escala})`, filter: BRILLO, color: '#fff', easing: 'cubic-bezier(0.45, 0, 0.35, 1)' },
        { transform: `${centrado} scale(${escala * 0.78})`, filter: BRILLO, color: '#fff', offset: 0.32, easing: 'cubic-bezier(0.65, 0, 0.2, 1)' },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${final})`, filter: SIN_BRILLO, color },
      ],
      tiempo,
    )
    .finished.then(() => aclarar.finished)
}

export function Intro() {
  const [visible, setVisible] = useState(conIntro)
  const [saliendo, setSaliendo] = useState(false)
  const [lista, setLista] = useState(false)
  const [conVidrio, setConVidrio] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const marca = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!visible) return
    // Mientras dura la intro, el logo de la portada espera escondido a que llegue el de la intro.
    const html = document.documentElement
    html.dataset.intro = 'si'
    let vigente = true
    let cuadro = 0
    let escala = 1
    let dibujar: ((t: number) => void) | null = null
    // Último instante dibujado en el lienzo: siempre se llega a dibujar el final aunque el reloj salte.
    let dibujado = -1
    let apagado = false
    let volado = false
    // Reloj de la intro: el de su animación de CSS, que arrancó al montarse.
    const animacion = raiz.current?.getAnimations()[0]
    const reloj = () => {
      const t = animacion?.currentTime
      return typeof t === 'number' ? t / 1000 : 0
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
        lona.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' })
      }
      const clon = marca.current
      const fondo = raiz.current
      if (t >= VUELO && !volado && clon && fondo) {
        volado = true
        volar(clon, fondo, escala)
          .then(() => {
            if (!vigente) return
            // Aterriza encima de la marca de la portada, que aparece debajo; luego se quita la intro.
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
      className={['intro', lista && 'intro-lista', conVidrio && 'intro-gl', saliendo && 'intro-fuera'].filter(Boolean).join(' ')}
      aria-hidden="true"
      onClick={() => {
        delete document.documentElement.dataset.intro
        setSaliendo(true)
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      <div className="intro-escena">
        {/* La misma marca de la portada (Home.tsx), agrandada: al volar se encoge hasta quedar idéntica encima de ella. */}
        <span ref={marca} className="marca intro-marca">
          <Logo size={22} />
          <span className="marca-texto">
            PrimeCut <EtiquetaPro />
          </span>
        </span>
      </div>
      <canvas ref={lienzo} className="intro-vidrio" />
    </div>
  )
}
