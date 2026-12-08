/** Datos estructurados (schema.org) para buscadores y asistentes de IA, en el idioma de la página. */
import type { BreadcrumbList, FAQPage, Organization, SoftwareApplication, VideoObject, WebSite, WithContext } from 'schema-dts'
import { contenido } from './datos'
import { locales, type Idioma } from './i18n'
import { ruta } from './rutas'
import { absoluta, sitio, sitioDe } from './sitio'

export const organizacion: WithContext<Organization> = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': absoluta('/#organizacion'),
  name: sitio.titular,
  url: sitio.url,
  logo: absoluta('/icon.png'),
  email: sitio.correo,
}

export const sitioWeb = (lang: Idioma): WithContext<WebSite> => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': absoluta(`${ruta(lang, '/')}#web`),
  name: sitio.nombre,
  url: absoluta(ruta(lang, '/')),
  inLanguage: locales[lang].html,
  publisher: { '@id': absoluta('/#organizacion') },
})

export const aplicacion = (lang: Idioma): WithContext<SoftwareApplication> => {
  const s = sitioDe(lang)
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': absoluta('/#aplicacion'),
    name: s.nombre,
    description: s.descripcion,
    url: absoluta(ruta(lang, '/')),
    applicationCategory: 'MultimediaApplication',
    applicationSubCategory: lang === 'en' ? 'Video editor' : 'Editor de video',
    operatingSystem: 'Windows 10, Windows 11, macOS, Linux',
    processorRequirements: '64-bit',
    softwareVersion: s.version,
    inLanguage: locales[lang].html,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    screenshot: absoluta(`${ruta(lang, '/')}/opengraph-image`.replace('//', '/')),
    featureList: contenido(lang).funciones.map((f) => f.titulo),
    ...(s.descarga ? { downloadUrl: s.descarga } : {}),
    publisher: { '@id': absoluta('/#organizacion') },
  }
}

export const faq = (lista: { p: string; r: string }[]): WithContext<FAQPage> => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: lista.map(({ p, r }) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })),
})

/** `ruta` ya en el idioma de la página (pasada por `ruta()` de lib/rutas). */
export const migas = (pasos: { nombre: string; ruta: string }[]): WithContext<BreadcrumbList> => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: pasos.map((paso, i) => ({ '@type': 'ListItem', position: i + 1, name: paso.nombre, item: absoluta(paso.ruta) })),
})

/** Un tutorial en video, con sus capítulos (cada paso es un momento del video). */
export const videoTutorial = (
  lang: Idioma,
  v: { titulo: string; descripcion: string; pagina: string; video: string; portada: string; duracion: string; subido: string; pasos: { texto: string; desde: number; hasta: number }[] },
): WithContext<VideoObject> => ({
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: v.titulo,
  description: v.descripcion,
  thumbnailUrl: absoluta(v.portada),
  contentUrl: absoluta(v.video),
  uploadDate: v.subido,
  duration: v.duracion,
  inLanguage: locales[lang].html,
  url: absoluta(v.pagina),
  publisher: { '@id': absoluta('/#organizacion') },
  hasPart: v.pasos.map((p) => ({
    '@type': 'Clip',
    name: p.texto,
    startOffset: Math.floor(p.desde),
    endOffset: Math.ceil(p.hasta),
    url: `${absoluta(v.pagina)}?t=${Math.floor(p.desde)}`,
  })),
})
