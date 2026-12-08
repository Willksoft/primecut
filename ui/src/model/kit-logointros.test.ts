import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FINISHES, LOGO_INTRO_KIT, LOGO_INTRO_KINDS } from './kit-logointros.ts'
import { KIT_GROUPS, kitKind } from './kit.ts'
import { GRAPHICS, TAKES_LOGO } from './graphics.ts'
import { soundFor } from './elementsounds.ts'

test('las intros de logo van primero, cada técnica una vez, con logo, acabados y sonido', () => {
  assert.equal(KIT_GROUPS[0], 'Intros de logo')
  assert.equal(LOGO_INTRO_KIT.length, 14)
  assert.equal(new Set(LOGO_INTRO_KINDS).size, LOGO_INTRO_KINDS.length)
  for (const piece of LOGO_INTRO_KIT) {
    assert.equal(kitKind(piece.kind)?.group, 'Intros de logo', piece.kind)
    assert.ok(GRAPHICS.some((g) => g.kind === piece.kind), piece.kind)
    assert.ok(TAKES_LOGO.has(piece.kind), piece.kind)
    assert.deepEqual(piece.styles, FINISHES)
    assert.ok(FINISHES.some(([id]) => id === piece.style), piece.kind)
    assert.equal(piece.colors?.length, 3, piece.kind)
    assert.ok(soundFor(piece.kind, piece.group), piece.kind)
  }
  // Que no salgan todas iguales al ponerlas: fondos claros y oscuros, y no todas con el mismo acento.
  const fondos = new Set(LOGO_INTRO_KIT.map((p) => p.colors![1]))
  assert.ok(fondos.size >= 10)
  assert.ok(LOGO_INTRO_KIT.some((p) => p.colors![1] === '#ffffff'))
})
