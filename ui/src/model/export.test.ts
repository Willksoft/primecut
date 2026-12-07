import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keepsAlpha, PRESETS, withFormat } from './export.ts'

test('el fondo transparente solo vale con los formatos que guardan alfa', () => {
  assert.equal(keepsAlpha({ format: 'mov', codec: 'prores' }), true)
  assert.equal(keepsAlpha({ format: 'webm', codec: 'vp9' }), true)
  assert.equal(keepsAlpha({ format: 'png', codec: 'png' }), true)
  assert.equal(keepsAlpha({ format: 'mp4', codec: 'h264' }), false)
  assert.equal(keepsAlpha({ format: 'mov', codec: 'h264' }), false)
  assert.equal(keepsAlpha({ format: 'webm', codec: 'av1' }), false)
})

test('los preajustes de alfa traen su formato, códec y transparencia', () => {
  const alpha = PRESETS.filter((p) => p.settings.transparent)
  assert.deepEqual(alpha.map((p) => p.id), ['prores-alfa', 'webm-alfa', 'png-alfa'])
  for (const preset of alpha) assert.equal(keepsAlpha(preset.settings), true, preset.id)
  // Cambiar de formato no rompe el resto de ajustes.
  const png = withFormat(PRESETS.find((p) => p.id === 'png-alfa')!.settings, 'mp4')
  assert.equal(png.format, 'mp4')
  assert.equal(png.codec, 'h264')
})
