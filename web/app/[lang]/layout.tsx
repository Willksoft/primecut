import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Cabecera } from '@/components/Cabecera'
import { Pie } from '@/components/Pie'
import { JsonLd } from '@/components/JsonLd'
import { Movimiento } from '@/components/Movimiento'
import { organizacion, sitioWeb } from '@/lib/esquemas'
import { DegradadoHolo } from '@/components/DegradadoHolo'
import { contenido } from '@/lib/datos'
import { locales } from '@/lib/i18n'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { sitio, sitioDe } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'
import '../globals.css'
import '../glifos.css'

const dmSans = localFont({
  src: [
    { path: '../../fuentes/dm-sans-latin-wght-normal.woff2', weight: '100 1000', style: 'normal' },
    { path: '../../fuentes/dm-sans-latin-ext-wght-normal.woff2', weight: '100 1000', style: 'normal' },
  ],
  variable: '--letra',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

// Letra de la marca (PrimeCut): Inter, más gruesa y compacta que la del resto de la web.
const inter = localFont({
  src: [{ path: '../../fuentes/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' }],
  variable: '--letra-marca',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

export const generateStaticParams = parametrosIdioma

const PALABRAS = {
  es: [
    'editor de video gratis',
    'editor de video para Windows',
    'motion graphics',
    'subtítulos automáticos',
    'crear anuncios animados',
    'editar videos para Reels y TikTok',
    'programa para editar videos',
  ],
  en: [
    'free video editor',
    'video editor for Windows',
    'motion graphics',
    'automatic subtitles',
    'make animated ads',
    'edit videos for Reels and TikTok',
    'video editing software',
  ],
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const s = sitioDe(lang)
  const titulo = lang === 'en' ? `${s.nombre}: free video editor for Windows` : `${s.nombre}: editor de video gratis para Windows`
  return metadatosPagina(lang, '/', {
    metadataBase: new URL(sitio.url),
    title: { default: titulo, template: `%s | ${s.nombre}` },
    description: s.descripcion,
    applicationName: s.nombre,
    keywords: PALABRAS[lang],
    category: 'software',
    openGraph: {
      type: 'website',
      siteName: s.nombre,
      title: `${s.nombre}: ${s.lema.toLowerCase()}`,
      description: s.descripcion,
    },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-video-preview': -1, 'max-snippet': -1 } },
    formatDetection: { telephone: false, email: false, address: false },
  })
}

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const lang = await idiomaDe(params)
  const t = comun[lang]
  const menu = contenido(lang).funciones.map(({ slug, nombre, seoTitulo }) => ({ slug, nombre, seoTitulo }))
  return (
    <html lang={locales[lang].html} className={`${dmSans.variable} ${inter.variable}`}>
      <body>
        <DegradadoHolo />
        <a className="saltar" href="#contenido">
          {t.saltar}
        </a>
        <Cabecera lang={lang} funciones={menu} />
        <main id="contenido">{children}</main>
        <Pie lang={lang} />
        <Movimiento />
        <JsonLd datos={[organizacion, sitioWeb(lang)]} />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
