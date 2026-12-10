import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crossfade, withAttributes } from './attributes.ts'
import { newClip, type Clip } from './timeline.ts'

test('pegar el aspecto copia lo que se ve y quita lo que el origen no tiene, sin tocar el tramo', () => {
  const source: Clip = { ...newClip('a', 10), opacity: 0.5, blend: 'screen', color: { exposure: 0.4 } as Clip['color'], volume: 0.3 }
  const target: Clip = { ...newClip('b', 6), from: 2, to: 5, opacity: 0.9, filter: { id: 'sepia', amount: 1 } as Clip['filter'] }
  const made = withAttributes(target, source, 'look')
  assert.equal(made.opacity, 0.5)
  assert.equal(made.blend, 'screen')
  assert.deepEqual(made.color, source.color)
  assert.notEqual(made.color, source.color, 'no comparte el objeto')
  assert.equal('filter' in made, false, 'lo que el origen no tiene se quita')
  assert.deepEqual([made.mediaId, made.from, made.to, made.volume], ['b', 2, 5, 1], 'el archivo, el tramo y el volumen no cambian')
})

test('pegar el sonido copia volumen, silencio, fundidos y balance', () => {
  const source: Clip = { ...newClip('a', 10), volume: 0.4, muted: true, fadeIn: 1, pan: -0.5 }
  const target: Clip = { ...newClip('b', 6), fadeOut: 2, opacity: 0.2 }
  const made = withAttributes(target, source, 'sound')
  assert.deepEqual([made.volume, made.muted, made.fadeIn, made.pan], [0.4, true, 1, -0.5])
  assert.equal('fadeOut' in made, false)
  assert.equal(made.opacity, 0.2, 'el aspecto no cambia')
})

test('el fundido cruzado baja el primero y sube el segundo durante lo que se pisan', () => {
  const first = { ...newClip('a', 6), at: 0 }
  const second = { ...newClip('b', 5), at: 4 }
  const [a, b] = crossfade(second, first)!
  assert.equal(a.id, first.id, 'el que empieza antes va primero')
  assert.deepEqual([a.fadeOut, b.fadeIn], [2, 2])
  assert.equal(crossfade(first, { ...second, at: 6 }), null, 'sin solape no hay fundido')
  assert.equal(crossfade(first, { ...second, at: 5.99 }), null, 'un solape de nada tampoco')
})
