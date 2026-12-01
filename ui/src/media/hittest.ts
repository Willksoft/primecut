/** Qué texto o forma hay bajo un punto del visor: para soltar algo encima. */
import { titleAt } from '../model/fxanim'
import { currentComposition, player, useStore } from '../store'
import { drawTitle } from './titles'

/**
 * La capa de más arriba que pinta algo en (x, y), en fracciones del cuadro. Solo textos y formas.
 * `frame`: medidas del cuadro, para probar a un tamaño pequeño.
 */
export function drawnAt(x: number, y: number, frame: { width: number; height: number }): number | null {
  const { items } = useStore.getState()
  const size = { width: 384, height: Math.max(2, Math.round((384 * frame.height) / frame.width)) }
  const test = new OffscreenCanvas(size.width, size.height)
  const g = test.getContext('2d', { willReadFrequently: true })!
  const time = player.time
  const layers = currentComposition()
    .tracks.flat()
    .filter((l) => l.at <= time + 0.002 && time < l.at + (l.to - l.from) / (l.speed ?? 1) + 0.002)
  // De arriba abajo: la primera que pinte el punto es la que se ve.
  const above = items
    .filter((i) => i.title && !i.title.graphic && !i.hidden && i.lane > 0 && time >= i.at && time < i.at + i.to - i.from)
    .sort((a, b) => b.lane - a.lane)
  for (const item of above) {
    const layer = layers.filter((l) => l.clipId === item.id).sort((a, b) => b.at - a.at)[0]
    const inside = time - item.at
    const geometry = layer ? (layer.keyed ? layer.keyed(time - layer.at).geometry : layer.geometry) : { x: 0.5, y: 0.5, width: 1, height: 1, rotate: 0 }
    const picture = drawTitle(titleAt(item.title!, inside), size, { time: inside, length: item.to - item.from })
    g.clearRect(0, 0, size.width, size.height)
    g.save()
    g.translate(geometry.x * size.width, geometry.y * size.height)
    g.rotate((geometry.rotate * Math.PI) / 180)
    g.drawImage(picture, (-geometry.width * size.width) / 2, (-geometry.height * size.height) / 2, geometry.width * size.width, geometry.height * size.height)
    g.restore()
    // Con un poco de margen: las letras son finas.
    const left = Math.max(0, Math.round(x * size.width) - 4)
    const top = Math.max(0, Math.round(y * size.height) - 4)
    const around = g.getImageData(left, top, 9, 9).data
    for (let i = 3; i < around.length; i += 4) if (around[i] > 40) return item.id
  }
  return null
}
