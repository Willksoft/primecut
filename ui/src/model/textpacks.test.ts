import assert from 'node:assert/strict'
import { test } from 'node:test'
import { motionOf } from './anim.ts'
import { curveById } from './curves.ts'
import { PACKS, packItems } from './textpacks.ts'
import { parseWebFont } from './title.ts'

test('cada estilo de dos textos tiene sus animaciones, curvas y letras válidas', () => {
  assert.ok(PACKS.length >= 38)
  assert.ok(new Set(PACKS.map((p) => p.group)).size >= 6)
  assert.equal(new Set(PACKS.map((p) => p.id)).size, PACKS.length)
  assert.equal(new Set(PACKS.map((p) => p.name)).size, PACKS.length)
  for (const pack of PACKS) {
    assert.equal(pack.parts.length, 2)
    // Dos textos distintos, o el mismo en dos acabados (macizo y de contorno).
    const [one, two] = [pack.parts[0].title, pack.parts[1].title]
    assert.ok(one.text !== two.text || one.color !== two.color, pack.id)
    for (const part of pack.parts) {
      assert.ok(motionOf(part.entry.in), `${pack.id}: ${part.entry.in}`)
      if (part.entry.curve) assert.ok(curveById(part.entry.curve), `${pack.id}: ${part.entry.curve}`)
      assert.ok(parseWebFont(part.title.font), `${pack.id}: ${part.title.font}`)
    }
  }
})

test('quieto son dos capas sin animación; animado, dos capas que entran una tras otra', () => {
  for (const pack of PACKS) {
    const still = packItems(pack, false)
    assert.equal(still.items.length, 2)
    assert.deepEqual(still.items.map((i) => i.lane), [1, 2])
    for (const item of still.items) assert.ok(!item.title!.animIn && !item.title!.animOut && !item.title!.animTune, pack.id)
    const moving = packItems(pack, true)
    assert.equal(moving.items.length, 2)
    for (const item of moving.items) assert.ok(motionOf(item.title!.animIn) && motionOf(item.title!.animOut), pack.id)
    assert.equal(moving.items[0].title!.animTune?.in?.delay, undefined)
    assert.ok((moving.items[1].title!.animTune?.in?.delay ?? 0) > 0, pack.id)
    // Los dos textos se pueden editar por separado: nombres distintos.
    assert.notEqual(moving.items[0].name, moving.items[1].name)
  }
})
