import type { Idioma } from './i18n'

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
    'Editor de video gratis para Windows. Corta rápido y crea videos animados con 921 piezas y 58 plantillas. Sin cuenta y sin nube.',
  url: direccion(),
  idioma: 'es',
  locale: 'es_419',
  version: '1.3.0',
  sistemas: 'Windows 10 y 11 de 64 bits',
  descarga: process.env.NEXT_PUBLIC_DESCARGA_URL || '',
  descargaCompleta: process.env.NEXT_PUBLIC_DESCARGA_COMPLETA_URL || '',
  tamanoCompleto: '220 MB',
  /** Quien publica Prime Cut Pro y responde de él. */
  titular: 'Willksoft',
  correo: 'willksoft@gmail.com',
} as const

/** Lo que cambia con el idioma: `sitioDe('en').lema`. */
const traducido = {
  es: { lema: sitio.lema, descripcion: sitio.descripcion, sistemas: sitio.sistemas, tamanoCompleto: sitio.tamanoCompleto },
  en: {
    lema: 'Bring your ideas to life',
    descripcion:
      'Free video editor for Windows. Cut fast and make animated videos with 921 animated pieces and 58 templates. No account, no cloud.',
    sistemas: 'Windows 10 and 11, 64-bit',
    tamanoCompleto: '220 MB',
  },
} as const

export const sitioDe = (lang: Idioma) => ({ ...sitio, ...traducido[lang] })

export const hayDescarga = Boolean(sitio.descarga || sitio.descargaCompleta)

export const absoluta = (ruta: string) => new URL(ruta, sitio.url).toString()
