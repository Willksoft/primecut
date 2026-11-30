import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { apply, homography, invert3, overhang, tidyCorners, tidyMask, MASK } from './mask.ts'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'

const bent = [0.1, 0.05, -0.15, 0.12, 0.05, -0.1, 0, 0]

test('cada esquina acaba donde se la puso, y la inversa la devuelve', () => {
  const m = homography(bent)
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]]
  corners.forEach(([u, v], i) => {
    const [x, y] = apply(m, u, v)
    assert.ok(Math.abs(x - (u + bent[i * 2])) < 1e-9 && Math.abs(y - (v + bent[i * 2 + 1])) < 1e-9)
    const back = apply(invert3(m), x, y)
    assert.ok(Math.abs(back[0] - u) < 1e-9 && Math.abs(back[1] - v) < 1e-9)
  })
})

test('lo que sobresale y lo que no mueve nada', () => {
  assert.deepEqual(overhang([-0.2, 0, 0.1, 0, 0, 0.3, 0, 0]), [0.2, 0.3])
  assert.deepEqual(overhang(bent), [0.05, 0])
  assert.equal(tidyCorners([0, 0, 0, 0, 0, 0, 0, 0]), undefined)
  assert.equal(tidyCorners([2, 0, 0, 0, 0, 0, 0, 0])![0], 0.45)
  assert.equal(tidyMask({ ...MASK, width: 9 })!.width, 2)
  assert.equal(tidyMask({ shape: 'x' as never }), undefined)
})

test('máscara y esquinas dejan ver lo de debajo y se guardan', () => {
  const clip: Clip = { ...newClip('a', 5), mask: MASK, corners: bent }
  const { segments } = compose([clip], [], { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 }))
  const [layer] = segments[0].layers
  assert.ok(layer.mask && layer.corners && !layer.plain && layer.seeThrough)
  const [back] = restore(serialize(['a'], [clip], [], () => 'C:/a.mp4'), ['m1']).clips
  assert.deepEqual([back.mask, back.corners], [MASK, bent])
})
