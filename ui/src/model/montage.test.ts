import assert from 'node:assert/strict'
import { test } from 'node:test'
import { follow, type Item } from './connected.ts'
import { chooseAngle } from './multicam.ts'
import { align } from './sync.ts'
import { duration, length, newClip, remove } from './timeline.ts'
import { replaced, roll, slip } from './trim.ts'

const near = (value: number, expected: number, margin = 0.001) =>
  assert.ok(Math.abs(value - expected) <= margin, `${value} ≠ ${expected}`)
const long = () => 20

test('rodar un corte alarga uno y acorta el otro sin mover nada más', () => {
  const clips = [{ ...newClip('a', 5), from: 1 }, { ...newClip('b', 9), from: 4 }, newClip('c', 3)]
  const rolled = roll(clips, 0, 1.5, long)
  near(rolled[0].to, 6.5)
  near(rolled[1].from, 5.5)
  near(duration(rolled), duration(clips))
  near(roll(clips, 0, -100, long)[1].from, 0.02, 0.03)
  near(roll(clips, 0, 100, long)[1].from, 8.98, 0.001)
  assert.equal(roll(clips, 2, 1, long), clips)
})

test('deslizar cambia lo que se ve sin salirse del original', () => {
  const clip = { ...newClip('a', 6), from: 2 }
  assert.deepEqual([slip(clip, 3, 10).from, slip(clip, 3, 10).to], [5, 9])
  assert.deepEqual([slip(clip, 100, 10).from, slip(clip, 100, 10).to], [6, 10])
  near(slip(clip, -100, 10).from, 0)
  near(slip({ ...clip, speed: 2 }, 1, 20).from, 4)
})

test('reemplazar conserva la duración si el nuevo alcanza', () => {
  const clip = { ...newClip('a', 6), from: 2, volume: 0.5 }
  const next = replaced(clip, 'b', 8, 20)
  assert.deepEqual([next.mediaId, next.from, next.to, next.volume], ['b', 8, 12, 0.5])
  assert.deepEqual([replaced(clip, 'b', 8, 10).from, replaced(clip, 'b', 8, 10).to], [6, 10])
  near(length(replaced(clip, 'b', 0, 3)), 3)
})

test('dos grabaciones del mismo sonido se alinean', () => {
  let seed = 7
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  // Golpes sueltos, como palmadas y frases.
  const scene = new Uint8Array(6000)
  for (let i = 0; i < scene.length; i += 20 + Math.floor(random() * 90))
    scene.fill(40 + Math.floor(random() * 200), i, i + 3 + Math.floor(random() * 15))
  const camera = scene.slice(0, 5000)
  const recorder = scene.slice(730, 4000).map((v) => Math.min(255, v * 0.6 + random() * 12))
  const found = align(camera, recorder)
  near(found.offset, 7.3, 0.011)
  assert.ok(found.score > 0.5, `${found.score}`)
  near(align(recorder, camera).offset, -7.3, 0.011)
  assert.ok(align(camera, new Uint8Array(3000)).score < 0.05)
})

test('elegir cámara desde el cursor', () => {
  const second: Item = { ...newClip('b', 10), muted: true, at: 0, lane: 1, angle: 2, hidden: true }
  const third: Item = { ...newClip('c', 10), muted: true, at: 0, lane: 2, angle: 3, hidden: true }
  const two = chooseAngle([second, third], 2, 3)
  const visible = (list: Item[]) => list.filter((i) => !i.hidden).map((i) => [i.angle, i.at, i.at + length(i)])
  assert.deepEqual(visible(two), [[2, 3, 10]])
  assert.deepEqual(visible(chooseAngle(two, 3, 6)), [
    [2, 3, 6],
    [3, 6, 10],
  ])
  assert.deepEqual(visible(chooseAngle(two, 1, 5)), [[2, 3, 5]])
  assert.deepEqual(visible(chooseAngle([second], 2, 0)), [[2, 0, 10]])
  assert.equal(chooseAngle([second], 2, 12).length, 1)
})

test('los marcadores siguen a su momento al borrar clips', () => {
  const clips = [newClip('a', 4), newClip('b', 4)]
  const marker = { id: 1, at: 6, name: 'aquí' }
  assert.equal(follow(clips, remove(clips, new Set([clips[0].id])), [marker])[0].at, 2)
})
