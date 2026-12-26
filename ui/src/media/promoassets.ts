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

function load(key: string, url: string, resizeWidth?: number): Promise<void> {
  let task = wanted.get(key)
  if (!task) {
    task = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Falta ${url}`)
        return response.blob()
      })
      .then((blob) => (resizeWidth ? createImageBitmap(blob, { resizeWidth, resizeQuality: 'high' }) : createImageBitmap(blob)))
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

/** Hasta este ancho en pantalla (la ficha de una plantilla) basta la copia pequeña: entera, cada foto ocupa 18 MB. */
const SMALL = 480
const COPY = 640

/** La foto de la interfaz con ese nombre; `wide`, los píxeles de ancho a los que se verá entera. */
export function shot(name: string, wide: number): ImageBitmap | undefined {
  const url = publicUrl(`promo/app/${name}.webp`)
  const [full, copy] = [`app:${name}`, `app-mini:${name}`]
  const image = ready.get(full)
  if (image) return image
  if (wide > SMALL) void load(full, url)
  else if (!ready.has(copy)) void load(copy, url, COPY)
  return ready.get(copy)
}

export const mock = (name: string): ImageBitmap | undefined => sample(`muestra:${name}`)

const everything = () => Promise.all([loadSamples(), ...SHOTS.map((n) => load(`app:${n}`, publicUrl(`promo/app/${n}.webp`)))])

let warmed = false
/** Al dibujar la primera escena se pide todo, para que al reproducir no falte nada; en una ficha pequeña, solo lo que enseña. */
export function warm(p: { s: number; W: number }): void {
  if (warmed || p.W * p.s <= SMALL) return
  warmed = true
  void everything()
}

/** Antes de exportar: todo cargado, para que ningún cuadro salga a medias. */
export async function loadPromoIn(data: unknown): Promise<void> {
  if (!/"kind":"p[cn]-/.test(JSON.stringify(data) ?? '')) return
  await everything()
}
