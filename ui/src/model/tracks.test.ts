import assert from 'node:assert/strict'
import { test } from 'node:test'
import { namedTrack, tidyTrackState, trackName } from './connected.ts'
import { tagById } from './tags.ts'

test('las pistas se llaman Principal, Pista N y Audio N', () => {
  assert.equal(trackName(0), 'Principal')
  assert.equal(trackName(1), 'Pista 1')
  assert.equal(trackName(3), 'Pista 3')
  assert.equal(trackName(-2), 'Audio 2')
  assert.equal(namedTrack({}, 2), 'Pista 2')
  assert.equal(namedTrack({ 2: { name: 'Rótulo' } }, 2), 'Rótulo')
})

test('al cargar solo se aceptan nombres y colores de pista válidos', () => {
  const tracks = tidyTrackState({
    0: { name: '  Títulos  ', color: 'azul', muted: true },
    1: { name: 42, color: 'inventado' },
    2: { name: '   ' },
    3: { color: 'no-existe' },
    70: { name: 'fuera' },
    malo: { name: 'no' },
  })
  assert.deepEqual(tracks, { 0: { name: 'Títulos', color: 'azul', muted: true } })
  assert.equal(tagById('azul')?.name, 'Azul')
  assert.equal(tagById('inventado'), undefined)
})
