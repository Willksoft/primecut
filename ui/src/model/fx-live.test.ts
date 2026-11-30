import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANIMATED, isAnimated } from './animfx.ts'
import { EFFECTS, LIVELY, recipe } from './fx.ts'

test('con «En movimiento», cada efecto clásico se mueve', () => {
  assert.ok(ANIMATED.length > 100)
  for (const e of EFFECTS) {
    const parts = recipe(e.id, true)
    // El grano y la vibración ya se mueven solos.
    assert.ok(e.id === 'grain' || e.id === 'shake' || parts.some((p) => isAnimated(p)), e.id)
    for (const part of parts) assert.ok(isAnimated(part) || EFFECTS.some((x) => x.id === part), `${e.id}: ${part}`)
    assert.deepEqual(recipe(e.id, false), [e.id])
  }
  for (const id of Object.keys(LIVELY)) assert.ok(EFFECTS.some((e) => e.id === id), id)
})
