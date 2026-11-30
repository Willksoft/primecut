import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'
import { FLAT_SOUND, isFlat, tidySound } from './voice.ts'

test('los ajustes de sonido se quedan en sus márgenes', () => {
  assert.ok(isFlat(tidySound(undefined)))
  assert.deepEqual(tidySound({ voice: 'zzz' as never, bass: 40, compress: -3 }), { ...FLAT_SOUND, bass: 12 })
})

test('el proyecto recuerda el sonido sin tocar para poder volver', () => {
  const sound = { ...FLAT_SOUND, voice: 'robot' as const, dry: 'original' }
  const clip: Clip = { ...newClip('copia', 5), sound }
  const file = serialize([], [clip], [], (id) => `C:/${id}.mp4`)
  assert.equal(file.media.length, 2)
  const [back] = restore(file, ['m1', 'm2']).clips
  assert.deepEqual(back.sound, { ...sound, dry: `m${file.media.indexOf('C:/original.mp4') + 1}` })
})
