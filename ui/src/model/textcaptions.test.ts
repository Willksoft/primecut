import assert from 'node:assert/strict'
import { test } from 'node:test'
import { captionBlend, captionCard, captionKindOf, CAPTION_DEFAULTS, isSubtitleKind, restyleCaptions } from './captions.ts'
import type { Item } from './connected.ts'
import { PACKS } from './textpacks.ts'
import { textCaptionKind, textCaptionOf, textCaptions } from './textcaptions.ts'
import { newClip } from './timeline.ts'
import { TITLE } from './title.ts'

test('los textos animados de la biblioteca son plantillas de captions, sin repetir id ni nombre', () => {
  const all = textCaptions()
  assert.ok(all.length >= 50, `solo ${all.length}`)
  assert.equal(new Set(all.map((t) => t.id)).size, all.length, 'ids repetidos')
  assert.equal(new Set(all.map((t) => t.name)).size, all.length, 'nombres repetidos')
  for (const t of all) {
    const kind = textCaptionKind(t.id)
    assert.ok(isSubtitleKind(kind), kind)
    assert.equal(captionKindOf(kind), kind)
    assert.equal(textCaptionOf(kind), t)
  }
  assert.ok(all.some((t) => t.id === `pack-${PACKS[0].id}`))
})

test('una plantilla de texto viste la tarjeta con todo su estilo y entra palabra a palabra', () => {
  const template = textCaptions().find((t) => t.title.glow && t.title.font) ?? textCaptions()[0]
  const card = captionCard(textCaptionKind(template.id), 'Cada palabra a su tiempo', '', CAPTION_DEFAULTS, true)
  assert.equal(card.text, 'Cada palabra a su tiempo')
  assert.equal(card.subtitle, true)
  assert.equal(card.font, template.title.font, 'su letra')
  assert.equal(card.glow, template.title.glow, 'su resplandor')
  assert.deepEqual(card.gradient, template.title.gradient, 'su degradado')
  assert.equal(card.color, template.title.color)
  assert.equal(card.align, 'center')
  assert.ok(card.size >= 0.07 && card.size <= 0.09, `tamaño ${card.size}`)
  const unit = card.animIn?.split('|')[1]
  assert.ok(!card.animIn || unit === 'word' || unit === 'char', `entra por palabras: ${card.animIn}`)
  assert.equal(card.colorKeys, undefined, 'sin claves en el tiempo del texto original')
})

test('cambiar a una plantilla de texto pone su modo de fusión y quita el de antes', () => {
  const kind = textCaptionKind(textCaptions()[0].id)
  const item = {
    ...newClip({ id: 't', name: 'Texto', kind: 'title', duration: 2 }, 0),
    title: { ...TITLE, text: 'uno dos', subtitle: true },
    blend: 'screen',
    at: 0,
    lane: 1,
  } as Item
  const { items, changed } = restyleCaptions([item], kind, CAPTION_DEFAULTS, false)
  assert.equal(changed, 1)
  assert.equal(items[0].blend, captionBlend(kind))
  assert.equal(items[0].title?.text, 'uno dos')
  const blended = textCaptions().find((t) => t.blend)
  if (blended) assert.equal(restyleCaptions([item], textCaptionKind(blended.id), CAPTION_DEFAULTS, false).items[0].blend, blended.blend)
})
