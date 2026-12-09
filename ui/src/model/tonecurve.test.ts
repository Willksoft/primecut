import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { grade, isAdvanced, isNeutral, lutOf, LUT_SIZE } from './color.ts'
import { chromaOf, histogramOf, parade, vector } from './scopes.ts'
import { curveOf, hasCurves, straight, tidyCurves, tidyPoints } from './tonecurve.ts'

test('la curva pasa por sus puntos y no se pasa entre ellos', () => {
  const f = curveOf(tidyPoints([[0, 0], [0.25, 0.1], [0.75, 0.9], [1, 1]]))
  for (const [x, y] of [[0, 0], [0.25, 0.1], [0.75, 0.9], [1, 1]]) assert.ok(Math.abs(f(x) - y) < 1e-9)
  let before = 0
  for (let i = 0; i <= 100; i++) {
    const v = f(i / 100)
    assert.ok(v >= before - 1e-9 && v >= 0 && v <= 1, `en ${i / 100}: ${v}`)
    before = v
  }
  // Un tramo plano se queda plano.
  assert.equal(curveOf([[0, 0.5], [0.5, 0.5], [1, 1]])(0.25), 0.5)
})

test('los puntos que llegan de fuera se ordenan y limpian; la recta no cuenta', () => {
  assert.deepEqual(tidyPoints([[2, -1], ['a', 1], [0.5, 0.5], [0.5, 0.9], [0, 0]]), [[0, 0], [0.5, 0.5], [1, 0]])
  assert.deepEqual(tidyPoints('nada'), straight())
  assert.equal(tidyCurves({ master: straight() }), undefined)
  assert.equal(hasCurves({ red: [[0, 0], [0.5, 0.5], [1, 1]] }), false)
  assert.equal(hasCurves({ red: [[0, 0.2], [1, 1]] }), true)
})

test('las curvas entran en el color y en la tabla que usan el visor y la exportación', () => {
  const color = { curves: { master: [[0, 1], [1, 0]] as [number, number][] } }
  assert.equal(isNeutral({ curves: undefined }), true)
  assert.equal(isAdvanced(color), true)
  const [r, g, b] = grade(color, 0.2, 0.5, 1)
  assert.ok(Math.abs(r - 0.8) < 1e-6 && Math.abs(g - 0.5) < 1e-6 && b < 1e-6)
  const table = lutOf(color)
  assert.equal(table.length, LUT_SIZE ** 3 * 3)
  assert.deepEqual([...table.slice(0, 3)], [255, 255, 255])
  assert.deepEqual([...table.slice(-3)], [0, 0, 0])
  // Otra curva, otra tabla.
  assert.notDeepEqual(lutOf({ curves: { red: [[0, 0.5], [1, 1]] } }).slice(0, 3), table.slice(0, 3))
})

test('medidores: histograma, parada y vectorscopio de un color liso', () => {
  const width = 8
  const height = 4
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let at = 0; at < pixels.length; at += 4) pixels.set([200, 20, 20, 255], at)
  const [red, green] = histogramOf(pixels)
  assert.equal(red[200], width * height)
  assert.equal(green[20], width * height)

  const out = new Uint8ClampedArray(26 * 10 * 4)
  parade(pixels, width, height, out, 26, 10, 8, 1)
  const row = 10 - 1 - Math.round((200 / 255) * 9)
  assert.ok(out[(row * 26) * 4 + 3] > 0, 'el rojo cae en su fila')
  assert.equal(out[(row * 26 + 8) * 4 + 3], 0, 'el hueco entre paneles queda vacío')

  // El gris cae en el centro; el rojo, arriba y algo a la izquierda.
  assert.deepEqual(chromaOf(128, 128, 128).map((v) => Math.round(v * 1000)), [0, 0])
  const [cb, cr] = chromaOf(200, 20, 20)
  assert.ok(cr > 0.2 && cb < 0)
  const scope = new Uint8ClampedArray(64 * 64 * 4)
  vector(pixels, scope, 64)
  const lit = [...Array(64 * 64).keys()].filter((i) => scope[i * 4 + 3] > 0)
  assert.equal(lit.length, 4)
  assert.ok(Math.floor(lit[0] / 64) < 32 && lit[0] % 64 < 32)
})
