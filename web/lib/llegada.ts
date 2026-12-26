/**
 * A dónde va quien abre una dirección de la web. En español no llevan prefijo (/descargar) y en inglés van con /en y sus
 * propias palabras (/en/download). Al abrir una página se manda a la persona a su idioma: el que eligió con el selector
 * (cookie) o, si no eligió, el de su navegador (Accept-Language). Los buscadores y los enlaces internos no se redirigen.
 *
 * Lo usan functions/_middleware.ts (Cloudflare Pages, donde está la web) y proxy.ts (la copia de Vercel).
 */
import { COOKIE_IDIOMA, esIdioma, type Idioma } from './i18n'
import { internaDeAtajo, internaDesdeIngles, ruta } from './rutas'

const ROBOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|headless/i

export type Peticion = { metodo: string; camino: string; cabeceras: Headers }
export type Destino = { camino: string; estado: 307 | 308 }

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
  const primero = pedidos.find((p) => esIdioma(p.idioma))
  if (primero) return primero.idioma as Idioma
  return pedidos.length ? 'en' : null
}

function preferido(cabeceras: Headers): Idioma | null {
  const galletas = (cabeceras.get('cookie') ?? '').split(';').map((g) => g.trim())
  const elegido = galletas.find((g) => g.startsWith(`${COOKIE_IDIOMA}=`))?.slice(COOKIE_IDIOMA.length + 1)
  if (elegido && esIdioma(elegido)) return elegido
  return delNavegador(cabeceras.get('accept-language'))
}

/** Solo se decide el idioma al abrir una página: no en las imágenes, ni en la navegación interna de Next. */
function esAperturaDePagina({ metodo, cabeceras }: Peticion): boolean {
  if (metodo !== 'GET' || cabeceras.has('rsc') || cabeceras.has('next-router-prefetch')) return false
  if (ROBOT.test(cabeceras.get('user-agent') ?? '')) return false
  const destino = cabeceras.get('sec-fetch-dest')
  return destino ? destino === 'document' : (cabeceras.get('accept') ?? '').includes('text/html')
}

/** La dirección a la que hay que mandar a quien llega, o null si la que pidió es la suya. */
export function destinoDe(peticion: Peticion): Destino | null {
  const { camino, cabeceras } = peticion
  if (camino === '/demo' || camino.startsWith('/demo/')) return null

  // /es/descargar: el español vive en la raíz.
  if (camino === '/es' || camino.startsWith('/es/')) return { camino: camino.replace(/^\/es\/*/, '/'), estado: 308 }

  // /privacy, /download…: las direcciones en inglés que piden las tiendas, en el idioma de quien llega.
  const atajo = internaDeAtajo(camino)
  if (atajo) return { camino: ruta(preferido(cabeceras) ?? 'en', atajo), estado: 307 }

  const ingles = camino === '/en' || camino.startsWith('/en/')
  const lang: Idioma = ingles ? 'en' : 'es'
  const interna = ingles ? internaDesdeIngles(camino.slice(3)) : camino

  if (esAperturaDePagina(peticion)) {
    const quiere = preferido(cabeceras)
    if (quiere && quiere !== lang) return { camino: ruta(quiere, interna), estado: 307 }
  }

  // /en/descargar: en inglés, pero con la palabra en español.
  const bien = ruta(lang, interna)
  return ingles && bien !== camino ? { camino: bien, estado: 308 } : null
}
