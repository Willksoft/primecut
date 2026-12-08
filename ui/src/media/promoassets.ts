/**
 * Lo que enseña la promo: fotos de la interfaz real (ui/public/promo/app, se toman con
 * `--selftest promo`) y fotos de ejemplo de biblioteca-mocks. Se cargan al usarse.
 */
import type { drawGraphic } from './graphics'
import { loadSamples, sample } from './samples'
import { arrived } from './stored'
import { publicUrl } from '../publicUrl'

/** Para dibujar piezas de verdad dentro de otra sin que los módulos se importen en círculo. */
export const nested: { draw?: typeof drawGraphic } = {}

export const SHOTS = [
  'medios', 'antes', 'cortado', 'elegido', 'quitado', 'exportar', 'plantilla', 'inicio', 'animar', 'color', 'audio', 'sonido',
  'p-productos', 'p-carruseles', 'p-cristal', 'p-datos', 'p-transiciones', 'p-efectos', 'p-luts', 'p-formas', 'p-textos', 'p-sonidos',
]

const ready = new Map<string, ImageBitmap>()
const wanted = new Map<string, Promise<void>>()
let waiting = 0

/** Llegan muchas a la vez: se avisa una sola vez por tanda. */
const announce = () => {
  clearTimeout(waiting)
  waiting = setTimeout(arrived, 60) as unknown as number
}

function load(key: string, url: string): Promise<void> {
  let task = wanted.get(key)
  if (!task) {
    task = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Falta ${url}`)
        return response.blob()
      })
      .then((blob) => createImageBitmap(blob))
      .then((image) => {
        ready.set(key, image)
        announce()
      })
      .catch(() => {
        wanted.delete(key)
      })
    wanted.set(key, task)
  }
  return task
}

export function shot(name: string): ImageBitmap | undefined {
  const key = `app:${name}`
  if (!ready.has(key)) void load(key, publicUrl(`promo/app/${name}.webp`))
  return ready.get(key)
}

export const mock = (name: string): ImageBitmap | undefined => sample(`muestra:${name}`)

const everything = () => Promise.all([loadSamples(), ...SHOTS.map((n) => load(`app:${n}`, publicUrl(`promo/app/${n}.webp`)))])

let warmed = false
/** Al dibujar la primera escena se pide todo: las piezas que van dentro buscan sus fotos sin pedirlas. */
export function warm(): void {
  if (warmed) return
  warmed = true
  void everything()
}

/** Antes de exportar: todo cargado, para que ningún cuadro salga a medias. */
export async function loadPromoIn(data: unknown): Promise<void> {
  if (!/"kind":"p[cn]-/.test(JSON.stringify(data) ?? '')) return
  await everything()
}
