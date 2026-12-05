import assert from 'node:assert/strict'
import { test } from 'node:test'
import { motionOf } from './anim.ts'
import { curveById } from './curves.ts'
import { PACKS, packItems } from './textpacks.ts'
import { FONTS, parseWebFont, webFontId, webWeightsIn } from './title.ts'

test('cada estilo de dos textos tiene sus animaciones, curvas y letras válidas', () => {
  assert.ok(PACKS.length >= 38)
  assert.ok(new Set(PACKS.map((p) => p.group)).size >= 6)
  assert.equal(new Set(PACKS.map((p) => p.id)).size, PACKS.length)
  assert.equal(new Set(PACKS.map((p) => p.name)).size, PACKS.length)
  for (const pack of PACKS) {
    assert.ok(pack.fit ? pack.parts.length >= 1 && pack.parts.length <= 3 : pack.parts.length === 2, pack.id)
    // Textos distintos, o el mismo en otro acabado (macizo y de contorno, o los colores de la cinta).
    const looks = new Set(pack.parts.map((p) => `${p.title.text}|${p.title.color}|${p.title.size}`))
    assert.equal(looks.size, pack.parts.length, pack.id)
    for (const part of pack.parts) {
      assert.ok(motionOf(part.entry.in), `${pack.id}: ${part.entry.in}`)
      if (part.entry.curve) assert.ok(curveById(part.entry.curve), `${pack.id}: ${part.entry.curve}`)
      assert.ok(parseWebFont(part.title.font) || FONTS.some((f) => f.id === part.title.font), `${pack.id}: ${part.title.font}`)
    }
  }
})

test('la marca de cursiva de una letra de internet va y vuelve', () => {
  const font = parseWebFont('web:playfair-display:latin:400-700i:Playfair Display')!
  assert.deepEqual([font.regular, font.bold, font.italics], [400, 700, true])
  assert.equal(webFontId(font), 'web:playfair-display:latin:400-700i:Playfair Display')
})

test('los títulos con brillo van primero y caben en vertical', () => {
  assert.equal(PACKS[0].group, 'Con brillo')
  for (const pack of PACKS.filter((p) => p.fit)) {
    const wide = packItems(pack, false)
    const tall = packItems(pack, false, 9 / 16)
    tall.items.forEach((item, i) => {
      assert.ok(item.title!.size <= wide.items[i].title!.size, pack.id)
      assert.ok(item.title!.x > 0.2 && item.title!.x < 0.8 && item.title!.y > 0.3 && item.title!.y < 0.7, pack.id)
    })
  }
})

test('quieto son capas sin animación; animado, capas que entran una tras otra', () => {
  for (const pack of PACKS) {
    const still = packItems(pack, false)
    const count = pack.parts.length
    assert.deepEqual(still.items.map((i) => i.lane), [1, 2, 3].slice(0, count))
    for (const item of still.items) assert.ok(!item.title!.animIn && !item.title!.animOut && !item.title!.animTune && !item.title!.animLoop, pack.id)
    const moving = packItems(pack, true)
    assert.equal(moving.items.length, count)
    for (const item of moving.items) assert.ok(motionOf(item.title!.animIn) && motionOf(item.title!.animOut), pack.id)
    if (!pack.fit) assert.equal(moving.items[0].title!.animTune?.in?.delay, undefined)
    if (count > 1) assert.ok((moving.items[1].title!.animTune?.in?.delay ?? 0) > 0, pack.id)
    // Cada texto se edita por separado: nombres distintos.
    assert.equal(new Set(moving.items.map((i) => i.name)).size, count)
  }
})

test('los grosores sueltos de una letra del catálogo se piden aparte', () => {
  const font = 'web:inter-tight:latin:400-700:Inter Tight'
  const scene = [{ title: { font, weight: 300 } }, { inner: [{ title: { font, weight: 520 } }] }, { title: { font, weight: 700 } }, { title: { font: 'arial', weight: 300 } }]
  assert.deepEqual([...webWeightsIn(scene)].map(([value, wanted]) => [value, [...wanted]]), [[font, [300, 500]]])
})
