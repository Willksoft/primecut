import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isModelName, packModel, readModel, unpackModel } from './model3d.ts'
import { addModel, GUION_MODELO, modelTitle, packedModel } from './models.ts'
import { elementFromItems, emptyLibrary, tidyLibrary } from './mylibrary.ts'
import { validarPieza } from './ownpiece.ts'
import { parse, serialize } from './project.ts'
import { newClip } from './timeline.ts'
import { TITLE } from './title.ts'
import type { Item } from './connected.ts'

const text = (value: string) => new TextEncoder().encode(value)

/** Un cubo de lado 2 escrito como lo escribe un programa de 3D. */
const CUBO = `# cubo
v -1 -1 -1
v 1 -1 -1
v 1 1 -1
v -1 1 -1
v -1 -1 1
v 1 -1 1
v 1 1 1
v -1 1 1
f 1 4 3 2
f 5 6 7 8
f 1 2 6 5
f 2 3 7 6
f 3 4 8 7
f 4 1 5 8
`

function stl(): Uint8Array {
  const bytes = new Uint8Array(84 + 50)
  const view = new DataView(bytes.buffer)
  view.setUint32(80, 1, true)
  const points = [0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0]
  points.forEach((n, i) => view.setFloat32(84 + i * 4, n, true))
  return bytes
}

/** Un GLB con un triángulo rojo dentro de un nodo movido. */
function glb(change: (json: Record<string, unknown>) => void = () => {}): Uint8Array {
  const points = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0])
  const gltf: Record<string, unknown> = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, translation: [5, 0, 0], scale: [2, 2, 2] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1], metallicFactor: 0.25, roughnessFactor: 0.75 } }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }],
    buffers: [{ byteLength: 36 }],
  }
  change(gltf)
  let json = JSON.stringify(gltf)
  json += ' '.repeat((4 - (json.length % 4)) % 4)
  const out = new Uint8Array(12 + 8 + json.length + 8 + 36)
  const view = new DataView(out.buffer)
  view.setUint32(0, 0x46546c67, true)
  view.setUint32(4, 2, true)
  view.setUint32(8, out.length, true)
  view.setUint32(12, json.length, true)
  view.setUint32(16, 0x4e4f534a, true)
  out.set(text(json), 20)
  view.setUint32(20 + json.length, 36, true)
  view.setUint32(24 + json.length, 0x004e4942, true)
  out.set(new Uint8Array(points.buffer), 28 + json.length)
  return out
}

test('se conocen por su terminación', () => {
  for (const name of ['a.glb', 'C:\\x\\B.GLTF', 'taza.obj', 'pieza.STL']) assert.ok(isModelName(name))
  for (const name of ['a.mp4', 'glb', 'a.glb.zip']) assert.ok(!isModelName(name))
})

test('un OBJ: sus caras de cuatro lados se parten en triángulos y queda centrado, con lado 1', () => {
  const mesh = readModel('cubo.obj', text(CUBO))
  assert.equal(mesh.indices.length, 6 * 2 * 3)
  assert.ok([...mesh.positions].every((p) => Math.abs(Math.abs(p) - 0.5) < 1e-6))
  for (let i = 0; i < mesh.normals.length; i += 3) assert.ok(Math.abs(Math.hypot(...mesh.normals.slice(i, i + 3)) - 1) < 1e-5, 'normales de largo 1')
})

test('un STL binario', () => {
  const mesh = readModel('pieza.stl', stl())
  assert.equal(mesh.indices.length, 3)
  const xs = [...mesh.positions].filter((_, i) => i % 3 === 0)
  assert.equal(Math.max(...xs) - Math.min(...xs), 1)
})

test('un GLB: lo que está dentro de un nodo se mueve con él y trae su material', () => {
  const mesh = readModel('tri.glb', glb())
  assert.equal(mesh.indices.length, 3)
  assert.deepEqual(mesh.parts[0].color.slice(0, 3), [1, 0, 0])
  assert.equal(mesh.parts[0].metal, 0.25)
  assert.equal(mesh.parts[0].rough, 0.75)
  const xs = [...mesh.positions].filter((_, i) => i % 3 === 0)
  assert.equal(Math.max(...xs) - Math.min(...xs), 1, 'el lado más largo mide 1')
})

test('lo que no se puede leer lo dice', () => {
  assert.throws(() => readModel('a.txt', text('hola')), /no es un modelo 3D/)
  assert.throws(() => readModel('a.glb', text('hola que tal, esto no es nada')), /no es un GLB/)
  assert.throws(() => readModel('a.obj', text('# vacío')), /ninguna superficie/)
  assert.throws(() => readModel('a.glb', glb((g) => (g.extensionsRequired = ['KHR_draco_mesh_compression']))), /comprimido/)
  assert.throws(() => readModel('a.glb', glb((g) => ((g.bufferViews as { byteLength: number }[])[0].byteLength = 4000))), /dañado/)
})

test('empaquetado y vuelto a abrir es el mismo modelo', () => {
  const mesh = readModel('tri.glb', glb())
  const again = unpackModel(packModel(mesh))
  assert.deepEqual([...again.indices], [...mesh.indices])
  assert.deepEqual(again.parts, mesh.parts)
  mesh.positions.forEach((p, i) => assert.ok(Math.abs(p - again.positions[i]) < 1e-4))
  assert.throws(() => unpackModel(packModel(mesh).slice(0, 40)))
})

const layer = (id: string): Item => ({ ...newClip(TITLE, 3600), from: 0, to: 4, muted: true, at: 0, lane: 1, title: modelTitle(id) })

test('el modelo viaja dentro del proyecto, y solo si se usa', () => {
  const id = addModel(packModel(readModel('cubo.obj', text(CUBO))))
  assert.equal(addModel(packedModel(id)!), id, 'el mismo modelo se guarda una vez')
  const file = JSON.parse(JSON.stringify(serialize([], [], [layer(id)], () => undefined)))
  assert.deepEqual(Object.keys(file.models), [id])
  assert.deepEqual(parse(file).models, file.models)
  assert.equal(serialize([], [], [], () => undefined).models, undefined)
})

test('guardado en la biblioteca, el modelo va con su pieza y no se repite en el proyecto', () => {
  const id = addModel(packModel(readModel('tri.glb', glb())))
  const made = elementFromItems('Mi triángulo', 'Interfaz', [layer(id)], '16:9')!
  const lib = tidyLibrary(JSON.parse(JSON.stringify({ ...emptyLibrary(), elementos: [made] })))
  const graphic = lib.elementos[0].items[0].title!.graphic!
  assert.deepEqual(Object.keys(graphic.modelData!), [id])
  const file = serialize([], [], lib.elementos[0].items, () => undefined)
  assert.ok(!JSON.stringify(file.items).includes('modelData'))
  assert.deepEqual(Object.keys(file.models!), [id])
  assert.equal(elementFromItems('Sin modelo', 'Interfaz', [layer('mno-existe')], '16:9'), null)
})

test('el guion del modelo pasa la revisión de las piezas propias', () => {
  assert.ok(!validarPieza(GUION_MODELO))
})
