import type { Metadata } from 'next'
import Es, { metadatos as metadatosEs } from '@/components/paginas/es/Contacto'
import En, { metadatos as metadatosEn } from '@/components/paginas/en/Contact'
import { idiomaDe, metadatosPagina } from '@/lib/servidor'

export async function generateMetadata({ params }: PageProps<'/[lang]/contacto'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  return metadatosPagina(lang, '/contacto', lang === 'en' ? metadatosEn : metadatosEs)
}

export default async function Pagina({ params }: PageProps<'/[lang]/contacto'>) {
  return (await idiomaDe(params)) === 'en' ? <En /> : <Es />
}
