import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { withBackdrop } from './newbackground.ts'
import { duration, length, newClip } from './timeline.ts'

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.001, `${a} ≠ ${b}`)

test('el clip sube con su sonido y una foto muda ocupa su sitio', () => {
  const clips = [newClip('a', 4), { ...newClip('persona', 6), chroma: undefined }, newClip('c', 3)]
  const made = withBackdrop(clips, [], clips[1].id, { mediaId: 'playa', seconds: null })!
  assert.deepEqual(made.clips.map((c) => c.mediaId), ['a', 'playa', 'c'])
  assert.equal(made.clips[1].muted, true)
  assert.equal(made.clips[1].look?.fill, true)
  near(duration(made.clips), 13)
  const [up] = made.items
  assert.deepEqual([up.id, up.at, up.lane, up.muted], [clips[1].id, 4, 1, false])
})

test('un video más corto se repite hasta llenar el tiempo', () => {
  const clips = [newClip('persona', 10)]
  const made = withBackdrop(clips, [], clips[0].id, { mediaId: 'mar', seconds: 4 })!
  assert.deepEqual(made.clips.map((c) => Math.round(length(c))), [4, 4, 2])
  near(duration(made.clips), 10)
})

test('los textos que había encima siguen encima, y los de otro momento no se tocan', () => {
  const clips = [newClip('persona', 5), newClip('b', 5)]
  const text: Item = { ...newClip('t', 3), at: 1, lane: 1 }
  const above: Item = { ...newClip('u', 3), at: 2, lane: 2 }
  const later: Item = { ...newClip('v', 2), at: 7, lane: 1 }
  const made = withBackdrop(clips, [text, above, later], clips[0].id, { mediaId: 'f', seconds: null })!
  const lane = (id: number) => made.items.find((i) => i.id === id)!.lane
  assert.deepEqual([lane(clips[0].id), lane(text.id), lane(above.id), lane(later.id)], [1, 2, 3, 1])
})

test('la transición se queda en la principal', () => {
  const clips = [newClip('a', 4), { ...newClip('persona', 4), transition: { id: 'fade', duration: 0.5 } }]
  const made = withBackdrop(clips, [], clips[1].id, { mediaId: 'f', seconds: null })!
  assert.equal(made.clips[1].transition?.id, 'fade')
  assert.equal(made.items[0].transition, undefined)
})

test('no hace nada con una capa ni con un video diminuto', () => {
  const clips = [newClip('a', 60)]
  assert.equal(withBackdrop(clips, [], 999, { mediaId: 'f', seconds: null }), null)
  assert.equal(withBackdrop(clips, [], clips[0].id, { mediaId: 'f', seconds: 0.1 }), null)
})
