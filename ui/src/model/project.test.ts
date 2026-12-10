import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gap } from './gaps.ts'
import { parse, restore, serialize } from './project.ts'
import { newClip } from './timeline.ts'
import { TITLE } from './title.ts'

const paths: Record<string, string> = { m1: 'C:/a.mp4', m2: 'C:/b.mp4', m3: 'C:/c.mp3' }
const roundTrip = (value: unknown) => parse(JSON.parse(JSON.stringify(value)))

test('guardar y abrir conserva los cortes y las pistas', () => {
  const clips = [{ ...newClip('m2', 9), from: 1.5, volume: 0.5 }, { ...newClip('m1', 4), muted: true }]
  const items = [{ ...newClip('m3', 3), at: 2.5, lane: -1 }]
  const file = roundTrip(serialize(['m1', 'm2'], clips, items, (id) => paths[id]))
  assert.deepEqual(file.media, ['C:/a.mp4', 'C:/b.mp4', 'C:/c.mp3'])
  const restored = restore(file, ['x', 'y', 'z'])
  assert.deepEqual(
    restored.clips.map(({ id: _, ...c }) => c),
    [
      { mediaId: 'y', from: 1.5, to: 9, volume: 0.5, muted: false },
      { mediaId: 'x', from: 0, to: 4, volume: 1, muted: true },
    ],
  )
  assert.deepEqual(
    restored.items.map(({ mediaId, at, lane }) => [mediaId, at, lane]),
    [['z', 2.5, -1]],
  )
})

test('incluye videos usados aunque se quitaran de la biblioteca', () => {
  const file = serialize(['m1'], [newClip('m3', 2)], [], (id) => paths[id])
  assert.deepEqual(file.media, ['C:/a.mp4', 'C:/c.mp3'])
  assert.equal(file.clips[0].media, 1)
})

test('un video que no se encuentra solo pierde sus clips', () => {
  const file = serialize([], [newClip('m1', 2), newClip('m2', 3)], [], (id) => paths[id])
  assert.equal(restore(file, [null, 'y']).clips.length, 1)
})

test('los huecos de la pista principal se conservan', () => {
  const clips = [newClip('m1', 2), gap(3), newClip('m2', 4)]
  const restored = restore(roundTrip(serialize(['m1', 'm2'], clips, [], (id) => paths[id])), ['a', 'b']).clips
  assert.deepEqual(restored.map((c) => [c.mediaId, c.to]), [['a', 2], ['', 3], ['b', 4]])
})

test('guardar y abrir conserva el nombre, el color de tarjeta y el de las pistas', () => {
  const clip = { ...newClip('m1', 3), name: 'Toma buena', tag: 'verde' }
  const file = roundTrip(serialize(['m1'], [clip], [], (id) => paths[id], { 0: { name: 'Títulos', color: 'azul' }, 1: { color: 'rosa' } }))
  assert.equal(file.clips[0].name, 'Toma buena')
  assert.equal(file.clips[0].tag, 'verde')
  const restored = restore(file, ['x'])
  assert.equal(restored.clips[0].name, 'Toma buena')
  assert.equal(restored.clips[0].tag, 'verde')
  assert.deepEqual(restored.tracks, { 0: { name: 'Títulos', color: 'azul' }, 1: { color: 'rosa' } })
})

test('un color de tarjeta o de pista que no existe se descarta al abrir', () => {
  const file = roundTrip(serialize(['m1'], [newClip('m1', 3)], [], (id) => paths[id]))
  file.clips[0].tag = 'inventado'
  file.tracks = { 0: { color: 'inventado' }, 1: { color: 'morado' } }
  const restored = restore(file, ['x'])
  assert.equal(restored.clips[0].tag, undefined)
  assert.deepEqual(restored.tracks, { 1: { color: 'morado' } })
})

test('abre proyectos sin pistas conectadas y rechaza lo que no es un proyecto', () => {
  assert.deepEqual(restore(parse({ version: 1, media: [], clips: [] }), []).items, [])
  for (const bad of [null, {}, { version: 2, media: [], clips: [] }, { version: 1, media: [1], clips: [] }])
    assert.throws(() => parse(bad))
})

test('los ajustes de una pieza viajan con el proyecto y lo que no vale se limpia', () => {
  const clip = {
    ...newClip(TITLE, 4),
    muted: true,
    title: {
      text: 'Pieza',
      size: 0.1,
      color: '#ffffff',
      box: false,
      bold: false,
      align: 'center' as const,
      x: 0.5,
      y: 0.5,
      graphic: {
        kind: 'propia',
        code: 'circulo(0, 0, 100, color)',
        ajustes: { Radio: 120, Punto: { x: 0.2, y: 0.8 }, Malo: Number.NaN },
      },
    },
  }
  const file = roundTrip(serialize([], [clip], [], () => undefined))
  assert.deepEqual(file.clips[0].title?.graphic?.ajustes, { Radio: 120, Punto: { x: 0.2, y: 0.8 } })
  const restored = restore(file, [])
  assert.deepEqual(restored.clips[0].title?.graphic?.ajustes, { Radio: 120, Punto: { x: 0.2, y: 0.8 } })
})

test('las demás líneas de tiempo se guardan con sus archivos y vuelven en su sitio', () => {
  const other = (name: string, id: string, at = 0) => ({ name, clips: [newClip(id, 3)], items: [{ ...newClip('m3', 1), at, lane: -1 }], tracks: { 1: { hidden: true } }, markers: [{ id: 7, at: 2, name: 'aquí' }] })
  const file = roundTrip(
    serialize(['m1'], [newClip('m1', 4)], [], (id) => paths[id], {}, 'auto', [], undefined, {}, { sequences: [other('Uno', 'm2'), other('Tres', 'm1', 1)], sequence: { name: 'Dos', at: 1 } }),
  )
  assert.deepEqual(file.media, ['C:/a.mp4', 'C:/b.mp4', 'C:/c.mp3'])
  const back = restore(file, ['x', 'y', 'z'])
  assert.deepEqual(back.sequences.map((s) => s.name), ['Uno', 'Dos', 'Tres'])
  assert.equal(back.sequence, back.sequences[1].id)
  assert.equal(back.clips[0].mediaId, 'x')
  assert.equal(back.sequences[0].clips[0].mediaId, 'y')
  assert.deepEqual(back.sequences[2].items.map((i) => [i.mediaId, i.at, i.lane]), [['z', 1, -1]])
  assert.equal(back.sequences[0].markers[0].name, 'aquí')
  assert.ok(back.sequences[0].tracks[1]?.hidden)
})

test('con una sola línea de tiempo el proyecto es el de siempre', () => {
  const file = roundTrip(serialize(['m1'], [newClip('m1', 4)], [], (id) => paths[id]))
  assert.ok(!('sequences' in file) && !('sequence' in file))
  assert.deepEqual(restore(file, ['x']).sequences, [])
})

test('el arreglo de imagen guarda el video sin tocar', () => {
  const file = roundTrip(serialize(['m2'], [{ ...newClip('m2', 4), clean: { noise: 50, flicker: true, lens: 0, dry: 'm1' } }], [], (id) => paths[id]))
  assert.deepEqual(restore(file, ['y', 'x']).clips[0].clean, { noise: 50, flicker: true, lens: 0, dry: 'x' })
})
