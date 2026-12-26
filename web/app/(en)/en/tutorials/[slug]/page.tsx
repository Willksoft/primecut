import type { Metadata } from 'next'
import { tutoriales } from '@/lib/tutoriales'
import { slugEnIngles, slugEnEspanol } from '@/lib/rutas'
import Vista, { metadatos } from '@/vistas/Tutorial'

type Props = PageProps<'/en/tutorials/[slug]'>

export const dynamicParams = false
export const generateStaticParams = () => tutoriales.map((t) => t.slug).map((slug) => ({ slug: slugEnIngles('tutoriales', slug) }))

const slugDe = async ({ params }: Props) => slugEnEspanol('tutorials', (await params).slug)

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadatos({ lang: 'en', slug: await slugDe(props) })
}

export default async function Pagina(props: Props) {
  return <Vista lang="en" slug={await slugDe(props)} />
}
