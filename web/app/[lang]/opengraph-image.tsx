import { imagenOg, tamanoOg } from '@/lib/og'

export const alt = 'Prime Cut Pro: editor de video gratis para Windows'
export const size = tamanoOg
export const contentType = 'image/png'

export default function Image() {
  return imagenOg({ titulo: 'Dale vida a tus ideas', subtitulo: 'Editor de video gratis para Windows. Sin cuenta y sin nube.' })
}
