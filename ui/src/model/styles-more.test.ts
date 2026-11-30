import assert from 'node:assert/strict'
import { test } from 'node:test'
import { combine, everyEffect, KINDS, LOOPS, motionId, motionOf, MOTIONS, REST } from './anim.ts'
import { composedStyle, STYLE_TOTAL, stylesFor } from './styles-more.ts'

test('hay miles de estilos distintos y cada página trae variedad', () => {
  assert.ok(STYLE_TOTAL > 10000, `${STYLE_TOTAL}`)
  const { total, list } = stylesFor('', '', '', 0, STYLE_TOTAL)
  assert.equal(total, STYLE_TOTAL)
  assert.equal(new Set(list.map((s) => s.id)).size, STYLE_TOTAL)
  const first = list.slice(0, 60)
  assert.ok(new Set(first.map((s) => s.look)).size > 30 && new Set(first.map((s) => s.color)).size > 12 && new Set(first.map((s) => s.font)).size > 12)
  assert.equal(stylesFor('Luz', 'cyan', 'impact', 0, 100).total, 4)
  const neon = composedStyle('neon', 'cyan', 'impact')
  assert.deepEqual([neon.glow, neon.font, neon.bold], ['#22e4ea', 'impact', false])
})

test('las mezclas son miles, se arman al pedirlas y también acaban en su sitio', () => {
  const all = everyEffect()
  assert.ok(all.length >= 4000, `${all.length}`)
  assert.equal(new Set(all.map((e) => e.id)).size, all.length)
  assert.equal(new Set(all.map((e) => e.name)).size, all.length)
  const shapes = new Set<string>()
  for (const { id } of all) {
    const motion = motionOf(motionId(id, 'word', 'center'))!
    assert.ok(motion, id)
    const end = combine(REST, motion.at(1, 3))
    for (const key of ['alpha', 'x', 'y', 'scale', 'stretch', 'tall', 'skew', 'rotate', 'blur'] as const) {
      const off = key === 'rotate' ? Math.abs(Math.sin((end[key] - REST[key]) / 2)) : Math.abs(end[key] - REST[key])
      assert.ok(off < 1e-6, `${id}: ${key} = ${end[key]}`)
    }
    shapes.add(JSON.stringify([0.13, 0.37, 0.58, 0.83].map((p) => [motion.step, motion.at(p, 2), motion.at(p, 5)])))
  }
  // Cada una se mueve distinto.
  assert.equal(shapes.size, all.length)
  assert.equal(motionOf('up+nada|char|forward'), undefined)
})

test('hay miles de animaciones y todas acaban en su sitio', () => {
  assert.ok(KINDS.length >= 220, `${KINDS.length}`)
  assert.ok(MOTIONS.length >= 3000, `${MOTIONS.length}`)
  assert.ok(LOOPS.length >= 70, `${LOOPS.length}`)
  assert.equal(new Set(KINDS.map((k) => k.name)).size, KINDS.length)
  assert.equal(new Set(LOOPS.map((l) => l.name)).size, LOOPS.length)
  for (const m of MOTIONS) {
    for (const n of [1, 4, 9]) {
      const end = combine(REST, m.at(1, n))
      for (const key of ['alpha', 'x', 'y', 'scale', 'stretch', 'tall', 'skew', 'rotate', 'blur'] as const) {
        const off = key === 'rotate' ? Math.abs(Math.sin((end[key] - REST[key]) / 2)) : Math.abs(end[key] - REST[key])
        assert.ok(off < 1e-6, `${m.id} no acaba en su sitio: ${key} = ${end[key]}`)
      }
      // A medio camino todo son números que se pueden dibujar.
      for (const p of [0, 0.3, 0.7]) assert.ok(Object.values(m.at(p, n)).every((v) => typeof v !== 'number' || Number.isFinite(v)), m.id)
    }
  }
  // Ninguna es otra con distinto nombre.
  const seen = new Map<string, string>()
  for (const m of MOTIONS.filter((x) => x.unit === 'all')) {
    const shape = JSON.stringify([0.13, 0.37, 0.58, 0.83].map((p) => [m.step, m.at(p, 2), m.at(p, 5)]))
    assert.ok(!seen.has(shape), `${m.effect} es igual que ${seen.get(shape)}`)
    seen.set(shape, m.effect)
  }
})
