/**
 * Pruebas de la revisión del movimiento: la rejilla y su máscara, el cambio entre cuadros, qué escenas
 * cuentan como quietas y qué cuadros se miran. Sin FFmpeg ni aplicación.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { change, gridFor, pairsIn, sceneMotion, SE_MUEVE, stillOnes } from './movimiento.ts'

test('la rejilla sigue la forma del cuadro y, con pantalla, solo mira dentro', () => {
  assert.deepEqual([gridFor(9 / 16).ancho, gridFor(9 / 16).alto], [72, 128])
  assert.deepEqual([gridFor(16 / 9).ancho, gridFor(16 / 9).alto], [128, 72])
  const g = gridFor(1, { x: 0.25, y: 0.25, ancho: 0.5, alto: 0.5 })
  assert.equal(g.mascara?.reduce((a, b) => a + b, 0), 36 * 36)
})

test('el cambio entre dos cuadros es la diferencia media, solo donde mira la máscara', () => {
  const g = gridFor(1)
  const size = g.ancho * g.alto
  const a = new Uint8Array(size)
  const b = new Uint8Array(size).fill(10)
  assert.equal(change(a, b, g), 10)
  const half = { ...g, mascara: Uint8Array.from({ length: size }, (_, i) => (i < size / 2 ? 1 : 0)) }
  const c = Uint8Array.from({ length: size }, (_, i) => (i < size / 2 ? 0 : 200))
  assert.equal(change(a, c, half), 0, 'lo de fuera de la pantalla no cuenta')
})

test('cuenta como quieta la escena que en el video se mueve y en lo tuyo apenas', () => {
  const list = [
    { desde: 0, hasta: 2, video: 40, tuyo: 0 },
    { desde: 2, hasta: 4, video: 40, tuyo: 12 },
    { desde: 4, hasta: 6, video: SE_MUEVE - 1, tuyo: 0 },
    { desde: 6, hasta: 8, video: 7, tuyo: 1 },
  ]
  assert.deepEqual(stillOnes(list).map((s) => s.desde), [0, 6])
})

test('se miran tres parejas de cuadros seguidos lejos de los cortes; una escena muy corta, ninguna', () => {
  const pairs = pairsIn({ desde: 1, hasta: 3 })
  assert.equal(pairs.length, 3)
  for (const [a, b] of pairs) {
    assert.ok(a >= 1.2 && b <= 2.8, `${a}–${b}`)
    assert.ok(Math.abs(b - a - 1 / 6) < 0.002)
  }
  assert.deepEqual(pairsIn({ desde: 1, hasta: 1.4 }), [])
})

test('el movimiento de una escena del video sale de sus cuadros seguidos, sin los de junto a los cortes', () => {
  const g = gridFor(1)
  const size = g.ancho * g.alto
  // Doce cuadros a 6 por segundo (2 s): los seis primeros quietos y los seis últimos cambiando 30.
  const all = new Uint8Array(size * 12)
  for (let i = 6; i < 12; i++) all.fill(i % 2 ? 30 : 0, i * size, (i + 1) * size)
  assert.equal(sceneMotion(all, g, { desde: 0, hasta: 1 }), 0)
  assert.equal(sceneMotion(all, g, { desde: 1, hasta: 2 }), 30)
  assert.equal(sceneMotion(all, g, { desde: 0, hasta: 0.3 }), undefined)
})
