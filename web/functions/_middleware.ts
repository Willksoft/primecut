/**
 * Lo único que se decide al vuelo en Cloudflare Pages: el idioma de quien llega (lib/llegada) y los videos a trozos
 * (lib/trozos). Todo lo demás son archivos, y ni pasan por aquí: están en _routes.json, que escribe scripts/pages.mjs.
 */
import { destinoDe } from '../lib/llegada'
import { aTrozos, vaPorTrozos } from '../lib/trozos'

/** Lo que se usa del contexto que da Cloudflare. */
type Contexto = { request: Request; next: () => Promise<Response> }

const saltar = (url: URL, estado: number) =>
  new Response(null, { status: estado, headers: { Location: url.toString(), Vary: 'Accept-Language, Cookie', 'Cache-Control': 'no-store' } })

export async function onRequest({ request, next }: Contexto): Promise<Response> {
  const url = new URL(request.url)
  // Una sola dirección para el sitio: sin www.
  if (url.hostname.startsWith('www.')) {
    url.hostname = url.hostname.slice(4)
    return saltar(url, 308)
  }
  if (vaPorTrozos(url.pathname)) return aTrozos(request, await next())
  const destino = destinoDe({ metodo: request.method, camino: url.pathname, cabeceras: request.headers })
  if (!destino) return next()
  url.pathname = destino.camino
  return saltar(url, destino.estado)
}
