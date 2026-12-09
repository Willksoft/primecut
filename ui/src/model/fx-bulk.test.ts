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

/** Números que no cuentan para la forma: contadores, semillas, periodos y color. */
const IGNORED = new Set([
  'seed', 'time', 'bands', 'waves', 'phase', 'ripf', 'ripph', 'vbands', 'density',
  'hue', 'saturation', 'invert', 'leakX', 'leakY', 'leakR', 'leakG', 'leakB',
])
const RESTING = PARAMS.map((name) => REST[name])
const MANY = 30
const TIMES = Array.from({ length: MANY }, (_, i) => (i * 6) / (MANY - 1))
const POINTS = Array.from({ length: MANY }, (_, i) => i / (MANY - 1))

const round = (value: number) => Math.round(value * 1000) / 1000

/**
 * La forma de un diseño: cada número se normaliza por su máximo (desaparecen la escala
 * y el color) y se le quita el signo (desaparecen la dirección y el espejo). Dos diseños
 * con la misma forma son el mismo aunque cambien la cantidad, el periodo o el color.
 */
function form(values: number[][]): string {
  const shape: [string, number[]][] = []
  for (let i = 0; i < PARAMS.length; i++) {
    const name = PARAMS[i]
    if (IGNORED.has(name)) continue
    const deviation = values.map((sample) => sample[i] - RESTING[i])
    const top = Math.max(...deviation.map(Math.abs))
    if (top < 1e-4) continue
    let normalized = deviation.map((value) => round(value / top))
    const first = normalized.find((value) => Math.abs(value) > 1e-6)
    if (first !== undefined && first < 0) normalized = normalized.map((value) => (value === 0 ? 0 : -value))
    shape.push([name, normalized])
  }
  return JSON.stringify(shape)
}

const effectForm = (id: string) => form(TIMES.map((t) => paramsAt(id, t, 1)))
const transitionForm = (id: string) =>
  JSON.stringify({ a: form(POINTS.map((p) => sidesAt(id, p).a)), b: form(POINTS.map((p) => sidesAt(id, p).b)) })

/** Quita dígitos y palabras de color para comparar los nombres. */
const COLORS = new Set([
  'roja', 'rojo', 'naranja', 'dorada', 'dorado', 'verde', 'cian', 'azul', 'violeta', 'rosa',
  'blanca', 'blanco', 'negra', 'negro', 'gris', 'calida', 'calido', 'fria', 'frio', 'turquesa',
  'amarilla', 'amarillo', 'morada', 'morado',
])
const plainName = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\d+/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0 && !COLORS.has(word))
    .join(' ')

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

test('sin dígitos ni colores, ningún nombre nuevo se repite', () => {
  for (const [label, names] of [
    ['efecto', BULK_EFFECTS.map(([group, , name]) => `${group}: ${name}`)],
    ['transición', BULK_TRANSITIONS.map((t) => `${t.group}: ${t.name}`)],
  ] as const) {
    const seen = new Map<string, string>()
    for (const name of names) {
      const key = plainName(name)
      const before = seen.get(key)
      assert.equal(before, undefined, `${label} «${name}» se lee igual que «${before ?? ''}»`)
      seen.set(key, name)
    }
  }
})

test('cada efecto nuevo cumple el contrato y da números finitos dentro de rango', () => {
  const LIMITS: Record<string, number> = {
    zoom: 8, hue: 200, phase: 200, seed: 100, ripph: 200, waves: 100, vbands: 100, bands: 100,
    ripf: 100, time: 100, particles: 5, density: 2, sx: 4, sy: 4, dx: 3, dy: 3, angle: 40,
  }
  const limitOf = (name: string) => LIMITS[name] ?? 8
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

test('ningún efecto nuevo repite la forma de otro, nuevo o antiguo', () => {
  const fresh = new Map<string, string>()
  for (const id of EFFECT_IDS) {
    const shape = effectForm(id)
    const before = fresh.get(shape)
    assert.equal(before, undefined, `${id} se parece demasiado a ${before ?? ''}`)
    fresh.set(shape, id)
  }
  const old = new Map<string, string>()
  for (const effect of ANIMATED) {
    if (EFFECT_IDS.includes(effect.id)) continue
    old.set(effectForm(effect.id), effect.id)
  }
  for (const id of EFFECT_IDS) {
    const before = old.get(effectForm(id))
    assert.equal(before, undefined, `${id} se parece a ${before ?? ''}`)
  }
})

test('las transiciones nuevas empiezan y acaban en reposo', () => {
  const LIMITS: Record<string, number> = {
    zoom: 8, hue: 200, phase: 200, seed: 100, ripph: 200, waves: 100, vbands: 100, bands: 100,
    ripf: 100, time: 100, particles: 5, density: 2, sx: 4, sy: 4, dx: 3, dy: 3, angle: 40,
  }
  const limitOf = (name: string) => LIMITS[name] ?? 8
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

test('ninguna transición nueva repite la forma de otra, nueva o antigua', () => {
  const fresh = new Map<string, string>()
  for (const id of TRANSITION_IDS) {
    const shape = transitionForm(id)
    const before = fresh.get(shape)
    assert.equal(before, undefined, `${id} se parece demasiado a ${before ?? ''}`)
    fresh.set(shape, id)
  }
  const old = new Map<string, string>()
  for (const id of TRANSITIONS.map((t) => t.id)) {
    if (TRANSITION_IDS.includes(id) || !isOwn(id)) continue
    old.set(transitionForm(id), id)
  }
  for (const id of TRANSITION_IDS) {
    const before = old.get(transitionForm(id))
    assert.equal(before, undefined, `${id} se parece a ${before ?? ''}`)
  }
})

test('las operaciones nuevas van al final de PARAMS, en su sitio fijo', () => {
  const added = ['kaleido', 'mirrorx', 'mirrory', 'blocks', 'poster', 'halftone', 'contour', 'tunnel', 'skew', 'dither', 'vslice', 'vbands', 'polar']
  assert.deepEqual(PARAMS.slice(76, 89), added)
  // El cristal acanalado y el velo y las costuras de la zona, detrás: el motor (Animate.cs) los lee en estos mismos sitios.
  assert.deepEqual(PARAMS.slice(89, 95), ['flute', 'flutes', 'flutep', 'flutedir', 'mveil', 'mseam'])
  // El barrido de píxeles (Animate.cs: PWipe = 95 … PBoxH = 108) y, al final, la cuadrícula (GWipe = 109 … GCorner = 114).
  assert.deepEqual(PARAMS.slice(95, 109), ['pwipe', 'pwcell', 'pwangle', 'pwrag', 'pwband', 'pwsoft', 'pwtint', 'pwr', 'pwg', 'pwb', 'pwbx', 'pwby', 'pwbw', 'pwbh'])
  assert.deepEqual(PARAMS.slice(109), ['gwipe', 'gcols', 'grows', 'gorder', 'ggap', 'gcorner'])
  assert.equal(COUNT, 115)
})

test('el cristal acanalado da la vuelta a cada franja y la encoge; a 0 no hace nada', () => {
  const at = (id: string, a: number) => {
    const values = paramsAt(id, 0.5, a)
    return Object.fromEntries(['flute', 'flutes', 'flutep', 'flutedir'].map((name) => [name, values[PARAMS.indexOf(name as (typeof PARAMS)[number])]]))
  }
  assert.deepEqual(at('a-fluted', 1), { flute: 3.7, flutes: 4.19, flutep: 0.58, flutedir: 0 })
  assert.equal(at('a-fluted', 0).flute, 0)
  assert.equal(at('a-reeded', 1).flutedir, 1)
  // El que corre: las estrías avanzan con el tiempo.
  assert.ok(paramsAt('a-flutedrun', 1, 1)[PARAMS.indexOf('flutep')] > paramsAt('a-flutedrun', 0, 1)[PARAMS.indexOf('flutep')])
})

test('las baldosas que se ordenan desenfocan por baldosas y el frente avanza al bajar la intensidad', () => {
  const at = (a: number, name: (typeof PARAMS)[number]) => paramsAt('a-tilesort', 0, a)[PARAMS.indexOf(name)]
  assert.equal(at(1, 'mkind'), 4)
  // La baldosa sin ordenar: borrosa, aclarada y con su costura.
  assert.ok(at(1, 'mblur') > 0 && at(1, 'mveil') > 0 && at(1, 'mseam') > 0)
  // En baldosas el frente va en fracciones del cuadro: con 1 todas sin ordenar (antes de la primera, con su azar
  // de media baldosa); al bajar, el frente pasa por encima de ellas y con casi 0 ya ha pasado la última.
  assert.ok(at(1, 'msize') < -0.05 && at(0.5, 'msize') > at(1, 'msize') && at(0.01, 'msize') > 1.05)
  // A 0 no queda nada que dibujar.
  assert.ok(isStill(paramsAt('a-tilesort', 0, 0)))
})
