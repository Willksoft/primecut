import assert from 'node:assert/strict'
import { test } from 'node:test'
import { moving } from './anim.ts'
import { KEY_EASES, poseAt, type Keyframe } from './keyframes.ts'
import { restore, serialize } from './project.ts'
import { graphicTitle } from './graphics.ts'
import { shaped } from './shapes.ts'
import { newClip, type Clip } from './timeline.ts'
import { TITLE } from './title.ts'

const key = (at: number, x: number): Keyframe => ({ at, x, y: 0, zoom: 1, rotate: 0, opacity: 1 })

test('cada manera de pasar entre claves sale de una, llega a la otra y no es igual que las demás', () => {
  const seen = new Set<string>()
  for (const [ease] of KEY_EASES) {
    assert.ok(Math.abs(poseAt([key(0, 0), key(1, 1)], 0, ease).x) < 1e-9, ease)
    assert.ok(Math.abs(poseAt([key(0, 0), key(1, 1)], 1, ease).x - 1) < 1e-9, ease)
    seen.add([0.2, 0.5, 0.8].map((t) => poseAt([key(0, 0), key(1, 1)], t, ease).x.toFixed(4)).join())
  }
  assert.equal(seen.size, KEY_EASES.length)
})

test('las partes de una pieza se guardan con el proyecto', () => {
  const base = graphicTitle('ag-closing')
  const graphic = { ...base.graphic!, only: [2, 5], hide: [1], tones: { '2': '#ff0000' }, words: { Antes: 'Después' } }
  const clip: Clip = { ...newClip(TITLE, 3600), to: 3, title: { ...base, graphic } }
  const [back] = restore(serialize([], [clip], [], () => undefined), []).clips
  assert.deepEqual(back.title!.graphic, graphic)
})

test('lo hecho a mano se guarda: pintura, puntos y curva de las claves', () => {
  const title = shaped('custom')
  title.shape = { ...title.shape!, paint: 'marmol', color3: '#00ff00', shadow: 0.5, points: [[-0.5, 0], [0.5, 0.2]], smooth: true }
  assert.ok(moving({ shape: title.shape }, 2, 4))
  const clip: Clip = { ...newClip(TITLE, 3600), to: 3, title, keys: [key(0, 0), key(1, 0.4)], keyEase: 'bounce' }
  const [back] = restore(serialize([], [clip], [], () => undefined), []).clips
  assert.deepEqual(back.title!.shape, title.shape)
  assert.equal(back.keyEase, 'bounce')
})
