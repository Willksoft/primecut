import type { Metadata } from 'next'
import { slugs } from '@/lib/documentacion'
import { slugEnIngles, slugEnEspanol } from '@/lib/rutas'
import Vista, { metadatos } from '@/vistas/Documento'

type Props = PageProps<'/en/docs/[...ruta]'>

export const dynamicParams = false
export const generateStaticParams = () => slugs.map((slug) => ({ ruta: slugEnIngles('documentacion', slug).split('/') }))

const slugDe = async ({ params }: Props) => slugEnEspanol('docs', (await params).ruta.map(decodeURIComponent).join('/'))

export async function generateMetadata(props: Props): Promise<Metadata> {
  return metadatos({ lang: 'en', slug: await slugDe(props) })
}

export default async function Pagina(props: Props) {
  return <Vista lang="en" slug={await slugDe(props)} />
}
