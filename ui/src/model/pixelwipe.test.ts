import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PARAMS } from './animfx.ts'
import { OWN } from './ktrans.ts'
import { motionParams } from './motion.ts'
import { PIXEL_DIRECTIONS, PIXEL_TINT, pixelWipe } from './pixelwipe.ts'

const value = (values: number[], name: (typeof PARAMS)[number]) => values[PARAMS.indexOf(name)]

test('el barrido de píxeles no toca nada a 0 y tapa a 1 con el color pedido', () => {
  assert.deepEqual(pixelWipe(0, 0), {})
  const full = pixelWipe(1, Math.PI / 2, { color: '#ff0000' })
  assert.equal(full.pwipe, 1)
  assert.equal(full.pwangle, Math.PI / 2)
  assert.deepEqual([full.pwr, full.pwg, full.pwb], [1, 0, 0])
  // Un color que no se entiende vuelve al amarillo de siempre.
  assert.equal(pixelWipe(0.5, 0, { color: 'nada' }).pwr, parseInt(PIXEL_TINT.slice(1, 3), 16) / 255)
})

test('la capa entra por bloques, sale hacia el mismo lado y el barrido recorre solo su caja', () => {
  const move = { id: 'pw-right', amount: 0.5, duration: 1, ease: 'linear', color: '#3aa0ff' }
  const entering = motionParams({ in: move }, 0.25, 4, [0.5, 0.4], [0.4, 0.2])
  assert.ok(value(entering, 'pwipe') > 0.7)
  assert.equal(value(entering, 'pwangle'), 0)
  assert.ok(Math.abs(value(entering, 'pwbx') - 0.3) < 1e-4 && Math.abs(value(entering, 'pwbw') - 0.4) < 1e-4)
  assert.ok(Math.abs(value(entering, 'pwb') - 1) < 1e-4)
  // Al salir se tapa primero lo que apareció primero: el ángulo va al revés.
  const leaving = motionParams({ out: move }, 3.75, 4, [0.5, 0.5], [0.4, 0.2])
  assert.ok(value(leaving, 'pwipe') > 0.7)
  assert.ok(Math.abs(value(leaving, 'pwangle') - Math.PI) < 1e-4)
  // Una capa que llena el cuadro no lleva caja; quieta, nada.
  assert.equal(value(motionParams({ in: move }, 0.25, 4, [0.5, 0.5], [1, 1]), 'pwbw'), 0)
  assert.equal(value(motionParams({ in: move }, 2, 4), 'pwipe'), 0)
})

test('hay una transición propia por dirección, con el mismo nombre que la entrada', () => {
  for (const d of PIXEL_DIRECTIONS) {
    const own = OWN.find((t) => t.id === `k-pw-${d.id}`)
    assert.equal(own?.name, `Barrido de píxeles ${d.arrow}`)
    assert.equal(own?.at(0.5).b.pwangle, d.angle)
  }
})
