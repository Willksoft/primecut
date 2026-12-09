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

/** Las palabras de búsqueda del sitio entero (las de cada función van en su página). */
const PALABRAS = {
  es: [
    'motion graphics',
    'programa de motion graphics gratis',
    'alternativa a After Effects',
    'alternativa gratis a After Effects',
    'animación de gráficos para video',
    'plantillas de motion graphics',
    'plantillas de video animadas',
    'crear anuncios animados',
    'anuncios para Reels y TikTok',
    'intro de logo animada',
    'animar logo gratis',
    'texto animado',
    'tipografía cinética',
    'transiciones de video',
    'plugins para editar video',
    'animación 3D y cámaras',
    'fotogramas clave',
    'Lottie y SVG',
    'subtítulos automáticos',
    'captions palabra por palabra',
    'crear video con IA',
    'editor de video con IA',
    'servidor MCP para video',
    'Claude Code editar video',
    'editor de video gratis',
    'editor de video para Windows',
    'programa para editar videos',
    'editor de video de código abierto',
    'editor de video sin cuenta ni nube',
  ],
  en: [
    'motion graphics',
    'free motion graphics software',
    'After Effects alternative',
    'free After Effects alternative',
    'motion graphics for video',
    'motion graphics templates',
    'animated video templates',
    'make animated ads',
    'ads for Reels and TikTok',
    'animated logo intro',
    'animate logo free',
    'animated text',
    'kinetic typography',
    'video transitions',
    'video editing plugins',
    '3D animation and cameras',
    'keyframes',
    'Lottie and SVG',
    'automatic subtitles',
    'word by word captions',
    'make video with AI',
    'AI video editor',
    'MCP server for video editing',
    'Claude Code video editing',
    'free video editor',
    'video editor for Windows',
    'video editing software',
    'open source video editor',
    'video editor with no account or cloud',
  ],
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const s = sitioDe(lang)
  const titulo = lang === 'en' ? `${s.nombre}: free motion graphics and video editor` : `${s.nombre}: motion graphics y editor de video gratis`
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
  const menu = contenido(lang)
    .funciones.filter((f) => !f.tema)
    .map(({ slug, nombre, seoTitulo }) => ({ slug, nombre, seoTitulo }))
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
