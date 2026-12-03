import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BULK_EFFECTS } from './animfx-bulk.ts'
import { BULK_TRANSITIONS } from './ktrans-bulk.ts'
import { ANIMATED, COUNT, isStill, paramsAt, PARAMS, REST } from './animfx.ts'
import { isOwn, sidesAt } from './ktrans.ts'
import { TRANSITIONS } from './fx.ts'

const EFFECT_IDS = BULK_EFFECTS.map(([, id]) => `a-x-${id}`)
const TRANSITION_IDS = BULK_TRANSITIONS.map((t) => t.id)
const ALPHA = PARAMS.indexOf('alpha')

/** Muestras donde un gesto ya se nota, para comparar diseños. */
const TIMES = [0.11, 0.37, 0.83, 1.41, 2.27, 3.73, 4.61]
const POINTS = [0.08, 0.22, 0.37, 0.51, 0.66, 0.79, 0.93]

/** Lo máximo razonable de cada número; los contadores y el tono pueden subir más. */
const LIMITS: Record<string, number> = {
  zoom: 8, hue: 200, phase: 200, seed: 100, ripph: 200, waves: 100, vbands: 100, bands: 100, ripf: 100, time: 100,
  particles: 5, density: 2, sx: 4, sy: 4, dx: 3, dy: 3, angle: 40,
}
const limitOf = (name: string) => LIMITS[name] ?? 8

const effectSignature = (id: string) => JSON.stringify(TIMES.map((t) => paramsAt(id, t, 1)))
const transitionSignature = (id: string) => JSON.stringify(POINTS.map((p) => sidesAt(id, p)))

test('hay al menos cien efectos y cien transiciones nuevos, con ids y nombres únicos', () => {
  assert.ok(EFFECT_IDS.length >= 100, `${EFFECT_IDS.length}`)
  assert.ok(TRANSITION_IDS.length >= 100, `${TRANSITION_IDS.length}`)
  assert.equal(new Set(EFFECT_IDS).size, EFFECT_IDS.length)
  assert.equal(new Set(TRANSITION_IDS).size, TRANSITION_IDS.length)
  const groups = new Set(BULK_EFFECTS.map(([group, , name]) => `${group}: ${name}`))
  assert.equal(groups.size, BULK_EFFECTS.length)
  const transitionNames = new Set(BULK_TRANSITIONS.map((t) => `${t.group}: ${t.name}`))
  assert.equal(transitionNames.size, BULK_TRANSITIONS.length)
})

test('cada efecto nuevo cumple el contrato y da números finitos dentro de rango', () => {
  for (const id of EFFECT_IDS) {
    const off = paramsAt(id, 0.9, 0)
    assert.ok(isStill(off), `${id} con fuerza 0 no queda quieto`)
    let moves = false
    for (let n = 0; n < 120; n++) {
      const values = paramsAt(id, n / 24, 1)
      assert.equal(values.length, COUNT)
      values.forEach((value, i) => {
        const name = PARAMS[i]
        assert.ok(Number.isFinite(value), `${id}.${name} no es finito`)
        assert.ok(Math.abs(value) <= limitOf(name), `${id}.${name} = ${value}`)
      })
      if (!isStill(values)) moves = true
    }
    assert.ok(moves, `${id} no hace nada`)
  }
})

test('ningún efecto nuevo repite la firma de otro, nuevo o antiguo', () => {
  const fresh = new Map<string, string>()
  for (const id of EFFECT_IDS) {
    const signature = effectSignature(id)
    assert.ok(!fresh.has(signature), `${id} se parece demasiado a ${fresh.get(signature)}`)
    fresh.set(signature, id)
  }
  const old = new Set(ANIMATED.filter((e) => !EFFECT_IDS.includes(e.id)).map((e) => effectSignature(e.id)))
  for (const id of EFFECT_IDS) assert.ok(!old.has(effectSignature(id)), `${id} se parece a uno de antes`)
})

test('las transiciones nuevas empiezan y acaban en reposo', () => {
  for (const id of TRANSITION_IDS) {
    assert.ok(isOwn(id), `${id} no está en el catálogo`)
    const at0 = sidesAt(id, 0)
    const at1 = sidesAt(id, 1)
    // En p=0 se ve solo la que sale, quieta; la que entra está transparente y quieta.
    assert.ok(isStill(at0.a), `${id}: la que sale no está quieta al empezar`)
    const parked = at0.b.slice()
    parked[ALPHA] = REST.alpha
    assert.ok(isStill(parked), `${id}: la que entra no está quieta al empezar`)
    assert.equal(at0.b[ALPHA], 0, `${id}: la que entra ya se ve al empezar`)
    // En p=1 se ve solo la que entra, quieta.
    assert.ok(isStill(at1.b), `${id}: la que entra no está quieta al acabar`)
    assert.equal(at1.b[ALPHA], 1, `${id}: la que entra no está opaca al acabar`)
    for (const side of [at0, at1]) {
      for (const values of [side.a, side.b])
        values.forEach((value, i) => {
          const name = PARAMS[i]
          assert.ok(Number.isFinite(value), `${id}.${name} no es finito`)
          assert.ok(Math.abs(value) <= limitOf(name), `${id}.${name} = ${value}`)
        })
    }
  }
})

test('ninguna transición nueva repite la firma de otra, nueva o antigua', () => {
  const fresh = new Map<string, string>()
  for (const id of TRANSITION_IDS) {
    const signature = transitionSignature(id)
    assert.ok(!fresh.has(signature), `${id} se parece demasiado a ${fresh.get(signature)}`)
    fresh.set(signature, id)
  }
  const old = new Set(
    TRANSITIONS.map((t) => t.id)
      .filter((id) => isOwn(id) && !TRANSITION_IDS.includes(id))
      .map((id) => transitionSignature(id)),
  )
  for (const id of TRANSITION_IDS) assert.ok(!old.has(transitionSignature(id)), `${id} se parece a una de antes`)
})

test('las operaciones nuevas van al final de PARAMS, en su sitio fijo', () => {
  const added = ['kaleido', 'mirrorx', 'mirrory', 'blocks', 'poster', 'halftone', 'contour', 'tunnel', 'skew', 'dither', 'vslice', 'vbands', 'polar']
  assert.deepEqual(PARAMS.slice(76), added)
  assert.equal(COUNT, 89)
})
