import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GRAPHICS } from './graphics.ts'
import { aliasesOf, matches, normalize, search, singular } from './search.ts'
import { SHAPE_ENTRIES } from './shapes.ts'
import { OWN } from './ktrans.ts'
import { TRANSITIONS } from './fx.ts'

const text = (item: { name: string; group: string; kind?: string }) => `${item.name} ${item.group} ${item.kind ? aliasesOf(item.kind) : ''}`

test('la búsqueda no mira tildes ni mayúsculas y perdona el plural', () => {
  assert.equal(normalize('  Esférerás  '), 'esfereras')
  assert.equal(singular('esferas'), 'esfera')
  assert.equal(singular('botones'), 'boton')
  assert.equal(singular('luces'), 'luz')
  assert.ok(matches('Esfera de degradado', 'ESFERAS'))
  assert.ok(!matches('Anillo de luz', 'esfera'))
})

test('una lista de búsquedas y lo que sale primero', () => {
  const list = [
    { id: 'orbe', text: 'Orbe de degradado, esfera' },
    { id: 'mensaje', text: 'Burbuja de mensaje y chat' },
    { id: 'boton', text: 'Botón que se pulsa con un clic' },
    { id: 'desenfoque', text: 'Desenfoque de movimiento, blur' },
    { id: 'onda', text: 'Ondas que pasan, wave' },
    { id: 'anillo', text: 'Anillo y círculo' },
  ]
  const first = (query: string) => search(list, query, (item) => item.text).items[0]?.id
  assert.equal(first('esfera'), 'orbe')
  assert.equal(first('esferas'), 'orbe')
  assert.equal(first('orbe'), 'orbe')
  assert.equal(first('burbuja de chat'), 'mensaje')
  assert.equal(first('burbuja de mensaje'), 'mensaje')
  assert.equal(first('botón que se pulsa'), 'boton')
  assert.equal(first('clic'), 'boton')
  assert.equal(first('desnfoque'), 'desenfoque')
  assert.equal(first('ondas'), 'onda')
  assert.equal(first('anillo'), 'anillo')
  // Lo que no se parece a nada no se inventa.
  assert.deepEqual(search(list, 'xyzzy', (item) => item.text).items, [])
})

test('los catálogos de verdad contestan a las palabras de la calle', () => {
  const piezas = search(GRAPHICS, 'esferas', text)
  assert.ok(piezas.all && piezas.items.some((g) => g.kind === 'se-orb'), '«esferas» encuentra el orbe')
  const chat = search(GRAPHICS, 'burbuja de chat', text)
  assert.ok(chat.items.some((g) => /^(se-bubble|nt-chat|sc-messages)$/.test(g.kind)), 'una burbuja de chat es un mensaje')
  const boton = search(GRAPHICS, 'boton que se pulsa', text)
  assert.ok(boton.all && boton.items.some((g) => /^(cl-button|btn-)/.test(g.kind)), '«botón que se pulsa» es un clic')
  assert.ok(search(GRAPHICS, 'logo xyzzy', text).any, 'si una palabra no está, enseña lo que coincide en parte')

  // Las formas, por sus nombres de todos los días.
  assert.ok(search(SHAPE_ENTRIES, 'corazon', text).items.some((s) => s.kind === 'heart'))
  assert.ok(search(SHAPE_ENTRIES, 'flechas', text).items.some((s) => /flecha/.test(s.kind)))

  // Las transiciones y sus gestos.
  assert.ok(search(TRANSITIONS, 'barrido', text).items.length > 0)
  assert.ok(search(TRANSITIONS, 'desenfoque', text).items.length > 0)
  assert.ok(search(OWN, 'giro', (t) => `${t.name} ${t.group}`).items.length > 0)
})
