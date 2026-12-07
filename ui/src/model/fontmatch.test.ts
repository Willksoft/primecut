import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingFontNames, normalizeFontName, similarFontNames } from './fontmatch.ts'

test('los nombres de letra se comparan sin mayúsculas, tildes ni signos', () => {
  assert.equal(normalizeFontName('Segoe UI Semibold'), 'segoe ui semibold')
  assert.equal(normalizeFontName('  Arial-Narrow  '), 'arial narrow')
})

test('sugiere las instaladas parecidas y no inventa otras', () => {
  const installed = ['Arial', 'Arial Rounded MT', 'Segoe UI', 'Agency FB', 'Times New Roman']
  assert.deepEqual(similarFontNames('Arial Narow', installed), ['Arial', 'Arial Rounded MT'])
  assert.deepEqual(similarFontNames('Segoe UI', installed), ['Segoe UI'])
  assert.deepEqual(similarFontNames('NoExiste', installed), [])
})

test('encuentra las letras sys: de un proyecto que este equipo no tiene', () => {
  const project = { clips: [{ title: { font: 'sys:Segoe UI' } }, { title: { font: 'sys:Helvetica Neue' } }], items: [{ title: { font: 'sys:segoe ui' } }] }
  assert.deepEqual(missingFontNames(project, ['Segoe UI', 'Arial']), ['Helvetica Neue'])
  // Sin lista no se puede asegurar nada: no se avisa en falso.
  assert.deepEqual(missingFontNames(project, []), [])
})
