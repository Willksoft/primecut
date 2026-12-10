import assert from 'node:assert/strict'
import { test } from 'node:test'
import { connect, detach, dropToPrimary, follow, isPlainTrack, liftToLane, moveItem, pictureTrack, setItemEdge, soundTracks, splitItem, tidyPan, tidyTrackState, type Item } from './connected.ts'
import { move, newClip, remove, removeRange, split, trimStartTo, type Clip, type Snap } from './timeline.ts'

const snap: Snap = (_, s) => Math.round(s * 100) / 100
const clip = (mediaId: string, from: number, to: number): Clip => ({ ...newClip(mediaId, to), from })
const item = (at: number, from: number, to: number, lane = 1, mediaId = 'b'): Item => ({
  ...clip(mediaId, from, to),
  at,
  lane,
})
const round = (value: number) => Math.round(value * 1000) / 1000
const picture = (clips: Clip[], items: Item[]) =>
  pictureTrack(clips, items).map((p) => `${p.mediaId} ${round(p.from)}-${round(p.to)} @${round(p.at)}`)

const timeline = () => [clip('a', 0, 10), clip('a', 20, 30), clip('a', 40, 50)]

test('borrar antes desplaza al conectado con su clip', () => {
  const before = timeline()
  const [moved] = follow(before, remove(before, new Set([before[0].id])), [item(12, 0, 2)])
  assert.equal(moved.at, 2)
})

test('sigue a su clip al reordenar', () => {
  const before = timeline()
  const [moved] = follow(before, move(before, new Set([before[1].id]), 0), [item(12, 0, 2)])
  assert.equal(moved.at, 2)
})

test('dividir no mueve nada, aunque el punto caiga en el trozo nuevo', () => {
  const before = timeline()
  const items = [item(12, 0, 2), item(18, 0, 1)]
  assert.equal(follow(before, split(before, 15, snap), items), items)
})

test('si se borra lo que tenía debajo, queda en el corte', () => {
  const before = timeline()
  assert.equal(follow(before, remove(before, new Set([before[1].id])), [item(12, 0, 2)])[0].at, 10)
  assert.equal(follow(before, removeRange(before, 11, 14, snap), [item(12, 0, 2)])[0].at, 11)
  assert.equal(follow(before, trimStartTo(before, 15, snap), [item(12, 0, 2)])[0].at, 10)
})

test('la música del principio se queda al borrar el primer clip', () => {
  const before = timeline()
  assert.equal(follow(before, remove(before, new Set([before[0].id])), [item(0, 0, 25, -1)])[0].at, 0)
})

test('el B-roll tapa la imagen y la principal sigue por detrás', () => {
  const clips = [clip('a', 0, 10)]
  assert.deepEqual(picture(clips, [item(3, 1, 4)]), ['a 0-3 @0', 'b 1-4 @3', 'a 6-10 @6'])
})

test('con dos B-roll manda la pista más alta y nada pasa del final', () => {
  const clips = [clip('a', 0, 10)]
  const items = [item(2, 0, 5, 1, 'b'), item(4, 0, 20, 2, 'c')]
  assert.deepEqual(picture(clips, items), ['a 0-2 @0', 'b 0-2 @2', 'c 0-6 @4'])
})

test('los trozos seguidos del mismo clip se unen', () => {
  const clips = [clip('a', 0, 4), clip('a', 6, 10)]
  assert.deepEqual(picture(clips, []), ['a 0-4 @0', 'a 6-10 @4'])
  assert.equal(pictureTrack([clip('a', 0, 10)], [item(2, 0, 1, -1)]).length, 1, 'el audio no corta la imagen')
})

test('el audio suma principal y conectados, recortados al final', () => {
  const clips = [{ ...clip('a', 0, 10), muted: true }]
  const { main, extra } = soundTracks(clips, [item(8, 0, 5, -1), { ...item(1, 0, 2, -2), volume: 0 }])
  assert.equal(main[0].volume, 0)
  assert.deepEqual(extra.map((e) => [e.at, e.to]), [[8, 2]])
})

test('el mezclador: volumen y balance de la pista se suman a los del clip', () => {
  const clips = [{ ...clip('a', 0, 10), volume: 0.8, pan: 0.25 }]
  const items = [item(0, 0, 5, -1), { ...item(0, 0, 5, -2), pan: -0.4 }]
  const tracks = { 0: { volume: 0.5, pan: 0.5 }, [-1]: { volume: 2 }, [-2]: { pan: -0.8 } }
  const { main, extra } = soundTracks(clips, items, { tracks })
  assert.equal(main[0].volume, 0.4)
  assert.equal(main[0].pan, 0.75)
  assert.deepEqual(extra.map((e) => [e.volume, e.pan]), [[2, undefined], [1, -1]], 'el balance no pasa de los extremos')
  assert.equal(soundTracks([clip('a', 0, 10)], [], {}).main[0].pan, undefined, 'centrado: no se escribe')
})

test('«solo» deja sonar solo las pistas que lo tienen; silenciar sigue callando', () => {
  const clips = [clip('a', 0, 10)]
  const items = [item(0, 0, 5, -1), item(0, 0, 5, -2)]
  const some = soundTracks(clips, items, { tracks: { [-1]: { solo: true } } })
  assert.equal(some.main[0].volume, 0)
  assert.deepEqual(some.extra.map((e) => e.volume), [1])
  // Una pista con solo que además está silenciada no suena, y las demás tampoco (hay un solo activo).
  const both = soundTracks(clips, items, { tracks: { [-1]: { solo: true, muted: true } } })
  assert.equal(both.extra.length, 0)
  assert.equal(both.main[0].volume, 0)
  assert.equal(soundTracks(clips, items, { tracks: { [-2]: { muted: true } } }).extra.length, 1)
})

test('el estado de las pistas guarda solo lo que se entiende del mezclador', () => {
  const tidy = tidyTrackState({ 0: { volume: 1.5, pan: 0.456, solo: true }, [-1]: { volume: 1, pan: 0 }, [-2]: { volume: 9, pan: -5 }, [-3]: { volume: 'x', pan: NaN } })
  assert.deepEqual(tidy, { 0: { solo: true, volume: 1.5, pan: 0.46 }, [-2]: { volume: 2, pan: -1 } })
  assert.equal(isPlainTrack({ volume: 1 }), true)
  assert.equal(isPlainTrack({ name: 'Voz' }), false)
  assert.equal(tidyPan(7), 1)
})

test('graves y agudos de la pista viajan con cada trozo que sale de ella, con su pista', () => {
  const clips = [clip('a', 0, 10)]
  const items = [item(0, 0, 5, -1), item(0, 0, 5, -2)]
  const { main, extra } = soundTracks(clips, items, { tracks: { 0: { bass: 3 }, [-1]: { bass: -4.5, treble: 2 } } })
  assert.deepEqual([main[0].bass, main[0].lane], [3, undefined], 'la principal no escribe su pista')
  assert.deepEqual(extra.map((e) => [e.lane, e.bass, e.treble]), [[-1, -4.5, 2], [-2, undefined, undefined]])
  assert.deepEqual(tidyTrackState({ [-1]: { bass: 40, treble: -0.04 }, [-2]: { treble: 1.26 } }), { [-1]: { bass: 12 }, [-2]: { treble: 1.3 } })
  assert.equal(isPlainTrack({ bass: 2 }), false)
})

test('conectar busca una pista libre', () => {
  const first = connect([], 'm', 5, 0, true)
  const second = connect(first.items, 'm', 5, 2, true)
  const third = connect(second.items, 'm', 5, 6, true)
  assert.deepEqual([first.added.lane, second.added.lane, third.added.lane], [-1, -2, -1])
  assert.equal(moveItem(third.items, third.added.id, 1)[2].lane, -3)
  assert.equal(moveItem(first.items, first.added.id, 0, -5)[0].lane, -5, 'se puede llevar a una pista nueva')
  assert.equal(connect(first.items, 'm', 5, 0, true, -1).added.lane, -2, 'ocupada: pasa a la siguiente')
  assert.equal(connect([], 'v', 5, 0, false, 3).added.lane, 3)
})

test('recortar y dividir un conectado no mueve el resto', () => {
  const [base] = [item(5, 2, 8)]
  const trimmed = setItemEdge([base], base.id, 'from', 4, 10)[0]
  assert.deepEqual([trimmed.from, trimmed.at], [4, 7])
  assert.equal(setItemEdge([item(1, 5, 8)], -1, 'to', 6, 10).length, 1)
  const early = item(1, 5, 8)
  assert.equal(setItemEdge([early], early.id, 'from', 0, 10)[0].at, 0, 'no antes del inicio')
  const parts = splitItem([base], base.id, 7)
  assert.deepEqual(parts.map((p) => [p.from, p.to, p.at]), [[2, 4, 5], [4, 8, 7]])
})

test('separar audio silencia el clip y lo deja debajo, en el mismo sitio', () => {
  const clips = timeline()
  const result = detach(clips, [], clips[1].id)!
  assert.equal(result.clips[1].muted, true)
  assert.deepEqual([result.added.at, result.added.lane, result.added.from, result.added.to], [10, -1, 20, 30])
  assert.equal(detach(result.clips, result.items, clips[1].id), null, 'no se separa dos veces')
})

test('un clip de la principal puede subir a una pista y volver', () => {
  const clips = timeline()
  const up = liftToLane(clips, [], clips[1].id, 3, 2, true)!
  assert.deepEqual(up.clips.map((c) => c.from), [0, 40])
  assert.deepEqual([up.items[0].at, up.items[0].lane, up.items[0].from], [3, 2, 20])
  const back = dropToPrimary(up.clips, up.items, up.items[0].id, 19, true)!
  assert.deepEqual(back.clips.map((c) => c.from), [0, 40, 20])
  assert.equal(back.items.length, 0)
})

test('sin imán, subir un clip deja hueco; el único video no se puede sacar', () => {
  const clips = timeline()
  const up = liftToLane(clips, [], clips[1].id, 10, 1, false)!
  assert.deepEqual(up.clips.map((c) => c.mediaId), ['a', '', 'a'])
  assert.equal(liftToLane([clips[0]], [], clips[0].id, 0, 1, true), null)
})
