/** Los metadatos de las páginas (vistas/), con su versión en cada idioma. */
import type { Metadata } from 'next'
import { locales, type Idioma } from './i18n'
import { ruta } from './rutas'
import { sitioDe } from './sitio'

/** La imagen que sale al compartir una página (app/og): la del sitio o la de una función. */
export const imagenSocial = (lang: Idioma, funcion?: string) => ({
  url: `/og/${lang}${funcion ? `-${funcion}` : ''}.png`,
  width: 1200,
  height: 630,
  alt: sitioDe(lang).nombre,
})

/** Las dos versiones de una página (y la de por defecto), para `hreflang` y el sitemap. */
export const versiones = (interna: string) => ({
  es: ruta('es', interna),
  en: ruta('en', interna),
  'x-default': ruta('es', interna),
})

/** Lo que Google enseña entero: unos 60 caracteres de título y unos 155 de descripción. */
const MAX_TITULO = 60
const MAX_DESCRIPCION = 155
const MIN_DESCRIPCION = 70

/** Corta en una palabra entera y marca el corte con «…». */
function recortar(texto: string, max: number): string {
  if (texto.length <= max) return texto
  const corte = texto.lastIndexOf(' ', max - 1)
  return `${texto.slice(0, corte > max * 0.6 ? corte : max - 1).replace(/[\s,;:.·|-]+$/, '')}…`
}

/**
 * El título que cabe entero en el buscador. La plantilla le añade « | Prime Cut Pro»: si con la marca se pasa, se
 * prueba sin lo de después de « · » y, si aun así no cabe, sin marca y recortado.
 */
export function ajustarTitulo(titulo: string, marca: string): Metadata['title'] {
  const limpio = titulo.replace(/\s+/g, ' ').trim()
  const principal = limpio.split(' · ')[0]
  const conMarca = (t: string) => t.length + marca.length + 3 <= MAX_TITULO
  if (conMarca(limpio)) return limpio
  if (conMarca(principal)) return principal
  if (limpio.length <= MAX_TITULO) return { absolute: limpio }
  return { absolute: recortar(principal, MAX_TITULO) }
}

/**
 * Una descripción de entre 70 y 155 caracteres: la larga se corta en una palabra, la que acaba en «:» o es casi
 * nada pasa a la del sitio, y la corta se completa con lo que es el producto.
 */
export function ajustarDescripcion(lang: Idioma, descripcion: string): string {
  const s = sitioDe(lang)
  const limpia = descripcion.replace(/\s+/g, ' ').trim()
  if (limpia.length < 20 || limpia.endsWith(':')) return recortar(s.descripcion, MAX_DESCRIPCION)
  if (limpia.length >= MIN_DESCRIPCION) return recortar(limpia, MAX_DESCRIPCION)
  const cola = lang === 'en' ? 'Free motion graphics for Windows, no account and no cloud.' : 'Motion graphics gratis para Windows, sin cuenta y sin nube.'
  return recortar(`${limpia.replace(/[.\s]+$/, '')}. ${cola}`, MAX_DESCRIPCION)
}

/**
 * Completa los metadatos de una página con su dirección canónica, sus versiones, el idioma de Open Graph, un título y
 * una descripción de la medida del buscador y, si la página no trae la suya, la imagen social del sitio: el
 * `openGraph` de una página sustituye al del diseño general, y con él se perdía la imagen.
 */
export function metadatosPagina(lang: Idioma, interna: string, base: Metadata): Metadata {
  const url = ruta(lang, interna)
  const imagenes = base.openGraph?.images ?? [imagenSocial(lang)]
  return {
    ...base,
    ...(typeof base.title === 'string' ? { title: ajustarTitulo(base.title, sitioDe(lang).nombre) } : {}),
    ...(typeof base.description === 'string' ? { description: ajustarDescripcion(lang, base.description) } : {}),
    alternates: { ...base.alternates, canonical: url, languages: versiones(interna) },
    openGraph: { ...base.openGraph, images: imagenes, url, locale: locales[lang].og, alternateLocale: [locales[lang === 'es' ? 'en' : 'es'].og] },
    twitter: { card: 'summary_large_image', ...base.twitter, images: base.twitter?.images ?? imagenes },
  }
}
