import { funciones, porSlug } from '@/lib/contenido'
import { imagenOg, tamanoOg } from '@/lib/og'

export const alt = 'Prime Cut Pro'
export const size = tamanoOg
export const contentType = 'image/png'

export function generateStaticParams() {
  return funciones.map((f) => ({ slug: f.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const funcion = porSlug((await params).slug)
  return imagenOg({
    titulo: funcion?.titulo ?? 'Prime Cut Pro',
    subtitulo: funcion ? `${funcion.nombre} en Prime Cut Pro, gratis para Windows.` : 'Editor de video gratis para Windows.',
  })
}
