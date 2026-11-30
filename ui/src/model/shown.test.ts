import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { isGap } from './gaps.ts'
import { anyHidden, shown } from './shown.ts'
import { duration, newClip } from './timeline.ts'

test('ocultar una pista quita solo lo que se ve, sin cambiar la duración', () => {
  const clips = [newClip('a', 3), newClip('b', 2)]
  const items: Item[] = [
    { ...newClip('c', 1), at: 0, lane: 1 },
    { ...newClip('d', 1), at: 0, lane: 2 },
    { ...newClip('m', 4), at: 0, lane: -1 },
  ]
  const same = shown(clips, items, { 1: { muted: true } })
  assert.ok(same.clips === clips && same.items === items && !anyHidden({ 1: { muted: true } }))

  const one = shown(clips, items, { 1: { hidden: true } })
  assert.deepEqual(one.items.map((i) => i.mediaId), ['d', 'm'])
  assert.equal(one.clips, clips)

  const main = shown(clips, items, { 0: { hidden: true } })
  assert.ok(main.clips.every(isGap))
  assert.equal(duration(main.clips), 5)
  assert.equal(main.items.length, 3)
})
