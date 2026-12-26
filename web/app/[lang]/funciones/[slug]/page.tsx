import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { preload } from 'react-dom'
import { PantallasAgente } from '@/components/PantallasAgente'
import { Animaciones } from '@/components/Animaciones'
import { Destacados } from '@/components/Avanzado'
import { EnAccion } from '@/components/EnAccion'
import { BotonDescarga } from '@/components/BotonDescarga'
import { Checks, TarjetaFuncion } from '@/components/Bloques'
import { CarruselPlantillas } from '@/components/CarruselPlantillas'
import { JsonLd } from '@/components/JsonLd'
import { MedioFuncion } from '@/components/MedioFuncion'
import { medioDe } from '@/lib/medios'
import { contenido } from '@/lib/datos'
import { migas } from '@/lib/esquemas'
import { iconoFuncion } from '@/lib/iconos'
import { publicada } from '@/lib/novedades'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { secciones } from '@/lib/textos/secciones'
import { conectar } from '@/lib/textos/conectar'
import { paginas } from '@/lib/textos/paginas'

/** Los clips grabados de la aplicación que enseña cada función. */
const EN_ACCION: Record<string, string[]> = {
  'tapar-y-seguir': ['tapar-zona', 'superficie', 'limpiar-video', 'video-360'],
  'editar-por-el-texto': ['tomas', 'cortar-texto'],
  'clips-cortos': ['clips-cortos', 'al-ritmo'],
  'editor-de-video': ['camara-lenta', 'lineas-de-tiempo', 'prerenderizar', 'balance', 'sonido-51', 'distribuciones'],
  'motion-graphics': ['modelo-3d', 'marioneta', 'particulas'],
  'color-y-efectos': ['medidores', 'contorno', 'limpiar-video'],
}
/** Estas abren con su propio clip y los de la lista van más abajo. */
const medioPrimero = new Set(['editor-de-video', 'motion-graphics', 'color-y-efectos'])

type Props = PageProps<'/[lang]/funciones/[slug]'>

/** El slug de la ruta es siempre el español (el proxy traduce el inglés): una página por idioma y función. */
export function generateStaticParams() {
  return parametrosIdioma().flatMap(({ lang }) => contenido(lang).funciones.map((f) => ({ lang, slug: f.slug })))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const funcion = contenido(lang).porSlug((await params).slug)
  if (!funcion) return {}
  return metadatosPagina(lang, `/funciones/${funcion.slug}`, {
    title: funcion.seoTitulo,
    description: funcion.seoDescripcion,
    keywords: funcion.claves,
    openGraph: { type: 'article', title: funcion.seoTitulo, description: funcion.seoDescripcion },
  }, { imagenPropia: true })
}

export default async function PaginaFuncion({ params }: Props) {
  const lang = await idiomaDe(params)
  const { funciones, porSlug } = contenido(lang)
  const funcion = porSlug((await params).slug)
  if (!funcion) notFound()
  // La portada del clip es lo primero que se pinta: se pide con prioridad.
  preload(medioDe(funcion.slug).poster, { as: 'image', fetchPriority: 'high' })
  const c = comun[lang]
  const x = paginas[lang].funcion
  const miga = paginas[lang].funciones.miga
  const Icono = iconoFuncion[funcion.slug]
  const otras = funciones.filter((f) => f.slug !== funcion.slug)

  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <Link href={ruta(lang, '/funciones')}>{miga}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{funcion.nombre}</span>
          </nav>
          <span className="icono-caja" style={{ marginTop: 32 }} aria-hidden="true">
            <Icono className="glyph-holo" />
          </span>
          <h1 id="titulo">{funcion.seoTitulo}</h1>
          <p className="entrada">{funcion.resumen}</p>
          <div className="portada__acciones">
            <BotonDescarga lang={lang} />
            {funcion.slug === 'agentes-de-ia' ? (
              <Link className="boton boton--borde" href={ruta(lang, '/conectar')}>
                {conectar[lang].enlace}
              </Link>
            ) : (
              <a className="boton boton--borde" href="/demo">
                {x.pruebalo}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label={x.vista}>
        <div className="envoltura">
          {funcion.slug === 'agentes-de-ia' ? (
            <PantallasAgente lang={lang} />
          ) : EN_ACCION[funcion.slug] && !medioPrimero.has(funcion.slug) ? (
            <EnAccion lang={lang} publicada={publicada()} ids={EN_ACCION[funcion.slug]} />
          ) : (
            <div className={funcion.oscura ? 'medio-grande medio-grande--oscuro' : 'medio-grande'}>
              <MedioFuncion medio={medioDe(funcion.slug)} alt={funcion.alt} />
            </div>
          )}
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="detalles">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="detalles" className="titulo-seccion">
              {funcion.titulo}
            </h2>
            <div style={{ marginTop: 24 }}>
              <Checks lang={lang} lista={funcion.puntos} blanco />
            </div>
          </div>
          <div className="apartados">
            {funcion.apartados.map((a) => (
              <article key={a.titulo} className="tarjeta">
                <h3>{a.titulo}</h3>
                <p>{a.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {funcion.slug === 'quitar-fondo' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="en-video">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="en-video" className="titulo-seccion">
                {x.asiQueda}
              </h2>
              <p className="entrada">{x.asiQuedaTexto}</p>
            </div>
            <Destacados lang={lang} />
          </div>
        </section>
      )}

      {EN_ACCION[funcion.slug] && medioPrimero.has(funcion.slug) && (
        <section className="seccion seccion--sin-abajo" aria-label={x.asiQueda}>
          <div className="envoltura">
            <EnAccion lang={lang} publicada={publicada()} ids={EN_ACCION[funcion.slug]} />
          </div>
        </section>
      )}

      {funcion.slug === 'plantillas' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="clips-plantillas">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="clips-plantillas" className="titulo-seccion">
                {secciones[lang].plantillas.titulo}
              </h2>
              <p className="entrada">{secciones[lang].plantillas.texto}</p>
            </div>
          </div>
          <CarruselPlantillas lang={lang} />
        </section>
      )}

      {funcion.slug === 'motion-graphics' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="piezas">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="piezas" className="titulo-seccion">
                {x.piezas}
              </h2>
              <p className="entrada">{x.piezasTexto}</p>
            </div>
            <Animaciones lang={lang} />
          </div>
        </section>
      )}

      <section className="seccion seccion--completa" aria-labelledby="otras">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="otras" className="titulo-seccion">
              {x.tambien}
            </h2>
          </div>
          <div className="rejilla-funciones">
            {otras.slice(0, 3).map((f) => (
              <TarjetaFuncion key={f.slug} lang={lang} funcion={f} />
            ))}
          </div>
          <div className="banda" style={{ marginTop: 56 }}>
            <div>
              <strong>{x.bandaTitulo}</strong>
              <span>{x.bandaTexto}</span>
            </div>
            <BotonDescarga lang={lang} variante="blanco" />
          </div>
        </div>
      </section>

      <JsonLd
        datos={migas([
          { nombre: c.inicio, ruta: ruta(lang, '/') },
          { nombre: miga, ruta: ruta(lang, '/funciones') },
          { nombre: funcion.nombre, ruta: ruta(lang, `/funciones/${funcion.slug}`) },
        ])}
      />
    </>
  )
}
