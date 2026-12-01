import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Applied } from './fx.ts'
import { addStack, cleanStack, freeName, parseMine } from './myeffects.ts'

const stack: Applied[] = [
  { id: 'a-focus-edges', amount: 0.8, zone: { kind: 'radial', invert: true, fade: 0.5 }, clock: { shift: 3, rate: 1 } },
  { id: 'a-fisheye', amount: 0.6, speed: 1.5, tune: { fish: 1.2 } },
]

test('lo guardado no lleva lo que depende de la capa de donde sale', () => {
  const clean = cleanStack(stack)
  assert.equal(clean[0].clock, undefined)
  assert.deepEqual(clean[0].zone, { kind: 'radial', invert: true, fade: 0.5 })
  // Es una copia: cambiar la original no la toca.
  stack[1].tune!.fish = 9
  assert.equal(clean[1].tune!.fish, 1.2)
  stack[1].tune!.fish = 1.2
})

test('al ponerlo se añaden sus partes y las que ya estaban se sustituyen', () => {
  const mine = { name: 'Mi efecto 1', effects: stack }
  const onClip = addStack([{ id: 'a-fisheye', amount: 0.2 }, { id: 'a-shake', amount: 1 }], mine)
  assert.deepEqual(onClip.map((e) => e.id), ['a-shake', 'a-focus-edges', 'a-fisheye'])
  assert.equal(onClip.at(-1)!.amount, 0.6)
  assert.equal(addStack(undefined, mine).length, 2)
})

test('los nombres libres y lo guardado a medias', () => {
  assert.equal(freeName([]), 'Mi efecto 1')
  assert.equal(freeName([{ name: 'Mi efecto 2', effects: [] }]), 'Mi efecto 3')
  assert.equal(freeName([{ name: 'Mi efecto 1', effects: [] }, { name: 'Mi efecto 2', effects: [] }]), 'Mi efecto 3')
  assert.deepEqual(parseMine([{ name: 'a', effects: [{ id: 'x', amount: 1 }] }, { name: 3 }, { name: 'b', effects: [{ id: 'y' }] }, null]).map((e) => e.name), ['a'])
  assert.deepEqual(parseMine('no'), [])
})
