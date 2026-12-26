import type { NextConfig } from 'next'
import { CONECTAR, COPIA, MEDIOS, SEGURIDAD, type Cabeceras } from './lib/cabeceras'

const lista = (cabeceras: Cabeceras) => Object.entries(cabeceras).map(([key, value]) => ({ key, value }))

/** Cloudflare Pages, donde está la web: se construye entera como archivos y scripts/pages.mjs le pone lo suyo. */
const enCloudflare = Boolean(process.env.CF_PAGES)

/** La copia de Vercel (y `next start` en local), donde las cabeceras y la demo las sirve Next. */
const conServidor: NextConfig = {
  // La demo web (la interfaz del editor, construida con tools/demo-web.mjs) es un index.html en public/demo.
  async rewrites() {
    return [{ source: '/demo', destination: '/demo/index.html' }]
  },
  async headers() {
    return [
      { source: '/:ruta*', headers: lista(SEGURIDAD) },
      // primecutpro.vercel.app sigue respondiendo: las copias anteriores a la 1.9.0 buscan ahí las versiones nuevas.
      { source: '/:ruta*', has: [{ type: 'host', value: 'primecutpro.vercel.app' }], headers: lista(COPIA) },
      { source: '/conectar.ps1', headers: lista(CONECTAR) },
      { source: '/media/:archivo*', headers: lista(MEDIOS) },
    ]
  },
}

const nextConfig: NextConfig = {
  // La web vive en web/ dentro del repositorio de la aplicación: que no tome la raíz del repo.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  // Hay dos marcos, app/(es) y app/(en): las direcciones que no existen usan app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  ...(enCloudflare ? { output: 'export' } : conServidor),
}

export default nextConfig
