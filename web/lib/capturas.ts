/**
 * Capturas de la aplicación. Se importan de forma estática para que Next.js sepa su tamaño y genere el
 * desenfoque de carga. Para cambiar una, sustituye el archivo en `capturas/` (ver `capturas/LEEME.md`).
 */
import interfaz from '@/capturas/interfaz.webp'
import interfazMovil from '@/capturas/interfaz-movil.webp'
import timeline from '@/capturas/timeline.webp'
import catalogo from '@/capturas/catalogo.webp'
import exportar from '@/capturas/exportar.webp'
import escenaProducto from '@/capturas/escena-producto.webp'
import escenaSubtitulos from '@/capturas/escena-subtitulos.webp'
import subtitulos from '@/capturas/subtitulos.webp'
import escenaPublicacion from '@/capturas/escena-publicacion.webp'
import escenaNoir from '@/capturas/escena-noir.webp'
import escenaVideo from '@/capturas/escena-video.webp'
import escenaFormatos from '@/capturas/escena-formatos.webp'
import escenaCierre from '@/capturas/escena-cierre.webp'

export const capturas = {
  interfaz,
  interfazMovil,
  timeline,
  catalogo,
  exportar,
  escenaProducto,
  escenaSubtitulos,
  subtitulos,
  escenaPublicacion,
  escenaNoir,
  escenaVideo,
  escenaFormatos,
  escenaCierre,
}

export type Captura = keyof typeof capturas
