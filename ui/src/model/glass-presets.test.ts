import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAROUSEL_PRESETS, familiesOf, GLASS_PRESETS } from './glass-presets.ts'
import { graphicKind, hasGlass, presetTitle } from './graphics.ts'
import { iconPaths } from './icons.ts'
import { FINISHES, FRAMES, kitKind } from './kit.ts'

test('hay miles de piezas de cristal, sin repetidas y todas con dibujo', () => {
  assert.ok(GLASS_PRESETS.length > 8000, `${GLASS_PRESETS.length}`)
  assert.equal(new Set(GLASS_PRESETS.map((p) => p.id)).size, GLASS_PRESETS.length)
  assert.equal(new Set(GLASS_PRESETS.map((p) => `${p.family}|${p.name}`)).size, GLASS_PRESETS.length)
  // Dos piezas nunca se ven igual: cambian el tipo, el acabado o lo que dicen.
  assert.equal(new Set(GLASS_PRESETS.map((p) => JSON.stringify([p.kind, p.design, p.text, p.second, p.value, p.icon]))).size, GLASS_PRESETS.length)
  assert.ok(familiesOf(GLASS_PRESETS).length >= 15)
  const none = iconPaths('no-existe-este-icono')
  const missing = new Set<string>()
  for (const p of GLASS_PRESETS) {
    assert.ok(kitKind(p.kind), p.kind)
    assert.ok(hasGlass(p.kind), `no es de cristal: ${p.kind}`)
    assert.ok(FINISHES.some(([id]) => id === p.design), p.design)
    if (p.icon && p.icon !== 'sparkles' && iconPaths(p.icon) === none) missing.add(p.icon)
  }
  assert.deepEqual([...missing], [])
  const title = presetTitle(GLASS_PRESETS[0], ['#0a84ff', '#fff', '#111'])
  assert.equal(title.graphic!.style, 'cristal')
  assert.equal(title.text, 'Suscribirse')
})

test('cada carrusel se puede poner con cada marco', () => {
  assert.ok(CAROUSEL_PRESETS.length > 400, `${CAROUSEL_PRESETS.length}`)
  assert.equal(new Set(CAROUSEL_PRESETS.map((p) => p.id)).size, CAROUSEL_PRESETS.length)
  for (const p of CAROUSEL_PRESETS) {
    assert.equal(graphicKind(p.kind).group, 'Carruseles')
    assert.ok((hasGlass(p.kind) ? FINISHES : FRAMES).some(([id]) => id === p.design), p.id)
  }
})
