import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Soporte'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Support'
import type { Idioma } from '@/lib/i18n'
import { metadatosPagina } from '@/lib/servidor'

export function metadatos(lang: Idioma): Metadata {
  return metadatosPagina(lang, '/soporte', lang === 'en' ? metadatosEn : metadatosEs)
}

export default function Soporte({ lang }: { lang: Idioma }) {
  return lang === 'en' ? <En /> : <Es />
}
