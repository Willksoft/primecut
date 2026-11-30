import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { COMPOUND, combine, flatten, group, ungroup } from './compound.ts'
import type { Item } from './connected.ts'
import { poseAt } from './keyframes.ts'
import { restore, serialize } from './project.ts'
import { duration, newClip, type Clip } from './timeline.ts'

const canvas = { width: 1920, height: 1080 }
const size = () => canvas
const item = (media: string, at: number, lane: number, seconds = 2): Item => ({ ...newClip(media, seconds), at, lane })

test('juntar principal y encima deja un solo clip que suena y se ve igual', () => {
  const clips = [newClip('a', 3), newClip('b', 4), newClip('c', 2)]
  const items = [item('t', 4, 1), item('u', 8, 2, 1)]
  const made = group(clips, items, new Set([clips[1].id, items[0].id]))!
  assert.deepEqual(made.clips.map((c) => c.mediaId), ['a', COMPOUND, 'c'])
  assert.equal(made.items.length, 1)
  assert.equal(duration(made.clips), 9)
  const flat = flatten(made.clips, made.items, {}, canvas)
  assert.deepEqual(flat.clips.map((c) => c.mediaId), ['a', 'b', 'c'])
  assert.deepEqual(flat.items.map((i) => [i.mediaId, i.at, i.lane]).sort(), [['t', 4, 1], ['u', 8, 2]])
  // Lo mismo que antes de juntar.
  const looks = (c: Clip[], i: Item[]) => compose(c, i, canvas, size).segments.map((s) => [s.duration, s.layers.map((l) => l.mediaId)])
  assert.deepEqual(looks(flat.clips, flat.items), looks(clips, items))
})

test('lo que no va seguido, o uno solo, no se junta', () => {
  const clips = [newClip('a', 3), newClip('b', 4), newClip('c', 2)]
  assert.equal(group(clips, [], new Set([clips[0].id, clips[2].id])), null)
  assert.equal(group(clips, [], new Set([clips[0].id])), null)
})

test('mover y agrandar el compuesto mueve el conjunto; recortarlo recorta lo de dentro', () => {
  const items = [{ ...item('x', 1, 1, 4), look: { x: 0.2, zoom: 0.5 } }, item('y', 2, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items.find((i) => i.mediaId === COMPOUND)!
  assert.deepEqual([compound.at, compound.to, compound.lane], [1, 4, 1])
  const moved = made.items.map((i) => (i === compound ? { ...i, look: { zoom: 0.5, y: 0.1 }, from: 1.5, to: 4 } : i))
  const flat = flatten(made.clips, moved, {}, canvas)
  const x = flat.items.find((i) => i.mediaId === 'x')!
  assert.deepEqual([x.look!.x, x.look!.y, x.look!.zoom], [0.1, 0.1, 0.25])
  assert.equal(x.from, 1.5)
  assert.ok(x.id < 0 && Math.floor(-x.id / 10_000) === compound.id)
  // La capa de arriba sigue arriba.
  assert.ok(flat.items.find((i) => i.mediaId === 'y')!.lane > x.lane)
})

test('un compuesto con claves anima a todos los de dentro', () => {
  const items = [item('x', 0, 1, 2), item('y', 0, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items[0]
  const key = (at: number, x: number) => ({ at, x, y: 0, zoom: 1, rotate: 0, opacity: 1 })
  const flat = flatten(made.clips, [{ ...compound, keys: [key(0, 0), key(2, 0.4)], keyEase: 'linear' }], {}, canvas)
  for (const child of flat.items) assert.ok(Math.abs(poseAt(child.keys!, 1, 'linear').x - 0.2) < 0.01)
  const turned = combine({ x: 0, y: 0, zoom: 2, rotate: 90, opacity: 0.5 }, { x: 0.1, y: 0, zoom: 1, rotate: 10, opacity: 1 }, canvas)
  assert.ok(Math.abs(turned.x) < 1e-9 && Math.abs(turned.y - (0.2 * 1920) / 1080) < 1e-9)
  assert.deepEqual([turned.zoom, turned.rotate, turned.opacity], [2, 100, 0.5])
})

test('desagrupar devuelve lo que había y el proyecto guarda lo de dentro', () => {
  const clips = [newClip('a', 3), newClip('b', 4)]
  const items = [item('t', 4, 1)]
  const made = group(clips, items, new Set([clips[0].id, clips[1].id, items[0].id]))!
  const back = ungroup(made.clips, made.items, made.made)!
  assert.deepEqual(back.clips.map((c) => c.mediaId), ['a', 'b'])
  assert.deepEqual(back.items.map((i) => [i.mediaId, i.at, i.lane]), [['t', 4, 1]])
  const file = serialize([], made.clips, made.items, (id) => `C:/${id}.mp4`)
  assert.deepEqual([...file.media].sort(), ['C:/a.mp4', 'C:/b.mp4', 'C:/t.mp4'])
  const read = restore(file, file.media.map((path) => path.slice(3, -4)))
  assert.equal(read.clips[0].mediaId, COMPOUND)
  assert.deepEqual(read.clips[0].inner!.clips.map((c) => c.mediaId), ['a', 'b'])
  assert.deepEqual(read.clips[0].inner!.items.map((i) => [i.mediaId, i.at, i.lane]), [['t', 4, 1]])
})
