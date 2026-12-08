import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { secciones } from '@/lib/textos/secciones'
import { ClipVisible } from './ClipVisible'
import { ArrowRight } from './glifos'
import './secciones.css'

/** «Para lo que hagas»: una fila por uso, con el clip y el texto alternando de lado. */
export function Usos({ lang }: { lang: Idioma }) {
  const x = secciones[lang].usos
  return (
    <div className="usos">
      {x.filas.map((f) => (
        <article key={f.id} className="uso">
          <div className={f.vertical ? 'uso__medio uso__medio--vertical' : 'uso__medio'}>
            <ClipVisible src={f.video} poster={f.portada} alt={f.titulo} />
          </div>
          <div className="uso__texto">
            <h3>{f.titulo}</h3>
            <p>{f.texto}</p>
            <Link className="boton boton--borde boton--chico" href={ruta(lang, f.enlace)}>
              {f.boton} <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  )
}
