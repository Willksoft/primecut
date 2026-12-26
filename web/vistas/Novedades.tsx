import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import type { Idioma } from '@/lib/i18n'
import { novedadesDe } from '@/lib/datos'
import { ruta } from '@/lib/rutas'
import { metadatosPagina } from '@/lib/servidor'
import { sitio } from '@/lib/sitio'
import { paginas } from '@/lib/textos/paginas'

export function metadatos(lang: Idioma): Metadata {
  const x = paginas[lang].novedades
  return metadatosPagina(lang, '/novedades', { title: x.titulo, description: x.metaDescripcion(sitio.nombre) })
}

export default function Novedades({ lang }: { lang: Idioma }) {
  const x = paginas[lang].novedades
  const { versiones, fechaLegible } = novedadesDe(lang)

  return (
    <PaginaTexto
      lang={lang}
      titulo={x.titulo}
      miga={x.titulo}
      ruta="/novedades"
      entrada={
        <>
          {x.entradaAntes(sitio.nombre)} <Link href={ruta(lang, '/descargar')}>{x.enlace}</Link>
        </>
      }
    >
      {versiones.map((v) => (
        <section key={v.numero} className="version" aria-labelledby={`v${v.numero}`}>
          <div className="version__cabeza">
            <h2 id={`v${v.numero}`}>
              {x.version} {v.numero}
            </h2>
            {v.fecha ? <time dateTime={v.fecha}>{fechaLegible(v.fecha)}</time> : <span className="insignia insignia--holo">{x.enPreparacion}</span>}
          </div>
          <ul>
            {v.cambios.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      ))}
    </PaginaTexto>
  )
}
