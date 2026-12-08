import type { Idioma } from './i18n'

/**
 * Datos del sitio: dirección, versión y enlaces de descarga.
 *
 * Los enlaces de descarga se ponen con variables de entorno en Vercel (Settings → Environment Variables),
 * sin tocar el código:
 *   NEXT_PUBLIC_DESCARGA_URL           instalador normal (necesita FFmpeg)
 *   NEXT_PUBLIC_DESCARGA_COMPLETA_URL  instalador con FFmpeg dentro (unos 325 MB)
 *   NEXT_PUBLIC_SITE_URL               otra dirección pública (si no, https://primecutpro.app en producción)
 */

/** Dominio propio (en Cloudflare, apuntando a Vercel). primecutpro.vercel.app sigue respondiendo: la app busca
 *  ahí las versiones nuevas, así que no se redirige. */
const DOMINIO = 'https://primecutpro.app'

function direccion(): string {
  const propia = process.env.NEXT_PUBLIC_SITE_URL
  if (propia) return propia.replace(/\/$/, '')
  if (process.env.VERCEL_ENV === 'production') return DOMINIO
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}

const REPOSITORIO = 'https://github.com/Willksoft/primecut'
const RELEASES = `${REPOSITORIO}/releases`
const VERSION = '1.6.0'
/** Un paquete de Mac o Linux del release de esta versión: los arma GitHub Actions y llevan la versión en el nombre. */
const paquete = (nombre: string) => `${RELEASES}/download/v${VERSION}/PrimeCutPro-${VERSION}-${nombre}`

export const sitio = {
  nombre: 'Prime Cut Pro',
  lema: 'Dale vida a tus ideas',
  descripcion:
    'Editor de video gratis para Windows. Corta rápido y crea videos animados con 921 piezas y 58 plantillas. Sin cuenta y sin nube.',
  url: direccion(),
  idioma: 'es',
  locale: 'es_419',
  version: VERSION,
  sistemas: 'Windows 10 y 11 de 64 bits',
  // Sin variable, el instalador del último release de GitHub (el repositorio es público).
  descarga: process.env.NEXT_PUBLIC_DESCARGA_URL || `${RELEASES}/latest/download/PrimeCutPro-Setup.exe`,
  descargaCompleta: process.env.NEXT_PUBLIC_DESCARGA_COMPLETA_URL || `${RELEASES}/latest/download/PrimeCutPro-Setup-completo.exe`,
  /** La página del último release: los dos instaladores y lo que cambió. */
  releases: `${RELEASES}/latest`,
  /** Mac y Linux (en pruebas): los paquetes de este release. */
  paquetes: {
    macArm: paquete('mac-arm64.dmg'),
    macIntel: paquete('mac-x64.dmg'),
    appImage: paquete('linux-x86_64.AppImage'),
    appImageArm: paquete('linux-arm64.AppImage'),
    deb: paquete('linux-amd64.deb'),
    debArm: paquete('linux-arm64.deb'),
  },
  /** El código, abierto con licencia MIT (salvo el material de terceros de AVISOS-DE-TERCEROS.md). */
  repositorio: REPOSITORIO,
  avisosTerceros: `${REPOSITORIO}/blob/main/AVISOS-DE-TERCEROS.md`,
  tamanoCompleto: '325 MB',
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
    tamanoCompleto: '325 MB',
  },
} as const

export const sitioDe = (lang: Idioma) => ({ ...sitio, ...traducido[lang] })

export const hayDescarga = Boolean(sitio.descarga || sitio.descargaCompleta)

export const absoluta = (ruta: string) => new URL(ruta, sitio.url).toString()
