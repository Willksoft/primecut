import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'
import { FLAT_SOUND, isFlat, tidySound } from './voice.ts'

test('los ajustes de sonido se quedan en sus márgenes', () => {
  assert.ok(isFlat(tidySound(undefined)))
  assert.deepEqual(tidySound({ voice: 'zzz' as never, bass: 40, compress: -3 }), { ...FLAT_SOUND, bass: 12 })
})

test('la limpieza de voz también se queda en sus márgenes y cuenta como ajuste', () => {
  const fx = tidySound({ gate: 250, deess: -5, lowcut: 40, loud: 100 })
  assert.deepEqual(fx, { ...FLAT_SOUND, gate: 100, lowcut: 40, loud: 100 })
  for (const key of ['gate', 'deess', 'lowcut', 'loud'] as const) assert.equal(isFlat({ ...FLAT_SOUND, [key]: 10 }), false)
})

test('el volumen del proyecto se guarda solo si no es el de siempre y vuelve al abrir', () => {
  const none = serialize([], [newClip('a', 5)], [], (id) => `C:/${id}.mp4`)
  assert.equal(none.master, undefined)
  assert.equal(restore(none, ['m1']).master, 1)
  const loud = serialize([], [newClip('a', 5)], [], (id) => `C:/${id}.mp4`, {}, 'auto', [], () => undefined, { master: 1.4 })
  assert.equal(loud.master, 1.4)
  assert.equal(restore(loud, ['m1']).master, 1.4)
  assert.equal(restore({ ...loud, master: 9 }, ['m1']).master, 2)
})

test('el proyecto recuerda el sonido sin tocar para poder volver', () => {
  const sound = { ...FLAT_SOUND, voice: 'robot' as const, dry: 'original' }
  const clip: Clip = { ...newClip('copia', 5), sound }
  const file = serialize([], [clip], [], (id) => `C:/${id}.mp4`)
  assert.equal(file.media.length, 2)
  const [back] = restore(file, ['m1', 'm2']).clips
  assert.deepEqual(back.sound, { ...sound, dry: `m${file.media.indexOf('C:/original.mp4') + 1}` })
})
