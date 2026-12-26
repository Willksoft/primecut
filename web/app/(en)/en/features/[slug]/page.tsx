import type { Metadata } from 'next'
import { contenido } from '@/lib/datos'
import { slugEnIngles, slugEnEspanol } from '@/lib/rutas'
import Vista, { metadatos } from '@/vistas/Funcion'

type Props = PageProps<'/en/features/[slug]'>

export const dynamicParams = false
export const generateStaticParams = () => contenido('en').funciones.map((f) => f.slug).map((slug) => ({ slug: slugEnIngles('funciones', slug) }))

const slugDe = async ({ params }: Props) => slugEnEspanol('features', (await params).slug)

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadatos({ lang: 'en', slug: await slugDe(props) })
}

export default async function Pagina(props: Props) {
  return <Vista lang="en" slug={await slugDe(props)} />
}
