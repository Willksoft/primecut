import assert from 'node:assert/strict'
import { test } from 'node:test'
import { poseAt } from './keyframes.ts'
import { onPose, PATH_PRESETS } from './path-presets.ts'

test('un recorrido sale del sitio, el tamaño y el giro que ya tenía la capa', () => {
  const girando = PATH_PRESETS.find((p) => p.id === 'r-in-spin')!
  const base = { x: -0.3, y: 0.3, zoom: 0.35, rotate: 10, opacity: 1 }
  const keys = onPose(girando.keys(6), base)
  // Al terminar la entrada queda donde estaba, no en el centro ni a pantalla completa.
  const quieta = poseAt(keys, 5, 'smooth')
  assert.deepEqual({ x: quieta.x, y: quieta.y, zoom: quieta.zoom, rotate: quieta.rotate }, { x: -0.3, y: 0.3, zoom: 0.35, rotate: 10 })
  // Al empezar, el giro y el tamaño de la entrada van sobre los suyos.
  const primera = keys[0]
  assert.ok(Math.abs(primera.zoom - 0.35 * 0.3) < 1e-9)
  assert.equal(primera.rotate, 10 - 180)
  assert.equal(primera.opacity, 0)
})

test('una capa sin colocar recibe el recorrido tal cual', () => {
  const sube = PATH_PRESETS.find((p) => p.id === 'r-in-down')!
  const keys = sube.keys(3)
  assert.deepEqual(onPose(keys, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }), keys)
})
