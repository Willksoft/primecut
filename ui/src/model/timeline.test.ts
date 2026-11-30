import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as t from './timeline.ts'

/** Cuadros cada 0,1 s. */
const snap: t.Snap = (_, s) => Math.round(s * 10) / 10

const make = (...ranges: [number, number][]): t.Clip[] =>
  ranges.map(([from, to]) => ({ ...t.newClip('a', 100), from, to }))

const ranges = (clips: t.Clip[]) => clips.map((c) => [Number(c.from.toFixed(2)), Number(c.to.toFixed(2))])

test('dividir parte el clip bajo el cursor en un cuadro', () => {
  const clips = make([0, 10], [20, 30])
  const result = t.split(clips, 12.04, snap)
  assert.deepEqual(ranges(result), [[0, 10], [20, 22], [22, 30]])
  assert.equal(new Set(result.map((c) => c.id)).size, 3)
  assert.deepEqual(ranges(clips), [[0, 10], [20, 30]], 'no modifica la lista original')
})

test('dividir en un borde no hace nada', () => {
  const clips = make([0, 10], [20, 30])
  assert.equal(t.split(clips, 10, snap), clips)
  assert.equal(t.split(clips, 0, snap), clips)
})

test('quitar un tramo cierra el hueco aunque cruce varios clips', () => {
  const clips = make([0, 10], [20, 30], [40, 50])
  assert.deepEqual(ranges(t.removeRange(clips, 4, 23, snap)), [[0, 4], [43, 50]])
})

test('quitar un tramo dentro de un clip lo parte en dos', () => {
  const result = t.removeRange(make([0, 10]), 3, 5, snap)
  assert.deepEqual(ranges(result), [[0, 3], [5, 10]])
  assert.notEqual(result[0].id, result[1].id)
})

test('Q y W recortan hasta el cursor', () => {
  const clips = make([0, 10], [20, 30])
  assert.deepEqual(ranges(t.trimStartTo(clips, 13, snap)), [[0, 10], [23, 30]])
  assert.deepEqual(ranges(t.trimEndTo(clips, 13, snap)), [[0, 10], [20, 23]])
})

test('arrastrar un borde no sale del original ni cruza el otro borde', () => {
  const clips = make([5, 10])
  const id = clips[0].id
  assert.deepEqual(ranges(t.setEdge(clips, id, 'from', -3, 12, snap)), [[0, 10]])
  assert.deepEqual(ranges(t.setEdge(clips, id, 'to', 99, 12, snap)), [[5, 12]])
  assert.ok(t.setEdge(clips, id, 'from', 50, 12, snap)[0].from < 10)
})

test('reordenar mueve la selección conservando su orden', () => {
  const clips = make([0, 1], [1, 2], [2, 3], [3, 4])
  const ids = new Set([clips[0].id, clips[2].id])
  assert.deepEqual(ranges(t.move(clips, ids, 4)), [[1, 2], [3, 4], [0, 1], [2, 3]])
  assert.equal(t.move(clips, new Set([clips[1].id]), 1), clips, 'sin cambios devuelve la misma lista')
  assert.equal(t.move(clips, new Set([clips[1].id]), 2), clips)
})

test('duplicar y pegar crean clips con identificador propio', () => {
  const clips = make([0, 1], [1, 2])
  const result = t.duplicate(clips, new Set([clips[0].id]))
  assert.deepEqual(ranges(result), [[0, 1], [0, 1], [1, 2]])
  assert.equal(new Set(result.map((c) => c.id)).size, 3)
})

test('el punto de pegado es la unión más cercana', () => {
  const clips = make([0, 10], [0, 10])
  assert.equal(t.insertionIndex(clips, 2), 0)
  assert.equal(t.insertionIndex(clips, 8), 1)
  assert.equal(t.insertionIndex(clips, 19), 2)
})

test('clip bajo el cursor: en la unión manda el de la derecha', () => {
  const clips = make([0, 10], [20, 30])
  assert.equal(t.clipAt(clips, 10)?.index, 1)
  assert.equal(t.clipAt(clips, 20)?.index, 1)
  assert.equal(t.clipAt([], 0), null)
})
