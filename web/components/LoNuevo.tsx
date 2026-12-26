import Link from 'next/link'
import { ArrowRight } from '@/components/glifos'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'
import { portada } from '@/lib/textos/portada'
import './lo-nuevo.css'

/** Lo último, justo debajo de la portada. Lo que aún no se puede descargar lleva la versión en la que llega. */
export function LoNuevo({ lang }: { lang: Idioma }) {
  const x = portada[lang].loNuevo
  return (
    <section id="nuevo" className="seccion lo-nuevo" aria-labelledby="nuevo-titulo">
      <div className="envoltura">
        <div className="seccion__cabeza seccion__cabeza--fila">
          <h2 id="nuevo-titulo" className="titulo-seccion">
            {x.titulo}
          </h2>
          <Link className="fila-enlace" href={ruta(lang, '/novedades')}>
            {x.todas}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <ul className="lo-nuevo__lista">
          {x.lista.map((n) => (
            <li key={n.titulo} className="tarjeta lo-nuevo__tarjeta">
              <span className={n.tienda ? 'insignia insignia--solida' : 'insignia insignia--holo'}>{n.cuando}</span>
              <h3>{n.titulo}</h3>
              <p>{n.texto}</p>
              {n.enlace && (
                <Link className="fila-enlace" href={ruta(lang, n.enlace.a)}>
                  {n.enlace.texto}
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
              {n.tienda && (
                <a className="fila-enlace" href={sitio.tienda} target="_blank" rel="noopener">
                  {n.tienda}
                  <ArrowRight aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
