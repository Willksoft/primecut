'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { guia, paradas } from '@/lib/textos/guia'
import { X } from './glifos'
import { Personaje, type Animo } from './personaje/Personaje'
import type { Gesto } from './personaje/mascotas'
import './guia.css'

/** Lo que se queda una sugerencia a la vista. */
const LEER = 6500
const CALLADO = 'primecut-guia-callada'

/** Dónde se posa en cada parada: con sitio a los lados, a la altura de la parada; sin él, abajo en su esquina. */
function sitio(i: number, lado: number): { x: number; y: number } {
  const ancho = document.documentElement.clientWidth
  const parada = paradas[i]
  const hueco = (ancho - 1200) / 2
  const cabe = hueco > lado + 12
  const margen = cabe ? Math.max(16, (hueco - lado) / 2) : ancho < 700 ? 14 : 24
  return {
    x: parada.lado === 'izquierda' ? margen : ancho - lado - margen,
    y: cabe ? innerHeight * parada.alto : innerHeight - lado - (ancho < 700 ? 22 : 34),
  }
}

/** El vuelo de un sitio a otro: una curva que sube por el medio, inclinado hacia donde va y estirado cuando corre. */
function curva(de: { x: number; y: number }, a: { x: number; y: number }): Keyframe[] {
  const largo = Math.hypot(a.x - de.x, a.y - de.y)
  const medio = { x: (de.x + a.x) / 2, y: Math.max(70, Math.min(de.y, a.y) - Math.min(190, largo * 0.24)) }
  const pasos = 24
  return Array.from({ length: pasos + 1 }, (_, n) => {
    const p = n / pasos
    // Arranca y frena suave.
    const t = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2
    const x = (1 - t) ** 2 * de.x + 2 * (1 - t) * t * medio.x + t * t * a.x
    const y = (1 - t) ** 2 * de.y + 2 * (1 - t) * t * medio.y + t * t * a.y
    const prisa = Math.sin(Math.PI * p) * Math.min(1, largo / 500)
    return { transform: `translate(${x}px, ${y}px) rotate(${Math.sign(a.x - de.x) * prisa * 16}deg) scale(${1 + prisa * 0.12}, ${1 - prisa * 0.1})` }
  })
}

/**
 * El agente, de guía por la portada: vuela de un lado a otro según se baja, mira el ratón, reacciona a lo que se toca y
 * hace una sugerencia corta en cada parada. Con un toque la repite; con la equis se calla. Con «reducir movimiento»
 * cambia de sitio sin volar.
 */
export function Guia({ lang }: { lang: Idioma }) {
  const x = guia[lang]
  const caja = useRef<HTMLDivElement>(null)
  const ahi = useRef<{ x: number; y: number } | null>(null)
  const dichas = useRef(new Set<number>())
  const [lista, setLista] = useState(false)
  const [parada, setParada] = useState(0)
  const [habla, setHabla] = useState(false)
  const [encima, setEncima] = useState(false)
  const [orden, setOrden] = useState<{ gesto: Gesto; n: number }>()
  const callado = useRef(false)

  const hacer = useCallback((gesto: Gesto) => setOrden((o) => ({ gesto, n: (o?.n ?? 0) + 1 })), [])

  // Sale cuando ha acabado la intro de la portada.
  useEffect(() => {
    callado.current = sessionStorage.getItem(CALLADO) !== null
    const reloj = setInterval(() => {
      if (document.documentElement.dataset.intro) return
      clearInterval(reloj)
      setLista(true)
    }, 400)
    return () => clearInterval(reloj)
  }, [])

  // En qué parte de la página se está: cambia cuando la siguiente llega a media pantalla y se queda ahí un momento.
  useEffect(() => {
    if (!lista) return
    let espera = 0
    const mirar = () => {
      clearTimeout(espera)
      espera = window.setTimeout(() => {
        let cual = 0
        paradas.forEach(({ donde }, i) => {
          const el = document.querySelector(donde)
          if (el && el.getBoundingClientRect().top < innerHeight * 0.55) cual = i
        })
        setParada(cual)
      }, 140)
    }
    mirar()
    addEventListener('scroll', mirar, { passive: true })
    return () => {
      clearTimeout(espera)
      removeEventListener('scroll', mirar)
    }
  }, [lista])

  // Vuela hasta su sitio y, al posarse, hace su gesto y lo dice (una vez en cada parada).
  useEffect(() => {
    const el = caja.current
    if (!lista || !el) return
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const lado = el.offsetWidth
    const fin = sitio(parada, lado)
    // Si iba de camino a otra parada, sale desde donde está.
    const caminando = el.getAnimations().length > 0 ? new DOMMatrix(getComputedStyle(el).transform) : null
    const de = caminando ? { x: caminando.e, y: caminando.f } : (ahi.current ?? { x: fin.x, y: innerHeight + lado })
    for (const a of el.getAnimations()) a.cancel()
    ahi.current = fin
    el.style.transform = `translate(${fin.x}px, ${fin.y}px)`
    const largo = Math.hypot(fin.x - de.x, fin.y - de.y)
    let sigue = true
    let luego = 0
    const posado = () => {
      if (!sigue) return
      hacer(paradas[parada].gesto)
      if (callado.current || dichas.current.has(parada)) return
      dichas.current.add(parada)
      luego = window.setTimeout(() => setHabla(true), 280)
    }
    const inicio = window.setTimeout(() => {
      setHabla(false)
      if (quieto || largo < 4) posado()
    }, 0)
    if (!quieto && largo >= 4) {
      const vuelo = el.animate(curva(de, fin), { duration: Math.min(1500, 700 + largo * 0.7) })
      // Si se cancela es que ya va hacia otra parada, y esa se encarga.
      vuelo.finished.then(posado, () => {})
    }
    return () => {
      sigue = false
      clearTimeout(inicio)
      clearTimeout(luego)
    }
  }, [lista, parada, hacer])

  // Al cambiar el tamaño de la ventana, a su sitio.
  useEffect(() => {
    if (!lista) return
    const colocar = () => {
      const el = caja.current
      if (!el) return
      const fin = sitio(parada, el.offsetWidth)
      ahi.current = fin
      el.style.transform = `translate(${fin.x}px, ${fin.y}px)`
    }
    addEventListener('resize', colocar)
    return () => removeEventListener('resize', colocar)
  }, [lista, parada])

  // La sugerencia se va sola, salvo que se tenga el ratón o el foco encima.
  useEffect(() => {
    if (!habla || encima) return
    const reloj = setTimeout(() => setHabla(false), LEER)
    return () => clearTimeout(reloj)
  }, [habla, encima])

  // Se alegra al acercarse a una descarga y lo celebra si se pulsa.
  useEffect(() => {
    if (!lista) return
    const esDescarga = (e: Event) => (e.target instanceof Element ? e.target.closest('a[download], .boton--holo') : null)
    let ultima: Element | null = null
    const sobre = (e: PointerEvent) => {
      const boton = esDescarga(e)
      if (boton && boton !== ultima) hacer('contento')
      ultima = boton
    }
    const pulsa = (e: MouseEvent) => {
      if (esDescarga(e)) hacer('celebra')
    }
    document.addEventListener('pointerover', sobre, { passive: true })
    document.addEventListener('click', pulsa)
    return () => {
      document.removeEventListener('pointerover', sobre)
      document.removeEventListener('click', pulsa)
    }
  }, [lista, hacer])

  if (!lista) return null
  const { lado, animo } = paradas[parada]
  const { texto, enlace } = x.frases[parada]
  const callar = () => {
    callado.current = true
    sessionStorage.setItem(CALLADO, '1')
    setHabla(false)
    hacer('guina')
  }
  return (
    <div
      ref={caja}
      className="guia"
      data-lado={lado}
      onPointerEnter={() => setEncima(true)}
      onPointerLeave={() => setEncima(false)}
      onFocus={() => setEncima(true)}
      onBlur={() => setEncima(false)}
    >
      <button className="guia__cara" onClick={() => setHabla(true)} aria-label={x.boton} aria-expanded={habla}>
        <Personaje lado={50} juega animo={(animo ?? 'quieto') satisfies Animo} orden={orden} />
      </button>
      <div className="guia__globo" data-habla={habla || undefined} inert={!habla}>
        <p>{texto}</p>
        {enlace &&
          (enlace.a.startsWith('/') && enlace.a !== '/demo' ? (
            <Link href={ruta(lang, enlace.a)}>{enlace.texto}</Link>
          ) : (
            <a href={enlace.a}>{enlace.texto}</a>
          ))}
        <button className="guia__callar" onClick={callar} aria-label={x.callar} title={x.callar}>
          <X aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
