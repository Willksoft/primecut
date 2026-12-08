/** La foto de muestra de las miniaturas (efectos, filtros, transiciones, animaciones). */
import portrait from '../assets/muestra.jpg'
import { publicUrl } from '../publicUrl'

/** Las fichas son cuadradas. */
export const SIDE = 128

const samples: OffscreenCanvas[] = []
const photo = new Image()
export const loaded = new Promise<void>((resolve) => {
  photo.onload = () => resolve()
  photo.onerror = () => resolve()
})
photo.src = portrait
const other = new Image()
other.src = publicUrl('muestras/fotos/playa-tropical.webp')

/**
 * La foto tal cual y, para ver las transiciones, otra distinta.
 * Mientras carga se ve negro.
 */
export function sample(which: 0 | 1): OffscreenCanvas {
  if (samples[which]) return samples[which]
  const canvas = new OffscreenCanvas(SIDE, SIDE)
  const g = canvas.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, SIDE, SIDE)
  if (!photo.naturalWidth) return canvas
  if (which) {
    // La otra es un paisaje: así se entiende de cuál a cuál se pasa.
    if (!other.naturalWidth) return canvas
    const side = Math.min(other.naturalWidth, other.naturalHeight)
    g.drawImage(other, (other.naturalWidth - side) / 2, (other.naturalHeight - side) / 2, side, side, 0, 0, SIDE, SIDE)
  } else g.drawImage(photo, 0, 0, SIDE, SIDE)
  return (samples[which] = canvas)
}
