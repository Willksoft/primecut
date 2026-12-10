/** Los modelos 3D desde la consola y el MCP: se leen del disco y quedan guardados dentro del proyecto. */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { isModelName, MAX_MODEL_BYTES, packModel, readModel } from '../ui/src/model/model3d.ts'
import { addModel, GUION_MODELO, modelName, packedModel } from '../ui/src/model/models.ts'
import { fail, word, type Spec } from './layers-common.ts'

/** El modelo ya leído: una ruta a un .glb, .gltf, .obj o .stl, o la huella de uno que el proyecto ya lleva. */
export function modelFrom(value: unknown): string {
  const given = word(value, 'modelo3d')
  if (packedModel(given)) return given
  const path = resolve(given)
  if (!isModelName(path)) fail('«modelo3d» es la ruta de un .glb, .gltf, .obj o .stl.')
  if (!existsSync(path)) fail(`No existe el archivo «${given}».`)
  if (statSync(path).size > MAX_MODEL_BYTES) fail('El modelo pesa demasiado (máximo 80 MB).')
  try {
    return addModel(packModel(readModel(path, readFileSync(path))))
  } catch (e) {
    return fail((e as Error).message)
  }
}

/** Una capa nueva que enseña un modelo: una pieza propia con el guion del modelo. */
export const withModel = (spec: Spec): Spec => ({
  nombre: modelName(String(spec.modelo3d)),
  codigo: GUION_MODELO,
  ...spec,
  tipo: 'pieza',
  pieza: 'propia',
})
