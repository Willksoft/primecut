import type { Metadata } from 'next'
import Link from 'next/link'
import { JsonLd } from '@/components/JsonLd'
import { TarjetasTutoriales } from '@/components/tutoriales/Tarjetas'
import { migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { textosTutoriales } from '@/lib/textos/tutoriales'
import { tutoriales } from '@/lib/tutoriales'

export const generateStaticParams = parametrosIdioma

export async function generateMetadata({ params }: PageProps<'/[lang]/tutoriales'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const x = textosTutoriales[lang]
  return metadatosPagina(lang, '/tutoriales', { title: x.titulo, description: x.metaDescripcion })
}

export default async function Tutoriales({ params }: PageProps<'/[lang]/tutoriales'>) {
  const lang = await idiomaDe(params)
  const c = comun[lang]
  const x = textosTutoriales[lang]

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
      <section className="seccion seccion--completa" aria-label={x.titulo}>
        <div className="envoltura">
          <TarjetasTutoriales lang={lang} lista={tutoriales} />
          <p className="tutoriales__nota">
            {x.tambienDocs} <Link href={ruta(lang, '/documentacion')}>{x.documentacion}</Link>.
          </p>
        </div>
      </section>
      <JsonLd
        datos={[
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/tutoriales') },
          ]),
        ]}
      />
    </>
  )
}
