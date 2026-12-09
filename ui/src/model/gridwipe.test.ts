import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PARAMS } from './animfx.ts'
import { amountOfGrid, GRID_ORDERS, GRID_TILE_SPAN, GRIDS, gridHash, gridOfAmount, gridRank, gridWipe, tileProgress } from './gridwipe.ts'
import { OWN } from './ktrans.ts'
import { ENTRANCES, motionParams } from './motion.ts'
import { PLUGINS, everyChoice, resolveActions } from './plugins.ts'

const value = (values: number[], name: (typeof PARAMS)[number]) => values[PARAMS.indexOf(name)]

const ranks = (order: number, cols: number, rows: number) =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => gridRank(order, c, r, cols, rows)))

test('fila, columna, serpiente y espiral dan a cada baldosa un turno distinto, de la primera a la última', () => {
  for (const grid of GRIDS) {
    const n = grid.cols * grid.rows
    for (const order of [0, 1, 2, 6]) {
      const turns = ranks(order, grid.cols, grid.rows)
        .flat()
        .map((rank) => Math.round(rank * (n - 1)))
        .sort((a, b) => a - b)
      assert.deepEqual(turns, Array.from({ length: n }, (_, i) => i), `${GRID_ORDERS[order].id} ${grid.id}`)
    }
  }
})

test('la espiral recorre el borde a favor del reloj y acaba en el centro', () => {
  const at = (c: number, r: number) => Math.round(gridRank(6, c, r, 3, 3) * 8)
  const walk = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1], [1, 1]]
  assert.deepEqual(walk.map(([c, r]) => at(c, r)), [0, 1, 2, 3, 4, 5, 6, 7, 8])
})

test('la serpiente vuelve por la fila de abajo, el ajedrez deja las blancas para el final y el centro va de dentro afuera', () => {
  assert.equal(gridRank(2, 0, 1, 3, 3), 5 / 8)
  assert.equal(gridRank(2, 2, 1, 3, 3), 3 / 8)
  const dark = [gridRank(7, 0, 0, 3, 3), gridRank(7, 2, 0, 3, 3), gridRank(7, 1, 1, 3, 3)]
  const light = [gridRank(7, 1, 0, 3, 3), gridRank(7, 0, 1, 3, 3), gridRank(7, 2, 2, 3, 3)]
  assert.ok(Math.max(...dark) <= Math.min(...light))
  assert.equal(gridRank(8, 1, 1, 3, 3), 0)
  assert.equal(gridRank(8, 0, 0, 3, 3), 1)
  assert.equal(gridRank(9, 1, 1, 3, 3), 1)
  assert.equal(gridRank(9, 0, 0, 3, 3), 0)
  // Con una sola baldosa no hay nada que repartir y no sale un número raro.
  for (let order = 0; order < GRID_ORDERS.length; order++) assert.ok(Number.isFinite(gridRank(order, 0, 0, 1, 1)))
})

test('el azar es repetible y está entre 0 y 1', () => {
  assert.equal(gridHash(3, 5), gridHash(3, 5))
  for (let i = 0; i < 50; i++) assert.ok(gridHash(i, i * 3) >= 0 && gridHash(i, i * 3) < 1)
  assert.notEqual(gridRank(5, 0, 0, 4, 4), gridRank(5, 1, 0, 4, 4))
})

test('cada baldosa tarda la mitad del recorrido y la última termina justo al final', () => {
  assert.equal(GRID_TILE_SPAN, 0.5)
  assert.equal(tileProgress(0, 0), 0)
  assert.equal(tileProgress(0.25, 0), 0.5)
  assert.equal(tileProgress(0.5, 0), 1)
  assert.equal(tileProgress(0.5, 1), 0)
  assert.equal(tileProgress(1, 1), 1)
})

test('la cuadrícula no toca nada a 0 y lleva columnas, filas, orden, espacio y esquinas', () => {
  assert.deepEqual(gridWipe(0, GRIDS[1], 0), {})
  const full = gridWipe(1, GRIDS[3], 6, { gap: 0.4, corner: 2 })
  assert.deepEqual(full, { gwipe: 1, gcols: 5, grows: 3, gorder: 7, ggap: 0.4, gcorner: 1 })
  // Al salir, el mismo orden con el signo cambiado.
  assert.equal(gridWipe(0.5, GRIDS[0], 0, { reverse: true }).gorder, -1)
})

test('la intensidad elige la cuadrícula y se puede deshacer', () => {
  assert.deepEqual(GRIDS.map((g) => gridOfAmount(amountOfGrid(g.id)).id), GRIDS.map((g) => g.id))
  assert.equal(gridOfAmount(0).id, '2x2')
  assert.equal(gridOfAmount(1).id, '5x3')
})

test('la capa entra por baldosas, sale en el mismo orden y recorre solo su caja', () => {
  const entrance = ENTRANCES.find((m) => m.id === 'gw-spiral')!
  assert.equal(entrance.group, 'Cuadrícula')
  const move = { id: 'gw-spiral', amount: 1, duration: 1, ease: 'linear', ragged: 0.3, soft: 0.5 }
  const entering = motionParams({ in: move }, 0.25, 4, [0.5, 0.4], [0.4, 0.2])
  assert.ok(value(entering, 'gwipe') > 0.7)
  assert.equal(value(entering, 'gcols'), 5)
  assert.equal(value(entering, 'grows'), 3)
  assert.equal(value(entering, 'gorder'), 7)
  assert.equal(value(entering, 'ggap'), 0.3)
  assert.equal(value(entering, 'gcorner'), 0.5)
  assert.ok(Math.abs(value(entering, 'pwbx') - 0.3) < 1e-4 && Math.abs(value(entering, 'pwbw') - 0.4) < 1e-4)
  const leaving = motionParams({ out: move }, 3.75, 4, [0.5, 0.5], [0.4, 0.2])
  assert.equal(value(leaving, 'gorder'), -7)
  assert.equal(value(motionParams({ in: move }, 2, 4), 'gwipe'), 0)
})

test('hay una transición por cada cuadrícula y orden: el de después aparece encima, baldosa a baldosa', () => {
  for (const grid of GRIDS) {
    for (const [index, order] of GRID_ORDERS.entries()) {
      const own = OWN.find((t) => t.id === `k-gw-${grid.id}-${order.id}`)
      assert.ok(own, `${grid.id} ${order.id}`)
      assert.equal(own.group, `Cuadrícula ${grid.cols}×${grid.rows}`)
      const sides = own.at(0.4)
      assert.deepEqual(sides.a, {})
      assert.equal(sides.b.gcols, grid.cols)
      assert.equal(sides.b.gorder, index + 1)
      assert.ok(Math.abs((sides.b.gwipe ?? 0) - 0.6) < 1e-9)
      // Al final no queda nada que tape.
      assert.deepEqual(own.at(1).b, {})
    }
  }
})

test('el plugin «Cuadrícula» pone la transición o la animación según dónde se aplique', () => {
  const plugin = PLUGINS.find((p) => p.id === 'cuadricula')!
  assert.ok(plugin)
  const cut = resolveActions(plugin, { cuando: 'corte', rejilla: '4x4', orden: 'checker', duracion: 0.9 })
  assert.deepEqual(cut.map((a) => a.corte), [{ transicion: 'k-gw-4x4-checker', segundos: 0.9 }])
  const both = resolveActions(plugin, { cuando: 'inout', rejilla: '5x3', orden: 'spiral', espacio: 0.2, esquinas: 0.4 })
  assert.equal(both.length, 2)
  const [entry, exit] = both.map((a) => (a.capa!.animacion as Record<string, Record<string, unknown>>))
  assert.deepEqual(entry.entrada, { animacion: 'gw-spiral', segundos: 0.6, cantidad: 1, bordes: 0.2, suavidad: 0.4, curva: 'smooth' })
  assert.equal(exit.salida.animacion, 'gw-spiral')
  // Cada tamaño elige su cuadrícula con la intensidad.
  for (const grid of GRIDS) {
    const [action] = resolveActions(plugin, { cuando: 'in', rejilla: grid.id })
    const anim = (action.capa!.animacion as Record<string, Record<string, unknown>>).entrada
    assert.equal(gridOfAmount(Number(anim.cantidad)).id, grid.id)
  }
  // Cada opción pide cosas que existen.
  const known = new Set(OWN.map((t) => t.id))
  for (const choice of everyChoice(plugin)) {
    for (const action of resolveActions(plugin, choice)) {
      if (action.corte) assert.ok(known.has(action.corte.transicion), action.corte.transicion)
    }
  }
})
