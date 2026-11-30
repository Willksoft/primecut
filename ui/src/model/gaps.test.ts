import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gap, isGap, keepPositions, lift, liftRange, moveTo, tidy } from './gaps.ts'
import { newClip, setEdge, trimStartTo, type Clip, type Snap } from './timeline.ts'

const snap: Snap = (_, s) => Math.round(s * 100) / 100
const clip = (from: number, to: number): Clip => ({ ...newClip('a', to), from })
const show = (clips: Clip[]) =>
  clips.map((c) => (isGap(c) ? `hueco ${+(c.to - c.from).toFixed(2)}` : `${+c.from.toFixed(2)}-${+c.to.toFixed(2)}`))

const three = () => [clip(0, 10), clip(20, 30), clip(40, 50)]

test('borrar sin imán deja el hueco; borrar el hueco lo cierra', () => {
  const clips = three()
  const lifted = lift(clips, new Set([clips[1].id]))
  assert.deepEqual(show(lifted), ['0-10', 'hueco 10', '40-50'])
  assert.deepEqual(show(lift(lifted, new Set([lifted[1].id]))), ['0-10', '40-50'])
})

test('no queda hueco al final y los seguidos se unen', () => {
  const clips = three()
  assert.deepEqual(show(lift(clips, new Set([clips[2].id]))), ['0-10', '20-30'])
  assert.deepEqual(show(lift(clips, new Set([clips[0].id, clips[1].id]))), ['hueco 20', '40-50'])
  assert.equal(tidy(clips), clips, 'sin huecos no cambia nada')
})

test('quitar un tramo marcado deja negro del mismo largo', () => {
  assert.deepEqual(show(liftRange(three(), 4, 13, snap)), ['0-4', 'hueco 9', '23-30', '40-50'])
})

test('recortar sin imán mantiene a los demás en su sitio', () => {
  const clips = three()
  assert.deepEqual(show(keepPositions(clips, trimStartTo(clips, 13, snap), clips[1].id)), [
    '0-10',
    'hueco 3',
    '23-30',
    '40-50',
  ])
  const shorter = setEdge(clips, clips[1].id, 'to', 26, 100, snap)
  assert.deepEqual(show(keepPositions(clips, shorter, clips[1].id)), ['0-10', '20-26', 'hueco 4', '40-50'])
})

test('alargar un clip se come el hueco de al lado', () => {
  const clips = [clip(0, 10), gap(5), clip(40, 50)]
  const longer = setEdge(clips, clips[0].id, 'to', 13, 100, snap)
  assert.deepEqual(show(keepPositions(clips, longer, clips[0].id)), ['0-13', 'hueco 2', '40-50'])
})

test('mover un clip a un sitio libre o más allá del final', () => {
  const clips = three()
  assert.deepEqual(show(moveTo(clips, clips[0].id, 35)), ['hueco 10', '20-30', '40-50', 'hueco 5', '0-10'])
  const holes = [clip(0, 5), gap(20), clip(40, 50)]
  assert.deepEqual(show(moveTo(holes, holes[2].id, 8)), ['0-5', 'hueco 3', '40-50'])
})
