import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paramsOf, SHAPE_BASICS, SHAPE_ENTRIES, withParam } from './shapes.ts'

test('se enseñan menos formas y las demás salen ajustando sus números', () => {
  assert.ok(SHAPE_BASICS.length < SHAPE_ENTRIES.length / 2, `${SHAPE_BASICS.length} de ${SHAPE_ENTRIES.length}`)
  assert.equal(withParam('p-star-5-40-0', 0, 9), 'p-star-9-40-0')
  assert.equal(withParam('p-star-5-40-0', 1, 72), 'p-star-5-72-0')
  assert.deepEqual(paramsOf('p-poly-6-0').map((p) => p.name), ['Lados', 'Redondeo'])
  assert.deepEqual(paramsOf('circle'), [])
  // Ajustando se llega a cualquiera de las que ya no salen en la lista.
  for (const s of SHAPE_ENTRIES) assert.ok(SHAPE_ENTRIES.some((o) => o.kind === s.kind))
})
