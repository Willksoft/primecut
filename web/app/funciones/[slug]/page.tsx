import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PantallasAgente } from '@/components/PantallasAgente'
import { Animaciones } from '@/components/Animaciones'
import { Destacados } from '@/components/Avanzado'
import { BotonDescarga } from '@/components/BotonDescarga'
import { Checks, TarjetaFuncion } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import { capturas } from '@/lib/capturas'
import { funciones, porSlug } from '@/lib/contenido'
import { migas } from '@/lib/esquemas'
import { iconoFuncion } from '@/lib/iconos'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return funciones.map((f) => ({ slug: f.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const funcion = porSlug((await params).slug)
  if (!funcion) return {}
  const ruta = `/funciones/${funcion.slug}`
  return {
    title: funcion.seoTitulo,
    description: funcion.seoDescripcion,
    keywords: funcion.claves,
    alternates: { canonical: ruta },
    openGraph: { type: 'article', url: ruta, title: funcion.seoTitulo, description: funcion.seoDescripcion },
  }
}

export default async function PaginaFuncion({ params }: Props) {
  const funcion = porSlug((await params).slug)
  if (!funcion) notFound()
  const Icono = iconoFuncion[funcion.slug]
  const otras = funciones.filter((f) => f.slug !== funcion.slug)

  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <Link href="/funciones">Funciones</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{funcion.nombre}</span>
          </nav>
          <span className="icono-caja" style={{ marginTop: 32 }} aria-hidden="true">
            <Icono className="glyph-holo" />
          </span>
          <h1 id="titulo">{funcion.seoTitulo}</h1>
          <p className="entrada">{funcion.resumen}</p>
          <div className="portada__acciones">
            <BotonDescarga />
            <Link className="boton boton--borde" href="/#demo">
              Pruébalo aquí
            </Link>
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label="Vista">
        <div className="envoltura">
          {funcion.slug === 'agentes-de-ia' ? (
            <PantallasAgente />
          ) : (
            <div
              className={[
                'medio-grande',
                funcion.oscura && 'medio-grande--oscuro',
                capturas[funcion.captura].height > capturas[funcion.captura].width && 'medio-grande--estrecha',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <Image src={capturas[funcion.captura]} alt={funcion.alt} sizes="(min-width: 1240px) 1200px, 100vw" placeholder="blur" preload />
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
              <Checks lista={funcion.puntos} blanco />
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
                Así queda
              </h2>
              <p className="entrada">La misma toma con el fondo quitado y un texto detrás, y con un rótulo que la sigue. Recorte y seguimiento hechos con Prime Cut Pro.</p>
            </div>
            <Destacados />
          </div>
        </section>
      )}

      {funcion.slug === 'motion-graphics' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="piezas">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="piezas" className="titulo-seccion">
                Algunas piezas, tal como salen
              </h2>
              <p className="entrada">Grabadas cuadro a cuadro del visor de la aplicación. Cambias textos, colores, fotos y logo.</p>
            </div>
            <Animaciones />
          </div>
        </section>
      )}

      <section className="seccion seccion--completa" aria-labelledby="otras">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="otras" className="titulo-seccion">
              También en Prime Cut Pro
            </h2>
          </div>
          <div className="rejilla-funciones">
            {otras.slice(0, 3).map((f) => (
              <TarjetaFuncion key={f.slug} funcion={f} />
            ))}
          </div>
          <div className="banda" style={{ marginTop: 56 }}>
            <div>
              <strong>Gratis para Windows 10 y 11</strong>
              <span>Sin cuenta, sin nube y con todas las funciones.</span>
            </div>
            <BotonDescarga variante="blanco" />
          </div>
        </div>
      </section>

      <JsonLd
        datos={migas([
          { nombre: 'Inicio', ruta: '/' },
          { nombre: 'Funciones', ruta: '/funciones' },
          { nombre: funcion.nombre, ruta: `/funciones/${funcion.slug}` },
        ])}
      />
    </>
  )
}
