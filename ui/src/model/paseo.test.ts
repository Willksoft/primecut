import assert from 'node:assert/strict'
import { test } from 'node:test'
import { brinco, rebotes } from './paseo.ts'

test('el brinco empieza y acaba en su sitio y sube por el medio', () => {
  const pasos = brinco({ x: 100, y: 400 }, { x: 500, y: 300 })
  assert.deepEqual([pasos[0].x, pasos[0].y], [100, 400])
  assert.deepEqual([pasos.at(-1)!.x, pasos.at(-1)!.y], [500, 300])
  assert.ok(pasos[8].y < 300, 'pasa por encima de los dos')
})

test('los rebotes tocan siempre un borde y no se salen de la ventana', () => {
  const ventana = { ancho: 1400, alto: 860 }
  for (let angulo = -Math.PI; angulo < Math.PI; angulo += 0.31) {
    const golpes = rebotes({ x: 700, y: 500 }, angulo, 7, ventana, 32)
    assert.equal(golpes.length, 7)
    for (const g of golpes) {
      assert.ok(g.x >= 32 && g.x <= 1368 && g.y >= 32 && g.y <= 828, `dentro: ${g.x}, ${g.y}`)
      const toca = g.pared === 'x' ? g.x === 32 || g.x === 1368 : g.y === 32 || g.y === 828
      assert.ok(toca, `toca la pared ${g.pared}: ${g.x}, ${g.y}`)
    }
  }
})

test('en una ventana diminuta tampoco falla', () => {
  for (const g of rebotes({ x: 5, y: 5 }, 0, 4, { ancho: 40, alto: 40 }, 32)) assert.ok(Number.isFinite(g.x) && Number.isFinite(g.y))
})
