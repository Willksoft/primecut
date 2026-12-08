import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allCaptionLooks, BUILTIN_LOOKS, CAPTION_GROUPS, CAPTION_LOOKS, captionKind, isCaptionKind, placing } from './captionlooks.ts'
import { CAPTION_DEFAULTS, captionCard, captionKindOf, captionTitle, evenTimes, isPhraseKind, restyleCaptions, SUBTITLE_STYLES, TEXT_CAPTIONS, timesOf } from './captions.ts'
import type { Item } from './connected.ts'
import { GRAPHICS, graphicTitle } from './graphics.ts'
import { newClip, type Clip } from './timeline.ts'
import { TITLE } from './title.ts'
import { FACES } from './looks.ts'

test('cada plantilla tiene id y nombre únicos, un grupo que existe y su tipo de gráfico', () => {
  const ids = [...BUILTIN_LOOKS, ...CAPTION_LOOKS].map((l) => l.id)
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos')
  const names = [...BUILTIN_LOOKS, ...CAPTION_LOOKS].map((l) => l.name)
  assert.equal(new Set(names).size, names.length, 'nombres repetidos')
  for (const look of [...BUILTIN_LOOKS, ...CAPTION_LOOKS]) {
    assert.ok((CAPTION_GROUPS as readonly string[]).includes(look.group), look.id)
    assert.ok(GRAPHICS.some((g) => g.kind === captionKind(look.id) && g.group === 'Subtítulos'), `${look.id} no está entre los gráficos`)
    assert.ok(look.hint.length > 10, look.id)
  }
  assert.ok(ids.length >= 30, `solo hay ${ids.length}`)
  assert.equal(allCaptionLooks().length, ids.length)
})

test('captions con la biblioteca de textos y subtítulos de frase: no son lo mismo', () => {
  // Caption: una animación de Textos que entra palabra a palabra.
  const anim = captionCard('anim:fade', 'Hola mundo', '', CAPTION_DEFAULTS, true)
  assert.equal(anim.subtitle, true)
  assert.equal(anim.graphic, undefined)
  assert.equal(anim.animIn, 'fade|word|forward')
  // Subtítulo: la frase entera con un estilo del grupo «Subtítulos» de Textos, sin animación por palabra.
  const phrase = captionCard('estilo:subcine', 'Hola mundo', '', CAPTION_DEFAULTS, false)
  assert.equal(phrase.subtitle, true)
  assert.equal(phrase.animIn, undefined)
  assert.equal(isPhraseKind('estilo:subcine'), true)
  assert.equal(isPhraseKind('sub-viral'), false)
  assert.ok(SUBTITLE_STYLES.length >= 30, `solo hay ${SUBTITLE_STYLES.length} estilos de subtítulo`)
  assert.ok(TEXT_CAPTIONS.length >= 100, 'las animaciones de Textos valen de captions')
  // Los nombres cortos que dan las IA.
  assert.equal(captionKindOf('subcine'), 'estilo:subcine')
  assert.equal(captionKindOf('anim:fade'), 'anim:fade')
  assert.equal(captionKindOf('fade'), 'anim:fade')
  assert.equal(captionKindOf('estilo:no-existe'), undefined)
})

test('hay muchas plantillas y cada una con letra propia usa una que existe', () => {
  assert.ok(BUILTIN_LOOKS.length + CAPTION_LOOKS.length >= 65, `solo hay ${BUILTIN_LOOKS.length + CAPTION_LOOKS.length}`)
  for (const look of CAPTION_LOOKS) if (look.face) assert.ok(FACES.some(([id]) => id === look.face), `${look.id}: no existe la letra ${look.face}`)
  // Cada diseño una vez: dos plantillas no pueden ser iguales salvo en el nombre.
  const seen = new Set<string>()
  for (const { id: _id, name: _name, hint: _hint, ...rest } of CAPTION_LOOKS) {
    const key = JSON.stringify(rest, Object.keys(rest).sort())
    assert.ok(!seen.has(key), `repetida: ${_id}`)
    seen.add(key)
  }
})

test('cada grupo trae plantillas y los tres modos de palabra están representados', () => {
  for (const group of CAPTION_GROUPS) assert.ok(allCaptionLooks().some((l) => l.group === group), group)
  assert.deepEqual(new Set([...BUILTIN_LOOKS, ...CAPTION_LOOKS].map((l) => l.mode)), new Set(['line', 'build', 'one']))
})

test('el tipo de gráfico, la colocación y los nombres cortos', () => {
  assert.equal(isCaptionKind('sub-viral'), true)
  assert.equal(isCaptionKind('sub-karaoke'), true)
  assert.equal(isCaptionKind('sub-no-existe'), false)
  assert.equal(isCaptionKind('mesh'), false)
  assert.equal(captionKindOf('viral'), 'sub-viral')
  assert.equal(captionKindOf('sub-caja-oscura'), 'sub-caja-oscura')
  assert.equal(captionKindOf('nada'), undefined)
  // Vertical: más arriba que en horizontal; las de cine, abajo del todo; «uno» pide menos palabras por tarjeta.
  assert.ok(placing('sub-viral', true).y < placing('sub-viral', false).y)
  assert.equal(placing('sub-cine', false).y, 0.88)
  assert.ok(placing('sub-impacto', true).most < placing('sub-viral', true).most)
})

test('los tiempos por palabra: medidos o repartidos por igual', () => {
  assert.equal(timesOf([{ from: 1, to: 1.5 }, { from: 1.5, to: 2.25 }], 0.95), '0.05|0.55\n0.55|1.30')
  assert.equal(evenTimes('uno dos tres cuatro', 2), '0.00|0.50\n0.50|1.00\n1.00|1.50\n1.50|2.00')
  assert.equal(evenTimes('', 2), '')
})

test('una tarjeta de subtítulos lleva sus palabras, tiempos, colores y altura', () => {
  const title = captionTitle('sub-viral', 'Hola mundo', '0.00|0.40\n0.40|0.90', { accent: '#ff0066', text: '#eeeeee' }, true)
  assert.equal(title.subtitle, true)
  assert.equal(title.text, 'Hola mundo')
  assert.equal(title.graphic?.kind, 'sub-viral')
  assert.equal(title.graphic?.second, '0.00|0.40\n0.40|0.90')
  assert.deepEqual(title.graphic?.colors, ['#ff0066', '#eeeeee', '#111312'])
  assert.equal(title.y, placing('sub-viral', true).y)
  assert.equal(captionTitle('sub-viral', 'a', '', { ...CAPTION_DEFAULTS, y: 0.2 }, true).y, 0.2)
})

const textClip = (title: Clip['title'], seconds: number): Clip => ({ ...newClip(TITLE, seconds), muted: true, title })

const card = (text: string, at: number, seconds: number, kind?: string, second = ''): Item => ({
  ...textClip(kind ? captionTitle(kind, text, second, CAPTION_DEFAULTS, false) : { ...graphicTitle('sub-karaoke'), text, subtitle: true, graphic: undefined }, seconds),
  at,
  lane: 1,
})

test('cambiar la plantilla conserva el texto y los tiempos medidos; las frases normales se reparten', () => {
  const measured = card('Hola mundo', 0, 1, 'sub-karaoke', '0.00|0.30\n0.30|0.95')
  const plain = card('uno dos tres cuatro', 2, 2)
  const other = { ...textClip({ ...graphicTitle('sub-karaoke'), text: 'no es subtítulo' }, 1), at: 5, lane: 2 } as Item
  other.title = { ...other.title!, subtitle: false }
  const { items, changed } = restyleCaptions([measured, plain, other], 'sub-impacto', { accent: '#00ccff', text: '#ffffff', y: 0.5 }, false)
  assert.equal(changed, 2)
  assert.equal(items[0].title?.graphic?.kind, 'sub-impacto')
  assert.equal(items[0].title?.text, 'Hola mundo')
  assert.equal(items[0].title?.graphic?.second, '0.00|0.30\n0.30|0.95', 'se conservan los tiempos de la voz')
  assert.equal(items[0].title?.y, 0.5)
  assert.equal(items[0].title?.graphic?.colors?.[0], '#00ccff')
  assert.equal(items[1].title?.graphic?.second, '0.00|0.50\n0.50|1.00\n1.00|1.50\n1.50|2.00', 'las frases sin tiempos se reparten por igual')
  assert.equal(items[2], other, 'lo que no es subtítulo no se toca')
  assert.throws(() => restyleCaptions([measured], 'mesh', CAPTION_DEFAULTS, false), /no es una plantilla/)
})
