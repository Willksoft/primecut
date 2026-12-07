import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { keyNear, poseAt, removeKey, setKey, simplify, STILL, type Keyframe } from './keyframes.ts'
import { restore, serialize } from './project.ts'
import { effective, newClip, type Clip } from './timeline.ts'

const key = (at: number, x: number, zoom = 1): Keyframe => ({ at, x, y: 0, zoom, rotate: 0, opacity: 1 })
const size = () => ({ width: 1920, height: 1080 })
const canvas = { width: 1920, height: 1080 }

test('entre claves se interpola; fuera se queda quieto', () => {
  const keys = [key(1, 0), key(3, 0.5, 2)]
  assert.equal(poseAt(keys, 0).x, 0)
  assert.equal(poseAt(keys, 9).zoom, 2)
  assert.equal(poseAt(keys, 2, 'linear').x, 0.25)
  assert.ok(poseAt(keys, 1.5, 'smooth').x < poseAt(keys, 1.5, 'linear').x)
  assert.deepEqual(poseAt([], 4), STILL)
})

test('poner, cambiar y quitar claves', () => {
  let keys = setKey([], 1, { x: 0.2 })
  keys = setKey(keys, 3, { zoom: 2 })
  // La nueva parte de como estaba ahí.
  assert.deepEqual(keys.map((k) => [k.at, k.x, k.zoom]), [[1, 0.2, 1], [3, 0.2, 2]])
  keys = setKey(keys, 1.005, { y: 0.1 })
  assert.equal(keys.length, 2)
  assert.equal(keys[0].y, 0.1)
  assert.equal(keyNear(keys, 3.01), 1)
  assert.equal(removeKey(keys, 3).length, 1)
})

test('un recorrido medido cuadro a cuadro se queda en pocas claves', () => {
  const dense = Array.from({ length: 91 }, (_, i) => key(i / 30, i <= 45 ? i / 90 : 0.5 - (i - 45) / 90))
  const lean = simplify(dense)
  assert.ok(lean.length <= 4, `${lean.length}`)
  for (const k of dense) assert.ok(Math.abs(poseAt(lean, k.at, 'linear').x - k.x) < 0.005)
})

test('las capas con claves se colocan por instante del original, aunque el clip esté recortado y acelerado', () => {
  const clip: Clip = { ...newClip('a', 10), from: 2, to: 6, speed: 2, keys: [key(2, 0), key(6, 0.4)], keyEase: 'linear' }
  const { segments } = compose([clip], [], canvas, size)
  const [layer] = segments[0].layers
  assert.ok(layer.keyed && !layer.plain && layer.seeThrough)
  // Un segundo de salida son dos del original: a la mitad del recorrido.
  assert.ok(Math.abs(layer.keyed!(1).geometry.x - 0.7) < 1e-9, `${layer.keyed!(1).geometry.x}`)
  assert.equal(effective({ ...clip, off: ['transform'] }).keys, undefined)
})

test('«mantener» se queda quieta hasta la clave siguiente, no se emborrona y se guarda', () => {
  const keys = [key(1, 0), key(2, 0.4), key(3, 0.1)]
  assert.equal(poseAt(keys, 1.99, 'hold').x, 0)
  assert.equal(poseAt(keys, 2, 'hold').x, 0.4)
  assert.equal(poseAt(keys, 2.5, 'hold').x, 0.4)
  assert.equal(poseAt(keys, 9, 'hold').x, 0.1)
  // Un salto no tiene recorrido: el desenfoque de movimiento lo pintaría como dos imágenes.
  const clip: Clip = { ...newClip('a', 5), keys, keyEase: 'hold', motionBlur: true }
  const [layer] = compose([clip], [], canvas, size).segments[0].layers
  assert.ok(layer.keyed && !layer.smear)
  const [back] = restore(serialize(['a'], [clip], [], () => 'C:/a.mp4'), ['m1']).clips
  assert.equal(back.keyEase, 'hold')
})

test('las claves se guardan con el proyecto', () => {
  const clip: Clip = { ...newClip('a', 5), keys: [key(0, 0), key(2, 0.3)], keyEase: 'linear' }
  const file = serialize(['a'], [clip], [], () => 'C:/a.mp4')
  const [back] = restore(file, ['m1']).clips
  assert.deepEqual(back.keys, clip.keys)
  assert.equal(back.keyEase, 'linear')
})
