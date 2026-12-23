import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parpadeos } from './dudosos.ts'

test('un parpadeo negro entre dos imágenes se repite', () => {
  assert.deepEqual(parpadeos([90, 90, 10, 10, 90, 10, 90], 10), [2, 3, 5])
})

test('el negro del principio, del final o de un tramo largo es del montaje', () => {
  assert.deepEqual(parpadeos([10, 10, 90, 90, 10], 10), [])
  assert.deepEqual(parpadeos([90, ...Array<number>(31).fill(10), 90], 10), [])
  assert.deepEqual(parpadeos([], 10), [])
})
