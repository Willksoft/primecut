import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CURATED_ICONS, EMOJI_COUNT, EMOJI_GROUPS, ICON_NAMES, iconPaths, iconShape, searchIcons } from './icons.ts'
import { CATEGORIES } from './elements.ts'
import { graphicClock, graphicTitle, GRAPHICS, stickerTitle } from './graphics.ts'

test('hay miles de elementos y todos tienen su trazado', () => {
  assert.ok(ICON_NAMES.length > 2000, `${ICON_NAMES.length}`)
  assert.ok(EMOJI_COUNT > 900, `${EMOJI_COUNT}`)
  assert.ok(ICON_NAMES.every((n) => iconPaths(n).length && iconPaths(n).every((d) => /^[Mm]/.test(d))))
  for (const g of EMOJI_GROUPS) assert.equal(new Set(g.emojis).size, g.emojis.length, g.name)
})

test('los iconos se encuentran en español, con o sin tildes', () => {
  assert.equal(searchIcons('casa')[0], 'house')
  assert.ok(searchIcons('corazón').includes('heart'))
  assert.ok(searchIcons('telefono').includes('phone'))
  assert.equal(searchIcons('rocket')[0], 'rocket')
  assert.equal(searchIcons('').length, ICON_NAMES.length)
  assert.equal(searchIcons('zzzz').length, 0)
})

test('el catálogo de elementos es amplio, sin repetidos y cada uno en su categoría', () => {
  const all = GRAPHICS.map((g) => g.kind)
  assert.equal(new Set(all).size, all.length)
  const elements = GRAPHICS.filter((g) => g.group === 'Elementos')
  assert.ok(elements.length >= 70, `${elements.length}`)
  for (const e of elements) assert.ok(CATEGORIES.includes(e.category!), `${e.kind}: ${e.category}`)
  for (const name of CATEGORIES) assert.ok(elements.filter((e) => e.category === name).length >= 5, name)
  // Un texto más largo tarda más en escribirse.
  // (Pedidos quietos al terminar: si no, ninguno se para.)
  const quiet = (title: ReturnType<typeof graphicTitle>) => ({ ...title, graphic: { ...title.graphic!, loop: 'quieto' } })
  const typed = quiet(graphicTitle('typewriter'))
  const long = { ...typed, text: 'x'.repeat(200) }
  assert.ok(graphicClock(long, 60) > graphicClock(typed, 60))
})

test('cada icono de interfaz se puede poner como una forma editable', () => {
  assert.ok(CURATED_ICONS.length >= 250 && CURATED_ICONS.length <= 320, `${CURATED_ICONS.length}`)
  for (const name of CURATED_ICONS) {
    const shape = iconShape(`icon-${name}`)
    assert.ok(shape, name)
    assert.equal(shape!.kind, 'free')
    assert.equal(shape!.fill, false)
    assert.ok(shape!.contours!.length > 0, name)
    assert.ok(shape!.stroke! > 0, name)
  }
  assert.equal(iconShape('icon-no-existe'), undefined)
})

test('un icono que aparece solo se queda quieto si se pide', () => {
  const still = stickerTitle('icon', 'house', 'tarjeta', 'draw')
  // De fábrica nada se para.
  assert.notEqual(graphicClock(still, 5), graphicClock(still, 9))
  still.graphic!.loop = 'quieto'
  assert.equal(graphicClock(still, 5), graphicClock(still, 9))
  const turning = stickerTitle('icon', 'house', 'plano', 'spin')
  assert.notEqual(graphicClock(turning, 5), graphicClock(turning, 9))
})
