import { idiomaDe } from '@/lib/servidor'
import { imagenOg, tamanoOg } from '@/lib/og'
import { t } from '@/lib/i18n'

export const alt = 'Prime Cut Pro'
export const size = tamanoOg
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await idiomaDe(params)
  return imagenOg({
    titulo: t(lang, { es: 'Dale vida a tus ideas', en: 'Bring your ideas to life' }),
    subtitulo: t(lang, {
      es: 'Motion graphics y editor de video gratis para Windows. Sin cuenta y sin nube.',
      en: 'Free motion graphics and video editor for Windows. No account, no cloud.',
    }),
  })
}
