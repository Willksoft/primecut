/**
 * Fotos de ejemplo (ui/public/muestras, hechas con IA, de biblioteca-mocks): cuando una pieza no
 * tiene fotos propias enseña estas, para que ninguna tarjeta ni avatar quede vacío.
 */
import { graphicKind } from '../model/graphics'
import { pictures, prepare } from './pictures'
import { arrived } from './stored'
import { publicUrl } from '../publicUrl'

export const PEOPLE = ['mujer-telefono', 'hombre-telefono', 'agente-atencion-mujer', 'agente-atencion-hombre', 'mujer-comprando', 'hombre-comprando', 'profesional-portatil', 'repartidor', 'usuario-movil', 'usuario-portatil', 'mujer-parque', 'hombre-cafeteria']
export const PRODUCTS = ['audifonos', 'cuidado-piel', 'ensalada', 'ramo-flores', 'frutos-rojos', 'naranjas-limones']
export const PLACES = ['lago-montana', 'playa-tropical', 'carretera-otono', 'sendero-bosque', 'calle-cafeterias', 'sala-moderna', 'perro-parque', 'gato-sofa', 'espacio-trabajo', 'amigos-cafeteria']
const FOOD = ['ensalada', 'frutos-rojos', 'naranjas-limones']
const ACTIVE = ['mujer-parque', 'sendero-bosque', 'playa-tropical', 'lago-montana', 'perro-parque', 'amigos-cafeteria']
const LIFE = ['calle-cafeterias', 'amigos-cafeteria', 'playa-tropical', 'mujer-comprando', 'ramo-flores', 'ensalada', 'perro-parque', 'carretera-otono']
export const PHOTOS = [...PEOPLE, ...PRODUCTS, ...PLACES]
/** Caras recortadas, para los avatares. */
export const FACES = Array.from({ length: 13 }, (_, i) => `c${String(i + 1).padStart(2, '0')}`)

const wanted = new Map<string, Promise<void>>()
let waiting = 0

/** Llegan muchas a la vez: se avisa una sola vez por tanda. */
const announce = () => {
  clearTimeout(waiting)
  waiting = setTimeout(arrived, 60) as unknown as number
}

function load(id: string): Promise<void> {
  let task = wanted.get(id)
  if (!task) {
    const [kind, name] = id.split(':')
    const url = publicUrl(`muestras/${kind === 'cara' ? 'caras' : 'fotos'}/${name}.webp`)
    task = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Falta ${url}`)
        return response.blob()
      })
      .then((blob) => createImageBitmap(blob))
      .then(async (image) => {
        pictures.set(id, image)
        await prepare(image)
        announce()
      })
      .catch(() => {
        wanted.delete(id)
      })
    wanted.set(id, task)
  }
  return task
}

/** Mientras se mira qué enseña una pieza: qué foto cae en cada sitio. */
let seen: Map<number, string> | null = null

export function noteSample(index: number, id: string): void {
  if (seen && Number.isInteger(index) && index >= 0 && index < 24 && !seen.has(index)) seen.set(index, id)
}

/** Las fotos de ejemplo que se usan al ejecutar `draw`, en el orden de sus sitios. */
export function samplesIn(draw: () => void): string[] {
  const found = (seen = new Map<number, string>())
  try {
    draw()
  } finally {
    seen = null
  }
  if (!found.size) return []
  const first = found.values().next().value!
  return Array.from({ length: Math.min(12, Math.max(...found.keys()) + 1) }, (_, i) => found.get(i) ?? first)
}

export const isSample = (id: string) => /^(muestra|cara):/.test(id)

/** La imagen de un sitio de una pieza: de la biblioteca o de ejemplo. */
export const picture = (id: string): ImageBitmap | undefined => (isSample(id) ? sample(id) : pictures.get(id))
// Las fotos de la biblioteca propia («mi-img:nombre») las pone `myimages.ts` en `pictures`: se piden igual que cualquier foto.

/** La foto de ejemplo con ese identificador («muestra:nombre» o «cara:c01»); si no ha llegado, se pide. */
export function sample(id: string): ImageBitmap | undefined {
  const image = pictures.get(id)
  if (!image) void load(id)
  return image
}

/** Todas: al arrancar y antes de exportar. */
export async function loadSamples(): Promise<void> {
  await Promise.all([...PHOTOS.map((n) => load(`muestra:${n}`)), ...FACES.map((n) => load(`cara:${n}`))])
}

const seed = (text: string) => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 7)

/** Qué fotos le pegan a una pieza, según de qué va. */
export function photosFor(kind: string): string[] {
  let group = ''
  try {
    group = graphicKind(kind).group
  } catch {
    group = ''
  }
  // Fondos de pantalla y portadas: paisaje, no caras.
  if (/^bd-editsite/.test(kind)) return ['lago-montana']
  if (/lock|wall/.test(kind)) return ['lago-montana', 'playa-tropical', 'carretera-otono']
  if (/menu|food|comida|delivery/.test(kind)) return FOOD
  if (group === 'Productos' || /^(prod|shop)-|prod|cart|price/.test(kind)) return PRODUCTS
  if (group === 'Llamadas' || group === 'Mensajes' || group === 'Notificaciones') return PEOPLE
  if (group === 'Redes') return LIFE
  if (/^cd-/.test(kind)) return ACTIVE
  return PLACES
}

const at = (list: string[], index: number, kind: string) => list[(((index + seed(kind)) % list.length) + list.length) % list.length]

/** Si el texto nombra un producto, su foto va primero. */
const NAMED: [RegExp, string][] = [
  [/aud[ií]fon|auricular/i, 'audifonos'],
  [/s[eé]rum|crema|piel/i, 'cuidado-piel'],
  [/ensalada|men[uú]/i, 'ensalada'],
  [/flor|ramo/i, 'ramo-flores'],
  [/fruto|fresa/i, 'frutos-rojos'],
  [/naranja|jugo/i, 'naranjas-limones'],
]

/** Piezas de un solo producto: todas sus fotos son de él. */
const SINGLE = /^(prod-(turntable|countdown|gift|cart|size|spec|card|hotspots|rating|deal|sale|colors|reviewphoto|hero)|sc-(shop|search))$/

/** La foto de ejemplo número `index` de una pieza; `hint` es lo que dice. */
export function sampleOf(kind: string, index: number, hint = ''): ImageBitmap | undefined {
  const give = (id: string) => {
    noteSample(index, id)
    return sample(id)
  }
  const named = NAMED.find(([words]) => words.test(hint))?.[1]
  if (named && SINGLE.test(kind)) return give(`muestra:${named}`)
  const list = photosFor(kind)
  if (list === PRODUCTS) {
    // En los productos van en orden, empezando por el que se nombra.
    const first = named ? PRODUCTS.indexOf(named) : 0
    return give(`muestra:${PRODUCTS[(((first + index) % PRODUCTS.length) + PRODUCTS.length) % PRODUCTS.length]}`)
  }
  if (named && index === 0) return give(`muestra:${named}`)
  return give(`muestra:${at(list, index, kind)}`)
}

/** El avatar de ejemplo número `index`; dos nombres distintos no llevan la misma cara. */
export const faceId = (kind: string, index: number, name = '') => `cara:${at(FACES, name ? seed(name) + index : index, kind)}`
export const faceOf = (kind: string, index: number, name = ''): ImageBitmap | undefined => sample(faceId(kind, index, name))
