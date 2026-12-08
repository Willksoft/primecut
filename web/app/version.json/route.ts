import { versiones } from '@/lib/novedades'
import { absoluta, sitio } from '@/lib/sitio'

/**
 * Lo que la aplicación instalada pregunta al abrir (una vez al día) para avisar de una versión nueva.
 * Sale de la última versión publicada de «Novedades»: no hay que tocar nada más al sacar un instalador.
 * Sin datos dinámicos, así que se genera al construir la web y se sirve como archivo.
 */
export function GET() {
  const ultima = versiones.find((v) => v.fecha) ?? versiones[0]
  return Response.json({
    version: ultima.numero,
    fecha: ultima.fecha ?? null,
    cambios: ultima.cambios,
    // La página del release: ahí se elige el instalador normal o el completo (con FFmpeg).
    descarga: sitio.releases,
    novedades: absoluta('/novedades'),
  })
}
