import type { NextConfig } from 'next'

const seguridad = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
]

const nextConfig: NextConfig = {
  // La web vive en web/ dentro del repositorio de la aplicación: que no tome la raíz del repo.
  turbopack: { root: import.meta.dirname },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // La raíz de la web es app/[lang]: las direcciones que no existen usan app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 85],
  },
  // Los atajos en inglés de las tiendas (/privacy, /download…) los resuelve proxy.ts según el idioma.
  // La demo web (la interfaz del editor, construida con tools/demo-web.mjs) es un index.html en public/demo.
  async rewrites() {
    return [{ source: '/demo', destination: '/demo/index.html' }, { source: '/demo/', destination: '/demo/index.html' }]
  },
  async headers() {
    return [
      { source: '/:ruta*', headers: seguridad },
      // primecutpro.vercel.app sigue respondiendo (las copias anteriores a la 1.9.0 buscan ahí las versiones nuevas), pero es una copia del
      // sitio: que los buscadores indexen solo primecutpro.app.
      { source: '/:ruta*', has: [{ type: 'host', value: 'primecutpro.vercel.app' }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
      // Se lee en el navegador y PowerShell lo recibe como texto.
      { source: '/conectar.ps1', headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }] },
      { source: '/media/:archivo*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
    ]
  },
}

export default nextConfig
