import Link from 'next/link'
import { ArrowRight } from '@/components/glifos'
import { destacados, herramientas } from '@/lib/avanzado'
import { ClipVisible } from './ClipVisible'
import './avanzado.css'

/** Los dos destacados, en video. Se usa en la portada y en la página de «Quitar fondo». */
export function Destacados() {
  return (
    <div className="destacados">
      {destacados.map((d) => (
        <article key={d.id} className="destacado">
          <div className="destacado__video">
            <ClipVisible src={d.video} poster={d.poster} alt={d.alt} />
          </div>
          <div className="destacado__texto">
            <h3>{d.titulo}</h3>
            <p>{d.texto}</p>
          </div>
        </article>
      ))}
    </div>
  )
}

/** Lo avanzado de la portada: quitar fondo y seguimiento en video, y el resto en una rejilla. */
export function Avanzado() {
  return (
    <>
      <Destacados />
      <p className="destacados__nota">
        Recorte y seguimiento hechos con Prime Cut Pro sobre la misma toma.{' '}
        <Link href="/funciones/quitar-fondo">
          Cómo funciona quitar el fondo <ArrowRight aria-hidden="true" />
        </Link>
      </p>
      <ul className="herramientas">
        {herramientas.map(({ titulo, texto, Icono }) => (
          <li key={titulo} className="herramienta">
            <Icono className="glyph-holo" aria-hidden="true" />
            <h3>{titulo}</h3>
            <p>{texto}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
