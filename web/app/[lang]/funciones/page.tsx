import type { Metadata } from 'next'
import Link from 'next/link'
import { PanelFuncion } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import { TodasLasFunciones } from '@/components/TodasLasFunciones'
import { contenido } from '@/lib/datos'
import { migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { paginas } from '@/lib/textos/paginas'

export const generateStaticParams = parametrosIdioma

export async function generateMetadata({ params }: PageProps<'/[lang]/funciones'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const x = paginas[lang].funciones
  return metadatosPagina(lang, '/funciones', { title: x.metaTitulo, description: x.metaDescripcion })
}

export default async function Funciones({ params }: PageProps<'/[lang]/funciones'>) {
  const lang = await idiomaDe(params)
  const c = comun[lang]
  const x = paginas[lang].funciones
  const { funciones } = contenido(lang)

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
      {funciones.map((f, i) => (
        <section key={f.slug} className="seccion seccion--sin-abajo" aria-label={f.nombre}>
          <div className="envoltura">
            <PanelFuncion lang={lang} funcion={f} titulo="h2" invertido={i % 2 === 1} />
          </div>
        </section>
      ))}
      <section id="todas" className="seccion" aria-labelledby="todas-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="todas-titulo" className="titulo-seccion">
              {x.todas}
            </h2>
            <p className="entrada">{x.todasTexto}</p>
          </div>
          <TodasLasFunciones lang={lang} />
        </div>
      </section>
      <JsonLd
        datos={migas([
          { nombre: c.inicio, ruta: ruta(lang, '/') },
          { nombre: x.miga, ruta: ruta(lang, '/funciones') },
        ])}
      />
    </>
  )
}
