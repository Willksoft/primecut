import type { Metadata } from 'next'
import Link from 'next/link'
import { BuscadorDocs } from '@/components/docs/BuscadorDocs'
import { JsonLd } from '@/components/JsonLd'
import { buscables, grupos, paginas } from '@/lib/documentacion'
import { migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { textosDocs } from '@/lib/textos/docs'
import { textosTutoriales } from '@/lib/textos/tutoriales'

export const generateStaticParams = parametrosIdioma

export async function generateMetadata({ params }: PageProps<'/[lang]/documentacion'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const x = textosDocs[lang]
  return metadatosPagina(lang, '/documentacion', { title: x.titulo, description: x.metaDescripcion })
}

export default async function Documentacion({ params }: PageProps<'/[lang]/documentacion'>) {
  const lang = await idiomaDe(params)
  const c = comun[lang]
  const x = textosDocs[lang]
  const xt = textosTutoriales[lang]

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
          <BuscadorDocs lang={lang} entradas={buscables(lang)} />
          <p className="docs-tutoriales">
            {xt.portadaTexto} <Link href={ruta(lang, '/tutoriales')}>{xt.verTodos}</Link>
          </p>
        </div>
      </section>

      <section className="seccion seccion--completa" aria-label={x.titulo}>
        <div className="envoltura docs-indice">
          {grupos.map((g) => (
            <section key={g.id} className={`docs-grupo docs-grupo--${g.id}`} aria-labelledby={`grupo-${g.id}`}>
              <div className="docs-grupo__cabeza">
                <h2 id={`grupo-${g.id}`}>{x.grupos[g.id]}</h2>
                <p>{x.gruposTexto[g.id]}</p>
              </div>
              <ul className="docs-grupo__lista">
                {g.paginas.map((slug) => {
                  const p = paginas[slug][lang]
                  return (
                    <li key={slug}>
                      <Link href={ruta(lang, `/documentacion/${slug}`)}>
                        <span className="docs-grupo__titulo">{p.titulo}</span>
                        {g.id !== 'referencia' && <span className="docs-grupo__texto">{p.temas ? x.temas(p.temas.length) : p.descripcion}</span>}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <JsonLd
        datos={[
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/documentacion') },
          ]),
        ]}
      />
    </>
  )
}
