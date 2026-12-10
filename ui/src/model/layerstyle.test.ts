import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STYLE_START, tidyStyle, withPart } from './layerstyle.ts'
import { parse, restore, serialize } from './project.ts'
import { compose } from './compose.ts'

test('el estilo de capa se queda dentro de sus límites y sin nada desaparece', () => {
  assert.equal(tidyStyle(undefined), undefined)
  assert.equal(tidyStyle({ shadow: null }), undefined)
  const style = tidyStyle({ shadow: { color: 'rojo', blur: 9, x: 'a' }, stroke: { size: 0.01, color: '#FF0000' } })!
  assert.equal(style.shadow!.color, '#000000')
  assert.equal(style.shadow!.blur, 0.2)
  assert.equal(style.shadow!.x, 0)
  assert.deepEqual(style.stroke, { color: '#FF0000', size: 0.01 })
})

test('encender, cambiar y quitar una parte', () => {
  const one = withPart(undefined, 'glow', {})
  assert.deepEqual(one, { glow: STYLE_START.glow })
  const two = withPart(one, 'glow', { size: 0.1 })!
  assert.equal(two.glow!.size, 0.1)
  assert.equal(withPart(two, 'glow', null), undefined)
})

test('una capa con estilo no tapa lo de debajo ni va por el camino rápido', () => {
  const clip = { id: 1, mediaId: 'a', from: 0, to: 4, volume: 1, muted: false, layerStyle: withPart(undefined, 'shadow', {}) }
  const { tracks } = compose([clip], [], { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 }))
  assert.equal(tracks[0][0].plain, false)
  assert.deepEqual(tracks[0][0].layerStyle, clip.layerStyle)
})

test('se guarda y se abre con el proyecto', () => {
  const clip = { id: 1, mediaId: 'a', from: 0, to: 4, volume: 1, muted: false, layerStyle: withPart(undefined, 'stroke', { color: '#00ff00' }) }
  const saved = serialize(['a'], [clip], [], () => 'c:/a.png')
  assert.deepEqual(restore(parse(JSON.parse(JSON.stringify(saved))), ['B']).clips[0].layerStyle, clip.layerStyle)
})
