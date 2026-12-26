import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Contacto'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Contact'
import type { Idioma } from '@/lib/i18n'
import { metadatosPagina } from '@/lib/servidor'

export function metadatos(lang: Idioma): Metadata {
  return metadatosPagina(lang, '/contacto', lang === 'en' ? metadatosEn : metadatosEs)
}

export default function Contacto({ lang }: { lang: Idioma }) {
  return lang === 'en' ? <En /> : <Es />
}
