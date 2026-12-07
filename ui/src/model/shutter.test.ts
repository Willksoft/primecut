import assert from 'node:assert/strict'
import { test } from 'node:test'
import { graphicTitle } from './graphics.ts'
import { PIEZA_PROPIA } from './ownpiece.ts'
import { keenShutter, MOST_SHUTTER, movingSamples, shutterOf, shutterSamples, usualShutter } from './shutter.ts'

test('las piezas escritas con código traen una estela más larga; los fondos, ninguna', () => {
  assert.equal(usualShutter(PIEZA_PROPIA), 3)
  assert.equal(usualShutter('nv-dotfield'), 1)
  assert.equal(shutterOf(graphicTitle('bg-starfield').graphic!), 0)
})

test('lo que pone la persona manda, dentro de los límites', () => {
  assert.equal(shutterOf({ kind: 'bg-starfield', shutter: 3 }), 3)
  assert.equal(shutterOf({ kind: PIEZA_PROPIA, shutter: 99 }), MOST_SHUTTER)
  assert.equal(shutterOf({ kind: PIEZA_PROPIA, shutter: -1 }), 0)
  assert.equal(shutterOf({ kind: PIEZA_PROPIA, shutter: Number.NaN }), 3)
  assert.equal(shutterOf({ kind: PIEZA_PROPIA, blur: false, shutter: 3 }), 0)
})

test('cuanto más larga la estela, más instantes, sin pasarse', () => {
  assert.ok(shutterSamples(1) < shutterSamples(3))
  assert.ok(shutterSamples(MOST_SHUTTER) <= 24 && shutterSamples(0.1) >= 8)
  assert.equal(keenShutter({ kind: 'nv-dotfield' }), false)
  assert.equal(keenShutter({ kind: 'nv-dotfield', shutter: 2 }), true)
})

test('una pieza pequeña que corre mucho lleva tantos instantes como una grande', () => {
  // Lo de siempre: según lo que cambia el cuadro entero.
  assert.deepEqual([movingSamples(5, 5), movingSamples(10, 10), movingSamples(20, 20)], [5, 8, 12])
  // La pila de widgets que pasa cambia poco el cuadro (10) pero mucho donde está (80).
  assert.equal(movingSamples(10, 80), 24)
  assert.equal(movingSamples(4, 40), 16)
  assert.ok(movingSamples(20, 16) >= 12)
})
