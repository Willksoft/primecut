'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import type { Tutorial } from '@/lib/tutoriales'
import { vistaDe } from '@/lib/vista'
import { secciones } from '@/lib/textos/secciones'
import { ArrowRight } from './glifos'
import { ClipVisible } from './ClipVisible'
import './secciones.css'

type Paso = { titulo: string; tutorial: Tutorial }

/**
 * «Así se hace un video»: a la izquierda los pasos, uno debajo de otro; a la derecha, fijo mientras se baja, el
 * tutorial del paso que está a media pantalla. En pantallas estrechas cada paso lleva su portada debajo.
 */
export function Recorrido({ lang, pasos }: { lang: Idioma; pasos: Paso[] }) {
  const x = secciones[lang].recorrido
  const [activo, setActivo] = useState(0)
  const bloques = useRef<(HTMLLIElement | null)[]>([])

  useEffect(() => {
    // El paso que cruza la franja del medio de la pantalla es el que se ve a la derecha.
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue
          const i = bloques.current.indexOf(e.target as HTMLLIElement)
          if (i >= 0) setActivo(i)
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    for (const b of bloques.current) if (b) observador.observe(b)
    return () => observador.disconnect()
  }, [])

  const t = pasos[activo].tutorial
  // Los tutoriales empiezan con el editor vacío: el clip arranca en el segundo paso, donde ya hay algo que ver.
  const desde = t.pasos[1]?.t ?? 0

  return (
    <div className="recorrido">
      <ol className="recorrido__pasos">
        {pasos.map((p, i) => (
          <li
            key={p.tutorial.slug}
            ref={(el) => {
              bloques.current[i] = el
            }}
            className="recorrido__paso"
            data-activo={i === activo || undefined}
          >
            <div className="recorrido__contenido">
              <span className="recorrido__numero" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{p.titulo}</h3>
              <p>{p.tutorial.descripcion[lang]}</p>
              <Link className="recorrido__enlace" href={ruta(lang, `/tutoriales/${p.tutorial.slug}`)}>
                {x.verTutorial} <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <Link className="recorrido__miniatura" href={ruta(lang, `/tutoriales/${p.tutorial.slug}`)} tabIndex={-1} aria-hidden="true">
              <ClipVisible src={vistaDe(p.tutorial.video)} poster={p.tutorial.portada} alt="" className="recorrido__clip" />
            </Link>
          </li>
        ))}
      </ol>

      <div className="recorrido__escena">
        <div className="recorrido__marco">
          <ClipVisible key={t.slug} src={`${t.video}#t=${desde}`} poster={t.portada} alt={x.video(t.titulo[lang])} />
        </div>
      </div>
    </div>
  )
}
