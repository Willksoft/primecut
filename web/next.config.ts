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
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 85],
  },
  // Las direcciones en inglés que suelen pedir las tiendas de aplicaciones llevan a las páginas en español.
  async redirects() {
    return [
      ['/download', '/descargar'],
      ['/privacy', '/privacidad'],
      ['/privacy-policy', '/privacidad'],
      ['/terms', '/terminos'],
      ['/support', '/soporte'],
      ['/contact', '/contacto'],
      ['/changelog', '/novedades'],
    ].map(([source, destination]) => ({ source, destination, permanent: true }))
  },
  // La demo web (la interfaz del editor, construida con tools/demo-web.mjs) es un index.html en public/demo.
  async rewrites() {
    return [{ source: '/demo', destination: '/demo/index.html' }, { source: '/demo/', destination: '/demo/index.html' }]
  },
  async headers() {
    return [
      { source: '/:ruta*', headers: seguridad },
      { source: '/media/:archivo*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
    ]
  },
}

export default nextConfig
