import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shiftFor } from '../islandSpot.ts'

const spot = { left: 10, right: 1000, middle: null }

test('la isla se queda en el centro si cabe', () => {
  assert.equal(shiftFor(spot, 500, 400), 0)
})

test('la isla se aparta lo justo para no chocar con los botones de la derecha', () => {
  assert.equal(shiftFor(spot, 700, 800), -100)
})

test('la isla no se sale por la izquierda', () => {
  assert.equal(shiftFor(spot, 300, 900), 160)
})
