/** Miniaturas de textos, formas y gráficos para el timeline. Se dibujan una vez. */
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import { drawTitle, fontsReady } from './titles'

const HIGH = 72
const cache = new Map<string, OffscreenCanvas>()
// Con la letra ya cargada se vuelven a dibujar.
void fontsReady.then(() => cache.clear())

export const forgetThumbnails = () => cache.clear()

export function thumbnailOf(title: Title, canvas: Size): OffscreenCanvas {
  const width = Math.max(16, Math.round((HIGH * canvas.width) / canvas.height))
  const key = JSON.stringify([title, width])
  const known = cache.get(key)
  if (known) return known
  // Una miniatura se ve quieta: sin entrada, salida ni bucle (tampoco los animadores que no paran).
  const still: Title = { ...title, animIn: undefined, animOut: undefined, animLoop: undefined, animEmphasis: undefined, ...(title.animators?.some((a) => a.cycle) ? { animators: title.animators.filter((a) => !a.cycle) } : {}) }
  const drawn = drawTitle(still, { width: width * 2, height: HIGH * 2 }, { time: 3, length: 6 })
  const image = new OffscreenCanvas(width, HIGH)
  const g = image.getContext('2d')!
  g.drawImage(drawn, 0, 0, width, HIGH)
  if (cache.size > 300) cache.clear()
  cache.set(key, image)
  return image
}
