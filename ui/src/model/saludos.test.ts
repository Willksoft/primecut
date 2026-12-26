import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { saludar } from './saludos.ts'

const t = (texto: string) => texto

test('la primera vez se presenta con su nombre', () => {
  const s = saludar({ hora: 10, dias: null, nombre: 'Copito', t })
  assert.equal(s.hola, 'Hola, soy Copito')
  assert.ok(s.respuestas.length > 1)
})

test('saluda según la hora y los días sin verse', () => {
  const de = (hora: number, dias = 0) => saludar({ hora, dias, nombre: 'Prime', t, azar: () => 0 }).hola
  assert.deepEqual([de(3), de(9), de(16), de(22), de(9, 7)], ['Qué tarde es', 'Buenos días', 'Buenas tardes', 'Buenas noches', '¡Cuánto tiempo!'])
})

test('puede preguntar por el video que se abre, y siempre hay algo que contestar', () => {
  const dichas = new Set<string>()
  for (let i = 0; i < 200; i++) {
    const s = saludar({ hora: 12, dias: 1, nombre: 'Prime', video: 'Cafetería', t })
    dichas.add(s.pregunta)
    for (const r of s.respuestas) assert.ok(r.dice || r.abre)
  }
  assert.ok(dichas.has('¿Seguimos con «Cafetería»?') && dichas.size === 3)
})

test('todo lo que dice está en inglés', () => {
  const en = JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8')) as Record<string, string>
  const dicho = new Set<string>()
  const apunta = (texto: string) => (dicho.add(texto), texto)
  for (let i = 0; i < 400; i++) saludar({ hora: i % 24, dias: i % 7 ? i % 6 : null, nombre: 'Prime', video: i % 2 ? '{0}' : undefined, t: apunta })
  assert.deepEqual([...dicho].filter((texto) => !(texto in en)), [])
})
