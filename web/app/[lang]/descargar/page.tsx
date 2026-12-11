import type { Metadata } from 'next'
import Link from 'next/link'
import { Planes } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import { PoliticaFirma } from '@/components/PoliticaFirma'
import { contenido } from '@/lib/datos'
import { aplicacion, migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { sitio, sitioDe } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'
import { paginas } from '@/lib/textos/paginas'

export const generateStaticParams = parametrosIdioma

export async function generateMetadata({ params }: PageProps<'/[lang]/descargar'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const x = paginas[lang].descargar
  return metadatosPagina(lang, '/descargar', { title: x.metaTitulo, description: x.metaDescripcion(sitio.nombre, sitio.version) })
}

export default async function Descargar({ params }: PageProps<'/[lang]/descargar'>) {
  const lang = await idiomaDe(params)
  const c = comun[lang]
  const x = paginas[lang].descargar
  const s = sitioDe(lang)
  const { pasos } = contenido(lang)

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
          <p className="entrada">{x.entrada(s.version, s.sistemas)}</p>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label={x.instaladores}>
        <div className="envoltura">
          <Planes lang={lang} />
          <PoliticaFirma lang={lang} />
        </div>
      </section>

      <section className="seccion seccion--completa" aria-labelledby="instalar-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="instalar-titulo" className="titulo-seccion">
              {x.comoSeInstala}
            </h2>
            <p className="entrada">{x.actualizar}</p>
          </div>
          <ol className="pasos">
            {pasos.map((p) => (
              <li key={p.titulo} className="tarjeta paso">
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <JsonLd
        datos={[
          aplicacion(lang),
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/descargar') },
          ]),
        ]}
      />
    </>
  )
}
