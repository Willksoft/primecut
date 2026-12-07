import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alinear, colocar, escalonar, ordenar, porUnidades, propuestas, repartir, unidades, type Box } from './organizar.ts'

const frame = { width: 1, height: 1 }
const box = (id: number, x: number, y: number, width = 0.2, height = 0.1): Box => ({ id, x, y, width, height, rotate: 0 })

test('alinear a la izquierda, al centro y con el cuadro', () => {
  const boxes = [box(1, 0.2, 0.2), box(2, 0.7, 0.6)]
  const left = alinear(boxes, 'izquierda')
  assert.ok(Math.abs(left.get(2)!.dx - -0.5) < 1e-9)
  const centre = alinear(boxes, 'centro')
  assert.ok(Math.abs(centre.get(1)!.dx - 0.25) < 1e-9)
  assert.ok(Math.abs(centre.get(2)!.dx - -0.25) < 1e-9)
  const withFrame = alinear(boxes, 'derecha', true)
  assert.ok(Math.abs(withFrame.get(2)!.dx - 0.2) < 1e-9)
})

test('repartir deja huecos iguales entre los bordes', () => {
  const boxes = [box(1, 0.1, 0.5), box(2, 0.3, 0.5), box(3, 0.9, 0.5)]
  const moves = repartir(boxes, 'horizontal')
  // La primera y la última no se mueven; la del medio queda centrada entre las dos.
  assert.equal(moves.has(1), false)
  assert.equal(moves.has(3), false)
  assert.ok(Math.abs(moves.get(2)!.dx - 0.2) < 1e-9)
})

test('repartir con el cuadro deja márgenes iguales', () => {
  const boxes = [box(1, 0.2, 0.5), box(2, 0.8, 0.5)]
  const moves = repartir(boxes, 'horizontal', true)
  assert.ok(Math.abs((moves.get(1)?.dx ?? 0) - (0.2 - 0.1)) < 1e-9)
})

test('con el cuadro las capas no se salen de él', () => {
  const boxes = [box(1, 0.3, 0.3), box(2, 0.6, 0.6)]
  for (const how of ['izquierda', 'centro', 'derecha', 'arriba', 'medio', 'abajo'] as const) {
    for (const [id, move] of alinear(boxes, how, true)) {
      const at = boxes.find((b) => b.id === id)!
      assert.ok(at.x + move.dx >= 0.1 - 1e-9 && at.x + move.dx <= 0.9 + 1e-9, how)
      assert.ok(at.y + move.dy >= 0.05 - 1e-9 && at.y + move.dy <= 0.95 + 1e-9, how)
    }
  }
})

const moved = (boxes: Box[], moves: Map<number, { dx: number; dy: number }>) => boxes.map((b) => ({ ...b, x: b.x + (moves.get(b.id)?.dx ?? 0), y: b.y + (moves.get(b.id)?.dy ?? 0) }))
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} no es ${b}`)

test('colocar en fila y en columna deja el mismo hueco y la misma línea', () => {
  const boxes = [box(1, 0.8, 0.3), box(2, 0.2, 0.7), box(3, 0.5, 0.5)]
  const row = moved(boxes, colocar(boxes, 'fila', frame, 0.05))
  const [a, b, c] = [...row].sort((p, q) => p.x - q.x)
  assert.deepEqual([a.id, b.id, c.id], [2, 3, 1])
  close(a.y, b.y)
  close(b.y, c.y)
  close(b.x - a.x, 0.25)
  close(c.x - b.x, 0.25)
  const column = moved(boxes, colocar(boxes, 'columna', frame, 0.05))
  const sorted = [...column].sort((p, q) => p.y - q.y)
  assert.deepEqual(sorted.map((p) => p.id), [1, 3, 2])
  close(sorted[0].x, sorted[2].x)
  close(sorted[1].y - sorted[0].y, 0.15)
})

test('colocar en cuadrícula hace filas y junta los huecos si no caben', () => {
  const boxes = [box(1, 0.1, 0.1), box(2, 0.6, 0.12), box(3, 0.2, 0.6), box(4, 0.7, 0.62)]
  const grid = moved(boxes, colocar(boxes, 'cuadricula', frame, 0.1))
  close(grid[0].y, grid[1].y)
  close(grid[2].y, grid[3].y)
  close(grid[0].x, grid[2].x)
  close(grid[1].x - grid[0].x, 0.3)
  const wide = [box(1, 0.2, 0.5, 0.49), box(2, 0.8, 0.5, 0.49)]
  const tight = moved(wide, colocar(wide, 'fila', frame, 0.2))
  close(tight[1].x - tight[0].x, 0.51)
  close(tight[0].x - 0.245, 0)
})

test('cada grupo se mueve entero; un solo grupo se organiza por dentro', () => {
  const boxes = [box(1, 0.2, 0.2), box(2, 0.4, 0.2), box(3, 0.7, 0.6)]
  const groupOf = (id: number) => (id < 3 ? 7 : undefined)
  assert.equal(unidades(boxes, groupOf).length, 2)
  const moves = porUnidades(boxes, groupOf, (units) => alinear(units, 'izquierda'))
  assert.equal(moves.has(1), false)
  close(moves.get(3)!.dx, -0.5)
  const together = porUnidades(boxes, groupOf, (units) => alinear(units, 'derecha'))
  close(together.get(1)!.dx, 0.3)
  close(together.get(2)!.dx, 0.3)
  assert.equal(unidades(boxes.slice(0, 2), groupOf).length, 2)
})

test('el escalonado respeta el orden y los milisegundos', () => {
  const boxes = [box(1, 0.1, 0.8), box(2, 0.9, 0.2), box(3, 0.5, 0.5)]
  const topDown = escalonar(boxes, 120, 'arribaAbajo')
  assert.equal(topDown.get(2), 0)
  assert.equal(topDown.get(3), 0.12)
  assert.equal(topDown.get(1), 0.24)
  const reverse = escalonar(boxes, 100, 'alReves')
  assert.equal(reverse.get(3), 0)
  assert.equal(reverse.get(2), 0.1)
  assert.deepEqual(ordenar(boxes, 'izquierdaDerecha').map((b) => b.id), [1, 3, 2])
})

test('hay tres propuestas por intención, con animaciones que existen', () => {
  for (const intention of ['aparecer', 'destacar', 'salir'] as const) {
    const list = propuestas(intention)
    assert.equal(list.length, 3)
    assert.ok(list.every((p) => p.intencion === intention))
    assert.ok(list.every((p) => p.text.in || p.text.out || p.text.loop || p.text.emphasis))
    assert.ok(list.every((p) => p.move.in || p.move.out || p.move.combo))
  }
})
