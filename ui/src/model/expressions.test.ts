import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluateExpression, expressionProblem } from './expressions.ts'
import { fxMoves, trackValue, type FxTrack } from './fxanim.ts'
import { tidyTracks } from './props.ts'

const at = (expr: string, time = 1, value = 10) => evaluateExpression(expr, { time, value })

test('expresiones: cuentas, variables y funciones', () => {
  assert.equal(at('value + time * 30', 2, 5), 65)
  assert.equal(at('-value / 4'), -2.5)
  assert.equal(at('(1 + 2) * 3 % 4'), 1)
  assert.equal(at('time > 0.5 ? 1 : 0', 0.2), 0)
  assert.equal(at('Math.max(1, 7, 3) + abs(-2)'), 9)
  assert.equal(at('clamp(value, 0, 5)'), 5)
  assert.equal(at('linear(time, 0, 2, 0, 100)', 0.5), 25)
  assert.equal(at('ease(time, 0, 1, 0, 10)', 1), 10)
  assert.equal(at('radiansToDegrees(PI)'), 180)
  // Dividir entre cero no rompe: da 0.
  assert.equal(at('value / 0'), 0)
})

test('expresiones: wiggle tiembla cerca del valor y repite lo mismo en el mismo instante', () => {
  const values = [0, 0.13, 0.5, 1.7, 3.2].map((t) => at('wiggle(3, 2)', t, 50)!)
  assert.ok(values.every((v) => Math.abs(v - 50) <= 2))
  assert.ok(new Set(values.map((v) => v.toFixed(4))).size > 2)
  assert.equal(at('wiggle(3, 2)', 1.7, 50), values[3])
  const r = at('random(10, 20)', 0.4)!
  assert.ok(r >= 10 && r <= 20)
  assert.equal(at('random(10, 20)', 0.4), r)
})

test('expresiones: lo mal escrito se dice y no se ejecuta', () => {
  assert.equal(expressionProblem('wiggle(2, 0.05)'), null)
  assert.match(expressionProblem('alert(1)')!, /No existe la función «alert»/)
  assert.match(expressionProblem('window')!, /No existe «window»/)
  assert.match(expressionProblem('constructor.constructor("x")()')!, /No existe/)
  assert.match(expressionProblem('1 +')!, /se corta/)
  assert.match(expressionProblem('x'.repeat(500))!, /como mucho/)
  assert.equal(at('"texto"'), null)
})

test('expresiones: en una pista animada, sobre lo que dan sus claves; loopOut repite', () => {
  const track: FxTrack = { keys: [[0, 0], [1, 100]], ease: 'linear', expr: 'loopOut()' }
  assert.equal(trackValue(track, 0.5), 50)
  assert.equal(Math.round(trackValue(track, 1.25)), 25)
  assert.equal(Math.round(trackValue({ ...track, expr: 'loopOut("pingpong")' }, 1.25)), 75)
  assert.equal(Math.round(trackValue({ ...track, expr: 'loopOut("continue")' }, 2)), 200)
  // Una fórmula rota deja las claves como estaban.
  assert.equal(trackValue({ ...track, expr: 'roto(' }, 0.5), 50)
  // Con expresión la pista cuenta como que se mueve aunque tenga una sola clave.
  assert.equal(fxMoves({ blur: { keys: [[0, 1]] } }, 0, 5), false)
  assert.equal(fxMoves({ blur: { keys: [[0, 1]], expr: 'wiggle(1, 1)' } }, 0, 5), true)
})

test('expresiones: viajan en el proyecto y lo que no es texto se descarta', () => {
  const tidy = tidyTracks<Record<string, FxTrack>>({ x: { keys: [[0, 0.5]], expr: ' wiggle(2, 0.05) ' }, y: { keys: [[0, 1]], expr: 7 } }, ['x', 'y'])!
  assert.equal(tidy.x.expr, 'wiggle(2, 0.05)')
  assert.equal('expr' in tidy.y, false)
})
