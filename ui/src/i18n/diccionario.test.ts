import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { find, setWords } from './lang.ts'

const words = JSON.parse(readFileSync(new URL('./en.json', import.meta.url), 'utf8')) as Record<string, string>
setWords(words)

interface Text {
  text: string
  file: string
  kind: string
}

test('todo lo escrito en las pantallas tiene su inglés', async () => {
  const { collect } = (await import(new URL('../../scripts/textos.mjs', import.meta.url).href)) as { collect(): Text[] }
  const missing = collect().filter((t) => t.kind === 'jsx' && /\p{L}{2}/u.test(t.text) && find(t.text) === undefined)
  assert.deepEqual(
    missing.map((t) => `${t.file}: ${t.text}`),
    [],
    'Añade cada texto a src/i18n/en.json (si se escribe igual en inglés, con el mismo valor).',
  )
})

test('una traducción no pide huecos que su original no tiene', () => {
  const holes = (text: string) => new Set(text.match(/\{[\da-dp]\}/g) ?? [])
  const wrong = Object.entries(words).filter(([from, to]) => [...holes(to)].some((hole) => !holes(from).has(hole)))
  assert.deepEqual(wrong, [])
})

test('los nombres compuestos salen enteros en inglés, sin mezclar', () => {
  assert.equal(find('3 de 10'), '3 of 10')
  assert.equal(find('Distribución: Clásica'), 'Layout: Classic')
  assert.equal(find('Fundido + una vuelta'), 'Fade + one turn')
  assert.equal(find('Onda de lado rápida · letras'), 'Fast sideways wave · letters')
  assert.equal(find('Ajustar a la ventana (Mayús+Z)'), 'Fit to window (Shift+Z)')
  assert.equal(find('Edita María de la Cruz. Los cambios te llegan solos.'), 'María de la Cruz is editing. Changes reach you by themselves.')
  assert.equal(find('movió «Reel» de «Ideas raras» a «En edición»'), 'moved “Reel” from “Ideas raras” to “Editing”')
  // Un patrón corto no se traga una frase que no conoce.
  assert.equal(find('Quitar la cosa rara'), undefined)
})
