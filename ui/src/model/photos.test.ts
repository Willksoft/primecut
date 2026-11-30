import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byName, fromSlots, insertSlots, moveSlot, removeSlot, replaceSlot, slotsOf, tidyFrame, type Frame } from './photos.ts'

const ids = (s: { id: string }[]) => s.map((x) => x.id).join('')

test('al mover, quitar o insertar, cada foto conserva su encuadre', () => {
  const zoom: Frame = [2, 0.5, 0]
  const list = slotsOf(['a', 'b', 'c', 'd'], [zoom])
  const moved = moveSlot(list, 0, 2)
  assert.equal(ids(moved), 'bcad')
  assert.deepEqual(moved[2].frame, zoom)
  assert.equal(ids(moveSlot(list, 3, 0)), 'dabc')
  assert.equal(ids(moveSlot(list, 1, 99)), 'acdb')
  assert.equal(ids(moveSlot(list, 9, 0)), 'abcd')
  assert.equal(ids(removeSlot(moved, 2)), 'bcd')
  assert.equal(ids(insertSlots(list, ['x', 'y'], 1)), 'axybcd')
  assert.equal(ids(insertSlots(list, ['x'])), 'abcdx')
  // Cambiar la foto de un hueco empieza con su encuadre entero.
  assert.deepEqual(replaceSlot(list, 0, 'z')[0], { id: 'z', frame: [1, 0, 0] })
  assert.deepEqual(fromSlots(moved), { images: ['b', 'c', 'a', 'd'], fit: [[1, 0, 0], [1, 0, 0], zoom, [1, 0, 0]] })
})

test('las fotos nuevas entran por orden de nombre, con los números bien', () => {
  assert.deepEqual(byName(['foto10.jpg', 'foto2.jpg', 'Foto1.jpg'], (n) => n), ['Foto1.jpg', 'foto2.jpg', 'foto10.jpg'])
  assert.deepEqual(tidyFrame([0.4, 3, -2]), [1, 1, -1])
})
