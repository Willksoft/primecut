import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Cabecera } from '@/components/Cabecera'
import { Pie } from '@/components/Pie'
import { Intro } from '@/components/Intro'
import { CLAVE_INTRO } from '@/lib/intro'
import { JsonLd } from '@/components/JsonLd'
import { organizacion, sitioWeb } from '@/lib/esquemas'
import { absoluta, sitio } from '@/lib/sitio'
import './globals.css'

const dmSans = localFont({
  src: [
    { path: '../fuentes/dm-sans-latin-wght-normal.woff2', weight: '100 1000', style: 'normal' },
    { path: '../fuentes/dm-sans-latin-ext-wght-normal.woff2', weight: '100 1000', style: 'normal' },
  ],
  variable: '--letra',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

export const metadata: Metadata = {
  metadataBase: new URL(sitio.url),
  title: {
    default: `${sitio.nombre}: editor de video gratis para Windows`,
    template: `%s | ${sitio.nombre}`,
  },
  description: sitio.descripcion,
  applicationName: sitio.nombre,
  keywords: [
    'editor de video gratis',
    'editor de video para Windows',
    'motion graphics',
    'subtítulos automáticos',
    'crear anuncios animados',
    'editar videos para Reels y TikTok',
    'programa para editar videos',
  ],
  category: 'software',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: sitio.nombre,
    locale: sitio.locale,
    url: '/',
    title: `${sitio.nombre}: ${sitio.lema.toLowerCase()}`,
    description: sitio.descripcion,
    videos: [{ url: absoluta(sitio.promo.video), type: 'video/mp4', width: 1280, height: 720 }],
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-video-preview': -1, 'max-snippet': -1 } },
  formatDetection: { telephone: false, email: false, address: false },
}

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={sitio.idioma} className={dmSans.variable} suppressHydrationWarning>
      <head>
        {/* Antes de pintar: si la intro ya se vio en esta visita o se piden menos animaciones, no se muestra. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('${CLAVE_INTRO}')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='no'}catch(e){document.documentElement.dataset.intro='no'}`,
          }}
        />
      </head>
      <body>
        <Intro />
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <Cabecera />
        <main id="contenido">{children}</main>
        <Pie />
        <JsonLd datos={[organizacion, sitioWeb]} />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
