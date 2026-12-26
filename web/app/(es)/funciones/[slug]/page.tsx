import type { Metadata } from 'next'
import { contenido } from '@/lib/datos'
import Vista, { metadatos } from '@/vistas/Funcion'

type Props = PageProps<'/funciones/[slug]'>

export const dynamicParams = false
export const generateStaticParams = () => contenido('es').funciones.map((f) => f.slug).map((slug) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadatos({ lang: 'es', slug: (await params).slug })
}

export default async function Pagina({ params }: Props) {
  return <Vista lang="es" slug={(await params).slug} />
}
