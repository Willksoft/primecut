/**
 * Idiomas de la web. Cada página tiene dos direcciones: en español sin prefijo (/descargar) y en inglés con /en y
 * palabras inglesas (/en/download). Aquí se traducen a las carpetas de app/[lang] (que están en español) y, al abrir
 * una página, se manda a la persona a su idioma: el que eligió con el selector (cookie) o, si no eligió, el de su
 * navegador y su dispositivo (Accept-Language). Los buscadores y los enlaces internos no se redirigen.
 */
import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_IDIOMA, esIdioma, type Idioma } from './lib/i18n'
import { documentoExiste, funcionExiste, tutorialExiste, internaDeAtajo, internaDesdeIngles, ruta } from './lib/rutas'

const ROBOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|headless/i

/** El primer idioma que entendemos de la lista del navegador, por orden de preferencia; cualquier otro, inglés. */
function delNavegador(cabecera: string | null): Idioma | null {
  if (!cabecera) return null
  const pedidos = cabecera
    .split(',')
    .map((parte) => {
      const [etiqueta, ...params] = parte.trim().toLowerCase().split(';')
      const q = params.find((p) => p.trim().startsWith('q='))
      return { idioma: etiqueta.split('-')[0], peso: q ? Number(q.trim().slice(2)) || 0 : 1 }
    })
    .filter((p) => p.idioma && p.peso > 0)
    .sort((a, b) => b.peso - a.peso)
  const primero = pedidos.find((p) => p.idioma === 'es' || p.idioma === 'en')
  if (primero) return primero.idioma as Idioma
  return pedidos.length ? 'en' : null
}

/** Solo se decide el idioma al abrir una página: no en las imágenes, ni en la navegación interna de Next. */
function esAperturaDePagina(req: NextRequest): boolean {
  if (req.method !== 'GET' || req.headers.has('rsc') || req.headers.has('next-router-prefetch')) return false
  if (ROBOT.test(req.headers.get('user-agent') ?? '')) return false
  const destino = req.headers.get('sec-fetch-dest')
  return destino ? destino === 'document' : (req.headers.get('accept') ?? '').includes('text/html')
}

function preferido(req: NextRequest): Idioma | null {
  const elegido = req.cookies.get(COOKIE_IDIOMA)?.value
  if (elegido && esIdioma(elegido)) return elegido
  return delNavegador(req.headers.get('accept-language'))
}

function ir(req: NextRequest, destino: string): NextResponse {
  const url = req.nextUrl.clone()
  url.pathname = destino
  const respuesta = NextResponse.redirect(url, 307)
  respuesta.headers.set('Vary', 'Accept-Language, Cookie')
  return respuesta
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Las carpetas por dentro (/es/…, /en/… ya traducidas por Next): tal cual.
  if (pathname === '/es' || pathname.startsWith('/es/')) return NextResponse.next()
  // La demo web es la interfaz del editor servida desde public/demo (next.config la reescribe a su index.html).
  if (pathname === '/demo' || pathname.startsWith('/demo/')) return NextResponse.next()

  // /privacy, /download…: las direcciones en inglés que piden las tiendas, en el idioma de quien llega.
  const atajo = internaDeAtajo(pathname)
  if (atajo) return ir(req, ruta(preferido(req) ?? 'en', atajo))

  const ingles = pathname === '/en' || pathname.startsWith('/en/')
  const lang: Idioma = ingles ? 'en' : 'es'
  const interna = ingles ? internaDesdeIngles(pathname.slice(3)) : pathname

  if (esAperturaDePagina(req)) {
    const quiere = preferido(req)
    if (quiere && quiere !== lang) return ir(req, ruta(quiere, interna))
  }

  const url = req.nextUrl.clone()
  // Una función que no existe da un 404 de verdad (con Cache Components, notFound() en la página responde 200).
  url.pathname = funcionExiste(interna) && documentoExiste(interna) && tutorialExiste(interna) ? `/${lang}${interna === '/' ? '' : interna}` : `/${lang}/_no-existe`
  return NextResponse.rewrite(url)
}

export const config = {
  // Ni archivos con extensión (imágenes, videos, robots.txt, sitemap.xml, llms.txt) ni lo interno de Next.
  matcher: ['/((?!_next/|_vercel/|api/|.*\\.[a-zA-Z0-9]+$).*)'],
}
