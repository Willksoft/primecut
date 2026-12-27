'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { scroll } from 'motion'
import './movimiento.css'

/** Cómo entra cada cosa. El dibujo de cada efecto está en movimiento.css. */
type Efecto = 'titulo' | 'sube' | 'carta' | 'escena' | 'fila' | 'lado' | 'gira'

/** Qué se anima en toda la web. Lo que no está aquí se queda como está. */
const REGLAS: [Efecto, string][] = [
  ['titulo', '.titulo-seccion, .caminos__cabeza h3, .agente-otros h3, .banda-final h2, .docs-grupo__cabeza h2, .version__cabeza, .tutorial__otros h2'],
  [
    'sube',
    '.seccion__cabeza .entrada, .segmentos-centro, .filtros, .demo-completa, .carrusel-acciones, .caminos__cabeza p, .caminos__nota, ' +
      '.agente-otros > div > p, .destacados__nota, .planes__nota, .banda-final p, .banda-final__acciones, .herramienta > *, ' +
      '.tutoriales__nota, .preguntas-dos__cabeza p, .docs-grupo__cabeza p, .aviso',
  ],
  ['escena', '.modulos, .editor, .ventana.pantallas__ventana, .medio-grande, .carrusel, .banda, .tutorial__video, .herramientas'],
  ['carta', '.agente-puntos > .tarjeta, .caminos__tarjeta, .planes > .plan, .apartados > .tarjeta, .pasos > .paso, .rejilla-funciones > *, .tutoriales > li, .destacado, .clip-animado'],
  ['fila', '.preguntas > details, .filas--agentes > .fila-enlace, .panel-funcion .checks li, .docs-grupo__lista > li, .version li, .pie__columnas > div, .modulos__partes li'],
  ['lado', '.uso > *, .panel-funcion > div'],
  ['gira', '.banda-final__marca'],
]

/** Lo que se anima puede ser una etiqueta o un dibujo (los iconos son SVG). */
type Pieza = HTMLElement | SVGElement

/** Tarjetas que llevan una luz bajo el ratón. */
const CON_LUZ = '.tarjeta, .destacado, .herramienta'

/** Prepara lo que aún no se ve para que entre al llegar a ello. Devuelve cómo dejarlo todo como estaba. */
function entradas(): () => void {
  const vistos = new WeakSet<Element>()
  let primera = true

  const soltar = (el: Pieza) => {
    delete el.dataset.mov
    delete el.dataset.visto
    el.style.removeProperty('--retraso')
  }

  const ojo = new IntersectionObserver(
    (cruces) => {
      const llegan = cruces
        .filter((c) => c.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      llegan.forEach((c, i) => {
        const el = c.target as Pieza
        // Los que llegan a la vez entran uno detrás de otro, sin que el último tarde.
        el.style.setProperty('--retraso', `${Math.min(i * 80, 480)}ms`)
        el.dataset.visto = ''
        ojo.unobserve(el)
      })
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.01 },
  )

  const preparar = () => {
    // Primero se mide todo y luego se marca: mezclarlo obliga al navegador a recalcular la página en cada pieza.
    const marcas: [Pieza, string][] = []
    for (const [efecto, selector] of REGLAS) {
      for (const el of document.querySelectorAll<Pieza>(selector)) {
        if (vistos.has(el)) continue
        vistos.add(el)
        const caja = el.getBoundingClientRect()
        // Al cargar, lo que ya está a la vista se queda quieto: esconderlo ahora sería un parpadeo.
        if (primera && caja.height > 0 && caja.top < innerHeight * 0.92) continue
        // Lo que va en columnas entra desde su lado; en una sola columna, desde abajo.
        const lado = caja.width > innerWidth * 0.7 ? 'carta' : caja.left + caja.width / 2 < innerWidth / 2 ? 'izquierda' : 'derecha'
        marcas.push([el, efecto === 'lado' ? lado : efecto])
      }
    }
    for (const [el, marca] of marcas) {
      el.dataset.mov = marca
      ojo.observe(el)
    }
    primera = false
  }

  // Al terminar se quita la marca: la pieza vuelve a sus estilos de siempre (y a sus efectos al pasar el ratón).
  const acabada = (e: AnimationEvent) => {
    if (e.animationName.startsWith('mov-') && (e.target instanceof HTMLElement || e.target instanceof SVGElement) && e.target.dataset.visto !== undefined) soltar(e.target)
  }

  // Lo que aparece después (otra pestaña, un filtro, una página que llega) también entra con movimiento.
  let pendiente = 0
  const cambios = new MutationObserver(() => {
    if (!pendiente)
      pendiente = requestAnimationFrame(() => {
        pendiente = 0
        preparar()
      })
  })

  preparar()
  cambios.observe(document.body, { childList: true, subtree: true })
  document.addEventListener('animationend', acabada)
  return () => {
    cancelAnimationFrame(pendiente)
    cambios.disconnect()
    ojo.disconnect()
    document.removeEventListener('animationend', acabada)
    for (const el of document.querySelectorAll<Pieza>('[data-mov]')) soltar(el)
  }
}

/** Lo que se mueve al ritmo del desplazamiento: la barra de avance, las luces, la portada, las plantillas y el pie. */
function alBajar(avance: HTMLElement): () => void {
  const parar: VoidFunction[] = [scroll((p: number) => (avance.style.transform = `scaleX(${p})`))]

  /** Llama a `pinta` con el recorrido (0 a 1) de cada elemento mientras cruza la pantalla. */
  const seguir = (selector: string, pinta: (el: HTMLElement, p: number) => void, desde: 'cruza' | 'sale' | 'llega' = 'cruza') => {
    const offset = { cruza: ['start end', 'end start'], sale: ['start start', 'end start'], llega: ['start end', 'end end'] } as const
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      parar.push(scroll((p: number) => pinta(el, p), { target: desde === 'cruza' ? (el.parentElement ?? el) : el, offset: [...offset[desde]] }))
    }
  }

  seguir('main .luz', (el, p) => (el.style.translate = `0 ${(0.5 - p) * 140}px`))
  seguir(
    '.portada__contenido',
    (el, p) => {
      el.style.translate = `0 ${p * 140}px`
      el.style.opacity = String(Math.max(0, 1 - p * 1.25))
    },
    'sale',
  )
  // Las dos filas de plantillas se separan al bajar. Solo hacia la izquierda, donde siempre queda fila.
  seguir('.carrusel__fila', (el, p) => (el.style.translate = `${-(el.classList.contains('carrusel__fila--inversa') ? 1 - p : p) * 320}px 0`))
  seguir('.uso__medio:not(.uso__medio--vertical) video', (el, p) => {
    el.style.scale = '1.12'
    el.style.translate = `0 ${(0.5 - p) * 8}%`
  })
  seguir('.banda-final__brillo', (el, p) => (el.style.scale = String(0.7 + p * 0.7)))
  seguir(
    '.pie__gigante',
    (el, p) => {
      el.style.translate = `0 ${(1 - p) * 55}%`
      el.style.opacity = String(0.1 + p * 0.45)
    },
    'llega',
  )
  return () => {
    for (const fin of parar) fin()
  }
}

/** Una luz que sigue al ratón por encima de las tarjetas. */
function luzDeRaton(): () => void {
  const mover = (e: PointerEvent) => {
    const carta = e.target instanceof Element ? e.target.closest<HTMLElement>(CON_LUZ) : null
    if (!carta) return
    const caja = carta.getBoundingClientRect()
    carta.style.setProperty('--raton-x', `${e.clientX - caja.left}px`)
    carta.style.setProperty('--raton-y', `${e.clientY - caja.top}px`)
  }
  document.addEventListener('pointermove', mover, { passive: true })
  return () => document.removeEventListener('pointermove', mover)
}

/**
 * El movimiento de toda la web, en un solo sitio. Las páginas se sirven completas y quietas: esto solo añade, así que
 * sin JavaScript o con «reducir movimiento» se lee todo igual.
 */
export function Movimiento() {
  const camino = usePathname()
  const avance = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const barra = avance.current
    if (!barra || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fines = [entradas(), luzDeRaton()]
    // Lo que va con el desplazamiento, en otro turno: así el navegador respira al abrir la página.
    const luego = setTimeout(() => fines.push(alBajar(barra)))
    return () => {
      clearTimeout(luego)
      for (const fin of fines) fin()
    }
  }, [camino])

  return <div ref={avance} className="avance" aria-hidden="true" />
}
