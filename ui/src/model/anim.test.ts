import assert from 'node:assert/strict'
import { test } from 'node:test'
import { animationTime, combine, LOOPS, motionOf, MOTIONS, moving, movesBetween, progressOf, REST, scrambled } from './anim.ts'

test('hay más de mil animaciones y todas terminan en su sitio', () => {
  assert.ok(MOTIONS.length >= 1000, `${MOTIONS.length}`)
  // Los nombres también deben distinguirse.
  assert.equal(new Set(MOTIONS.map((m) => m.name)).size, MOTIONS.length)
  for (const old of ['fade-char', 'type', 'bounce-char', 'rise-line', 'blur', 'cross-line', 'flicker']) assert.ok(motionOf(old), old)
  assert.equal(new Set([...MOTIONS, ...LOOPS].map((m) => m.id)).size, MOTIONS.length + LOOPS.length)
  for (const motion of MOTIONS) {
    const end = combine(REST, motion.at(1, 3))
    for (const [key, value] of Object.entries(REST))
      assert.ok(Math.abs(end[key as 'alpha'] - value) < 0.002, `${motion.id}.${key} = ${end[key as 'alpha']}`)
    assert.ok((end.wipe ?? 1) === 1 && (end.rise ?? 1) === 1, motion.id)
  }
})

test('las letras entran una tras otra en el orden pedido', () => {
  const by = (id: string) => motionOf(id)!
  const half = (id: string) => [0, 1, 2, 3, 4].map((i) => progressOf(by(id), i, 5, 0.5))
  const forward = half('fade-char')
  assert.ok(forward[0] === 1 && forward[4] === 0, `${forward}`)
  assert.deepEqual(half('fade-reverse'), [...forward].reverse())
  const center = half('fade-center')
  assert.ok(center[2] > center[0] && center[0] === center[4], `${center}`)
  assert.deepEqual(half('type'), [1, 1, 1, 0, 0])
  const edges = half('fade|char|edges')
  assert.ok(edges[0] > edges[2] && edges[0] === edges[4], `${edges}`)
  for (const motion of MOTIONS)
    for (let i = 0; i < 5; i++) {
      assert.equal(progressOf(motion, i, 5, 0), 0, motion.id)
      assert.equal(progressOf(motion, i, 5, 1), 1, motion.id)
    }
})

test('solo se mueve al entrar, al salir o si tiene bucle', () => {
  const title = { animIn: 'fade', animOut: 'blur', animTime: 1 }
  assert.deepEqual([0, 0.5, 1.5, 3.5].map((t) => moving(title, t, 4)), [true, true, false, true])
  assert.equal(movesBetween(title, 1.2, 2.8, 4), false)
  assert.equal(movesBetween(title, 1.2, 3.2, 4), true)
  assert.equal(moving({ animLoop: 'wave' }, 2, 4), true)
  assert.equal(moving({}, 0, 4), false)
  assert.equal(animationTime(title, 1), 0.5)
})

test('descifrar cambia las letras por otras y al final deja las de verdad', () => {
  const motion = motionOf('scramble|char|edges')!
  assert.equal(motion.at(0, 1).scramble, true)
  assert.equal(motion.at(1, 1).scramble, undefined)
  assert.equal(combine(REST, motion.at(0.5, 1)).scramble, true)
  const out = scrambled('SUIZA 2026, ya', 5)
  assert.match(out, /^[A-Z]{5} \d{4}, [a-z]{2}$/)
  assert.equal(scrambled('SUIZA 2026, ya', 5), out)
  assert.notEqual(scrambled('SUIZA 2026, ya', 90), out)
})
