import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Soporte'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Support'
import { idiomaDe, metadatosPagina } from '@/lib/servidor'

export async function generateMetadata({ params }: PageProps<'/[lang]/soporte'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  return metadatosPagina(lang, '/soporte', lang === 'en' ? metadatosEn : metadatosEs)
}

export default async function Pagina({ params }: PageProps<'/[lang]/soporte'>) {
  return (await idiomaDe(params)) === 'en' ? <En /> : <Es />
}
