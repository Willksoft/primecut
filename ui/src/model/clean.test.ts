import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isPlainClean, looksSpherical, NO_CLEAN, tidyClean } from './clean.ts'

test('lo que no vale queda sin tocar', () => {
  assert.deepEqual(tidyClean(null), NO_CLEAN)
  assert.deepEqual(tidyClean({ noise: 'x', flicker: 1, lens: 400 }), { noise: 0, flicker: false, lens: 100 })
  assert.ok(isPlainClean(tidyClean(undefined)))
})

test('la vista de 360 queda dentro de sus límites', () => {
  assert.deepEqual(tidyClean({ sphere: { yaw: 300, pitch: -100, fov: 5 } }).sphere, { yaw: 180, pitch: -90, fov: 40 })
  assert.deepEqual(tidyClean({ sphere: { planet: true, yawTo: 360 } }).sphere, { yaw: 0, pitch: 0, fov: 220, planet: true, yawTo: 360 })
  assert.ok(!isPlainClean(tidyClean({ sphere: {} })))
})

test('un 360 es el doble de ancho que de alto', () => {
  assert.ok(looksSpherical(3840, 1920))
  assert.ok(!looksSpherical(1920, 1080))
  assert.ok(!looksSpherical(0, 0))
})
