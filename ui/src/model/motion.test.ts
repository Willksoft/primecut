import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COUNT, isStill, PARAMS } from './animfx.ts'
import { isOwn, OWN, sidesAt } from './ktrans.ts'
import { COMBOS, EASES, ENTRANCES, motionParams } from './motion.ts'
import { TRANSITIONS } from './fx.ts'

const value = (params: number[], name: (typeof PARAMS)[number]) => params[PARAMS.indexOf(name)]

test('cada comportamiento empieza en 0 y acaba en 1', () => {
  assert.ok(EASES.length >= 8)
  for (const e of EASES) {
    assert.ok(Math.abs(e.at(0)) < 0.01, e.id)
    assert.ok(Math.abs(e.at(1) - 1) < 0.01, e.id)
  }
})

test('una entrada empieza fuera y termina en su sitio; la salida, al revés', () => {
  for (const kind of ENTRANCES) {
    const move = { id: kind.id, amount: 0.7, duration: 1, ease: 'linear' }
    const inside = motionParams({ in: move }, 0, 4)
    assert.equal(inside.length, COUNT)
    assert.ok(!isStill(inside), `${kind.id} no hace nada al empezar`)
    assert.ok(isStill(motionParams({ in: move }, 1.5, 4)), `${kind.id} no vuelve a su sitio`)
    assert.ok(isStill(motionParams({ out: move }, 2, 4)), `${kind.id} sale antes de tiempo`)
    assert.ok(!isStill(motionParams({ out: move }, 3.99, 4)), `${kind.id} no sale`)
  }
})

test('los combos se mueven y giran sobre el centro de la capa', () => {
  for (const kind of COMBOS) {
    const move = { combo: { id: kind.id, amount: 0.8, duration: 1, ease: 'linear' } }
    assert.ok([0.1, 0.3, 0.55, 0.8, 1.9].some((t) => !isStill(motionParams(move, t, 2))), kind.id)
  }
  const placed = motionParams({ combo: { id: 'sway', amount: 1, duration: 1, ease: 'linear' } }, 0.25, 2, [0.7, 0.3])
  assert.deepEqual([value(placed, 'cx'), value(placed, 'cy')], [0.7, 0.3])
})

test('las transiciones propias empiezan con el que sale y acaban con el que entra', () => {
  assert.ok(OWN.length >= 130, `${OWN.length}`)
  assert.equal(new Set(TRANSITIONS.map((t) => t.id)).size, TRANSITIONS.length)
  const repeated = TRANSITIONS.filter((e, i) => TRANSITIONS.findIndex((o) => o.name === e.name && o.group === e.group) !== i)
  assert.deepEqual(repeated.map((e) => `${e.group}: ${e.name}`), [])
  // Todas se ven distintas: ninguna es otra con distinto nombre.
  const seen = new Map<string, string>()
  for (const { id } of OWN) {
    const shape = JSON.stringify([0.2, 0.45, 0.55, 0.8].map((p) => sidesAt(id, p)))
    assert.ok(!seen.has(shape), `${id} es igual que ${seen.get(shape)}`)
    seen.set(shape, id)
  }
  assert.ok(TRANSITIONS.filter((t) => isOwn(t.id)).length === OWN.length)
  for (const { id } of OWN) {
    const end = sidesAt(id, 1)
    // Al final el que entra está entero, opaco y en su sitio.
    assert.ok(isStill(end.b), `${id}: ${end.b}`)
    const start = sidesAt(id, 0)
    assert.ok(isStill(start.a), `${id} cambia el que sale antes de empezar`)
    assert.ok(!isStill(start.b), `${id} enseña el que entra antes de tiempo`)
  }
})

test('a golpes: la franja se cierra un paso en cada marca', () => {
  const bars = (time: number, slot: 'in' | 'out') =>
    value(motionParams({ [slot]: { id: 'band', amount: 1, duration: 1, ease: 'linear', beats: [1, 2, 3] } }, time, 5), 'bars')
  assert.deepEqual([0.9, 1.5, 2.5, 3.5].map((t) => +bars(t, 'out').toFixed(4)), [0, 0.1667, 0.3333, 0.5])
  // Al entrar es al revés: empieza cerrada y se abre en cada golpe.
  assert.deepEqual([0.9, 1.5, 2.5, 3.5].map((t) => +bars(t, 'in').toFixed(4)), [0.5, 0.3333, 0.1667, 0])
})

test('los cambios de plano de «Agente inmobiliaria» están en el grupo «Cámara»', () => {
  for (const id of ['k-camflashzoom', 'k-camslices', 'k-camripple']) {
    assert.ok(isOwn(id), id)
    assert.equal(OWN.find((t) => t.id === id)!.group, 'Cámara')
  }
})
