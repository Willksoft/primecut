import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { base, DEFAULT_SECONDS, isBlank, isLegacyBase, reach, tail, withBase } from './background.ts'
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import { gap, isBase, isGap, tidy } from './gaps.ts'
import { parse, restore, serialize } from './project.ts'
import { needsCanvas, room } from './room.ts'
import { duration, length, newClip } from './timeline.ts'

const piece = (at: number, to: number, lane = 1): Item => ({ ...newClip('title', 3600), from: 0, to, at, lane })
const roundTrip = (value: unknown) => parse(JSON.parse(JSON.stringify(value)))
const noPath = () => undefined

test('el fondo por defecto es un hueco con `canvas`: sin archivo', () => {
  const clip = base()
  assert.ok(isGap(clip) && isBase(clip))
  assert.equal(clip.mediaId, '')
  assert.equal(length(clip), DEFAULT_SECONDS)
  assert.equal(isBase(gap(2)), false)
  assert.equal(isBase(tail(3)), true)
})

test('limpiar la pista principal no se lleva el fondo, pero sí los huecos del final', () => {
  const only = [base(4)]
  assert.equal(tidy(only), only)
  const video = newClip('v', 6)
  assert.deepEqual(tidy([video, gap(2)]), [video])
  assert.deepEqual(tidy([video, tail(2)]).map((c) => c.canvas), [undefined, 0])
  // Un fondo partido en dos vuelve a ser uno solo, igual de largo.
  const joined = tidy([{ ...base(2, 5) }, { ...base(3, 5) }])
  assert.equal(joined.length, 1)
  assert.equal(length(joined[0]), 5)
  assert.ok(isBase(joined[0]))
})

test('la pista principal siempre tiene fondo: sin nada, o con una cola suelta, vuelve el de por defecto', () => {
  assert.equal(length(withBase([], [])[0]), DEFAULT_SECONDS)
  assert.ok(isBase(withBase([], [])[0]))
  // Con capas más largas, llega hasta ellas.
  assert.equal(length(withBase([], [piece(0, 8)])[0]), 8)
  const lonely = [tail(2)]
  assert.equal(length(withBase(lonely, [])[0]), DEFAULT_SECONDS)
  const video = [newClip('v', 3)]
  assert.equal(withBase(video, []), video)
  const own = [base(12)]
  assert.equal(withBase(own, []), own)
})

test('sin nada montado es «en blanco»; con una capa o un sonido, ya no', () => {
  assert.ok(isBlank([base()], []))
  assert.equal(isBlank([base()], [piece(0, 2)]), false)
  assert.equal(isBlank([base()], [piece(0, 2, -1)]), false)
  assert.equal(isBlank([newClip('v', 2)], []), false)
})

test('el fondo crece con lo que se pone encima y no baja de su mínimo', () => {
  const clips = [base(5)]
  const long = piece(0, 12)
  assert.equal(needsCanvas(clips, [long]), false)
  assert.equal(duration(room(clips, [long], [long], () => tail(1))), 12)
  const short = piece(0, 2)
  assert.equal(duration(room(room(clips, [long], [long], () => tail(1)), [short], [short], () => tail(1))), 5)
  // Con algo que ver, la música más larga no lo alarga.
  const music = piece(0, 60, -1)
  assert.equal(reach([music]), 0)
  const layers = [short, music]
  assert.equal(room(clips, layers, [music], () => tail(1), [short]), clips)
})

test('un efecto de sonido puesto al final no se corta: el proyecto crece hasta él', () => {
  const effect = piece(4.9, 0.6, -1)
  assert.equal(duration(room([base(5)], [effect], [effect], () => tail(1))), 5.5)
  // También detrás de un video.
  const video = newClip('v', 5)
  assert.equal(duration(room([video], [effect], [effect], () => tail(1))), 5.5)
})

test('sin video ni nada que ver, la música entra entera y no se corta al añadir algo después', () => {
  const song = piece(0, 60, -1)
  const grown = room([base(5)], [song], [song], () => tail(1))
  assert.equal(duration(grown), 60)
  const text = piece(1, 3)
  assert.equal(room(grown, [song, text], [text], () => tail(1), [song]), grown)
  // Moverla o alargarla la sigue enseñando entera.
  const moved = { ...song, at: 2 }
  assert.equal(duration(room(grown, [moved, text], [moved], () => tail(1), [song, text])), 62)
  const longer = { ...song, to: 90 }
  assert.equal(duration(room(grown, [longer, text], [longer], () => tail(1), [song, text])), 90)
  // Una canción nueva sobre algo ya montado se corta donde acaba el video.
  assert.equal(duration(room([base(5)], [text, song], [song], () => tail(1), [text])), 5)
  // Si el fondo se queda sin videos y solo hay música, llega hasta ella.
  assert.equal(length(withBase([], [song])[0]), 60)
})

test('detrás de un video, la cola negra aparece y desaparece sola', () => {
  const video = newClip('v', 10)
  const long = piece(8, 6)
  assert.ok(needsCanvas([video], [long]))
  const grown = room([video], [long], [long], () => tail(1))
  assert.equal(duration(grown), 14)
  assert.ok(isBase(grown[1]) && grown[1].canvas === 0)
  const back = piece(1, 3)
  assert.deepEqual(room(grown, [back], [back], () => tail(1)), [video])
})

test('el fondo se guarda como un hueco con `canvas` y se abre igual, sin pedir ningún archivo', () => {
  const layer: Item = { ...newClip(ADJUSTMENT, 3600), to: 3, at: 1, lane: 1 }
  const file = roundTrip(serialize([], [base(7)], [layer], noPath))
  assert.deepEqual(file.media, [])
  assert.equal(file.clips[0].media, -1)
  assert.equal(file.clips[0].canvas, 7)
  const back = restore(file, [])
  assert.equal(back.clips.length, 1)
  assert.ok(isBase(back.clips[0]))
  assert.equal(back.clips[0].canvas, 7)
  assert.equal(length(back.clips[0]), 7)
  assert.equal(back.items.length, 1)
})

test('un proyecto sin ningún clip se abre con el fondo por defecto', () => {
  const restored = restore(parse({ version: 1, media: [], clips: [] }), [])
  assert.equal(restored.clips.length, 1)
  assert.ok(isBase(restored.clips[0]))
  assert.equal(length(restored.clips[0]), DEFAULT_SECONDS)
  // Con capas largas, el fondo llega hasta ellas.
  const withItems = restore(parse({ version: 1, media: [], clips: [], items: [{ media: -2, title: { text: 'x' }, from: 0, to: 9, volume: 1, muted: true, at: 0, lane: 1 }] }), [])
  assert.equal(length(withItems.clips[0]), 9)
})

test('un proyecto con video no recibe fondo', () => {
  const file = roundTrip(serialize(['m'], [newClip('m', 4)], [], () => 'C:/a.mp4'))
  const restored = restore(file, ['a'])
  assert.deepEqual(restored.clips.map((c) => c.mediaId), ['a'])
})

test('los proyectos antiguos con «Base 16x9.png» se abren con el fondo nuevo, esté el archivo o no', () => {
  const old = {
    version: 1,
    media: ['C:/proyecto/Base 16x9.png', 'C:/proyecto/Base 9x16 - 1a2b.png', 'C:/video.mp4'],
    clips: [
      { media: 0, from: 0, to: 6, volume: 1, muted: true, canvas: 6 },
      { media: 2, from: 0, to: 4, volume: 1, muted: false },
      { media: 1, from: 0, to: 3, volume: 1, muted: true, canvas: 0 },
    ],
  }
  for (const found of [['p', 'q', 'v'], [null, null, 'v']]) {
    const restored = restore(parse(old), found)
    assert.deepEqual(
      restored.clips.map((c) => [isBase(c), c.canvas, length(c)]),
      [[true, 6, 6], [false, undefined, 4], [true, 0, 3]],
    )
  }
  assert.ok(isLegacyBase('C:\\a\\Base 16x9.png'))
  assert.ok(isLegacyBase('C:/a/Base 1x1 - 3.png'))
  assert.equal(isLegacyBase('C:/a/Base de datos.png'), false)
  assert.equal(isLegacyBase('C:/a/mi Base 16x9.png'), false)
})

test('un video llamado Base no se confunde con el fondo de antes', () => {
  const file = { version: 1, media: ['C:/Base 16x9.mp4'], clips: [{ media: 0, from: 0, to: 4, volume: 1, muted: false, canvas: 4 }] }
  assert.equal(restore(parse(file), ['x']).clips[0].mediaId, 'x')
})

test('un fondo acortado a mano no vuelve a crecer solo, y uno entero no se toca', () => {
  const cut = { ...base(5), to: 3 }
  const settled = withBase([cut], [])
  assert.equal(settled[0].canvas, 3)
  assert.equal(length(settled[0]), 3)
  const whole = [base(5)]
  assert.equal(withBase(whole, []), whole)
})

test('sobre el fondo por defecto, lo de encima se compone y el resto queda en negro', () => {
  const canvas = { width: 1920, height: 1080 }
  const layer: Item = { ...newClip(ADJUSTMENT, 3600), to: 2, at: 1, lane: 1 }
  const { segments } = compose([base(5)], [layer], canvas, () => canvas)
  assert.deepEqual(segments.map((s) => [s.at, s.duration, s.layers.length]), [[0, 1, 0], [1, 2, 1], [3, 2, 0]])
  assert.ok(segments[1].layers[0].adjust)
})
