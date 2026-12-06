/**
 * Letras del catálogo libre (Fontsource: las de Google Fonts y más, todas de uso comercial).
 * Cada una se baja la primera vez que se ve o se usa y queda guardada en el equipo.
 */
import { OWN_FONT, parseWebFont, webFontId, webWeightsIn } from '../model/title'
import { loadOwnFont } from './ownfonts'
import { arrived, stored } from './stored'

const LIST = 'https://api.fontsource.org/v1/fonts'
const FILES = 'https://cdn.jsdelivr.net/fontsource/fonts'

export interface CatalogFont {
  /** Identificador que se guarda en el texto. */
  value: string
  name: string
  group: string
  /** En las instaladas: los pesos y la cursiva que trae de verdad. */
  weights?: number[]
  italic?: boolean
  /** En las de los proyectos listos: cuáles la usan. */
  projects?: string[]
}

const GROUPS: Record<string, string> = {
  'sans-serif': 'Sin remates',
  serif: 'Con remates',
  display: 'De título',
  handwriting: 'A mano',
  monospace: 'Máquina de escribir',
}

interface Listed {
  id: string
  family: string
  subsets: string[]
  defSubset: string
  weights: number[]
  styles: string[]
  category: string
}

const nearest = (weights: number[], wanted: number) => [...weights].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0]

let catalog: Promise<CatalogFont[]> | null = null

/** Todas las del catálogo, por nombre. */
export function fontCatalog(): Promise<CatalogFont[]> {
  catalog ??= stored(LIST, 'el catálogo de letras', true)
    .then((r) => r.json() as Promise<Listed[]>)
    .then((list) =>
      list
        // Las de iconos no sirven para escribir.
        .filter((f) => f.category !== 'icons' && f.weights?.length && f.styles?.includes('normal'))
        .map((f) => {
          const subset = f.subsets.includes('latin') ? 'latin' : f.defSubset
          const value = webFontId({ id: f.id, subset, regular: nearest(f.weights, 400), bold: nearest(f.weights, 700), name: f.family })
          return { value, name: f.family, group: GROUPS[f.category] ?? 'Otras' }
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    )
    .catch((e) => {
      // Al volver la conexión se puede reintentar.
      catalog = null
      throw e
    })
  return catalog
}

const loading = new Map<string, Promise<void>>()
function face(id: string, subset: string, weight: number, as: number, style: 'normal' | 'italic' = 'normal'): Promise<void> {
  const key = `${id}:${subset}:${weight}:${as}:${style}`
  let made = loading.get(key)
  if (!made) {
    made = stored(`${FILES}/${id}@latest/${subset}-${weight}-${style}.woff2`, 'la letra')
      .then((r) => r.arrayBuffer())
      .then(async (bytes) => {
        const font = new FontFace(`wf-${id}`, bytes, { weight: String(as), style })
        document.fonts.add(await font.load())
        arrived()
      })
      .catch((e) => {
        loading.delete(key)
        throw e
      })
    loading.set(key, made)
  }
  return made
}

/** Deja lista una letra para dibujar. `sample`: solo la normal, para la miniatura. */
export async function loadFont(value: string | undefined, sample = false): Promise<void> {
  // Letra propia: su archivo vive en la biblioteca o dentro del proyecto.
  if (value?.startsWith(OWN_FONT)) return loadOwnFont(value)
  const f = parseWebFont(value)
  if (!f) return
  await face(f.id, f.subset, f.regular, 400)
  if (!sample && f.bold !== f.regular) await face(f.id, f.subset, f.bold, 700)
  if (!f.italics) return
  await face(f.id, f.subset, f.regular, 400, 'italic')
  if (!sample && f.bold !== f.regular) await face(f.id, f.subset, f.bold, 700, 'italic')
}

/** Un grosor concreto de una letra del catálogo, registrado como tal. */
async function loadWeight(value: string, weight: number): Promise<void> {
  const f = parseWebFont(value)
  if (!f) return
  const styles = f.italics ? (['normal', 'italic'] as const) : (['normal'] as const)
  // Si la familia no trae ese grosor, se queda con la normal o la negrita, que ya están: no es un fallo.
  await Promise.all(styles.map((style) => face(f.id, f.subset, weight, weight, style).catch(() => {})))
}

/** Antes de dibujar para exportar: todas las que aparezcan en `data`, con los grosores que pidan sus textos. */
export async function loadFontsIn(data: unknown): Promise<void> {
  const found = JSON.stringify(data)?.match(/(?:web|own):[^"\\]+/g) ?? []
  const weights = [...webWeightsIn(data)].flatMap(([value, wanted]) => [...wanted].map((weight) => loadWeight(value, weight)))
  await Promise.all([...[...new Set(found)].map((value) => loadFont(value)), ...weights])
}
