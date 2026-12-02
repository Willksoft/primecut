/**
 * Las fotos de la biblioteca propia (ver model/mylibrary.ts): llegan como datos dentro del archivo, se abren una vez y quedan
 * en `pictures` con el identificador «mi-img:nombre», para que una forma o una pieza las pida igual que cualquier foto.
 */
import type { MyImage } from '../model/mylibrary'
import { pictures, prepare } from './pictures'
import { arrived } from './stored'

const PREFIX = 'mi-img:'
/** Lo que ya se abrió, para no repetirlo si la lista no cambia. */
const opened = new Map<string, string>()

export async function registerMyImages(list: MyImage[]): Promise<void> {
  const wanted = new Set(list.map((i) => `${PREFIX}${i.id}`))
  for (const id of [...opened.keys()]) {
    if (!wanted.has(id)) {
      pictures.delete(id)
      opened.delete(id)
    }
  }
  let changed = false
  for (const image of list) {
    const id = `${PREFIX}${image.id}`
    if (opened.get(id) === image.data && pictures.has(id)) continue
    try {
      const blob = await (await fetch(image.data)).blob()
      const bitmap = await createImageBitmap(blob)
      pictures.set(id, bitmap)
      await prepare(bitmap)
      opened.set(id, image.data)
      changed = true
    } catch {
      // Una foto dañada no frena a las demás.
    }
  }
  if (changed) arrived()
}
