import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { graphicKind, graphicTitle, GRAPHICS, hasGlass, TAKES_PHOTOS, USES_IMAGES } from './graphics.ts'
import { iconPaths } from './icons.ts'
import { KIT, KIT_GROUPS, KIT_ICONS } from './kit.ts'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'
import { TITLE } from './title.ts'

const drawings = ['carousels', 'products', 'liquid', 'calls', 'motion-extra', 'social', 'data', 'lowers', 'more', 'carousels2', 'liquid2', 'screens', 'texts', 'clicks', 'morph', 'curtains', 'carousels3', 'screens2', 'curtains2', 'maps', 'notifications', 'textfx', 'glow', 'lists', 'agenda', 'agents', 'curtains3', 'data2', 'speech', 'nuevos', 'architect', 'inbox', 'builder', 'workflow', 'coder', 'promo', 'promokit', 'swiss', 'glowads', 'formia', 'desk', 'promo2', 'showreel', 'onda', 'lightui', 'buttons', 'particles', 'emitter', 'widgets', 'logointros', 'reelui'].map((name) => readFileSync(new URL(`../media/${name}.ts`, import.meta.url), 'utf8')).join('\n')

test('cada pieza del catálogo tiene su dibujo, sin repetidas', () => {
  assert.equal(new Set(KIT.map((k) => k.kind)).size, KIT.length)
  assert.equal(new Set(GRAPHICS.map((g) => g.kind)).size, GRAPHICS.length)
  for (const k of KIT) {
    // Los efectos de texto que solo mueven letras se registran con moving('tf-…'), a veces en varias líneas.
    assert.ok(drawings.includes(`DRAW['${k.kind}'] =`) || drawings.includes(`piece('${k.kind}', (b)`) || new RegExp(`(moving|intro)\\(\\s*'${k.kind}'`).test(drawings), `sin dibujo: ${k.kind}`)
    assert.equal(graphicKind(k.kind).group, k.group)
    assert.equal(graphicTitle(k.kind).text, k.text)
  }
  const drawn = [...drawings.matchAll(/(?:DRAW\[|moving\(\s*|intro\(\s*)'([\w-]+)'/g), ...drawings.matchAll(/piece\('(ui-[\w-]+)'/g)].map((m) => m[1])
  for (const kind of drawn) assert.ok(KIT.some((k) => k.kind === kind), `sin ficha: ${kind}`)
  for (const group of KIT_GROUPS) assert.ok(KIT.filter((k) => k.group === group).length >= 9, group)
  assert.ok(hasGlass('lg-button') && !hasGlass('car-slide'))
  assert.ok(TAKES_PHOTOS.includes('car-slide') && !TAKES_PHOTOS.includes('call-incoming') && USES_IMAGES.includes('call-incoming'))
})

test('los iconos que se nombran existen', () => {
  const none = iconPaths('no-existe-este-icono')
  const named = new Set([...KIT_ICONS, ...[...drawings.matchAll(/(?:icon|glyph)\(b, '([a-z0-9-]+)'/g)].map((m) => m[1]), ...[...drawings.matchAll(/round\(b, '([a-z0-9-]+)'/g)].map((m) => m[1])])
  for (const k of KIT.filter((k) => k.second && /Un icono|icono\|/.test(k.hint ?? ''))) for (const row of k.second!.split('\n')) named.add(row.split('|')[0])
  const missing = [...named].filter((name) => name !== 'sparkles' && iconPaths(name) === none)
  assert.deepEqual(missing, [])
})

test('las fotos de un gráfico y su encuadre se guardan juntos', () => {
  const title = { ...graphicTitle('car-slide'), graphic: { ...graphicTitle('car-slide').graphic!, images: ['a', 'lost', 'b'], fit: [[1, 0, 0], [2, 0, 0], [3, 0.5, -1]] as [number, number, number][] } }
  const clip: Clip = { ...newClip(TITLE, 3600), to: 4, title }
  const file = serialize([], [clip], [], (id) => (id === 'a' || id === 'b' ? `C:/${id}.png` : undefined))
  const [back] = restore(file, file.media.map((_, i) => `m${i}`)).clips
  assert.deepEqual(back.title!.graphic!.images, ['m0', 'm1'])
  assert.deepEqual(back.title!.graphic!.fit, [[1, 0, 0], [3, 0.5, -1]])
})
