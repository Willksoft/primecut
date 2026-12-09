import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { MenuDocs } from '@/components/docs/MenuDocs'
import { pagina, slugs, vecinas, type Contenido } from '@/lib/documentacion'
import { migas } from '@/lib/esquemas'
import { idiomas, type Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina } from '@/lib/servidor'
import { sitio } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'
import { textosDocs } from '@/lib/textos/docs'
import { textosTutoriales } from '@/lib/textos/tutoriales'
import { minutos, tutorialDeTema } from '@/lib/tutoriales'

/** La ruta va siempre en español (el proxy traduce la inglesa): una página por idioma y documento. */
export function generateStaticParams() {
  return idiomas.flatMap((lang) => slugs.map((slug) => ({ lang, ruta: slug.split('/') })))
}

async function leer(props: PageProps<'/[lang]/documentacion/[...ruta]'>) {
  const lang = await idiomaDe(props.params)
  const { ruta: partes } = await props.params
  const slug = partes.map(decodeURIComponent).join('/')
  const p = pagina(slug)
  if (!p) notFound()
  return { lang, slug, p, c: p[lang] }
}

export async function generateMetadata(props: PageProps<'/[lang]/documentacion/[...ruta]'>): Promise<Metadata> {
  const { lang, slug, p, c } = await leer(props)
  const interna = `/documentacion/${slug}`
  const m = metadatosPagina(lang, interna, {
    title: `${c.titulo} · ${textosDocs[lang].miga}`,
    // Algunas páginas de la documentación no traen un primer párrafo útil (vacío o «Ejemplo:»): se parte del título.
    description: c.descripcion.length >= 20 && !c.descripcion.endsWith(':') ? c.descripcion : `${c.titulo}. ${sitio.descripcion}`,
  })
  // Una página que en inglés sigue en español no se ofrece como traducción ni se indexa bajo /en: sería contenido
  // duplicado en otro idioma. Se queda en la versión en español.
  if (p.en.idioma === 'en') return m
  const soloEspanol = { es: ruta('es', interna), 'x-default': ruta('es', interna) }
  return {
    ...m,
    alternates: { ...m.alternates, languages: soloEspanol },
    ...(lang === 'en' ? { robots: { index: false, follow: true } } : {}),
  }
}

/** Los enlaces internos del documento (rutas en español) pasan al idioma de la página; la demo es la misma en los dos. */
const localizar = (html: string, lang: Idioma) =>
  html.replace(/href="(\/[^"]*)"/g, (todo, href: string) => (/^\/demo(\/|$)/.test(href) ? todo : `href="${ruta(lang, href)}"`))

/** Los temas de la ayuda. Si hay un tutorial en video del tema, se enlaza (se busca por el id en español). */
function Guia({ c, lang, slug, idsEs }: { c: Contenido; lang: Idioma; slug: string; idsEs: string[] }) {
  const x = textosDocs[lang]
  const xt = textosTutoriales[lang]
  return (
    <div className="docs-temas">
      {(c.temas ?? []).map((t, i) => {
        const video = tutorialDeTema(slug, idsEs[i] ?? t.id)
        return (
        <section key={t.id} id={t.id} className="docs-tema" aria-labelledby={`${t.id}-titulo`}>
          <h2 id={`${t.id}-titulo`}>
            <a href={`#${t.id}`}>{t.titulo}</a>
          </h2>
          {t.about && <p className="docs-tema__para">{t.about}</p>}
          <ol className="docs-tema__pasos">
            {t.pasos.map((paso, n) => (
              <li key={n}>{paso}</li>
            ))}
          </ol>
          {t.consejos.length > 0 && (
            <div className="docs-tema__consejos">
              <h3>{x.conviene}</h3>
              <ul>
                {t.consejos.map((consejo, n) => (
                  <li key={n}>{consejo}</li>
                ))}
              </ul>
            </div>
          )}
          {video && (
            <Link className="docs-tema__video" href={ruta(lang, `/tutoriales/${video.slug}`)}>
              ▶ {xt.verTutorial} ({minutos(video.duracion)})
            </Link>
          )}
        </section>
        )
      })}
    </div>
  )
}

export default async function PaginaDocumento(props: PageProps<'/[lang]/documentacion/[...ruta]'>) {
  const { lang, slug, p, c } = await leer(props)
  const com = comun[lang]
  const x = textosDocs[lang]
  const [antes, despues] = vecinas(slug)
  const indice = c.tipo === 'guia' ? (c.temas ?? []).map((t) => ({ id: t.id, texto: t.titulo })) : (c.indice ?? [])
  const enlaceOriginal = `${sitio.repositorio}/blob/main/${p.fuente}`

  return (
    <div className="envoltura docs">
      <MenuDocs lang={lang} actual={slug} />
      <article className="docs__articulo" lang={c.idioma === lang ? undefined : c.idioma}>
        <nav className="migas" aria-label={com.migas} lang={lang}>
          <Link href={ruta(lang, '/')}>{com.inicio}</Link>
          <span aria-hidden="true">/</span>
          <Link href={ruta(lang, '/documentacion')}>{x.miga}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{c.titulo}</span>
        </nav>
        <h1 className="docs__titulo">{c.titulo}</h1>
        {c.estado !== 'ok' && (
          <p className="docs__aviso" lang={lang}>
            {c.estado === 'sin-traducir' ? x.avisoSinTraducir : x.avisoDesactualizada}{' '}
            {c.estado === 'desactualizada' && <Link href={ruta('es', `/documentacion/${slug}`)}>{x.verEspanol}</Link>}
          </p>
        )}
        {indice.length > 2 && (
          <details className="docs__indice" open={indice.length <= 12} lang={lang}>
            <summary>{x.enEstaPagina}</summary>
            <ul>
              {indice.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`}>{t.texto}</a>
                </li>
              ))}
            </ul>
          </details>
        )}
        {c.tipo === 'guia' ? <Guia c={c} lang={lang} slug={slug} idsEs={(p.es.temas ?? []).map((t) => t.id)} /> : <div className="prosa docs__prosa" dangerouslySetInnerHTML={{ __html: localizar(c.html ?? '', lang) }} />}

        <footer className="docs__pie" lang={lang}>
          <a href={enlaceOriginal} rel="noopener">
            {x.verFuente}
          </a>
          <nav className="docs__vecinas" aria-label={x.menu}>
            {antes && (
              <Link href={ruta(lang, `/documentacion/${antes}`)} className="docs__vecina">
                <span>{x.anterior}</span>
                {pagina(antes)?.[lang].titulo}
              </Link>
            )}
            {despues && (
              <Link href={ruta(lang, `/documentacion/${despues}`)} className="docs__vecina docs__vecina--siguiente">
                <span>{x.siguiente}</span>
                {pagina(despues)?.[lang].titulo}
              </Link>
            )}
          </nav>
        </footer>
      </article>
      <JsonLd
        datos={[
          migas([
            { nombre: com.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/documentacion') },
            { nombre: c.titulo, ruta: ruta(lang, `/documentacion/${slug}`) },
          ]),
        ]}
      />
    </div>
  )
}
