import assert from 'node:assert/strict'
import { test } from 'node:test'
import { previousClip, type Moment } from './cliphistory.ts'
import type { Item } from './connected.ts'
import { newClip, type Clip } from './timeline.ts'

const color = (exposure: number) => ({ exposure, contrast: 0, saturation: 0, temperature: 0, tint: 0, hue: 0 })
const at = (clips: Clip[], items: Item[] = [], only?: number[]): Moment => ({ clips, items, ...(only ? { only } : {}) })

test('vuelve a lo anterior de ese clip aunque después se tocara otro', () => {
  const a = newClip('a', 5)
  const b = newClip('b', 5)
  const a2 = { ...a, color: color(0.5) }
  const b2 = { ...b, volume: 0.2 }
  const back = previousClip([at([a, b]), at([a2, b])], at([a2, b2]), a.id)
  assert.ok(back)
  assert.equal(back.color, undefined)
  assert.equal(previousClip([at([a, b]), at([a2, b])], at([a2, b2]), b.id)?.volume, 1)
})

test('el sitio, la pista y el corte de ahora se conservan', () => {
  const layer: Item = { ...newClip('a', 5), at: 1, lane: 1 }
  const bright: Item = { ...layer, opacity: 0.4 }
  const moved: Item = { ...bright, at: 7, lane: 3, to: 2 }
  const back = previousClip([at([], [layer]), at([], [bright])], at([], [moved]), layer.id) as Item
  assert.deepEqual([back.opacity, back.at, back.lane, back.to], [undefined, 7, 3, 2])
})

test('mover o recortar no cuenta como paso del clip', () => {
  const layer: Item = { ...newClip('a', 5), at: 1, lane: 1 }
  assert.equal(previousClip([at([], [layer])], at([], [{ ...layer, at: 4, to: 3 }]), layer.id), undefined)
})

test('varios seguidos van cada vez más atrás, sin rebotar', () => {
  const a = newClip('a', 5)
  const one = { ...a, volume: 0.8 }
  const two = { ...one, opacity: 0.5 }
  const past = [at([a]), at([one])]
  const first = previousClip(past, at([two]), a.id)!
  assert.deepEqual([first.volume, first.opacity], [0.8, undefined])
  const undone = [...past, at([two], [], [a.id])]
  const second = previousClip(undone, at([first]), a.id)!
  assert.equal(second.volume, 1)
  assert.equal(previousClip([...undone, at([first], [], [a.id])], at([second]), a.id), undefined)
})

test('tras deshacer, un cambio nuevo es lo primero que se deshace', () => {
  const a = newClip('a', 5)
  const one = { ...a, volume: 0.8 }
  const fresh = { ...a, opacity: 0.3 }
  const back = previousClip([at([a]), at([one], [], [a.id]), at([a])], at([fresh]), a.id)!
  assert.deepEqual([back.volume, back.opacity], [1, undefined])
})

test('al volver de una copia con otros segundos, vuelven los suyos', () => {
  const a = { ...newClip('a', 10), from: 2, to: 6 }
  const reversed = { ...a, mediaId: 'r', from: 0, to: 4 }
  const back = previousClip([at([a])], at([reversed]), a.id)!
  assert.deepEqual([back.mediaId, back.from, back.to], ['a', 2, 6])
})

test('un clip recién puesto no tiene nada que deshacer', () => {
  const a = newClip('a', 5)
  assert.equal(previousClip([at([])], at([a]), a.id), undefined)
})
