import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Geometry } from './compose.ts'
import { MASK } from './mask.ts'
import { cornerPoints, cornersAt, maskTracks, surfaceKeys, tidyCornerKeys } from './tracked.ts'

const canvas = { width: 1920, height: 1080 }
const g: Geometry = { crop: [0, 0, 0, 0], width: 0.5, height: 0.5, x: 0.5, y: 0.5, rotate: 0 }
const pose = { x: 0, y: 0, zoom: 0.5, rotate: 0, opacity: 1 }

test('la máscara sigue el recorrido y conserva lo anterior', () => {
  const keys = { x: { keys: [[0, 0.1], [5, 0.9]] as [number, number][] } }
  const made = maskTracks({ ...MASK, x: 0.5, y: 0.5 }, keys, [
    { at: 2, x: 0.3, y: 0.3, size: 1 },
    { at: 3, x: 0.5, y: 0.3, size: 1 },
  ])
  assert.deepEqual(made.x!.keys, [[0, 0.1], [2, 0.5], [3, 0.7]])
  assert.deepEqual(made.y!.keys, [[2, 0.5], [3, 0.5]])
  assert.equal(made.width, undefined)
})

test('si lo seguido crece, la máscara también', () => {
  const made = maskTracks({ ...MASK, width: 0.2, height: 0.4 }, undefined, [
    { at: 0, x: 0.5, y: 0.5, size: 1 },
    { at: 1, x: 0.5, y: 0.5, size: 1.5 },
  ])
  assert.deepEqual(made.width!.keys, [[0, 0.2], [1, 0.3]])
  assert.deepEqual(made.height!.keys, [[0, 0.4], [1, 0.6]])
})

test('las esquinas se reparten entre una clave y otra', () => {
  const zero = [0, 0, 0, 0, 0, 0, 0, 0]
  const keys: [number, number[]][] = [[1, zero], [3, zero.map(() => 0.4)]]
  assert.deepEqual(cornersAt(keys, 0), zero)
  assert.equal(Math.round(cornersAt(keys, 2)[3] * 100), 20)
  assert.equal(cornersAt(keys, 9)[0], 0.4)
})

test('lo guardado con mala forma no entra', () => {
  assert.equal(tidyCornerKeys('x'), undefined)
  assert.equal(tidyCornerKeys([[0, [1, 2]]]), undefined)
  assert.deepEqual(tidyCornerKeys([[2, [0, 0, 0, 0, 0, 0, 0, 5]], [1, [0, 0, 0, 0, 0, 0, 0, 0]]])!.map(([at, c]) => [at, c[7]]), [[1, 0], [2, 0.9]])
})

test('una superficie que se desplaza solo mueve las claves', () => {
  const points = cornerPoints(g, canvas)
  const moved = points.map(([x, y]): [number, number] => [x + 0.2, y])
  const made = surfaceKeys([{ at: 0, points }, { at: 1, points: moved }], g, pose, canvas)
  assert.equal(made.keys[1].x, 0.2)
  assert.equal(made.keys[1].zoom, 0.5)
  assert.ok(made.corners[1][1].every((v) => Math.abs(v) < 0.001))
})

test('pegada, la imagen cae justo en las cuatro esquinas medidas', () => {
  const points: [number, number][] = [[0.3, 0.3], [0.7, 0.2], [0.75, 0.8], [0.28, 0.7]]
  const made = surfaceKeys([{ at: 0, points: cornerPoints(g, canvas) }, { at: 1, points }], g, pose, canvas)
  const key = made.keys[1]
  const placed: Geometry = { ...g, x: 0.5 + key.x, y: 0.5 + key.y, width: key.zoom, height: key.zoom }
  cornerPoints(placed, canvas, made.corners[1][1]).forEach(([x, y], i) => {
    assert.ok(Math.abs(x - points[i][0]) < 0.002 && Math.abs(y - points[i][1]) < 0.002, `esquina ${i}: ${x}, ${y}`)
  })
})
