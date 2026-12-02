/**
 * Deja la biblioteca propia (ver mylibrary.ts) a la vista del resto: los materiales y acabados valen como los de siempre,
 * los elementos, transiciones y movimientos salen en la biblioteca de proyectos, y las plantillas, en «Proyectos».
 * La aplicación y las herramientas de las IA la llaman cada vez que cambia lo guardado.
 */
import { setFormulaEffects } from './animfx.ts'
import { setMyParts, setMyMaterials } from './library.ts'
import { materialPreset, type MyLibrary } from './mylibrary.ts'
import { setMyProjects } from './ready.ts'

export function applyMine(library: Pick<MyLibrary, 'materiales' | 'elementos' | 'movimientos' | 'acabados' | 'proyectos' | 'efectosNuevos'>): void {
  setMyMaterials(library.materiales.map(materialPreset))
  setMyParts({ elementos: library.elementos, movimientos: library.movimientos, acabados: library.acabados })
  setMyProjects(library.proyectos)
  // Los efectos nuevos hechos con fórmulas entran con los de fábrica: ids «a-mi-…».
  setFormulaEffects(library.efectosNuevos.map((e) => ({ id: e.id, name: e.name, params: e.params })))
}
