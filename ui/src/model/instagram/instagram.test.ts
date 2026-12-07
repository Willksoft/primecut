import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromPrimecut, RECREATIONS } from './index.ts'
import { serialize } from '../project.ts'
import { newClip } from '../timeline.ts'
import { TITLE } from '../title.ts'

test('un proyecto de agente se vuelve un proyecto listo con sus capas', () => {
  const base = { ...newClip('', 6), from: 0, to: 6, muted: true, canvas: 6 }
  const text = { ...newClip(TITLE, 4), mediaId: TITLE, from: 0, to: 4, at: 1, lane: 1, title: { text: 'Hola', size: 0.1, color: '#fff', box: false, bold: false, align: 'center' as const, x: 0.5, y: 0.5 } }
  const saved = serialize([], [base], [text], () => undefined, { video: {}, audio: {} } as never, '9:16', [], () => undefined)
  const made = fromPrimecut(JSON.parse(JSON.stringify({ ...saved, name: 'x', duration: 6 })), { id: 'ig-prueba', name: 'Prueba', note: 'n', poster: 2, original: 'Prueba' })
  const plan = made.plan([])
  assert.equal(plan.ratio, '9:16')
  assert.equal(plan.seconds, 6)
  assert.equal(plan.items.length, 1)
  assert.equal(plan.items[0].title?.text, 'Hola')
  assert.equal(plan.original, 'Prueba')
  assert.equal(plan.fps, undefined, 'sin fotogramas guardados, automáticos')
  const at60 = serialize([], [base], [text], () => undefined, { video: {}, audio: {} } as never, '9:16', [], () => undefined, { fps: 60 })
  assert.equal(fromPrimecut(JSON.parse(JSON.stringify({ ...at60, name: 'x', duration: 6 })), { id: 'ig-60', name: 'A 60', note: 'n', poster: 1 }).plan([]).fps, 60)
})

test('las recreaciones hechas tienen id único y su plan se arma sin errores', () => {
  const ids = RECREATIONS.map((r) => r.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const r of RECREATIONS) {
    assert.match(r.id, /^(ig|rv)-/)
    const plan = r.plan([])
    assert.ok(plan.seconds > 0 && plan.items.length > 0, r.id)
  }
})
