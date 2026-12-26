/** Las cabeceras de la web. Las ponen scripts/pages.mjs (en Cloudflare, archivo _headers) y next.config.ts (en Vercel). */
export type Cabeceras = Record<string, string>

export const SEGURIDAD: Cabeceras = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
}

/** Se lee en el navegador y PowerShell lo recibe como texto. */
export const CONECTAR: Cabeceras = { 'Content-Type': 'text/plain; charset=utf-8' }

/** Los clips y las fotos cambian poco. */
export const MEDIOS: Cabeceras = { 'Cache-Control': 'public, max-age=2592000, stale-while-revalidate=86400' }

/** Las copias del sitio (vercel.app, pages.dev): que los buscadores indexen solo primecutpro.app. */
export const COPIA: Cabeceras = { 'X-Robots-Tag': 'noindex, follow' }
