import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spacedWords } from './spaces.ts'

test('las palabras guardan los espacios seguidos y no se cortan en un espacio duro', () => {
  assert.deepEqual(spacedWords('REF  SR-07 / TOP'), [
    { space: '', word: 'REF' },
    { space: '  ', word: 'SR-07' },
    { space: ' ', word: '/' },
    { space: ' ', word: 'TOP' },
  ])
  assert.deepEqual(
    spacedWords('X 0.000   Y 0.000').map((w) => w.word),
    ['X', '0.000  ', 'Y', '0.000'],
  )
  // Lo de los bordes no cuenta; un párrafo de solo espacios no tiene palabras.
  assert.deepEqual(spacedWords('  Hola  ').map((w) => [w.space, w.word]), [['', 'Hola']])
  assert.deepEqual(spacedWords('   '), [])
})
