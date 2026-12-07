import assert from 'node:assert/strict'
import { test } from 'node:test'
import { familyOf, fontName, ownFontId, parseOwnFont, styled } from './title.ts'

test('una letra propia se guarda, se lee y dibuja con su familia', () => {
  const id = ownFontId({ id: 'a1b2c3d4e5f60718', name: 'Mi Letra', weight: 700 })
  assert.equal(id, 'own:a1b2c3d4e5f60718:700:Mi Letra')
  assert.deepEqual(parseOwnFont(id), { id: 'a1b2c3d4e5f60718', name: 'Mi Letra', weight: 700 })
  const title = { ...styled('title', 'Hola'), font: id }
  assert.match(familyOf(title), /own-a1b2c3d4e5f60718/)
  assert.equal(fontName(id), 'Mi Letra')
  // Un texto sin fuente propia sigue usando la de la aplicación.
  assert.equal(fontName(undefined), 'Inter')
})
