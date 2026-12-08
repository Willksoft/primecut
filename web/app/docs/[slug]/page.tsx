import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PaginaTexto } from '@/components/PaginaTexto'
import { ayuda, ayudaPorSlug, paginaPorSlug, todasLasRutas } from '@/lib/documentacion'
import { enLinea, indice, Markdown } from '@/lib/markdown'
import { sitio } from '@/lib/sitio'

type Props = { params: Promise<{ slug: string }> }

const PADRE = { nombre: 'Documentación', ruta: '/docs' }

export function generateStaticParams() {
  return todasLasRutas().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const seccion = ayudaPorSlug(slug)
  const pagina = paginaPorSlug(slug)
  if (!seccion && !pagina) return {}
  const titulo = seccion ? `Ayuda: ${seccion.nombre}` : pagina!.titulo
  const descripcion = seccion ? `${seccion.temas.map((t) => t.title).join('. ')}.`.slice(0, 300) : pagina!.resumen
  return { title: titulo, description: descripcion, alternates: { canonical: `/docs/${slug}` } }
}

export default async function PaginaDocs({ params }: Props) {
  const { slug } = await params
  const seccion = ayudaPorSlug(slug)
  if (seccion) {
    const n = ayuda.indexOf(seccion)
    const anterior = ayuda[n - 1]
    const siguiente = ayuda[n + 1]
    return (
      <PaginaTexto
        titulo={seccion.nombre}
        miga={seccion.nombre}
        ruta={`/docs/${slug}`}
        padre={PADRE}
        entrada={<>Ayuda de {sitio.nombre}: los mismos temas que en Configuración → Ayuda, con sus pasos y trucos.</>}
        aparte={
          <ol>
            {seccion.temas.map((t) => (
              <li key={t.ancla}>
                <a href={`#${t.ancla}`}>{t.title}</a>
              </li>
            ))}
          </ol>
        }
      >
        {seccion.temas.map((t) => (
          <section key={t.ancla} aria-labelledby={t.ancla}>
            <h2 id={t.ancla}>{t.title}</h2>
            {t.about ? <p>{enLinea(t.about)}</p> : null}
            <ol>
              {t.steps.map((paso, i) => (
                <li key={i}>{enLinea(paso, `${t.ancla}-${i}`)}</li>
              ))}
            </ol>
            {t.tips?.length ? (
              <ul className="docs-trucos">
                {t.tips.map((truco, i) => (
                  <li key={i}>{enLinea(truco, `${t.ancla}-t${i}`)}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <nav className="docs-pasos" aria-label="Más ayuda">
          {anterior ? <Link href={`/docs/${anterior.slug}`}>← {anterior.nombre}</Link> : <span />}
          {siguiente ? <Link href={`/docs/${siguiente.slug}`}>{siguiente.nombre} →</Link> : <Link href="/docs">Toda la documentación</Link>}
        </nav>
      </PaginaTexto>
    )
  }

  const pagina = paginaPorSlug(slug)
  if (!pagina) notFound()
  const apartados = indice(pagina.markdown)
  return (
    <PaginaTexto
      titulo={pagina.titulo}
      miga={pagina.titulo}
      ruta={`/docs/${slug}`}
      padre={PADRE}
      entrada={pagina.resumen}
      aparte={
        apartados.length > 2 ? (
          <ol>
            {apartados.map((a) => (
              <li key={a.ancla}>
                <a href={`#${a.ancla}`}>{a.texto}</a>
              </li>
            ))}
          </ol>
        ) : undefined
      }
    >
      <Markdown texto={pagina.markdown} />
      <p className="prosa__fecha">
        Sale de <a href={`${sitio.repositorio}/blob/main/${pagina.fuente}`}>{pagina.fuente}</a> en el repositorio.
      </p>
    </PaginaTexto>
  )
}
