import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assign, combo, keyName, lookup, parseOverrides, reset } from './keys.ts'

const list = [
  { label: 'Dividir', keys: ['s', 'ctrl+b'] },
  { label: 'Borrar', keys: ['delete'] },
  { label: 'Silenciar', keys: ['m'] },
]
const pressed = (key: string, mods: Partial<Record<'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey', boolean>> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
})

test('leer la combinación pulsada', () => {
  assert.equal(combo(pressed(' ')), 'space')
  assert.equal(combo(pressed('Z', { ctrlKey: true, shiftKey: true })), 'ctrl+shift+z')
  assert.equal(combo(pressed('+', { ctrlKey: true, shiftKey: true })), 'ctrl+plus')
  assert.equal(combo(pressed('Shift', { shiftKey: true })), null)
  assert.equal(keyName('ctrl+shift+arrowleft'), 'Ctrl Mayús ←')
})

test('al reasignar una tecla, quien la tenía la pierde', () => {
  const { overrides, taken } = assign(list, {}, 'Silenciar', 's')
  assert.deepEqual(taken, ['Dividir'])
  assert.deepEqual(overrides, { Silenciar: ['s'], Dividir: ['ctrl+b'] })
  const map = lookup(list, overrides)
  assert.equal(map.get('s')?.label, 'Silenciar')
  assert.equal(map.get('ctrl+b')?.label, 'Dividir')
  assert.equal(map.get('m'), undefined)
})

test('restablecer devuelve las de fábrica y las libera', () => {
  const { overrides } = assign(list, {}, 'Silenciar', 's')
  assert.deepEqual(reset(list, overrides, 'Dividir'), { Silenciar: [] })
  assert.deepEqual(reset(list, overrides, 'Silenciar'), { Dividir: ['ctrl+b'] })
  // Volver a la de siempre no deja rastro.
  assert.deepEqual(assign(list, { Borrar: ['x'] }, 'Borrar', 'delete').overrides, {})
})

test('lo guardado que no se entiende se ignora', () => {
  assert.deepEqual(parseOverrides('no es json'), {})
  assert.deepEqual(parseOverrides('[1]'), {})
  assert.deepEqual(parseOverrides('{"a":["x"],"b":3,"c":[1]}'), { a: ['x'] })
  assert.deepEqual(parseOverrides(null), {})
})

test('un atajo cambiado sigue valiendo aunque la acción se llame de otra forma', () => {
  assert.deepEqual(parseOverrides('{"Proyecto nuevo":["ctrl+alt+n"],"Dividir en el cursor":["x"]}'), { 'Video nuevo': ['ctrl+alt+n'], 'Dividir en el cursor': ['x'] })
})
