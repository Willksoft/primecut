import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { soundFor, tieSounds } from './elementsounds.ts'
import { parse, restore, serialize } from './project.ts'
import { newClip } from './timeline.ts'

const item = (id: number, at: number, lane: number, extra: Partial<Item> = {}): Item => ({ ...newClip('a', 10), id, from: 0, to: 1, at, lane, ...extra })

test('cada tipo de pieza trae su sonido y las demás ninguno', () => {
  assert.equal(soundFor('cl-click', 'Clics')?.name, 'Button 1')
  assert.equal(soundFor('ct-wipe', 'Cortinas')?.name, 'Deep whoosh')
  assert.deepEqual(soundFor('ct-wipe', 'Cortinas')?.also, ['Premium naranja', 'Whoosh profundo'])
  assert.equal(soundFor('ui-button', 'Luz y cristal')?.group, 'Botones e interfaz')
  assert.equal(soundFor('nt-banner', 'Notificaciones')?.fallback, 'notify')
  assert.equal(soundFor('mo-glitch', 'Motion')?.group, 'Digital y glitch')
  assert.equal(soundFor('car-slide', 'Carruseles'), null)
  assert.equal(soundFor('bg-waves', 'Fondos'), null)
})

test('el sonido sigue a su pieza, se va con ella y respeta que lo muevan a mano', () => {
  const before = [item(1, 2, 1, { link: 7 }), item(2, 2, -1, { sfxOf: 7 }), item(3, 0, -2)]
  const moved = tieSounds(before, [{ ...before[0], at: 5 }, before[1], before[2]])
  assert.equal(moved.find((i) => i.id === 2)!.at, 5)
  assert.deepEqual(tieSounds(before, [before[1], before[2]]).map((i) => i.id), [3])
  const byHand = tieSounds(before, [before[0], { ...before[1], at: 3 }, before[2]])
  assert.equal(byHand.find((i) => i.id === 2)!.at, 3)
})

test('la atadura se guarda con el proyecto', () => {
  const items = [item(1, 2, 1, { link: 7 }), item(2, 2, -1, { sfxOf: 7 })]
  const file = serialize(['a'], [], items, () => 'C:/a.wav')
  const back = restore(parse(JSON.parse(JSON.stringify(file))), ['a'])
  assert.equal(back.items[0].link, 7)
  assert.equal(back.items[1].sfxOf, 7)
})
