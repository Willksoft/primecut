/** Ayudas de las páginas de app/[lang]: el idioma de la dirección y los metadatos con sus versiones en cada idioma. */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { esIdioma, idiomas, locales, type Idioma } from './i18n'
import { ruta } from './rutas'

/** Para `generateStaticParams`: una versión de cada página por idioma. */
export const parametrosIdioma = () => idiomas.map((lang) => ({ lang }))

/** El idioma de la dirección; cualquier otro valor es una página que no existe. */
export async function idiomaDe(params: Promise<{ lang: string }>): Promise<Idioma> {
  const { lang } = await params
  if (!esIdioma(lang)) notFound()
  return lang
}

/** Las dos versiones de una página (y la de por defecto), para `hreflang` y el sitemap. */
export const versiones = (interna: string) => ({
  es: ruta('es', interna),
  en: ruta('en', interna),
  'x-default': ruta('es', interna),
})

/** Completa los metadatos de una página con su dirección canónica, sus versiones y el idioma de Open Graph. */
export function metadatosPagina(lang: Idioma, interna: string, base: Metadata): Metadata {
  const url = ruta(lang, interna)
  return {
    ...base,
    alternates: { ...base.alternates, canonical: url, languages: versiones(interna) },
    openGraph: { ...base.openGraph, url, locale: locales[lang].og, alternateLocale: [locales[lang === 'es' ? 'en' : 'es'].og] },
  }
}
