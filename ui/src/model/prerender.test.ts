import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { anchorAt, anchored, pictureOf } from './prerender.ts'
import type { Clip } from './timeline.ts'

const clip = (id: number, seconds: number, more: Partial<Clip> = {}): Clip => ({ id, mediaId: 'v', from: 0, to: seconds, volume: 1, muted: false, ...more })
const item = (id: number, at: number, seconds: number, more: Partial<Item> = {}): Item => ({ ...clip(id, seconds), at, lane: 1, ...more })

test('el sonido y el nombre no cambian la imagen; lo demás, sí', () => {
  const was = pictureOf([clip(1, 10)], [item(2, 1, 3)], 0, 5)
  assert.equal(pictureOf([clip(1, 10, { volume: 0.2, name: 'otro' })], [item(2, 1, 3, { muted: true })], 0, 5), was)
  assert.notEqual(pictureOf([clip(1, 10)], [item(2, 1.5, 3)], 0, 5), was)
  assert.notEqual(pictureOf([clip(1, 10, { look: { zoom: 2 } as Clip['look'] })], [item(2, 1, 3)], 0, 5), was)
})

test('lo que queda lejos del tramo no cuenta', () => {
  const was = pictureOf([clip(1, 4), clip(2, 4), clip(3, 4), clip(4, 4)], [], 1, 3)
  assert.equal(pictureOf([clip(1, 4), clip(2, 4), clip(3, 2), clip(4, 4)], [item(9, 10, 1)], 1, 3), was)
  assert.notEqual(pictureOf([clip(1, 4), clip(2, 3), clip(3, 4), clip(4, 4)], [], 1, 3), was)
})

test('el tramo sigue a su clip aunque lo de antes crezca', () => {
  const clips = [clip(1, 4), clip(2, 4), clip(3, 8), clip(4, 2)]
  const anchor = anchorAt(clips, 9)!
  assert.deepEqual(anchor, { clip: 3, offset: 1 })
  const moved = [clip(1, 6), clip(2, 4), clip(3, 8), clip(4, 2)]
  assert.equal(anchored(moved, anchor), 11)
  assert.equal(pictureOf(moved, [], 11, 13), pictureOf(clips, [], 9, 11))
  assert.equal(anchored([clip(1, 4)], anchor), null)
})
