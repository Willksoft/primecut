import type { MetadataRoute } from 'next'
import { sitio } from '@/lib/sitio'

export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: sitio.nombre,
    short_name: 'Prime Cut',
    description: sitio.descripcion,
    lang: sitio.idioma,
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#c9b8ff',
    icons: [
      { src: '/icon.png', sizes: '256x256', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}
