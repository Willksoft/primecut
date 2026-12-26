'use client'

import { useEffect, useRef, useState } from 'react'
import type { Idioma } from '@/lib/i18n'
import { mascotasWeb } from '@/lib/textos/mascotas'
import { ponerMascota, useMascota } from './personaje/mascota'
import { iguales, MASCOTAS, type Gesto, type Mascota } from './personaje/mascotas'
import { Personaje } from './personaje/Personaje'
import './mascotas-web.css'

function Una({ mascota, nombre, puesta }: { mascota: Mascota; nombre: string; puesta: boolean }) {
  const [orden, setOrden] = useState<{ gesto: Gesto; n: number }>()
  const hacer = (gesto: Gesto) => setOrden((o) => ({ gesto, n: (o?.n ?? 0) + 1 }))
  return (
    <button
      type="button"
      className="mascota-web"
      aria-pressed={puesta}
      onPointerEnter={() => hacer('contento')}
      onClick={() => {
        ponerMascota(mascota)
        hacer('celebra')
      }}
    >
      <Personaje lado={60} mascota={mascota} orden={orden} />
      <span>{nombre}</span>
    </button>
  )
}

/** Unas cuantas mascotas del agente. La que se pulsa es la que acompaña por la página (Guia.tsx) y en la demo. */
export function Mascotas({ lang }: { lang: Idioma }) {
  const x = mascotasWeb[lang]
  const puesta = useMascota()
  const fila = useRef<HTMLDivElement>(null)
  // Mientras se eligen, la que acompaña por la página se aparta: si no, saldría dos veces.
  useEffect(() => {
    const el = fila.current
    if (!el) return
    const html = document.documentElement
    const mirar = new IntersectionObserver(([e]) => html.toggleAttribute('data-eligiendo', e.isIntersecting), { rootMargin: '-10% 0px' })
    mirar.observe(el)
    return () => {
      mirar.disconnect()
      html.removeAttribute('data-eligiendo')
    }
  }, [])
  return (
    <div className="mascotas-web">
      <h3>{x.titulo}</h3>
      <p>{x.texto}</p>
      <div ref={fila} className="mascotas-web__fila" role="group" aria-label={x.grupo}>
        {x.lista.map(([id, nombre]) => (
          <Una key={id} mascota={MASCOTAS[id]} nombre={nombre} puesta={iguales(MASCOTAS[id], puesta)} />
        ))}
      </div>
    </div>
  )
}
