import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findMaterial, projectLibrary } from './library.ts'
import { dressed } from './material-presets.ts'
import { adaptFor, materialOf } from './material.ts'
import { READY } from './ready.ts'
import { styled } from './title.ts'
import { shaped } from './shapes.ts'

test('cada proyecto en capas aporta lo suyo a la biblioteca', () => {
  const { elements, texts, finishes, moves } = projectLibrary()
  // Todas las recreaciones en capas, también las que se añadan.
  const recreations = READY.filter((r) => /\(en capas\)/.test(r.name))
  assert.ok(recreations.length >= 7)
  for (const ready of recreations) {
    const project = ready.name.replace(/\s*\(en capas\)/, '').replace(/^Plantilla: /, 'Plantilla ')
    // Algo suyo tiene que estar (lo que ya traía otro proyecto no se repite).
    assert.ok([...elements, ...texts, ...moves].some((e) => e.project === project) || finishes.some((f) => f.name.startsWith(project)), ready.id)
  }
  for (const list of [elements, texts, finishes, moves]) assert.equal(new Set(list.map((e) => e.id)).size, list.length)
  assert.ok(elements.length > 40 && texts.length > 30 && moves.length > 30 && finishes.length > 12)
})

test('los elementos van sueltos y desde el principio', () => {
  for (const element of projectLibrary().elements) {
    assert.ok(element.items.length >= 1 && element.items.length <= 40, element.id)
    assert.equal(Math.min(...element.items.map((i) => i.at)), 0, element.id)
    assert.equal(Math.min(...element.items.map((i) => i.lane)), 1, element.id)
    assert.ok(element.items.every((i) => !i.follow && i.title), element.id)
    // Un recorte entre capas solo si las dos están.
    for (const item of element.items) if (item.matte) assert.ok(element.items.some((o) => o.link === item.matte!.link), element.id)
  }
})

test('el material sigue la forma en letras y figuras, no en rectángulos ni círculos', () => {
  const orb = materialOf('orb')
  assert.deepEqual([adaptFor(orb, undefined), adaptFor(orb, 'heart'), adaptFor(orb, 'rect'), adaptFor(orb, 'circle')], [1, 1, 0, 0])
  assert.deepEqual([adaptFor(materialOf('gradient'), undefined), adaptFor(materialOf('metal'), undefined)], [0.75, 0])
  assert.equal(adaptFor({ ...orb, adapt: 0.3 }, 'rect'), 0.3)
})

test('un acabado de proyecto viste formas y textos', () => {
  const finish = projectLibrary().finishes.find((f) => f.finish && f.finish.colors.length > 1)!
  assert.equal(findMaterial(finish.id), finish)
  const shape = dressed(shaped('rect'), finish)
  assert.deepEqual([shape.color, shape.shape!.color2], [finish.finish!.colors[0], finish.finish!.colors[1]])
  const text = dressed({ ...styled('title', 'Hola'), material: { kind: 'metal' } as never }, finish)
  assert.deepEqual([text.gradient, text.material], [finish.finish!.colors, undefined])
})
