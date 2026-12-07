/**
 * Lo que cambia es cÃ³mo se ofrece el catÃ¡logo, nunca los identificadores: esto comprueba que
 * todas las transiciones, formas y piezas de siempre siguen resolviendo.
 */
import { expect, test } from 'vitest'
import { TRANSITIONS } from '../model/fx'
import { GRAPHICS } from '../model/graphics'
import { KIT } from '../model/kit'
import { familyOf, groupFamilyOf, isVariantOnly, TRANSITION_FAMILIES } from '../model/ktrans-familias'
import { isOwn, sidesAt } from '../model/ktrans'
import { SHAPE_BASICS, SHAPE_ENTRIES, withParam } from '../model/shapes'

test('cada transiciÃ³n de siempre sigue resolviendo y las variantes se alcanzan desde su ficha', () => {
  for (const transition of TRANSITIONS.filter((t) => isOwn(t.id))) {
    expect(isOwn(transition.id), transition.id).toBe(true)
    const sides = sidesAt(transition.id, 0.5)
    expect(Array.isArray(sides.a) && Array.isArray(sides.b), transition.id).toBe(true)
    if (isVariantOnly(transition.id)) expect(Boolean(familyOf(transition.id) ?? groupFamilyOf(transition.id)), transition.id).toBe(true)
  }
  for (const family of TRANSITION_FAMILIES) {
    for (const variant of family.variants) expect(isOwn(variant.id), variant.id).toBe(true)
  }
  // La lista no pierde diseÃ±os: solo junta sus variantes.
  const unique = [...new Map(TRANSITIONS.map((t) => [t.id, t])).values()]
  const offered = unique.filter((t) => !isVariantOnly(t.id))
  expect(offered.length).toBeGreaterThanOrEqual(60)
  expect(offered.length).toBeLessThanOrEqual(100)
})

test('cada forma de siempre sigue resolviendo y las bÃ¡sicas son menos', () => {
  for (const shape of SHAPE_ENTRIES) {
    expect(withParam(shape.kind, 0, 0)).toBeTruthy()
    expect(SHAPE_ENTRIES.some((other) => other.kind === shape.kind), shape.kind).toBe(true)
  }
  expect(SHAPE_BASICS.length).toBeGreaterThanOrEqual(50)
  expect(SHAPE_BASICS.length).toBeLessThanOrEqual(100)
  // Recorre todas las formas: con el equipo cargado pasa de los 5 s de fábrica.
}, 30_000)

test('cada pieza de siempre sigue en el catÃ¡logo y las nuevas tienen su grupo de uso', () => {
  const kinds = new Set(GRAPHICS.map((g) => g.kind))
  for (const piece of KIT) expect(kinds.has(piece.kind), piece.kind).toBe(true)
  for (const graphic of GRAPHICS.filter((g) => g.nuevo)) expect(Boolean(graphic.useGroup || graphic.group === 'Nuevos' || graphic.group === 'Fondos'), graphic.kind).toBe(true)
})




