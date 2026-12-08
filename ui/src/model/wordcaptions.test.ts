import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAPTION_DEFAULTS, captionKindOf, isSubtitleKind, restyleCaptions, wordCaptionItems } from './captions.ts'
import type { Item } from './connected.ts'
import { newClip } from './timeline.ts'
import { styled, TITLE } from './title.ts'
import { keyWords, WORD_LOOKS, wordGroups, wordKind, wordSpans } from './wordcaptions.ts'
import type { Word } from './words.ts'

const spoken = (text: string, step = 0.4): Word[] => text.split(' ').map((w, i) => ({ text: w, from: i * step, to: i * step + step * 0.9 }))

test('cada plantilla «Por palabras» es un tipo de captions, con id y nombre únicos', () => {
  assert.equal(new Set(WORD_LOOKS.map((l) => l.id)).size, WORD_LOOKS.length)
  assert.equal(new Set(WORD_LOOKS.map((l) => l.name)).size, WORD_LOOKS.length)
  for (const l of WORD_LOOKS) {
    assert.ok(isSubtitleKind(wordKind(l.id)))
    assert.equal(captionKindOf(l.id), wordKind(l.id), 'también por su id corto')
    assert.ok(l.big.length >= 2, `${l.id}: alterna al menos dos diseños`)
  }
})

test('mandan las palabras largas y con contenido; las chicas no, y nunca dos seguidas salvo muy largas', () => {
  assert.deepEqual(keyWords(['Anytime', 'I', 'see', 'a', 'fence']), [true, false, false, false, true])
  assert.deepEqual(keyWords(['Bienvenidos', 'a', 'tu', 'nueva', 'casa']), [true, false, false, true, false])
  assert.deepEqual(keyWords(['beautiful', 'driveway']), [true, true], 'la segunda es muy larga')
  assert.deepEqual(keyWords(['newest', 'house']), [true, false])
  assert.deepEqual(keyWords(['because', 'with', 'porque']), [false, false, false])
})

test('las que mandan van solas; las chicas cortas y seguidas, de dos en dos', () => {
  const groups = wordGroups(spoken('Bienvenidos a tu nueva casa', 0.2))
  assert.deepEqual(
    groups.map((g) => [g.words.map((w) => w.text).join(' '), g.big]),
    [
      ['Bienvenidos', true],
      ['a tu', false],
      ['nueva', true],
      ['casa', false],
    ],
  )
  assert.deepEqual(groups.filter((g) => g.big).map((g) => g.turn), [0, 1], 'las que mandan alternan diseño')
  const spans = wordSpans(groups, 10)
  spans.forEach((s, i) => {
    assert.ok(s.to > s.from)
    if (spans[i + 1]) assert.ok(s.to <= spans[i + 1].from, 'una tarjeta acaba antes de que entre la siguiente')
  })
})

test('una capa por tarjeta, con la letra de cada clase y la grande más arriba', () => {
  const items = wordCaptionItems(spoken('Anytime I see a fence like this'), wordKind('inmobiliaria'), CAPTION_DEFAULTS, true, 10, 3)
  assert.ok(items.length >= 5)
  for (const item of items) {
    assert.equal(item.title?.subtitle, true)
    assert.equal(item.title?.byWord, 'inmobiliaria')
    assert.equal(item.lane, 3)
  }
  const fence = items.find((i) => i.title?.text === 'Anytime')!.title!
  const see = items.find((i) => i.title?.text.includes('see'))!.title!
  assert.match(fence.font ?? '', /Playfair/, 'la que manda en serif')
  assert.ok(fence.gradient?.length, 'con degradado')
  assert.match(see.font ?? '', /Poppins/)
  assert.equal(see.italic, true)
  assert.ok(fence.size > see.size * 1.5, 'la que manda, mucho más grande')
  assert.ok(fence.y < see.y + 0.04, 'y más arriba')
  const second = items.find((i) => i.title?.text === 'fence')!.title!
  assert.match(second.font ?? '', /Poppins/, 'la siguiente que manda, en otro diseño')
  assert.equal(second.weight, 700)
  // El color de realce cambia lo teñido solo si se elige otro.
  const tinted = wordCaptionItems(spoken('Anytime I see a fence like this beautiful driveway home'), wordKind('inmobiliaria'), { ...CAPTION_DEFAULTS, accent: '#00ccff' }, true, 10, 1)
  assert.ok(tinted.some((i) => i.title?.color === '#00ccff'))
})

test('pasar a «Por palabras» y volver rehace las capas con sus palabras y tiempos', () => {
  const phrase: Item = { ...newClip(TITLE, 2), muted: true, title: { ...styled('subtitle', 'Bienvenidos a tu nueva casa'), subtitle: true }, at: 1, lane: 2 }
  const other: Item = { ...newClip(TITLE, 2), muted: true, title: styled('title', 'otro'), at: 0, lane: 1 }
  const words = restyleCaptions([other, phrase], wordKind('inmobiliaria'), CAPTION_DEFAULTS, true)
  assert.equal(words.changed, 4)
  assert.equal(words.items[0], other, 'lo que no es subtítulo no se toca')
  assert.deepEqual(
    words.items.filter((i) => i.title?.subtitle).map((i) => i.title!.text),
    ['Bienvenidos', 'a tu', 'nueva', 'casa'],
  )
  assert.ok(words.items.filter((i) => i.title?.subtitle).every((i) => i.at >= 0.95 && i.lane === 2))
  const back = restyleCaptions(words.items, 'sub-viral', CAPTION_DEFAULTS, true)
  const cards = back.items.filter((i) => i.title?.subtitle)
  assert.ok(cards.length >= 1 && cards.length < 4, 'vuelven a juntarse en tarjetas')
  assert.equal(cards.map((i) => i.title!.text).join(' '), 'Bienvenidos a tu nueva casa')
  assert.ok(cards.every((i) => !i.title!.byWord && i.title!.graphic?.kind === 'sub-viral'))
  const phrases = restyleCaptions(words.items, 'estilo:subcine', CAPTION_DEFAULTS, true).items.filter((i) => i.title?.subtitle)
  assert.equal(phrases.length, 1)
  assert.equal(phrases[0].title!.text, 'Bienvenidos a tu nueva casa')
})
