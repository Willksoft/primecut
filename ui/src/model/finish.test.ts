import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isNeutral, saturationMatrix, stages } from './color.ts'
import { type Item } from './connected.ts'
import { cropRange } from './range.ts'
import { duration, newClip } from './timeline.ts'

const near = (value: number, expected: number) => assert.ok(Math.abs(value - expected) < 0.001, `${value} ≠ ${expected}`)

test('el color neutro no cambia nada y los extremos caben en el motor', () => {
  assert.equal(isNeutral({ exposure: 0 }), true)
  const same = stages({})
  assert.deepEqual(same, { gain: [1, 1, 1], contrast: 1, saturation: 1 })
  assert.deepEqual(saturationMatrix(1), [1, 0, 0, 0, 1, 0, 0, 0, 1])
  for (const value of [-1, 1]) {
    const extreme = stages({ exposure: value, temperature: value, saturation: value, contrast: value })
    assert.ok(extreme.gain.every((g) => g > 0 && g < 2))
    assert.ok(saturationMatrix(extreme.saturation).every((v) => v >= -2 && v <= 2))
  }
  saturationMatrix(0).slice(0, 3).forEach((v, i) => near(v, [0.2126, 0.7152, 0.0722][i]))
})

test('exportar un tramo recorta la principal y lo conectado', () => {
  const clips = [{ ...newClip('a', 4), fadeIn: 1 }, newClip('b', 4)]
  const music: Item = { ...newClip('m', 10), at: 1, lane: -1, fadeOut: 2 }
  const late: Item = { ...newClip('c', 1), at: 7, lane: 1 }
  const cut = cropRange(clips, [music, late], 3, 6)
  near(duration(cut.clips), 3)
  assert.deepEqual(cut.clips.map((c) => [c.from, c.to, c.fadeIn]), [[3, 4, 0], [0, 2, undefined]])
  assert.deepEqual(cut.items.map((i) => [i.mediaId, i.at, i.from, i.to, i.fadeOut]), [['m', 0, 2, 5, 0]])
  assert.equal(cropRange(clips, [music], 0, 8).clips.length, 2)
})
