import assert from 'node:assert/strict'
import { test } from 'node:test'
import { flush, itemEdges, limits, type Item } from './connected.ts'
import { newClip } from './timeline.ts'

const piece = (id: number, at: number, seconds: number, lane = 1): Item => ({ ...newClip('title', 3600), id, from: 0, to: seconds, at, lane })

test('soltado encima de un vecino se pega a su lado, sin cambiar de pista', () => {
  const items = [piece(1, 2, 4)]
  assert.equal(flush(items, 1, 5.7, 3), 6)
  assert.equal(flush(items, 1, 0.4, 2), 0)
  assert.equal(flush(items, 1, 8, 3), 8)
  assert.equal(flush(items, 2, 3, 3), 3)
  // En medio de dos sin hueco bastante cerca: a otra pista.
  assert.equal(flush([piece(1, 0, 10), piece(2, 10, 10)], 1, 9, 2), null)
})

test('los bordes sirven para pegarse y estirando no se pisa al vecino', () => {
  const items = [piece(1, 0, 2), piece(2, 2, 3), piece(3, 8, 1)]
  assert.deepEqual(itemEdges(items, new Set([2])), [0, 2, 8, 9])
  assert.deepEqual(limits(items, 2), [2, 8])
  assert.deepEqual(limits(items, 3), [5, Infinity])
})
