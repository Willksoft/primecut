import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { soundTracks } from './connected.ts'
import { restore, serialize } from './project.ts'
import { bendProgress, bendThrough, CURVES, rampOf, sourceAtTime, speedAtPosition, steps, subCurve, tidyCurve, timeAt, type Curve } from './ramp.ts'
import { duration, length, newClip, offsetOf, sourceAt, split, type Clip } from './timeline.ts'

const near = (a: number, b: number, slack = 0.02) => assert.ok(Math.abs(a - b) < slack, `${a} ≠ ${b}`)
const curved = (curve: Curve, seconds = 10): Clip => ({ ...newClip('a', seconds), curve })

test('una curva plana equivale a una velocidad fija', () => {
  const clip = curved([[0, 2], [1, 2]])
  near(length(clip), 5)
  near(sourceAt(clip, 2), 4)
  near(offsetOf(clip, 4), 2)
})

test('la duración sale de la curva y las dos conversiones son inversas', () => {
  for (const { points } of CURVES) {
    const clip = curved(points)
    const total = length(clip)
    assert.ok(total > 2 && total < 30, `${total}`)
    for (const at of [0, total * 0.25, total * 0.5, total * 0.9, total]) near(offsetOf(clip, sourceAt(clip, at)), at)
  }
  near(speedAtPosition([[0, 1], [1, 4]], 0.5), 2)
})

test('al dividir, cada mitad conserva su parte de la curva', () => {
  const clip = curved([[0, 1], [0.5, 4], [1, 1]])
  const total = length(clip)
  const parts = split([clip], total * 0.4, (_, t) => t)
  assert.equal(parts.length, 2)
  near(duration(parts), total, 0.05)
  near(parts[0].curve!.at(-1)![1], parts[1].curve![0][1], 0.001)
  assert.deepEqual(subCurve([[0, 1], [1, 3]], 0, 1), [[0, 1], [1, 3]])
})

test('el sonido va en trozos que suman lo mismo', () => {
  const ramp = rampOf(0, 8, [[0, 1], [0.5, 3], [1, 0.5]])
  const pieces = steps(ramp)
  assert.ok(pieces.length > 4)
  near(pieces.reduce((sum, p) => sum + (p.to - p.from) / p.speed, 0), ramp.time.at(-1)!, 0.001)
  near(sourceAtTime(ramp, timeAt(ramp, 3.3)), 3.3, 0.001)
  const clip = curved([[0, 1], [0.5, 3], [1, 0.5]])
  const { main } = soundTracks([clip], [])
  near(main.reduce((sum, p) => sum + (p.to - p.from) / (p.speed ?? 1), 0), length(clip), 0.01)
})

test('la imagen lleva la curva y el proyecto la guarda', () => {
  const clip = curved([[0, 1], [1, 3]])
  const [segment] = compose([clip], [], { width: 100, height: 100 }, () => ({ width: 100, height: 100 })).segments
  near(segment.duration, length(clip))
  assert.ok(segment.layers[0].ramp && !segment.layers[0].plain)
  const [back] = restore(serialize(['a'], [clip], [], () => 'C:/a.mp4'), ['m1']).clips
  assert.deepEqual(back.curve, clip.curve)
})

test('un tramo doblado cambia de golpe al principio o al final, y la curvatura se conserva', () => {
  const early: Curve = [[0, 10, 1], [1, 1]]
  const late: Curve = [[0, 1, -1], [1, 10]]
  assert.ok(speedAtPosition(early, 0.2) < 2, 'el latigazo cae enseguida')
  assert.ok(speedAtPosition(late, 0.8) < 2, 'el despegue aguanta')
  near(speedAtPosition(early, 0), 10)
  near(speedAtPosition(late, 1), 10)
  assert.deepEqual(tidyCurve(early), early)
  assert.deepEqual(tidyCurve([[0, 1, 5], [1, 2, 0]]), [[0, 1, 1], [1, 2]])
  // Guardar y abrir el proyecto no pierde la curvatura.
  const [back] = restore(serialize(['a'], [curved(early)], [], () => 'C:/a.mp4'), ['m1']).clips
  assert.deepEqual(back.curve, early)
})

test('la curvatura que se pide a mitad de tramo es la que sale', () => {
  for (const progress of [0.05, 0.25, 0.75, 0.95]) near(bendProgress(0.5, bendThrough(progress)), progress)
  assert.equal(bendThrough(0.5), 0)
})

test('al dividir un tramo doblado, las mitades siguen su forma', () => {
  const curve: Curve = [[0, 10, 1], [1, 1]]
  for (const [from, to] of [[0, 0.3], [0.3, 1]]) {
    const half = subCurve(curve, from, to)
    for (const t of [0, 0.15, 0.5, 0.85, 1]) {
      const real = speedAtPosition(curve, from + (to - from) * t)
      assert.ok(Math.abs(Math.log(speedAtPosition(half, t) / real)) < 0.12, `${from}-${to} en ${t}`)
    }
  }
  // Un tramo que queda entero conserva su asa.
  assert.equal(subCurve([[0, 1], [0.5, 10, -1], [1, 1]], 0.5, 1)[0][2], -1)
})

