/** Datos estructurados (schema.org) para buscadores y asistentes de IA. */
import type { BreadcrumbList, FAQPage, Organization, SoftwareApplication, WebSite, WithContext } from 'schema-dts'
import { funciones, preguntas } from './contenido'
import { absoluta, sitio } from './sitio'

export const organizacion: WithContext<Organization> = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': absoluta('/#organizacion'),
  name: sitio.nombre,
  url: sitio.url,
  logo: absoluta('/icon.png'),
  slogan: sitio.lema,
}

export const sitioWeb: WithContext<WebSite> = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': absoluta('/#web'),
  name: sitio.nombre,
  url: sitio.url,
  inLanguage: sitio.idioma,
  publisher: { '@id': absoluta('/#organizacion') },
}

export const aplicacion: WithContext<SoftwareApplication> = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': absoluta('/#aplicacion'),
  name: sitio.nombre,
  description: sitio.descripcion,
  url: sitio.url,
  applicationCategory: 'MultimediaApplication',
  applicationSubCategory: 'Editor de video',
  operatingSystem: 'Windows 10, Windows 11',
  processorRequirements: '64 bits',
  softwareVersion: sitio.version,
  inLanguage: sitio.idioma,
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  screenshot: absoluta('/opengraph-image'),
  featureList: funciones.map((f) => f.titulo),
  ...(sitio.descarga ? { downloadUrl: sitio.descarga } : {}),
  publisher: { '@id': absoluta('/#organizacion') },
}

export const faq = (lista = preguntas): WithContext<FAQPage> => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: lista.map(({ p, r }) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })),
})

export const migas = (pasos: { nombre: string; ruta: string }[]): WithContext<BreadcrumbList> => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: pasos.map((paso, i) => ({ '@type': 'ListItem', position: i + 1, name: paso.nombre, item: absoluta(paso.ruta) })),
})
