import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadReady } from './ready.ts'
import { LATEST_PROJECT, movesOf, projectTextStyles, stillOf } from './textstyles.ts'

// Los estilos salen de READY, que carga las recreaciones aparte: se esperan antes de mirarlos.
await loadReady()

test('los estilos del último video salen primero, quietos y con su movimiento', () => {
  const { still, animated, latest } = projectTextStyles()
  assert.ok(latest.size >= 10, `${latest.size}`)
  assert.ok(still.length > 50)
  assert.ok(animated.length > 20)
  // Quietos no se mueven nunca; los animados sí.
  assert.ok(still.every((t) => !movesOf(t.title) && !t.title.animOut))
  assert.ok(animated.every((t) => movesOf(t.title)))
  // Los del último proyecto van al principio de las dos listas.
  const n = still.filter((t) => latest.has(t.id)).length
  assert.ok(n >= 5 && still.slice(0, n).every((t) => latest.has(t.id)))
  assert.ok(animated.slice(0, animated.filter((t) => latest.has(t.id)).length).every((t) => latest.has(t.id)))
  assert.ok([...latest].every((id) => id.startsWith(`${LATEST_PROJECT}-`)))
  assert.equal(new Set(still.map((t) => t.id)).size, still.length)
})

test('quitar el movimiento deja todo lo demás', () => {
  const title = { text: 'a', size: 0.1, color: '#fff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5, font: 'x', animIn: 'fade|all|forward', animOut: 'fade|all|forward', animTune: { in: { delay: 1 } } } as const
  const quiet = stillOf({ ...title })
  assert.equal(quiet.animIn, undefined)
  assert.equal(quiet.animTune, undefined)
  assert.equal(quiet.font, 'x')
})
