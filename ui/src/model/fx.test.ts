import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose, windows } from './compose.ts'
import { FILTERS, filterGrade, TRANSITIONS } from './fx.ts'
import { chainOf, LUT_ENTRIES, RECIPES, tableOf } from './luts.ts'
import { restore, serialize } from './project.ts'
import { cropRange } from './range.ts'
import { effective, newClip, removeRange, split, type Clip } from './timeline.ts'

const canvas = { width: 1920, height: 1080 }
const size = () => ({ width: 1920, height: 1080, duration: 20 })
const snap = (_: string, t: number) => t
const into = (clip: Clip, duration = 1): Clip => ({ ...clip, transition: { id: 'fade', duration } })

test('una transición se reparte a los dos lados del corte sin cambiar la duración', () => {
  const a = { ...newClip('a', 20), from: 2, to: 6 }
  const b = into({ ...newClip('b', 20), from: 5, to: 9 })
  const result = compose([a, b], [], canvas, size)
  assert.deepEqual(result.windows, [{ id: 'fade', at: 3.5, duration: 1, cut: 4 }])
  assert.equal(result.segments.reduce((sum, s) => sum + s.duration, 0), 8)
  const mixed = result.segments.filter((s) => s.mix)
  assert.equal(mixed.length, 1)
  assert.deepEqual([mixed[0].at, mixed[0].duration, mixed[0].mix!.offset], [3.5, 1, 0])
  assert.equal(mixed[0].layers.length, 0)
  // El que sale va de 5,5 a 6,5 s de su archivo; el que entra, de 4,5 a 5,5.
  assert.deepEqual([mixed[0].mix!.a!.from, mixed[0].mix!.a!.to], [5.5, 6.5])
  assert.deepEqual([mixed[0].mix!.b!.from, mixed[0].mix!.b!.to], [4.5, 5.5])
  assert.deepEqual(result.partners.map((p) => [p.mediaId, p.from, p.to, p.at]), [
    ['b', 4.5, 5, 3.5],
    ['a', 6, 6.5, 4],
  ])
})

test('un efecto apagado con su ojo se queda en la lista pero no llega a la imagen', () => {
  const clip: Clip = { ...newClip('a', 20), effects: [{ id: 'blur', amount: 0.5, off: true }, { id: 'vignette', amount: 1 }] }
  const seen = effective(clip)
  assert.deepEqual(seen.effects?.map((e) => e.id), ['vignette'])
  // El clip del proyecto no cambia: el ojo solo lo apaga, no lo borra.
  assert.equal(clip.effects?.length, 2)
  const layer = compose([clip], [], canvas, size).segments[0].layers[0]
  assert.deepEqual(layer.effects?.map((e) => e.id), ['vignette'])
  // Con todos apagados, la capa queda sin efectos (y puede dibujarse sin pasar por ellos).
  const none = compose([{ ...clip, effects: [{ id: 'blur', amount: 1, off: true }] }], [], canvas, size).segments[0].layers[0]
  assert.equal(none.effects?.length ?? 0, 0)
})

test('sin margen en el archivo se congela el primer o el último cuadro', () => {
  const a = newClip('a', 20)
  const b = into(newClip('b', 4))
  const result = compose([a, b], [], canvas, size)
  const mix = result.segments.find((s) => s.mix)!.mix!
  assert.equal(mix.b!.from, 0)
  assert.equal(mix.b!.lead, 0.5)
  const [pre, post] = result.partners
  assert.equal(pre.lead, 0.5)
  assert.ok(post.from < 20 && post.to <= 20, `${post.from}-${post.to}`)
})

test('la primera entra desde negro y la duración se ajusta a los clips', () => {
  const first = windows([into(newClip('a', 4), 3)])[0]
  assert.deepEqual([first.at, first.duration, first.from], [0, 2, null])
  const short = windows([newClip('a', 0.4), into(newClip('b', 10), 2)])[0]
  assert.equal(short.duration, 0.4)
})

test('al dividir o recortar, la transición se queda al principio', () => {
  const clips = [newClip('a', 5), into(newClip('b', 5))]
  assert.deepEqual(split(clips, 7, snap).map((c) => Boolean(c.transition)), [false, true, false])
  assert.deepEqual(removeRange(clips, 7, 8, snap).map((c) => Boolean(c.transition)), [false, true, false])
  assert.deepEqual(cropRange(clips, [], 6, 9).clips.map((c) => Boolean(c.transition)), [false])
})

test('efectos, filtro y transición se guardan con el proyecto', () => {
  const clip: Clip = {
    ...into(newClip('a', 5)),
    filter: { id: 'cine', amount: 0.7 },
    effects: [{ id: 'blur', amount: 0.3 }],
  }
  const [back] = restore(serialize(['a'], [clip], [], () => 'C:/a.mp4'), ['m1']).clips
  assert.deepEqual([back.transition, back.filter, back.effects], [clip.transition, clip.filter, clip.effects])
})

test('un filtro a cero no cambia nada y a medias se queda a medio camino', () => {
  assert.equal(filterGrade({ id: 'bn', amount: 0 }), null)
  assert.equal(filterGrade({ id: 'no existe', amount: 1 }), null)
  assert.equal(filterGrade({ id: 'bn', amount: 1 })!.matrix[0], 0.2126)
  assert.equal(filterGrade({ id: 'bn', amount: 0.5 })!.matrix[0], 0.6063)
  assert.ok(FILTERS.length >= 20 && TRANSITIONS.length >= 40 && !TRANSITIONS.some((t) => t.id.startsWith('squeeze')))
  // Los de matriz; los de tabla se comprueban aparte.
  for (const { id } of FILTERS.filter((f) => !chainOf(f.id)))
    assert.ok(filterGrade({ id, amount: 1 })!.matrix.every((v) => v >= -2 && v <= 2), id)
})

test('hay muchos LUTs, con nombres distintos y cada uno cambia el color a su manera', () => {
  assert.ok(FILTERS.length > 150, `${FILTERS.length}`)
  assert.equal(new Set(FILTERS.map((f) => f.id)).size, FILTERS.length)
  assert.equal(new Set(FILTERS.map((f) => f.name)).size, FILTERS.length)
  const seen = new Set<string>()
  const plain = Array.from({ length: 17 * 17 * 17 * 3 }, (_, i) => {
    const point = Math.floor(i / 3)
    const level = [point % 17, Math.floor(point / 17) % 17, Math.floor(point / 289)][i % 3]
    return Math.round((level / 16) * 255)
  })
  for (const [id] of RECIPES) {
    const table = tableOf(undefined, { id, amount: 1 })!
    assert.ok(table.some((v, i) => Math.abs(v - plain[i]) > 4), `${id} no cambia nada`)
    seen.add(table.join())
    // Sin intensidad no hay tabla; a media, queda a mitad de camino.
    assert.equal(tableOf(undefined, { id, amount: 0 }), undefined)
    const half = tableOf(undefined, { id, amount: 0.5 })!
    assert.ok(half.every((v, i) => Math.abs(v - (table[i] + plain[i]) / 2) <= 1), id)
  }
  assert.equal(seen.size, RECIPES.size)
})

test('los miles de LUTs con remate también son distintos entre sí', () => {
  assert.ok(LUT_ENTRIES.length > 2000, `${LUT_ENTRIES.length}`)
  // Uno de cada trece: todos tardarían demasiado.
  const sample = LUT_ENTRIES.filter((_, i) => i % 13 === 0)
  const seen = new Set(sample.map(({ id }) => tableOf(undefined, { id, amount: 1 })!.join()))
  assert.equal(seen.size, sample.length)
})
