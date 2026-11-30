import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cellLook, canvasSize, compose, covers, geometry, isDefault } from './compose.ts'
import { follow, setItemEdge, soundTracks, splitItem, type Item } from './connected.ts'
import { keepPositions } from './gaps.ts'
import { findSilences } from './silence.ts'
import { duration, length, newClip, removeRange, split, trimStartTo, type Clip } from './timeline.ts'

const near = (value: number, expected: number) => assert.ok(Math.abs(value - expected) < 0.001, `${value} ≠ ${expected}`)
const keep = (_: string, source: number) => source
const wide = { width: 1920, height: 1080 }
const tall = { width: 1080, height: 1920 }
const size = (id: string) => (id === 'v' ? tall : wide)
const fast = (): Clip => ({ ...newClip('a', 10), speed: 2 })

test('con velocidad cambian la duración y el punto del original al cortar', () => {
  const clips = [fast(), newClip('a', 4)]
  near(duration(clips), 9)
  const [left, right] = split(clips, 2, keep)
  near(left.to, 4)
  near(right.from, 4)
  near(length(left), 2)
  near(trimStartTo(clips, 3, keep)[0].from, 6)
  const [head, tail] = removeRange(clips, 1, 2, keep)
  near(head.to, 2)
  near(tail.from, 4)
})

test('sin imán, recortar un clip rápido deja el hueco que ocupaba en pantalla', () => {
  const before = [fast(), newClip('a', 4)]
  const after = keepPositions(before, [{ ...before[0], from: 4 }, before[1]], before[0].id)
  near(length(after[0]), 2)
  near(duration(after), 9)
})

test('los conectados siguen al mismo punto del original a velocidad distinta', () => {
  const clip = newClip('a', 10)
  const item: Item = { ...newClip('b', 1), at: 6, lane: 1 }
  near(follow([clip], [{ ...clip, speed: 2 }], [item])[0].at, 3)
  const quick: Item = { ...item, speed: 2, to: 8, at: 2 }
  near(splitItem([quick], quick.id, 3)[1].from, 2)
  near(setItemEdge([quick], quick.id, 'from', 2, 10)[0].at, 3)
})

test('el sonido y los silencios respetan la velocidad', () => {
  const { main } = soundTracks([{ ...fast(), fadeOut: 1 }], [])
  assert.equal(main[0].speed, 2)
  near(main[0].envelope!.at(-1)![0], 5)
  const peaks = new Uint8Array(1000).fill(100)
  peaks.fill(0, 200, 600)
  const found = findSilences([fast()], () => ({ peaks, offset: 0 }), { threshold: -34, minDuration: 0.5, padding: 0 })
  near(found[0][0], 1)
  near(found[0][1], 3)
})

test('formato del proyecto y encuadre', () => {
  assert.deepEqual(canvasSize('auto', wide), wide)
  assert.deepEqual(canvasSize('9:16', wide), tall)
  assert.deepEqual(canvasSize('auto', { width: 6000, height: 4000 }, true), { width: 1920, height: 1280 })
  const fit = geometry(wide, tall)
  near(fit.width, 1)
  near(fit.height, 0.31640625)
  assert.equal(covers(fit), false)
  assert.equal(covers(geometry(wide, tall, { fill: true })), true)
  assert.equal(covers(geometry(wide, wide)), true)
  assert.equal(covers(geometry(wide, wide, { rotate: 10 })), false)
  assert.equal(isDefault({ zoom: 1, x: 0 }), true)
  assert.equal(isDefault({ crop: [0.1, 0, 0, 0] }), false)
})

test('un B-roll que tapa todo oculta la principal; uno pequeño se ve encima', () => {
  const main = newClip('a', 10)
  const over: Item = { ...newClip('b', 4), at: 2, lane: 1 }
  const full = compose([main], [over], wide, size)
  assert.deepEqual(full.segments.map((s) => s.layers.map((l) => l.mediaId)), [['a'], ['b'], ['a']])
  assert.deepEqual(full.tracks[0].map((l) => [l.at, l.from, l.to]), [[0, 0, 2], [6, 6, 10]])

  const pip = compose([main], [{ ...over, look: { zoom: 0.3, x: 0.3 } }], wide, size)
  assert.deepEqual(pip.segments.map((s) => s.layers.map((l) => l.mediaId)), [['a'], ['a', 'b'], ['a']])
  assert.deepEqual(pip.tracks[0].map((l) => [l.at, l.to]), [[0, 10]])
  assert.equal(pip.segments[1].layers[1].plain, false)

  const vertical = compose([main], [{ ...newClip('v', 4), at: 2, lane: 1 }], wide, size)
  assert.equal(vertical.segments[1].layers.length, 2)
})

test('los huecos son tramos sin capas', () => {
  const gapped = compose([newClip('a', 2), { ...newClip('', 3) }, newClip('a', 2)], [], wide, size)
  assert.deepEqual(gapped.segments.map((s) => s.layers.length), [1, 0, 1])
  near(gapped.segments[1].duration, 3)
})

test('cada trozo de una pantalla dividida llena su celda sin deformar', () => {
  const canvas = { width: 1920, height: 1080 }
  for (const source of [canvas, { width: 1080, height: 1920 }, { width: 576, height: 326 }])
    for (const [layout, count, columns, rows] of [['columns', 6, 6, 1], ['rows', 3, 1, 3], ['grid', 4, 2, 2], ['grid', 5, 3, 2]] as const)
      for (let i = 0; i < count; i++) {
        const g = geometry(source, canvas, cellLook(source, canvas, i, count, layout))
        assert.ok(Math.abs(g.width - 1 / columns) < 1e-9 && Math.abs(g.height - 1 / rows) < 1e-9, `${layout} ${g.width}×${g.height}`)
        assert.ok(Math.abs(g.x - ((i % columns) + 0.5) / columns) < 1e-9)
        assert.ok(Math.abs(g.y - (Math.floor(i / columns) + 0.5) / rows) < 1e-9)
        // Lo que queda del archivo tiene la forma de la celda.
        const shape = (source.width * (1 - g.crop[0] - g.crop[2])) / (source.height * (1 - g.crop[1] - g.crop[3]))
        assert.ok(Math.abs(shape - canvas.width / columns / (canvas.height / rows)) < 1e-9)
      }
})
