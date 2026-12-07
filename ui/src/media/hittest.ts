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

/** Dónde pone la composición el dibujo de una capa en ese instante: centro y tamaño, en fracciones del cuadro, y giro. */
export function layerGeometry(id: number, time: number) {
  const layer = currentComposition()
    .tracks.flat()
    .filter((l) => l.clipId === id && l.at <= time + 0.002)
    .sort((a, b) => b.at - a.at)[0]
  return layer ? (layer.keyed ? layer.keyed(time - layer.at).geometry : layer.geometry) : { x: 0.5, y: 0.5, width: 1, height: 1, rotate: 0 }
}

/** Dónde está lo que pinta una capa de texto, forma o pieza: su caja, en fracciones del cuadro, y lo que está girada. */
export interface LayerBox {
  x: number
  y: number
  width: number
  height: number
  rotate: number
}

/**
 * La caja que rodea lo dibujado de una capa en el instante del cursor (sin los márgenes vacíos de su imagen): sirve
 * para poner los tiradores de selección en el visor. Null si ahora no pinta nada.
 */
export function layerBox(id: number, frame: { width: number; height: number }): LayerBox | null {
  const item = useStore.getState().items.find((i) => i.id === id)
  const time = player.time
  if (!item?.title || item.hidden || time < item.at || time >= item.at + item.to - item.from) return null
  const size = { width: 384, height: Math.max(2, Math.round((384 * frame.height) / frame.width)) }
  const geometry = layerGeometry(id, time)
  const inside = time - item.at
  const picture = drawTitle(titleAt(item.title, inside), size, { time: inside, length: item.to - item.from })
  const g = new OffscreenCanvas(size.width, size.height).getContext('2d', { willReadFrequently: true })!
  g.drawImage(picture, 0, 0)
  const data = g.getImageData(0, 0, size.width, size.height).data
  let [left, top, right, bottom] = [size.width, size.height, -1, -1]
  for (let y = 0; y < size.height; y++)
    for (let x = 0; x < size.width; x++)
      if (data[(y * size.width + x) * 4 + 3] > 24) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
  if (right < left) return null
  // Del dibujo entero al cuadro: se escala con la capa y se gira alrededor de su centro.
  const [u0, v0, u1, v1] = [left / size.width, top / size.height, (right + 1) / size.width, (bottom + 1) / size.height]
  const angle = (geometry.rotate * Math.PI) / 180
  const ox = ((u0 + u1) / 2 - 0.5) * geometry.width * frame.width
  const oy = ((v0 + v1) / 2 - 0.5) * geometry.height * frame.height
  const cx = geometry.x * frame.width + ox * Math.cos(angle) - oy * Math.sin(angle)
  const cy = geometry.y * frame.height + ox * Math.sin(angle) + oy * Math.cos(angle)
  return {
    x: cx / frame.width,
    y: cy / frame.height,
    width: ((u1 - u0) * geometry.width * frame.width) / frame.width,
    height: ((v1 - v0) * geometry.height * frame.height) / frame.height,
    rotate: geometry.rotate,
  }
}
