import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Privacidad'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Privacy'
import { idiomaDe, metadatosPagina } from '@/lib/servidor'

export async function generateMetadata({ params }: PageProps<'/[lang]/privacidad'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  return metadatosPagina(lang, '/privacidad', lang === 'en' ? metadatosEn : metadatosEs)
}

export default async function Pagina({ params }: PageProps<'/[lang]/privacidad'>) {
  return (await idiomaDe(params)) === 'en' ? <En /> : <Es />
}
