import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ATTACK, combine, duck, fades, panEnvelope, pointsEnvelope, RELEASE, shift, tidyPans, valueAt, voiceRanges, withPan, withPoint } from './audio.ts'

const near = (value: number, expected: number, what = '') =>
  assert.ok(Math.abs(value - expected) < 0.02, `${what} ${value} ≠ ${expected}`)

/** 10 s de onda con voz entre 2 y 4 s y entre 6 y 8 s. */
function speech(): Uint8Array {
  const peaks = new Uint8Array(1000)
  peaks.fill(100, 200, 400)
  peaks.fill(100, 600, 800)
  return peaks
}
const voice = (volume = 1) => ({ peaks: speech(), source: 0, at: 0, length: 10, volume })

test('fundidos de entrada y salida', () => {
  const envelope = fades(10, 2, 4)
  near(valueAt(envelope, 0), 0)
  near(valueAt(envelope, 1), 0.5)
  near(valueAt(envelope, 4), 1)
  near(valueAt(envelope, 8), 0.5)
  near(valueAt(envelope, 10), 0)
  assert.deepEqual(fades(10), [], 'sin fundidos no hay curva')
  near(valueAt(fades(2, 5, 5), 2), 1, 'un fundido no pasa del largo del clip:')
})

test('detecta la voz, une pausas cortas e ignora silencios y trozos mudos', () => {
  assert.deepEqual(voiceRanges([voice()]), [[2, 4], [6, 8]])
  const close = speech()
  close.fill(100, 450, 600)
  assert.deepEqual(voiceRanges([{ ...voice(), peaks: close }]), [[2, 8]])
  assert.deepEqual(voiceRanges([voice(0)]), [])
})

test('la música baja antes de la voz y vuelve después', () => {
  const envelope = duck([[2, 4], [6, 8]], 0, 10, 0.25)
  near(valueAt(envelope, 1), 1)
  near(valueAt(envelope, 2 - ATTACK / 2), 0.625)
  near(valueAt(envelope, 3), 0.25)
  near(valueAt(envelope, 4 + RELEASE / 2), 0.625)
  near(valueAt(envelope, 5), 1)
  near(valueAt(envelope, 7), 0.25)
  assert.deepEqual(duck([[20, 22]], 0, 10), [])
})

test('una música que empieza a mitad de una frase ya empieza baja', () => {
  const envelope = duck([[2, 4]], 3, 5, 0.2)
  near(valueAt(envelope, 0), 0.2)
  near(valueAt(envelope, 2), 1)
})

test('dos voces muy seguidas no hacen subir la música entre medias', () => {
  const envelope = duck([[2, 4], [4.4, 6]], 0, 8, 0.2)
  assert.ok(valueAt(envelope, 4.2) < 0.7, `${valueAt(envelope, 4.2)}`)
  near(valueAt(envelope, 5), 0.2)
})

test('combinar y recortar curvas', () => {
  const both = combine(fades(10, 2), duck([[1, 3]], 0, 10, 0.5))
  near(valueAt(both, 1), 0.25)
  near(valueAt(shift(fades(10, 4), 2), 0), 0.5)
})

test('los puntos de volumen siguen al original al recortar y acelerar', () => {
  const points = withPoint(withPoint(withPoint(undefined, 6, 0.2), 2, 1), 4, 2)
  assert.deepEqual(points, [[2, 1], [4, 1], [6, 0.2]])
  const piece = pointsEnvelope(points, 5, 9, 2)
  near(valueAt(piece, 0), 0.6)
  near(valueAt(piece, 0.5), 0.2)
  near(valueAt(piece, 2), 0.2)
  assert.deepEqual(pointsEnvelope([], 0, 4), [])
  assert.equal(withPoint(points, 2.01, 0.5).length, 3)
})

test('el balance animado lleva un punto en el centro y suma el de su pista', () => {
  const points = withPan(withPan(undefined, 0, -1), 4, 1)
  assert.deepEqual(panEnvelope(points, 0, 4, (s) => s), [[0, -1], [2, 0], [4, 1]])
  assert.deepEqual(panEnvelope(points, 2, 4, (s) => s - 2, 0.5), [[0, 0.5], [2, 1]])
  assert.deepEqual(panEnvelope(undefined, 0, 4, (s) => s), [])
  assert.deepEqual(tidyPans([[2, 9], ['x', 0], [1, -0.5]]), [[1, -0.5], [2, 1]])
  assert.equal(tidyPans([]), undefined)
})
