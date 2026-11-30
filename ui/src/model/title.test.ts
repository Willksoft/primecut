import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { pictureTrack, soundTracks, type Item } from './connected.ts'
import { restore, serialize } from './project.ts'
import { assembleCues, parseSrt, writeSrt } from './srt.ts'
import { newClip } from './timeline.ts'
import { styled, TITLE } from './title.ts'

const wide = { width: 1920, height: 1080 }
const title: Item = { ...newClip(TITLE, 3), muted: true, title: styled('lower', 'Hola'), at: 2, lane: 1 }

test('un título se ve encima sin tapar el video, y no suena', () => {
  const main = newClip('a', 10)
  const { segments } = compose([main], [title], wide, (id) => (id === TITLE ? { ...wide, seeThrough: true } : wide))
  assert.deepEqual(segments.map((s) => s.layers.map((l) => l.mediaId)), [['a'], ['a', TITLE], ['a']])
  assert.equal(segments[1].layers[1].title?.text, 'Hola')
  assert.deepEqual(pictureTrack([main], [title]).map((p) => p.mediaId), ['a'])
  assert.equal(soundTracks([main], [title]).extra.length, 0)
})

test('una imagen con transparencia a pantalla completa deja ver lo de debajo', () => {
  const overlay: Item = { ...newClip('png', 3), at: 0, lane: 1 }
  const { segments } = compose([newClip('a', 3)], [overlay], wide, (id) => ({ ...wide, seeThrough: id === 'png' }))
  assert.deepEqual(segments[0].layers.map((l) => l.mediaId), ['a', 'png'])
})

test('los títulos se guardan en el proyecto sin archivo', () => {
  const main = newClip('a', 10)
  const file = serialize(['a'], [main], [title], (id) => (id === 'a' ? 'C:/a.mp4' : undefined))
  assert.deepEqual(file.media, ['C:/a.mp4'])
  const back = restore(file, ['m1'])
  assert.equal(back.items[0].mediaId, TITLE)
  assert.deepEqual(back.items[0].title, title.title)
  assert.deepEqual([back.items[0].at, back.items[0].lane, back.items[0].to], [2, 1, 3])
})

test('leer y escribir SRT', () => {
  const text = '﻿1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>Hola</i>\r\nmundo\r\n\r\n2\r\n01:00:00.25 --> 01:00:01,000\r\nFin\r\n\r\nbasura'
  const cues = parseSrt(text)
  assert.deepEqual(cues, [
    { from: 1.5, to: 3, text: 'Hola\nmundo' },
    { from: 3600.25, to: 3601, text: 'Fin' },
  ])
  assert.deepEqual(parseSrt(writeSrt(cues)), cues)
})

test('una frase que roza la anterior empieza cuando se dice', () => {
  const cue = '0\n00:00:12,000 --> 00:00:15,300\nLuego'
  const [only] = assembleCues([{ from: 0, to: 30, srt: cue }], [[8.86, 12.27], [14.39, 17.9]])
  assert.ok(Math.abs(only.from - 14.34) < 0.01, String(only.from))
})

test('las frases transcritas se ajustan a la voz y las largas se parten', () => {
  const speech: [number, number][] = [[0, 1.9], [4, 6.6], [8, 20]]
  const cues = assembleCues(
    [
      { from: 0, to: 7, srt: '0\n00:00:00,000 --> 00:00:02,000\nHola\n\n1\n00:00:02,000 --> 00:00:07,000\nAdiós\n\n2\n00:00:07,000 --> 00:00:07,000\n.' },
      { from: 8, to: 20, srt: `0\n00:00:00,000 --> 00:00:12,000\n${'palabra '.repeat(20)}` },
    ],
    speech,
  )
  assert.deepEqual(cues.slice(0, 2).map((c) => [c.text, c.from, c.to]), [['Hola', 0, 2], ['Adiós', 3.95, 6.85]])
  const long = cues.slice(2)
  assert.equal(long.length, 3)
  assert.ok(long.every((c) => c.text.length <= 70))
  assert.equal(long[0].from, 8)
  assert.ok(Math.abs(long.at(-1)!.to - 20) < 0.01)
  assert.equal(long.map((c) => c.text).join(' '), 'palabra '.repeat(20).trim())
})
