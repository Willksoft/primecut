import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { Reproductor } from '@/components/tutoriales/Reproductor'
import { TarjetasTutoriales } from '@/components/tutoriales/Tarjetas'
import { rutaDeTema } from '@/lib/documentacion'
import { migas, videoTutorial } from '@/lib/esquemas'
import { idiomas } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { textosTutoriales } from '@/lib/textos/tutoriales'
import { iso, tutorial, tutoriales } from '@/lib/tutoriales'

/** El slug es siempre el español (el proxy traduce el inglés): una página por idioma y tutorial. */
export function generateStaticParams() {
  return idiomas.flatMap((lang) => tutoriales.map((t) => ({ lang, slug: t.slug })))
}

async function leer(props: PageProps<'/[lang]/tutoriales/[slug]'>) {
  const lang = await idiomaDe(props.params)
  const { slug } = await props.params
  const t = tutorial(slug)
  if (!t) notFound()
  return { lang, t }
}

export async function generateMetadata(props: PageProps<'/[lang]/tutoriales/[slug]'>): Promise<Metadata> {
  const { lang, t } = await leer(props)
  return metadatosPagina(lang, `/tutoriales/${t.slug}`, {
    title: `${t.titulo[lang]} · ${textosTutoriales[lang].miga}`,
    description: t.descripcion[lang],
    openGraph: { images: [{ url: t.portada, width: 1600, height: 900 }], videos: [{ url: t.video, width: 1600, height: 900, type: 'video/mp4' }] },
  })
}

/** La fecha de publicación para los buscadores: la de la versión en que se grabaron. */
const GRABADOS = '2026-12-08'

export default async function PaginaTutorial(props: PageProps<'/[lang]/tutoriales/[slug]'>) {
  const { lang, t } = await leer(props)
  const c = comun[lang]
  const x = textosTutoriales[lang]
  const otros = tutoriales.filter((o) => o.slug !== t.slug).slice(0, 3)
  const pagina = ruta(lang, `/tutoriales/${t.slug}`)

  return (
    <>
      <section className="cabeza-pagina cabeza-pagina--corta" aria-labelledby="titulo">
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <Link href={ruta(lang, '/tutoriales')}>{x.miga}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{t.titulo[lang]}</span>
          </nav>
          <h1 id="titulo">{t.titulo[lang]}</h1>
          <p className="entrada">{t.descripcion[lang]}</p>
        </div>
      </section>

      <section className="seccion" aria-label={t.titulo[lang]}>
        <div className="envoltura">
          <Reproductor lang={lang} titulo={t.titulo[lang]} video={t.video} portada={t.portada} pasos={t.pasos} />
          <p className="tutorial__enlaces">
            {t.ayuda && <Link href={ruta(lang, rutaDeTema(t.ayuda, lang))}>{x.masDetalle}</Link>}
            {/* La demo es la interfaz real servida aparte (public/demo): un enlace normal, no una ruta de Next. */}
            <a href="/demo">{x.probarDemo}</a>
          </p>
        </div>
      </section>

      {otros.length > 0 && (
        <section className="seccion seccion--completa" aria-labelledby="otros">
          <div className="envoltura">
            <div className="tutorial__otros">
              <h2 id="otros">{x.otros}</h2>
              <Link href={ruta(lang, '/tutoriales')}>{x.verTodos}</Link>
            </div>
            <TarjetasTutoriales lang={lang} lista={otros} />
          </div>
        </section>
      )}

      <JsonLd
        datos={[
          videoTutorial(lang, {
            titulo: t.titulo[lang],
            descripcion: t.descripcion[lang],
            pagina,
            video: t.video,
            portada: t.portada,
            duracion: iso(t.duracion),
            subido: GRABADOS,
            pasos: t.pasos.map((p, i) => ({ texto: p[lang], desde: p.t, hasta: t.pasos[i + 1]?.t ?? t.duracion })),
          }),
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/tutoriales') },
            { nombre: t.titulo[lang], ruta: pagina },
          ]),
        ]}
      />
    </>
  )
}
