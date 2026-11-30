import assert from 'node:assert/strict'
import { test } from 'node:test'
import { duplicateItems, pasteItems, soundTracks, splitItem, type Item } from './connected.ts'
import { avoiding, respectLocks } from './locks.ts'
import { newClip, split, type Clip } from './timeline.ts'

const clips: Clip[] = [newClip('a', 10), newClip('a', 10)]
const music: Item = { ...newClip('m', 8), at: 2, lane: -1 }
const broll: Item = { ...newClip('b', 4), at: 12, lane: 1 }
const state = { clips, items: [music, broll] }

test('la principal bloqueada no admite cambios, las demás pistas sí', () => {
  const edited = { clips: split(clips, 5, (_, s) => s), items: state.items }
  assert.equal(respectLocks({ 0: { locked: true } }, state, edited), null)
  const moved = { clips, items: [{ ...music, at: 5 }, broll] }
  assert.equal(respectLocks({ 0: { locked: true } }, state, moved), moved.items)
})

test('una pista bloqueada no se borra ni se cambia, y no se desplaza sola', () => {
  const tracks = { [-1]: { locked: true } }
  assert.equal(respectLocks(tracks, state, { clips, items: [broll] }), null)
  assert.equal(respectLocks(tracks, state, { clips, items: [{ ...music, volume: 0.5 }, broll] }), null)
  assert.equal(respectLocks(tracks, state, { clips, items: [music, { ...broll, lane: -1 }] }), null)
  const rippled = respectLocks(tracks, state, { clips: clips.slice(1), items: [{ ...music, at: 0 }, { ...broll, at: 2 }] })!
  assert.deepEqual(rippled.map((i) => i.at), [2, 2])
})

test('copiar, pegar y duplicar conectados en una pista libre', () => {
  const pasted = pasteItems(state.items, [music, broll], 3)
  assert.deepEqual(pasted.added.map((i) => [i.at, i.lane]), [[3, -2], [13, 2]])
  assert.equal(new Set(pasted.items.map((i) => i.id)).size, 4)
  const copy = duplicateItems(state.items, new Set([music.id])).added[0]
  assert.deepEqual([copy.at, copy.lane, copy.to], [10, -1, 8])
})

test('silenciar una pista quita su sonido y dividir reparte los fundidos', () => {
  const muted = soundTracks(clips, state.items, { tracks: { 0: { muted: true }, [-1]: { muted: true } } })
  assert.deepEqual(muted.main.map((p) => p.volume), [0, 0])
  assert.deepEqual(muted.extra.map((p) => p.mediaId), ['b'])
  const [left, right] = splitItem([{ ...music, fadeIn: 1, fadeOut: 2 }], music.id, 6)
  assert.deepEqual([left.fadeIn, left.fadeOut, right.fadeIn, right.fadeOut], [1, 0, 0, 2])
})

test('la música marcada baja cuando suena la voz de la principal', () => {
  const peaks = new Uint8Array(1000)
  peaks.fill(100, 400, 600)
  const quiet = new Uint8Array(1000)
  const waveform = (id: string) => ({ peaks: id === 'a' ? peaks : quiet, offset: 0 })
  const { extra } = soundTracks([clips[0]], [{ ...music, at: 0, duck: true, duckLevel: 0.2 }], { waveform })
  const envelope = extra[0].envelope!
  assert.ok(envelope.some(([t, g]) => t >= 4 && t <= 6 && Math.abs(g - 0.2) < 0.01))
  assert.equal(envelope[0][1], 1)
})

test('al colocar algo se saltan las pistas bloqueadas', () => {
  const placed = avoiding({ [-1]: { locked: true } }, [broll], (list) => pasteItems(list, [music], 0))
  assert.deepEqual(placed.added.map((i) => i.lane), [-2])
  assert.equal(placed.items.length, 2)
})
