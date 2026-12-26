/**
 * Videos y sonidos a trozos (cabecera Range). Cloudflare Pages siempre manda el archivo entero, y Safari y los iPhone no
 * reproducen un video si el servidor no sabe darle solo una parte. Lo usa functions/_middleware.ts.
 */

/** Los archivos que se piden a trozos. scripts/pages.mjs hace que pasen por la función. */
export const POR_TROZOS = ['.mp4', '.webm', '.mov', '.mp3', '.m4a', '.wav', '.ogg']

export const vaPorTrozos = (camino: string) => POR_TROZOS.some((e) => camino.endsWith(e))

/** De `bytes=0-99`, `bytes=100-` o `bytes=-50` a sus dos extremos; 'mal' si no caben en el archivo y null si no se entiende. */
export function extremos(rango: string, total: number): [number, number] | 'mal' | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(rango.trim())
  if (!m || (!m[1] && !m[2])) return null
  const desde = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]))
  const hasta = m[1] && m[2] ? Math.min(Number(m[2]), total - 1) : total - 1
  if (m[1] && m[2] && Number(m[2]) < desde) return null
  return desde < total ? [desde, hasta] : 'mal'
}

/** La respuesta con el archivo entero, recortada a lo que pidió el navegador. */
export async function aTrozos(peticion: Request, entera: Response): Promise<Response> {
  if (entera.status !== 200) return entera
  const headers = new Headers(entera.headers)
  headers.set('Accept-Ranges', 'bytes')
  const rango = peticion.headers.get('range')
  // Con If-Range, el trozo solo vale si el archivo sigue siendo el mismo.
  const condicion = peticion.headers.get('if-range')
  if (peticion.method !== 'GET' || !rango || (condicion && condicion !== headers.get('etag'))) return new Response(entera.body, { status: 200, headers })

  const datos = await entera.arrayBuffer()
  const total = datos.byteLength
  const trozo = extremos(rango, total)
  if (!trozo) {
    headers.set('Content-Length', String(total))
    return new Response(datos, { status: 200, headers })
  }
  if (trozo === 'mal') return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } })
  const [desde, hasta] = trozo
  headers.set('Content-Range', `bytes ${desde}-${hasta}/${total}`)
  headers.set('Content-Length', String(hasta - desde + 1))
  return new Response(datos.slice(desde, hasta + 1), { status: 206, headers })
}
