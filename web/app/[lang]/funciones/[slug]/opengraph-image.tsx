import { contenido } from '@/lib/datos'
import { imagenOg, tamanoOg } from '@/lib/og'
import { idiomaDe, parametrosIdioma } from '@/lib/servidor'
import { paginas } from '@/lib/textos/paginas'

export const alt = 'Prime Cut Pro'
export const size = tamanoOg
export const contentType = 'image/png'

export function generateStaticParams() {
  return parametrosIdioma().flatMap(({ lang }) => contenido(lang).funciones.map((f) => ({ lang, slug: f.slug })))
}

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await idiomaDe(params)
  const funcion = contenido(lang).porSlug((await params).slug)
  const x = paginas[lang].funcion
  return imagenOg({
    titulo: funcion?.titulo ?? 'Prime Cut Pro',
    subtitulo: funcion ? x.ogSubtitulo(funcion.nombre) : x.ogGenerico,
  })
}
