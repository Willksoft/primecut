import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DESIGNS, PRESETS, shapeOfDesign } from './presets.ts'

test('cada diseño de pieza sale una sola vez y sin el texto de ejemplo en el nombre', () => {
  const keys = DESIGNS.map((p) => `${p.kind}.${shapeOfDesign(p)}`)
  assert.equal(new Set(keys).size, keys.length)
  assert.ok(DESIGNS.length > 90 && DESIGNS.length < 130, `${DESIGNS.length}`)
  assert.ok(PRESETS.every((p) => keys.includes(`${p.kind}.${shapeOfDesign(p)}`)))
  assert.ok(!DESIGNS.some((p) => p.name.includes('«')))
  assert.equal(new Set(DESIGNS.map((p) => p.name)).size, DESIGNS.length)
})
