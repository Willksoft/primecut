import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findSilences, removeRanges, total, type Waveform } from './silence.ts'
import { newClip, type Snap } from './timeline.ts'

const snap: Snap = (_, s) => Math.round(s * 100) / 100

/** Suena, calla entre 2 y 4 s, suena, y calla de 9 a 10 s. */
function wave(offset = 0): Waveform {
  const peaks = new Uint8Array(1000 + offset * 100).fill(120)
  peaks.fill(0, (2 + offset) * 100, (4 + offset) * 100)
  peaks.fill(1, (9 + offset) * 100, (10 + offset) * 100)
  return { peaks, offset }
}

const options = { threshold: -35, minDuration: 0.5, padding: 0.1 }
const round = (ranges: [number, number][]) => ranges.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)])

test('encuentra silencios y deja aire salvo en los bordes del clip', () => {
  const clips = [newClip('a', 10)]
  assert.deepEqual(round(findSilences(clips, () => wave(), options)), [[2.1, 3.9], [9.1, 10]])
})

test('las posiciones son del timeline y respetan el desfase del audio', () => {
  const clips = [newClip('a', 10), { ...newClip('a', 10), from: 1, to: 6 }]
  const found = findSilences(clips, () => wave(1), options)
  assert.deepEqual(round(found).at(-1), [11.1, 12.9])
})

test('ignora silencios cortos, clips silenciados y los no elegidos', () => {
  const clips = [newClip('a', 10), newClip('a', 10)]
  assert.equal(findSilences(clips, () => wave(), { ...options, minDuration: 3 }).length, 0)
  assert.equal(findSilences([{ ...clips[0], muted: true }], () => wave(), options).length, 0)
  assert.equal(findSilences(clips, () => wave(), options, new Set([clips[1].id])).length, 2)
  assert.equal(findSilences(clips, () => undefined, options).length, 0)
})

test('quitar los silencios acorta el timeline justo lo encontrado', () => {
  const clips = [newClip('a', 10), newClip('a', 10)]
  const found = findSilences(clips, () => wave(), options)
  const result = removeRanges(clips, found, snap)
  const length = result.reduce((sum, c) => sum + c.to - c.from, 0)
  assert.ok(Math.abs(length - (20 - total(found))) < 0.001, `${length}`)
})
