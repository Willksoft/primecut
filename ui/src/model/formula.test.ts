import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALL_EFFECTS } from './fx.ts'
import { ANIMATED_ENTRIES, FORMULA_GROUP, isAnimated, paramsAt, PARAMS, setFormulaEffects, tunableOf } from './animfx.ts'
import { compileFormula } from './formula.ts'

const value = (source: string, t = 0, a = 1) => {
  const made = compileFormula(source)
  assert.ok('run' in made, 'error' in made ? made.error : '')
  return made.run(t, a)
}

test('las fórmulas hacen la cuenta con t y a, y respetan el orden de las operaciones', () => {
  assert.equal(value('1 + 2 * 3'), 7)
  assert.equal(value('(1 + 2) * 3'), 9)
  assert.equal(value('2 ^ 2 ^ 3'), 256, 'la potencia se agrupa por la derecha')
  assert.equal(value('-2 ^ 2'), -4, 'como en matemáticas: primero la potencia')
  assert.equal(value('1 + 0.3 * a * t', 2, 0.5), 1.3)
  assert.equal(value('si(t > 1, 10, 20)', 2), 10)
  assert.equal(value('si(t > 1, 10, 20)', 0.5), 20)
  assert.equal(value('clamp(t * 5, 0, 1)', 1), 1)
  assert.equal(value('mix(10, 20, 0.5)'), 15)
  assert.equal(value('tri(0.25)'), 0.5)
  assert.ok(Math.abs(value('sin(pi / 2)') - 1) < 1e-9)
  // Los mismos golpes y azar que los efectos de fábrica.
  assert.ok(Math.abs(value('beat(t, 1, 9)', 0) - 1) < 1e-9)
  assert.ok(value('beat(t, 1, 9)', 0.5) < 0.02)
  assert.equal(value('hash(3)'), value('hash(3)'))
  assert.equal(value('1 / 0'), 0, 'dividir entre cero no rompe')
})

test('lo que no es una fórmula de verdad se rechaza, sin ejecutar nada', () => {
  for (const bad of ['', '1 +', 'process.exit(1)', 'constructor', '__proto__', 'globalThis', 'eval("1")', 'sin()', 'sin(1, 2)', 'foo(1)', 'x + 1', '1 2', '(1', '1)', 'a'.repeat(300), `${'1+'.repeat(200)}1`, 'alert`1`', '1; 2']) {
    assert.ok('error' in compileFormula(bad), bad)
  }
})

test('un efecto nuevo hecho con fórmulas vale como los de fábrica y se puede quitar', () => {
  const before = ALL_EFFECTS.length
  setFormulaEffects([
    { id: 'mi-latido', name: 'Mi latido', params: { zoom: '1 + 0.3 * a * beat(t, 0.7, 5)', flash: 'a * 0.2', ninguno: 'a', hue: 'esto no vale' } },
    { id: 'mi-roto', name: 'Roto', params: { zoom: 'sin(' } },
  ])
  try {
    assert.ok(isAnimated('a-mi-latido'))
    assert.ok(!isAnimated('a-mi-roto'), 'sin ninguna fórmula buena no entra')
    assert.ok(ANIMATED_ENTRIES.some((e) => e.id === 'a-mi-latido' && e.group === FORMULA_GROUP))
    assert.ok(ALL_EFFECTS.some((e) => e.id === 'a-mi-latido'))
    const now = paramsAt('a-mi-latido', 0, 1)
    assert.ok(Math.abs(now[PARAMS.indexOf('zoom')] - 1.3) < 1e-6, 'los números salen en el orden de PARAMS')
    assert.ok(Math.abs(now[PARAMS.indexOf('flash')] - 0.2) < 1e-6)
    assert.equal(now[PARAMS.indexOf('hue')], 0, 'la fórmula mala no cuenta')
    const later = paramsAt('a-mi-latido', 0.5, 1)
    assert.ok(later[PARAMS.indexOf('zoom')] < 1.02, 'el golpe cae')
    assert.deepEqual(tunableOf('a-mi-latido').map(([name]) => name), ['zoom', 'flash'], 'el panel ofrece solo lo que mueve')
  } finally {
    setFormulaEffects([])
  }
  assert.ok(!isAnimated('a-mi-latido'))
  assert.equal(ALL_EFFECTS.length, before)
})
