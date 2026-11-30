import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cornersFor, hasPerspective } from './perspective.ts'

test('en vertical arriba se estrecha, y las esquinas a mano se suman', () => {
  const [ax, , bx, , cx, , dx] = cornersFor({ v: 100 })
  assert.ok(ax > 0 && bx < 0 && cx > 0 && dx < 0, `${[ax, bx, cx, dx]}`)
  assert.equal(cornersFor({ corners: [0.1, 0, 0, 0, 0, 0, 0, 0] })[0], 0.1)
  assert.ok(!hasPerspective(undefined) && !hasPerspective({ v: 0, corners: [0, 0, 0, 0, 0, 0, 0, 0] }) && hasPerspective({ h: 5 }))
})
