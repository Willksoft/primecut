import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAPTION_DEFAULTS, wordCaptionItems } from './captions.ts'
import type { Item } from './connected.ts'
import { length, newClip } from './timeline.ts'
import { styled, TITLE } from './title.ts'
import { phrasesOf, withTranslation } from './translate.ts'

const card = (text: string, at: number, seconds: number, extra: object = {}): Item => ({
  ...newClip(TITLE, seconds),
  title: { ...styled('subtitle', text), subtitle: true, ...extra },
  at,
  lane: 2,
})
const spoken = (text: string, step = 0.4) => text.split(' ').map((w, i) => ({ text: w, from: i * step, to: (i + 1) * step }))
const texts = (items: Item[]) => items.filter((i) => i.title?.subtitle).sort((a, b) => a.at - b.at).map((i) => i.title!.text)

test('las tarjetas cortas se juntan en frases por el punto y el silencio', () => {
  const items = [card('I want', 0, 0.5), card('to show you', 0.5, 0.7), card('this.', 1.2, 0.4), card('Come', 1.6, 0.4), card('here', 5, 0.5)]
  assert.deepEqual(phrasesOf(items).map((p) => p.text), ['I want to show you this.', 'Come', 'here'])
})

test('una frase entera se traduce en su sitio, con su estilo y sus tiempos', () => {
  const before = card('Welcome to your brand new home my friend', 2, 3, { color: '#ff0000', y: 0.3 })
  const other: Item = { ...newClip('v', 4), at: 0, lane: 1 }
  const [same, after] = withTranslation([other, before], ['Bienvenido a tu nueva casa, amigo'], CAPTION_DEFAULTS, false)
  assert.equal(same, other)
  assert.deepEqual([after.id, after.at, length(after), after.lane], [before.id, 2, 3, 2])
  assert.deepEqual([after.title!.text, after.title!.color, after.title!.y], ['Bienvenido a tu nueva casa, amigo', '#ff0000', 0.3])
})

test('más palabras se reparten entre las mismas tarjetas, ninguna vacía', () => {
  const items = [card('I want', 0, 0.5), card('to show', 0.5, 0.5), card('this', 1, 0.5)]
  const made = withTranslation(items, ['Lo que yo quiero es enseñarte esto de aquí'], CAPTION_DEFAULTS, false)
  assert.deepEqual(made.map((i) => i.id), items.map((i) => i.id))
  assert.ok(texts(made).every(Boolean))
  assert.equal(texts(made).join(' '), 'Lo que yo quiero es enseñarte esto de aquí')
})

test('con menos palabras que tarjetas no queda ningún hueco', () => {
  const items = [card('as soon', 0, 1), card('as you', 1, 1), card('can', 2, 1)]
  const made = withTranslation(items, ['enseguida'], CAPTION_DEFAULTS, false)
  assert.equal(made.length, 1)
  assert.deepEqual([made[0].at, Math.round(length(made[0]) * 100) / 100, made[0].title!.text], [0, 3, 'enseguida'])
})

test('los captions animados llevan un tiempo por palabra', () => {
  const items = wordCaptionItems(spoken('this is the very best day of my life'), 'sub-karaoke', CAPTION_DEFAULTS, false, 10, 1)
  const made = withTranslation(items, phrasesOf(items).map(() => 'este es sin duda el mejor día de toda mi vida'), CAPTION_DEFAULTS, false)
  for (const item of made) assert.equal(item.title!.graphic!.second!.split('\n').length, item.title!.text.split(' ').length)
})

test('los «Por palabras» se rehacen con su plantilla y no se salen del tiempo', () => {
  const items = wordCaptionItems(spoken('Welcome to your wonderful house.'), 'palabra:inmobiliaria', CAPTION_DEFAULTS, true, 10, 3)
  const until = Math.max(...items.map((i) => i.at + length(i)))
  const made = withTranslation(items, ['Bienvenidos a tu casa maravillosa.'], CAPTION_DEFAULTS, true)
  assert.equal(texts(made).join(' '), 'Bienvenidos a tu casa maravillosa.')
  assert.ok(made.every((i) => i.title!.byWord === 'inmobiliaria' && i.lane === 3 && i.at + length(i) <= until + 0.001))
})

test('dos renglones siguen siendo dos, y una traducción vacía no borra nada', () => {
  const two = card('We are going to\nleave right now okay', 0, 3)
  assert.equal(withTranslation([two], ['Nos vamos a ir ahora mismo, ¿vale?'], CAPTION_DEFAULTS, false)[0].title!.text.split('\n').length, 2)
  assert.equal(withTranslation([two], [''], CAPTION_DEFAULTS, false)[0], two)
  assert.throws(() => withTranslation([two], [], CAPTION_DEFAULTS, false), /1 frases/)
})
