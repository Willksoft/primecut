/**
 * Colores de tarjeta del timeline: solo cambian el color de la tarjeta, no el video.
 * Son tonos fuertes para que el texto claro se lea encima.
 */

export interface Tag {
  id: string
  name: string
  color: string
}

export const TAGS: readonly Tag[] = [
  { id: 'rojo', name: 'Rojo', color: '#b42318' },
  { id: 'naranja', name: 'Naranja', color: '#b45309' },
  { id: 'amarillo', name: 'Amarillo', color: '#7c6f00' },
  { id: 'verde', name: 'Verde', color: '#1f7a44' },
  { id: 'turquesa', name: 'Turquesa', color: '#0e7490' },
  { id: 'azul', name: 'Azul', color: '#1d4ed8' },
  { id: 'morado', name: 'Morado', color: '#7e22ce' },
  { id: 'rosa', name: 'Rosa', color: '#be185d' },
]

const byId = new Map(TAGS.map((tag) => [tag.id, tag]))

/** El color de tarjeta con ese identificador, si existe. */
export const tagById = (value: unknown): Tag | undefined => (typeof value === 'string' ? byId.get(value) : undefined)

/** El color que pinta la tarjeta; sin color propio, el de siempre. */
export const tagColor = (value: unknown): string | undefined => tagById(value)?.color

/** El identificador de un color de tarjeta, si el valor es uno de los válidos. */
export const tagId = (value: unknown): string | undefined => tagById(value)?.id

/** Busca un color por su nombre (sin mayúsculas ni acentos); vacío o «sin color» lo quitan. */
export function tagByName(value: unknown): Tag | undefined {
  if (typeof value !== 'string') return undefined
  const text = value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()
  if (!text || text === 'sin color' || text === 'ninguno' || text === 'ninguna') return undefined
  return TAGS.find((tag) => tag.id === text || tag.name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase() === text)
}
