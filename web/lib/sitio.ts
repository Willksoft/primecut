/**
 * Datos del sitio: dirección, versión y enlaces de descarga.
 *
 * Los enlaces de descarga se ponen con variables de entorno en Vercel (Settings → Environment Variables),
 * sin tocar el código:
 *   NEXT_PUBLIC_DESCARGA_URL           instalador normal (necesita FFmpeg)
 *   NEXT_PUBLIC_DESCARGA_COMPLETA_URL  instalador con FFmpeg dentro (unos 220 MB)
 *   NEXT_PUBLIC_SITE_URL               dirección pública, p. ej. https://primecut.app (si no, la de Vercel)
 */

function direccion(): string {
  const propia = process.env.NEXT_PUBLIC_SITE_URL
  if (propia) return propia.replace(/\/$/, '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}

export const sitio = {
  nombre: 'Prime Cut Pro',
  lema: 'Dale vida a tus ideas',
  descripcion:
    'Editor de video gratis para Windows. Corta rápido y crea videos animados con 846 piezas y 26 proyectos listos. Sin cuenta y sin nube.',
  url: direccion(),
  idioma: 'es',
  locale: 'es_419',
  version: '1.3.0',
  sistemas: 'Windows 10 y 11 de 64 bits',
  descarga: process.env.NEXT_PUBLIC_DESCARGA_URL || '',
  descargaCompleta: process.env.NEXT_PUBLIC_DESCARGA_COMPLETA_URL || '',
  tamanoCompleto: '220 MB',
  promo: {
    video: '/media/promo.mp4',
    poster: '/media/promo-poster.jpg',
    segundos: 54,
    publicada: '2026-12-06',
    /** Momentos de la promo: salen como botones debajo del video y como «momentos clave» para Google. */
    capitulos: [
      { titulo: 'Corta, anima y publica', desde: 0 },
      { titulo: 'Transiciones y efectos', desde: 8 },
      { titulo: 'Piezas animadas', desde: 20 },
      { titulo: 'Subtítulos y letras', desde: 34 },
      { titulo: 'Todos los formatos', desde: 38 },
      { titulo: 'Tu marca', desde: 46 },
    ],
  },
} as const

export const hayDescarga = Boolean(sitio.descarga || sitio.descargaCompleta)

export const absoluta = (ruta: string) => new URL(ruta, sitio.url).toString()
