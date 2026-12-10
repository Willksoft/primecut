/** Meter un modelo 3D (.glb, .gltf, .obj, .stl) en el timeline: desde Medios, al elegirlo o al arrastrarlo. */
import { addGraphic } from './additions'
import { commands } from './commands'
import { MAX_MODEL_BYTES, MODEL_FILES, packModel, readModel, type MeshTexture } from './model/model3d'
import { addModel, modelName, modelTitle } from './model/models'
import { get, notify } from './store'

const WIDEST = 1024

/** Las texturas, a un tamaño que no haga pesado el proyecto. */
async function shrink(texture: MeshTexture): Promise<MeshTexture> {
  try {
    const image = await createImageBitmap(new Blob([texture.bytes as BlobPart], { type: texture.mime }))
    const scale = Math.min(1, WIDEST / Math.max(image.width, image.height))
    if (scale === 1 && texture.bytes.length < 300_000) return texture
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)))
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    const made = await canvas.convertToBlob({ type: 'image/webp', quality: 0.88 })
    return made.size < texture.bytes.length ? { mime: 'image/webp', bytes: new Uint8Array(await made.arrayBuffer()) } : texture
  } catch {
    // Una textura que no se abre se queda como está: el modelo sale con su color.
    return texture
  }
}

export async function insertModelFile(file: File, at: number): Promise<void> {
  try {
    if (file.size > MAX_MODEL_BYTES) throw new Error('El modelo pesa demasiado (máximo 80 MB).')
    const mesh = readModel(file.name, new Uint8Array(await file.arrayBuffer()))
    const id = addModel(packModel({ ...mesh, textures: await Promise.all(mesh.textures.map(shrink)) }))
    await addGraphic(modelTitle(id), at)
    const [made] = get().selection
    if (made !== undefined) commands.renameClip(made, modelName(file.name))
    notify('Modelo 3D añadido: gíralo e ilumínalo en el inspector.')
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

export function pickModel(at: number): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = MODEL_FILES.map((kind) => `.${kind}`).join(',')
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) void insertModelFile(file, at)
  }
  input.click()
}
