import assert from 'node:assert/strict'
import { test } from 'node:test'
import { geometry } from './compose.ts'
import { reframeKeys, toCanvas, toSource } from './follow.ts'

const canvas = { width: 1080, height: 1920 }

test('un punto va del cuadro al archivo y vuelve, con zoom, giro y recorte', () => {
  const g = geometry({ width: 1920, height: 1080 }, canvas, { zoom: 1.7, x: 0.1, y: -0.2, rotate: 25, crop: [0.1, 0, 0.2, 0.05] })
  const [u, v] = toSource(g, canvas, 0.3, 0.6)
  const [x, y] = toCanvas(g, canvas, u, v)
  assert.ok(Math.abs(x - 0.3) < 1e-9 && Math.abs(y - 0.6) < 1e-9)
})

test('el reencuadre centra el sujeto sin dejar bordes negros', () => {
  const g = geometry({ width: 1920, height: 1080 }, canvas, { fill: true })
  const keys = reframeKeys([[0, 0.5], [1, 0.65], [2, 0.99]], g.width)
  // Con el sujeto en 0,65 su columna queda en el centro del cuadro.
  const moved = { ...g, x: 0.5 + keys[1].x }
  assert.ok(Math.abs(toCanvas(moved, canvas, 0.65, 0.5)[0] - 0.5) < 0.001)
  assert.ok(Math.abs(keys.at(-1)!.x) <= (g.width - 1) / 2 + 1e-9)
})
