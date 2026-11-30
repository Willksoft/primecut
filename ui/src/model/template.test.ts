import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isGap } from './gaps.ts'
import { postcards, POSTCARDS_SECONDS, type Material } from './template.ts'
import { duration, length } from './timeline.ts'

const video = (id: string, seconds: number, width = 1920, height = 1080): Material => ({ id, duration: seconds, width, height, image: false })
const photo = (id: string): Material => ({ id, duration: 0, width: 1080, height: 1920, image: true })
const texts = { left: 'moving postcards', right: 'from', title: 'SUIZA', color: '#f0000c' }

test('la plantilla Postales dura lo mismo con cualquier material y no se sale de ningún archivo', () => {
  for (const shots of [[video('a', 30)], [video('a', 1), photo('b'), video('c', 0.2, 1080, 1920)], [photo('p')]]) {
    const { clips, items } = postcards({ shots, ...texts })
    assert.ok(Math.abs(duration(clips) - POSTCARDS_SECONDS) < 0.001, `${duration(clips)}`)
    for (const clip of [...clips, ...items]) {
      const material = shots.find((m) => m.id === clip.mediaId)
      if (!material || material.image) continue
      assert.ok(clip.from >= 0 && clip.to <= material.duration + 1e-9, `${clip.mediaId} ${clip.from}-${clip.to}`)
    }
    for (const item of items) assert.ok(item.at + length(item) <= POSTCARDS_SECONDS + 0.5, `${item.mediaId} acaba en ${item.at + length(item)}`)
    // Nada se pisa en su pista.
    for (const a of items)
      for (const b of items)
        if (a !== b && a.lane === b.lane) assert.ok(a.at + length(a) <= b.at + 0.001 || b.at + length(b) <= a.at + 0.001, `pista ${a.lane}`)
  }
})

test('seis columnas, el material repartido y lo opcional solo si se pide', () => {
  const shots = [video('abre', 10), video('b', 10), video('c', 10), photo('d')]
  const plain = postcards({ shots, ...texts, right: ' ' })
  const strips = plain.items.filter((i) => i.look?.crop)
  assert.deepEqual(strips.map((i) => i.lane), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(strips.map((i) => i.mediaId), ['b', 'c', 'd', 'b', 'c', 'd'])
  assert.deepEqual(plain.items.flatMap((i) => (i.title ? [i.title.text] : [])), ['moving postcards', 'SUIZA'])
  assert.equal(plain.items.filter((i) => i.lane < 0).length, 0)
  assert.equal(plain.clips[0].muted, false, 'sin música se oye la apertura')
  assert.equal(plain.clips.filter((c) => !isGap(c)).length, 62)
  // Un video que dura justo lo que se necesita no se pone a otra velocidad.
  const exact = postcards({ shots: [video('abre', 107 / 30 - 1e-9), video('b', 101 / 30 - 1e-9)], ...texts })
  assert.deepEqual([exact.clips[0].speed, exact.items[0].speed], [undefined, undefined])
  // El editor quita un hueco al final: la plantilla no lo pone.
  assert.ok(!isGap(plain.clips[plain.clips.length - 1]))

  const full = postcards({ shots, ...texts, cutout: photo('corte'), music: video('m', 60) })
  assert.equal(full.items.filter((i) => i.mediaId === 'corte').length, 1)
  assert.deepEqual(full.items.filter((i) => i.lane < 0).map((i) => [i.mediaId, i.at, +length(i).toFixed(3)]), [['m', 0, +POSTCARDS_SECONDS.toFixed(3)]])
  assert.equal(full.clips[0].muted, true)
  assert.ok(full.items.every((i) => i.lane >= -1 && i.lane <= 8))
})
