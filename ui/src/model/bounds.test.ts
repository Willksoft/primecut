import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drawnBounds, layerBounds, textBounds } from './bounds.ts'
import type { Title } from './title.ts'
import type { Clip } from './timeline.ts'

const frame = { width: 1920, height: 1080 }

const title = (change: Partial<Title>): Title => ({ text: 'Hola', size: 0.1, color: '#fff', box: false, bold: false, align: 'center', x: 0.5, y: 0.5, ...change })

test('un texto mide por sus líneas y su ancho de bloque', () => {
  const one = textBounds(title({}), frame)
  const two = textBounds(title({ text: 'Hola\nmundo' }), frame)
  assert.ok(two.height > one.height)
  assert.ok(one.height > 0 && one.width > 0)
  const capped = textBounds(title({ text: 'x'.repeat(200), blockWidth: 0.4 }), frame)
  assert.ok(capped.width <= 0.4 + 1e-9)
})

test('las formas miden en fracciones del alto y se pasan al ancho del cuadro', () => {
  const wide = drawnBounds(title({ text: '', shape: { kind: 'rect', width: 0.5, height: 0.25 } }), frame)
  assert.ok(Math.abs(wide.width - 0.5 * (1080 / 1920)) < 1e-6)
  assert.ok(Math.abs(wide.height - 0.25) < 1e-6)
})

test('una capa con claves se mide donde está en ese instante', () => {
  const clip = {
    id: 1,
    mediaId: 'a',
    from: 0,
    to: 2,
    volume: 1,
    muted: false,
    title: title({}),
    keys: [
      { at: 0, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 },
      { at: 2, x: 0.25, y: -0.2, zoom: 2, rotate: 30, opacity: 1 },
    ],
  } as Clip
  const start = layerBounds(clip, 0, 0, frame)
  const end = layerBounds(clip, 0, 2, frame)
  assert.equal(start.x, 0.5)
  assert.equal(end.x, 0.75)
  assert.ok(end.width > start.width)
  assert.equal(end.rotate, 30)
})
