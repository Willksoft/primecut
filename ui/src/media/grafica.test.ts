import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alVolverGrafica, cambiosDeGrafica, vigilarGrafica } from './grafica.ts'

test('al volver la gráfica se olvida lo guardado, no al irse', () => {
  const lienzo = new EventTarget()
  const dejar = vigilarGrafica(lienzo)
  let olvidado = 0
  const sinAviso = alVolverGrafica(() => olvidado++)
  const antes = cambiosDeGrafica()

  lienzo.dispatchEvent(new Event('contextlost'))
  assert.equal(olvidado, 0)
  assert.equal(cambiosDeGrafica(), antes + 1)

  lienzo.dispatchEvent(new Event('contextrestored'))
  assert.equal(olvidado, 1)
  assert.equal(cambiosDeGrafica(), antes + 2)

  sinAviso()
  lienzo.dispatchEvent(new Event('contextrestored'))
  assert.equal(olvidado, 1)

  dejar()
  lienzo.dispatchEvent(new Event('contextlost'))
  assert.equal(cambiosDeGrafica(), antes + 3)
})
