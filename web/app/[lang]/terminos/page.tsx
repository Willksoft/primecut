import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Terminos'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Terms'
import { idiomaDe, metadatosPagina } from '@/lib/servidor'

export async function generateMetadata({ params }: PageProps<'/[lang]/terminos'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  return metadatosPagina(lang, '/terminos', lang === 'en' ? metadatosEn : metadatosEs)
}

export default async function Pagina({ params }: PageProps<'/[lang]/terminos'>) {
  return (await idiomaDe(params)) === 'en' ? <En /> : <Es />
}
