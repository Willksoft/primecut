import assert from 'node:assert/strict'
import { test } from 'node:test'
import { poseAt, posing, POSES, REST } from './poses.ts'

test('cada entrada empieza fuera y acaba justo en su sitio; la salida, al revés', () => {
  for (const { id } of POSES) {
    const start = poseAt({ enter: id }, 0, 5)!
    assert.ok(start.alpha < 0.05 || start.sy < 0.5 || Math.abs(start.dx) > 0.5 || Math.abs(start.dy) > 0.5, `${id} no empieza fuera`)
    const near = poseAt({ enter: id, enterTime: 1 }, 0.999, 5)!
    for (const key of Object.keys(REST) as (keyof typeof REST)[]) assert.ok(Math.abs(near[key] - REST[key]) < (key === 'blur' ? 0.5 : 0.03), `${id}.${key}`)
    assert.equal(poseAt({ enter: id }, 2, 5), null)
    assert.equal(poseAt({ leave: id }, 2, 5), null)
    const end = poseAt({ leave: id }, 5, 5)!
    assert.ok(Object.values(end).every(Number.isFinite))
    for (const t of [0, 0.1, 0.3, 4.8, 4.99]) {
      const pose = poseAt({ enter: id, leave: id }, t, 5)
      if (pose) assert.ok(pose.sx > 0 && pose.sy > 0 && pose.blur >= 0 && pose.alpha >= 0 && pose.alpha <= 1, `${id} en ${t}`)
    }
  }
})

test('sin nada puesto no se mueve; con una capa corta no se pasa de ella', () => {
  assert.equal(poseAt({}, 0.1, 5), null)
  assert.equal(posing({}, 0, 5), false)
  assert.ok(posing({ enter: 'zoom' }, 0.2, 5) && !posing({ enter: 'zoom' }, 2, 5))
  assert.ok(posing({ leave: 'zoom' }, 4.9, 5))
  assert.ok(poseAt({ enter: 'zoom', enterTime: 3 }, 0.5, 1)!.sx > 1)
})
