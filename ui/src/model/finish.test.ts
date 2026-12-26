import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isNeutral, saturationMatrix, stages } from './color.ts'
import { type Item } from './connected.ts'
import { compose, type Layer } from './compose.ts'
import { group, ungroup } from './compound.ts'
import { cropRange } from './range.ts'
import { duration, newClip, type Clip } from './timeline.ts'
import { styled, TITLE } from './title.ts'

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

const canvas = { width: 1920, height: 1080 }
const size = () => canvas
/** Por dónde van las animaciones de una capa en un instante del video. */
const clocks = (layer: Layer, time: number) => {
  const gone = time - layer.at
  const source = (m?: { shift: number; rate: number }) => (m ? m.shift + m.rate * ((layer.fxAt ?? 0) + gone) : undefined)
  return {
    title: layer.title && (layer.titleAt ?? 0) + gone,
    titleLength: layer.titleLength,
    keys: layer.title && (layer.titleAt ?? 0) + gone + (layer.title.fxShift ?? 0),
    move: layer.move && (layer.moveAt ?? 0) + gone,
    moveLength: layer.moveLength,
    mask: source(layer.maskMotion),
    group: layer.group?.opacityAt(gone),
    x: layer.keyed?.(gone).geometry.x,
  }
}
const layerAt = (clips: Clip[], items: Item[], id: number, time: number) =>
  compose(clips, items, canvas, size).segments.find((s) => time >= s.at && time < s.at + s.duration)!.layers.find((l) => l.clipId === id)!

test('en un tramo exportado las animaciones siguen por donde iban', () => {
  const base = newClip('v', 10)
  const word: Item = {
    ...newClip(TITLE, 6),
    from: 1,
    to: 7,
    at: 1,
    lane: 1,
    title: { ...styled('lower', 'Hola'), animIn: 'subir', fxKeys: { blur: { keys: [[1, 0], [6, 1]] } } } as Item['title'],
    motion: { in: 'fade' } as unknown as Item['motion'],
    keys: [{ at: 1, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, { at: 7, x: 0.4, y: 0, zoom: 1, rotate: 0, opacity: 1 }],
    fadeGroup: { id: 9, keys: [[0, 0], [6, 1]] },
  }
  const photo: Item = { ...newClip('f', 8), speed: 2, at: 2, lane: 2, mask: { shape: 'rect' } as unknown as Item['mask'], maskKeys: { x: { keys: [[0, 0], [8, 1]] } } as unknown as Item['maskKeys'] }
  // Empieza a mitad de las dos capas y acaba antes que ellas.
  const cut = cropRange([base], [word, photo], 3, 5)
  for (const item of [word, photo])
    for (const time of [3.2, 4.7]) assert.deepEqual(JSON.stringify(rounded(clocks(layerAt(cut.clips, cut.items, item.id, time - 3), time - 3))), JSON.stringify(rounded(clocks(layerAt([base], [word, photo], item.id, time), time))))
  // Recortado dos veces (un compuesto recortado, y de él un tramo) sigue igual.
  const twice = cropRange(cut.clips, cut.items, 1, 2)
  assert.deepEqual(rounded(clocks(layerAt(twice.clips, twice.items, word.id, 0.5), 0.5)), rounded(clocks(layerAt([base], [word, photo], word.id, 4.5), 4.5)))
})

const rounded = (values: Record<string, number | undefined>) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === undefined ? v : Math.round(v * 1000) / 1000]))

test('al separar un compuesto recortado no queda rastro del recorte', () => {
  const a: Item = { ...newClip('a', 4), at: 0, lane: 1 }
  const b: Item = { ...newClip('b', 4), at: 0, lane: 2 }
  const made = group([newClip('v', 8)], [a, b], new Set([a.id, b.id]))!
  const items = made.items.map((i) => (i.id === made.made ? { ...i, from: 1, to: 3 } : i))
  const apart = ungroup(made.clips, items, made.made)!
  assert.deepEqual(apart.items.map((i) => [i.from, i.to, 'trimmed' in i]), [[1, 3, false], [1, 3, false]])
})
