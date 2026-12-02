import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import type { Item } from './connected.ts'
import { edgeSteps, newCutout, tidyBehind, tidyCutout, validFor } from './cutout.ts'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'
import { TITLE } from './title.ts'

const canvas = { width: 1080, height: 1920 }
// Un texto tiene zonas transparentes: no tapa lo de debajo.
const size = (id: string) => (id === TITLE ? { ...canvas, seeThrough: true } : canvas)
const text = (at: number, lane: number, seconds = 2): Item => ({
  ...newClip(TITLE, 3600),
  to: seconds,
  at,
  lane,
  title: { text: 'HOLA', x: 0.5, y: 0.5, size: 0.1, color: '#ffffff', box: false, bold: true, align: 'center' },
})

test('sin ajustes el borde no se toca; contraer sube el umbral y expandir lo baja', () => {
  assert.equal(edgeSteps({ grow: 0, soft: 0, feather: 0 }), null)
  const shrink = edgeSteps({ grow: -100, soft: 0, feather: 0 })!
  const grow = edgeSteps({ grow: 100, soft: 0, feather: 0 })!
  assert.ok(shrink.low > 0.5 - 1e-9 || shrink.low + shrink.high > 1)
  assert.ok(grow.low + grow.high < 1)
  assert.ok(shrink.sigma > 0 && grow.sigma > 0)
})

test('suavizar estrecha la rampa y el plumado solo desenfoca', () => {
  const smooth = edgeSteps({ grow: 0, soft: 100, feather: 0 })!
  assert.ok(smooth.high - smooth.low < 0.3)
  const feather = edgeSteps({ grow: 0, soft: 0, feather: 100 })!
  assert.deepEqual([feather.low, feather.high], [0, 1])
  assert.ok(feather.sigma > smooth.sigma)
})

test('los números se dejan dentro de sus límites', () => {
  const c = tidyCutout({ matte: 'm', of: 'a', grow: 400, soft: -3, feather: Number.NaN, halo: 55 })!
  assert.deepEqual([c.on, c.grow, c.soft, c.feather, c.halo], [true, 100, 0, 0, 55])
  assert.equal(tidyCutout({ grow: 1 }), undefined)
  assert.deepEqual(tidyBehind({ link: 4 }), { link: 4 })
  assert.deepEqual(tidyBehind({}), {})
})

test('el recorte solo vale para el video que se analizó', () => {
  const c = newCutout('m', 'a')
  assert.ok(validFor(c, 'a'))
  assert.ok(!validFor(c, 'b'))
  assert.ok(!validFor(undefined, 'a'))
})

test('un clip recortado deja ver lo de debajo; apagado o de otro video, no', () => {
  const base = newClip('a', 5)
  const layerOf = (clip: Clip) => compose([clip], [], canvas, size).segments[0].layers[0]
  const on = layerOf({ ...base, cutout: newCutout('m', 'a') })
  assert.ok(on.cutout && !on.plain && on.seeThrough)
  assert.equal(layerOf({ ...base, cutout: { ...newCutout('m', 'a'), on: false } }).cutout, undefined)
  assert.equal(layerOf({ ...base, cutout: newCutout('m', 'otro') }).cutout, undefined)
  assert.equal(layerOf(base).cutout, undefined)
})

test('una capa «detrás» lleva encima una copia recortada de la persona, con sus mismas claves', () => {
  const person: Clip = {
    ...newClip('a', 6),
    cutout: { ...newCutout('m', 'a'), on: false },
    keys: [
      { at: 0, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 },
      { at: 4, x: 0.1, y: 0, zoom: 1.4, rotate: 0, opacity: 1 },
    ],
  }
  const behind = { ...text(1, 1, 3), behind: {} }
  const { segments, tracks } = compose([person], [behind], canvas, size)
  const middle = segments.find((s) => s.at <= 1.5 && s.at + s.duration >= 1.5)!
  // Persona entera, texto y, otra vez, la persona recortada por encima.
  assert.deepEqual(middle.layers.map((l) => [l.clipId === person.id, Boolean(l.title), Boolean(l.cutout)]), [
    [true, false, false],
    [false, true, false],
    [true, false, true],
  ])
  assert.deepEqual(middle.layers[2].geometry, middle.layers[0].geometry)
  // La copia va en su propia pista, justo después de la del texto.
  assert.equal(tracks.length, 3)
  assert.ok(tracks[2].every((l) => l.cutout) && tracks[2].length >= 1)
  // Fuera de lo que dura el texto no hay copia.
  const before = segments.find((s) => s.at + s.duration <= 1)!
  assert.equal(before.layers.length, 1)
})

test('«detrás» solo mira lo recortable de abajo, y con `link` solo esa capa', () => {
  const person: Item = { ...newClip('a', 6), at: 0, lane: 1, link: 7, cutout: newCutout('m', 'a') }
  const other: Item = { ...newClip('b', 6), at: 0, lane: 2, link: 8, cutout: newCutout('n', 'b') }
  const textLayers = (behind: { link?: number }) =>
    compose([newClip('f', 6)], [person, other, { ...text(1, 3), behind }], canvas, size).segments.find((s) => s.at <= 1.5 && s.at + s.duration >= 1.5)!.layers
  // Sin `link`, las dos personas pasan por delante del texto.
  assert.equal(textLayers({}).filter((l) => l.cutout).length, 4)
  // Con `link`, solo la del 8.
  const only = textLayers({ link: 8 })
  assert.equal(only.filter((l) => l.cutout).length, 3)
  assert.equal(only.at(-1)!.mediaId, 'b')
  // Sin nada recortable debajo, no cambia nada.
  assert.equal(compose([newClip('f', 6)], [{ ...text(1, 1), behind: {} }], canvas, size).tracks.flat().filter((l) => l.cutout).length, 0)
})

test('el recorte y «detrás» se guardan con el proyecto y los proyectos antiguos siguen igual', () => {
  const clip: Clip = { ...newClip('a', 5), cutout: { ...newCutout('m', 'a'), grow: 20, feather: 30, halo: 40 } }
  const behind: Item = { ...text(0, 1), behind: { link: 3 } }
  const paths: Record<string, string> = { a: 'C:/a.mp4', m: 'C:/a - fondo.mp4' }
  const file = serialize(['a'], [clip], [behind], (id) => paths[id])
  assert.ok(file.media.includes('C:/a - fondo.mp4'))
  const back = restore(file, file.media.map((_, i) => `id${i}`))
  assert.equal(back.clips[0].cutout!.matte, `id${file.media.indexOf('C:/a - fondo.mp4')}`)
  assert.equal(back.clips[0].cutout!.of, `id${file.media.indexOf('C:/a.mp4')}`)
  assert.deepEqual([back.clips[0].cutout!.grow, back.clips[0].cutout!.feather, back.clips[0].cutout!.halo], [20, 30, 40])
  assert.deepEqual(back.items[0].behind, { link: 3 })
  // Un proyecto de antes no trae nada de esto.
  const old = restore(serialize(['a'], [newClip('a', 5)], [], (id) => paths[id]), ['id0'])
  assert.equal(old.clips[0].cutout, undefined)
})
