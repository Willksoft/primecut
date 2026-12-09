import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CONTROLLED, controlledById, showValue, valuesOf } from './aefx.ts'
import { isAnimated, isStill, movesAlone, paramsAt, tunableOf } from './animfx.ts'
import { ALL_EFFECTS, defaultAmount } from './fx.ts'

const TIMES = [0.05, 0.3, 0.55, 0.8, 1.1, 1.7]
/** Los números de un efecto en varios instantes, para ver si algo cambia. */
const look = (id: string, values?: Record<string, number>, amount = 1) => JSON.stringify(TIMES.map((t) => paramsAt(id, t, amount, { values })))

test('los efectos con controles son muchos y tienen sus ajustes con nombre', () => {
  assert.ok(CONTROLLED.length >= 35, `solo hay ${CONTROLLED.length}`)
  assert.equal(new Set(CONTROLLED.map((e) => e.id)).size, CONTROLLED.length, 'identificadores repetidos')
  assert.equal(new Set(CONTROLLED.map((e) => `${e.group}/${e.name}`)).size, CONTROLLED.length, 'nombres repetidos')
  for (const effect of CONTROLLED) {
    assert.ok(effect.id.startsWith('a-ae-'), effect.id)
    assert.ok(isAnimated(effect.id), `${effect.id} no cuenta como animado`)
    assert.ok(ALL_EFFECTS.some((e) => e.id === effect.id), `${effect.id} no está en la lista de efectos`)
    assert.ok(effect.controls.length >= 1, `${effect.id} sin controles`)
    assert.equal(new Set(effect.controls.map((c) => c.id)).size, effect.controls.length, `${effect.id}: controles repetidos`)
    assert.equal(defaultAmount(effect.id), 1)
    assert.equal(tunableOf(effect.id).length, 0, 'los pesos de siempre no se ofrecen')
    for (const c of effect.controls) assert.ok(c.min < c.max && c.value >= c.min && c.value <= c.max, `${effect.id}.${c.id}: el valor de partida cae fuera`)
  }
  // Como los de After Effects, la mayoría trae varios ajustes.
  assert.ok(CONTROLLED.filter((e) => e.controls.length >= 3).length >= 20)
})

test('cada efecto con controles hace algo con lo que trae y nada con la mezcla a cero', () => {
  // «Transformar» viene sin cambiar nada: es el punto de partida para moverlo.
  for (const effect of CONTROLLED.filter((e) => e.id !== 'a-ae-transformar')) {
    assert.ok(TIMES.some((t) => !isStill(paramsAt(effect.id, t, 1))), `${effect.id} no cambia la imagen`)
    assert.ok(TIMES.every((t) => isStill(paramsAt(effect.id, t, 0))), `${effect.id} con la mezcla a cero sigue cambiándola`)
    for (const n of TIMES.flatMap((t) => paramsAt(effect.id, t, 1))) assert.ok(Number.isFinite(n), `${effect.id}: número que no es número`)
  }
})

test('cada control de cada efecto cambia lo que se ve', () => {
  for (const effect of CONTROLLED) {
    for (const control of effect.controls) {
      const low = look(effect.id, { [control.id]: control.min })
      const high = look(effect.id, { [control.id]: control.max })
      assert.notEqual(low, high, `${effect.id}: «${control.label}» no cambia nada`)
    }
  }
})

test('lo elegido manda sobre lo que trae, dentro de los límites, y es repetible', () => {
  const blur = controlledById.get('a-ae-gauss')!
  const given = valuesOf(blur, { amount: 1000, scale: 'x' as unknown as number })
  assert.equal(given.amount, 100, 'se queda en el máximo')
  assert.equal(given.scale, 100, 'lo que no es un número vuelve a lo que trae')
  assert.deepEqual(paramsAt(blur.id, 0.5, 1, { values: { amount: 60 } }), paramsAt(blur.id, 0.5, 1, { values: { amount: 60 } }))
  assert.notDeepEqual(paramsAt(blur.id, 0.5, 1, { values: { amount: 60 } }), paramsAt(blur.id, 0.5, 1))
})

test('la mezcla acerca el efecto a la imagen sin él', () => {
  const id = 'a-ae-lente'
  const at = (a: number) => paramsAt(id, 0.5, a)
  const fish = (a: number) => at(a)[paramsIndex('fish')]
  assert.ok(fish(0.5) > 0 && fish(0.5) < fish(1))
})

test('los que se mueven lo dicen, y la velocidad los afecta', () => {
  assert.ok(movesAlone('a-ae-ondas'))
  assert.ok(!movesAlone('a-ae-gauss'))
  assert.deepEqual(paramsAt('a-ae-ondas', 0.7, 1, { speed: 2 }), paramsAt('a-ae-ondas', 1.4, 1))
  // Los quietos no cambian con el tiempo.
  assert.deepEqual(paramsAt('a-ae-gauss', 0.2, 1), paramsAt('a-ae-gauss', 1.9, 1))
})

test('la luz toma el color elegido', () => {
  const red = paramsAt('a-ae-fuga', 0.3, 1, { tint: '#ff0000' })
  const blue = paramsAt('a-ae-fuga', 0.3, 1, { tint: '#0000ff' })
  assert.notDeepEqual(red, blue)
})

test('el número se escribe con su unidad', () => {
  const [gauss] = CONTROLLED
  assert.equal(showValue(gauss.controls[0], 25), '25 %')
  const direction = controlledById.get('a-ae-direccional')!.controls[1]
  assert.equal(showValue(direction, -45), '-45°')
  assert.equal(showValue(controlledById.get('a-ae-particulas')!.controls[0], 2), 'Brillos')
})

import { PARAMS } from './animfx.ts'
function paramsIndex(name: (typeof PARAMS)[number]) {
  return PARAMS.indexOf(name)
}
