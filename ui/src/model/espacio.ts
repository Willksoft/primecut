/**
 * El espacio de trabajo: una carpeta de Drive con todo lo de un equipo dentro. Se invita una vez y se ve todo. El
 * documento del espacio es el índice: qué tableros y proyectos hay y cómo se llega a cada uno.
 */
import { apuntar, documentoNuevo, filasDe, poner, type Documento, type Persona } from './nube.ts'

export interface Cosa {
  id: string
  clase: 'tablero' | 'proyecto'
  nombre: string
  carpeta: string
  archivo: string
}

export const espacioNuevo = (nombre: string, persona: Persona, ahora: number): Documento =>
  apuntar(poner(documentoNuevo('espacio'), 'doc', { nombre }, persona.id, ahora), persona, { que: 'espacio', sobre: nombre }, ahora)

export const cosasDe = (doc: Documento): Cosa[] =>
  filasDe(doc, 'cosa')
    .flatMap(([id, f]) => {
      const [clase, nombre, carpeta, archivo] = [f.clase?.[0], f.nombre?.[0], f.carpeta?.[0], f.archivo?.[0]]
      if ((clase !== 'tablero' && clase !== 'proyecto') || typeof nombre !== 'string' || typeof carpeta !== 'string' || typeof archivo !== 'string') return []
      return [{ id, clase, nombre, carpeta, archivo } satisfies Cosa]
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre) || (a.id < b.id ? -1 : 1))

export const ponerCosa = (doc: Documento, { id, ...cosa }: Cosa, persona: Persona, ahora: number): Documento =>
  apuntar(poner(doc, `cosa:${id}`, { ...cosa, fuera: false }, persona.id, ahora), persona, { que: 'meter', sobre: cosa.nombre }, ahora)

export function quitarCosa(doc: Documento, id: string, persona: Persona, ahora: number): Documento {
  const cosa = cosasDe(doc).find((c) => c.id === id)
  return cosa ? apuntar(poner(doc, `cosa:${id}`, { fuera: true }, persona.id, ahora), persona, { que: 'sacar', sobre: cosa.nombre }, ahora) : doc
}

/** El nombre cambió en el propio tablero o proyecto: el índice lo sigue, sin contarlo como noticia. */
export const renombrarCosa = (doc: Documento, id: string, nombre: string, persona: Persona, ahora: number): Documento =>
  cosasDe(doc).some((c) => c.id === id && c.nombre !== nombre) ? poner(doc, `cosa:${id}`, { nombre }, persona.id, ahora) : doc
