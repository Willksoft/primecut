import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { movePin, pinAt, tidyPuppet, warp, type Point } from './puppet.ts'
import { parse, restore, serialize } from './project.ts'

const near = (a: Point, b: Point) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01, `${a} no es ${b}`)

test('los puntos clavados llegan exactos y lo demás los sigue', () => {
  const rest: Point[] = [[0, 0], [100, 0], [0, 100], [100, 100]]
  const now: Point[] = [[0, 0], [130, -10], [0, 100], [100, 100]]
  near(warp(rest, now, [100, 0]), [130, -10])
  near(warp(rest, now, [0, 100]), [0, 100])
  const between = warp(rest, now, [90, 8])
  assert.ok(between[0] > 100 && between[0] < 132 && between[1] < 8)
  // Si nada se mueve, nada se deforma; con un solo punto, todo se desplaza.
  near(warp(rest, rest, [37, 61]), [37, 61])
  near(warp([[10, 10]], [[15, 8]], [50, 50]), [55, 48])
})

test('girar todos los puntos gira la imagen sin estirarla', () => {
  const rest: Point[] = [[-1, 0], [1, 0], [0, 1]]
  const now = rest.map(([x, y]): Point => [-y, x])
  near(warp(rest, now, [0.4, 0.2]), [-0.2, 0.4])
})

test('el recorrido de un punto: al moverlo se apunta de dónde salió', () => {
  const moved = movePin({ x: 0.5, y: 0.5 }, 3, [0.7, 0.4], 1)
  assert.deepEqual(moved.keys, [[1, 0.5, 0.5], [3, 0.7, 0.4]])
  near(pinAt(moved, 0), [0.5, 0.5])
  near(pinAt(moved, 2), [0.6, 0.45])
  near(pinAt(moved, 9), [0.7, 0.4])
  // Otra vez en el mismo instante: se cambia, no se duplica.
  assert.equal(movePin(moved, 3.001, [0.8, 0.4], 1).keys!.length, 2)
  // Movido en el mismo principio, no hace falta recorrido.
  assert.deepEqual(movePin({ x: 0.2, y: 0.2 }, 1, [0.3, 0.2], 1).keys, [[1, 0.3, 0.2]])
})

test('lo que llega mal se descarta y la marioneta se guarda con el proyecto', () => {
  assert.equal(tidyPuppet({ pins: [{ x: 'a', y: 1 }] }), undefined)
  assert.equal(tidyPuppet(null), undefined)
  const puppet = tidyPuppet({ pins: [{ x: 0.2, y: 0.3, keys: [[2, 0.4, 0.3], [0, 0.2, 0.3], ['x', 0, 0]] }] })!
  assert.deepEqual(puppet.pins[0].keys, [[0, 0.2, 0.3], [2, 0.4, 0.3]])
  const clip = { id: 1, mediaId: 'a', from: 0, to: 4, volume: 1, muted: false, puppet }
  const saved = serialize(['a'], [clip], [], () => 'c:/a.png')
  const back = restore(parse(JSON.parse(JSON.stringify(saved))), ['B'])
  assert.deepEqual(back.clips[0].puppet, puppet)
})
