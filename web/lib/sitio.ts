import type { Idioma } from './i18n'

/**
 * Datos del sitio: dirección, versión y enlaces de descarga.
 *
 * Los enlaces de descarga se ponen con variables de entorno en Vercel (Settings → Environment Variables),
 * sin tocar el código:
 *   NEXT_PUBLIC_DESCARGA_URL           el instalador (lleva FFmpeg dentro; unos 241 MB)
 *   NEXT_PUBLIC_SITE_URL               otra dirección pública (si no, https://primecutpro.app en producción)
 */

/** Dominio propio (en Cloudflare, apuntando a Vercel). primecutpro.vercel.app sigue respondiendo: las
 *  copias anteriores a la 1.9.0 buscan ahí las versiones nuevas, así que no se redirige. */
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
const VERSION = '1.9.1'
/** Un paquete de Mac o Linux del release de esta versión: los arma GitHub Actions y llevan la versión en el nombre. */
const paquete = (nombre: string) => `${RELEASES}/download/v${VERSION}/PrimeCutPro-${VERSION}-${nombre}`

export const sitio = {
  nombre: 'Prime Cut Pro',
  lema: 'Dale vida a tus ideas',
  descripcion:
    'Motion graphics gratis para Windows: 940 piezas animadas, 59 plantillas, 3D, plugins y agentes de IA. Sin cuenta y sin nube.',
  url: direccion(),
  idioma: 'es',
  locale: 'es_419',
  version: VERSION,
  sistemas: 'Windows 10 y 11 de 64 bits',
  // Sin variable, el instalador del último release de GitHub (el repositorio es público).
  descarga: process.env.NEXT_PUBLIC_DESCARGA_URL || `${RELEASES}/latest/download/PrimeCutPro-Setup.exe`,
  /** La ficha de la Microsoft Store (pública desde el 2026-12-23): esa copia la firma Microsoft y se actualiza sola. */
  tienda: 'https://apps.microsoft.com/detail/9MX0FSRC4MQQ',
  /** La página del último release: el instalador y lo que cambió. */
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
  tamano: '241 MB',
  /** Quien publica Prime Cut Pro y responde de él. */
  titular: 'Willksoft',
  correo: 'willksoft@gmail.com',
} as const

/** Lo que cambia con el idioma: `sitioDe('en').lema`. */
const traducido = {
  es: { lema: sitio.lema, descripcion: sitio.descripcion, sistemas: sitio.sistemas, tamano: sitio.tamano },
  en: {
    lema: 'Bring your ideas to life',
    descripcion:
      'Free motion graphics for Windows: 940 animated pieces, 59 templates, 3D, plugins, and AI agents. No account, no cloud.',
    sistemas: 'Windows 10 and 11, 64-bit',
    tamano: '241 MB',
  },
} as const

export const sitioDe = (lang: Idioma) => ({ ...sitio, ...traducido[lang] })

export const hayDescarga = Boolean(sitio.descarga)

export const absoluta = (ruta: string) => new URL(ruta, sitio.url).toString()
