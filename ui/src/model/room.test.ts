import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { needsCanvas, room } from './room.ts'
import { duration, newClip } from './timeline.ts'

const video = { ...newClip('v', 10), id: 1 }
const piece = (at: number, to: number, lane = 1): Item => ({ ...newClip('title', 3600), from: 0, to, at, lane })
const blank = () => ({ ...newClip('negro', 3600), id: 99 })

test('lo que pasa del final alarga el video con lienzo, y al volver se quita', () => {
  const long = piece(8, 6)
  assert.ok(needsCanvas([video], [long]))
  const grown = room([video], [long], [long], blank)
  assert.equal(duration(grown), 14)
  assert.equal(grown[1].canvas, 0)
  const longer = piece(8, 9)
  assert.equal(duration(room(grown, [longer], [longer], blank)), 17)
  const back = piece(1, 3)
  assert.deepEqual(room(grown, [back], [back], blank), [video])
})

test('la música que pasa del final no alarga nada', () => {
  const music = piece(0, 60, -1)
  assert.deepEqual(room([video], [music], [music], blank), [video])
})

test('el lienzo de un proyecto de gráficos no baja de su mínimo', () => {
  const base = [{ ...newClip('negro', 3600), id: 2, to: 5, canvas: 5 }]
  const short = piece(0, 2)
  assert.deepEqual(room(base, [short], [short], blank), base)
  const long = piece(0, 12)
  assert.equal(duration(room(base, [long], [long], blank)), 12)
})
