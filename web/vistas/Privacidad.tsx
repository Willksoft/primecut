import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Privacidad'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Privacy'
import type { Idioma } from '@/lib/i18n'
import { metadatosPagina } from '@/lib/servidor'

export function metadatos(lang: Idioma): Metadata {
  return metadatosPagina(lang, '/privacidad', lang === 'en' ? metadatosEn : metadatosEs)
}

export default function Privacidad({ lang }: { lang: Idioma }) {
  return lang === 'en' ? <En /> : <Es />
}
