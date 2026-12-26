import type { Metadata } from 'next'
import { tutoriales } from '@/lib/tutoriales'
import Vista, { metadatos } from '@/vistas/Tutorial'

type Props = PageProps<'/tutoriales/[slug]'>

export const dynamicParams = false
export const generateStaticParams = () => tutoriales.map((t) => t.slug).map((slug) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadatos({ lang: 'es', slug: (await params).slug })
}

export default async function Pagina({ params }: Props) {
  return <Vista lang="es" slug={(await params).slug} />
}
