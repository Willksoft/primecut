import type { Metadata } from 'next'
import { slugs } from '@/lib/documentacion'
import Vista, { metadatos } from '@/vistas/Documento'

type Props = PageProps<'/documentacion/[...ruta]'>

export const dynamicParams = false
export const generateStaticParams = () => slugs.map((slug) => ({ ruta: slug.split('/') }))

const slugDe = async ({ params }: Props) => (await params).ruta.map(decodeURIComponent).join('/')

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadatos({ lang: 'es', slug: await slugDe(props) })
}

export default async function Pagina(props: Props) {
  return <Vista lang="es" slug={await slugDe(props)} />
}
