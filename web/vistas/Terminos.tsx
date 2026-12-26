import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Terminos'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Terms'
import type { Idioma } from '@/lib/i18n'
import { metadatosPagina } from '@/lib/servidor'

export function metadatos(lang: Idioma): Metadata {
  return metadatosPagina(lang, '/terminos', lang === 'en' ? metadatosEn : metadatosEs)
}

export default function Terminos({ lang }: { lang: Idioma }) {
  return lang === 'en' ? <En /> : <Es />
}
