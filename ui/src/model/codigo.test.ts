import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EJEMPLO_CODIGO, nombreDeArchivo } from './codigo.ts'

test('el archivo se llama como la composición, sin lo que Windows no admite', () => {
  assert.equal(nombreDeArchivo(EJEMPLO_CODIGO), 'Video en código.mjs')
  assert.equal(nombreDeArchivo("export default { nombre: 'Promo: 2/3?', capas: [] }"), 'Promo 23.mjs')
  assert.equal(nombreDeArchivo('export default { capas: [] }'), 'video.mjs')
})

test('el ejemplo es un módulo con su composición por defecto', () => {
  assert.match(EJEMPLO_CODIGO, /export default \{/)
  assert.match(EJEMPLO_CODIGO, /capas: \[/)
})
