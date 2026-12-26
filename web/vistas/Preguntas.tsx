import type { Metadata } from 'next'
import Link from 'next/link'
import { Preguntas } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import type { Idioma } from '@/lib/i18n'
import { contenido } from '@/lib/datos'
import { faq, migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { metadatosPagina } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { paginas } from '@/lib/textos/paginas'

export function metadatos(lang: Idioma): Metadata {
  const x = paginas[lang].preguntas
  return metadatosPagina(lang, '/preguntas', { title: x.titulo, description: x.metaDescripcion })
}

export default function PaginaPreguntas({ lang }: { lang: Idioma }) {
  const c = comun[lang]
  const x = paginas[lang].preguntas

  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{x.miga}</span>
          </nav>
          <h1 id="titulo">{x.titulo}</h1>
          <p className="entrada">{x.entrada}</p>
        </div>
      </section>
      <section className="seccion seccion--completa" aria-label={x.miga}>
        <div className="envoltura">
          <Preguntas lang={lang} />
        </div>
      </section>
      <JsonLd
        datos={[
          faq(contenido(lang).preguntas),
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/preguntas') },
          ]),
        ]}
      />
    </>
  )
}
