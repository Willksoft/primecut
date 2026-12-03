/**
 * Importar una carpeta de sonidos: subcarpetas como categorías, repetir sin duplicar,
 * el mismo nombre con otro tamaño y una carpeta que está dentro de la biblioteca.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, beforeEach, test } from 'node:test'
import { importSoundFolder } from './remoteSounds.ts'

const root = mkdtempSync(join(tmpdir(), 'primecut-carpeta-'))
const library = join(root, 'sonidos')
const source = join(root, 'entrada')

beforeEach(() => {
  rmSync(library, { recursive: true, force: true })
  rmSync(source, { recursive: true, force: true })
  process.env.PRIMECUT_SOUNDS = library
})

after(() => {
  delete process.env.PRIMECUT_SOUNDS
  rmSync(root, { recursive: true, force: true })
})

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

test('copia los audios de todas las subcarpetas con su categoría', () => {
  write(join(source, '01 Cinematic Booms', 'boom.mp3'), 'boom')
  write(join(source, '02 Cinematic Booms', 'hit.wav'), 'hit')
  write(join(source, 'nivel', 'profundo', 'swish.flac'), 'swish')
  write(join(source, 'suelto.ogg'), 'suelto')
  write(join(source, 'notas.txt'), 'no es audio')

  const result = importSoundFolder(source)
  assert.deepEqual(result, { added: 4, skipped: 0, failed: 0, categories: 3 })
  assert.equal(readFileSync(join(library, 'Cinematic Booms', 'boom.mp3'), 'utf8'), 'boom')
  assert.equal(readFileSync(join(library, 'Cinematic Booms', 'hit.wav'), 'utf8'), 'hit')
  assert.equal(readFileSync(join(library, 'profundo', 'swish.flac'), 'utf8'), 'swish')
  assert.equal(readFileSync(join(library, 'entrada', 'suelto.ogg'), 'utf8'), 'suelto')
  assert.equal(existsSync(join(library, 'entrada', 'notas.txt')), false)
})

test('repetir la importación no duplica', () => {
  write(join(source, 'Impactos', 'golpe.mp3'), 'golpe')

  assert.equal(importSoundFolder(source).added, 1)
  const again = importSoundFolder(source)
  assert.deepEqual(again, { added: 0, skipped: 1, failed: 0, categories: 1 })
  assert.equal(existsSync(join(library, 'Impactos', 'golpe (2).mp3')), false)
})

test('el mismo nombre con otro tamaño se copia como (2)', () => {
  write(join(source, 'Impactos', 'golpe.mp3'), 'corto')
  importSoundFolder(source)
  write(join(source, 'Impactos', 'golpe.mp3'), 'mucho más largo')

  const result = importSoundFolder(source)
  assert.deepEqual(result, { added: 1, skipped: 0, failed: 0, categories: 1 })
  assert.equal(readFileSync(join(library, 'Impactos', 'golpe.mp3'), 'utf8'), 'corto')
  assert.equal(readFileSync(join(library, 'Impactos', 'golpe (2).mp3'), 'utf8'), 'mucho más largo')
})

test('rechaza una carpeta dentro de la biblioteca', () => {
  write(join(library, 'Categoria', 'x.mp3'), 'x')

  assert.throws(() => importSoundFolder(join(library, 'Categoria')), /dentro|contiene/i)
})

test('rechaza una carpeta que contiene la biblioteca', () => {
  write(join(library, 'Categoria', 'x.mp3'), 'x')

  assert.throws(() => importSoundFolder(root), /dentro|contiene/i)
})
