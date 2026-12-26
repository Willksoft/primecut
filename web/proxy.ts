/** El idioma de quien llega, en la copia de la web que sigue en Vercel. En Cloudflare lo hace functions/_middleware.ts. */
import { NextResponse, type NextRequest } from 'next/server'
import { destinoDe } from './lib/llegada'

export function proxy(req: NextRequest) {
  const destino = destinoDe({ metodo: req.method, camino: req.nextUrl.pathname, cabeceras: req.headers })
  if (!destino) return NextResponse.next()
  const url = req.nextUrl.clone()
  url.pathname = destino.camino
  const respuesta = NextResponse.redirect(url, destino.estado)
  respuesta.headers.set('Vary', 'Accept-Language, Cookie')
  return respuesta
}

export const config = {
  // Ni archivos con extensión (imágenes, videos, robots.txt, sitemap.xml, llms.txt) ni lo interno de Next.
  matcher: ['/((?!_next/|_vercel/|api/|.*\\.[a-zA-Z0-9]+$).*)'],
}
