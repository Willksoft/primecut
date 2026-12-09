import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { fluidFps, fluidRange, slowestOf } from './fluid.ts'
import { point } from './ramp.ts'
import { parse, restore, serialize } from './project.ts'

test('los fotogramas que hacen falta dependen de lo lento que vaya', () => {
  assert.equal(fluidFps({ speed: 0.5 }, 30), 60)
  assert.equal(fluidFps({ speed: 0.25 }, 30), 120)
  // Más de cuatro veces no se pide, ni más de 240.
  assert.equal(fluidFps({ speed: 0.1 }, 30), 120)
  assert.equal(fluidFps({ speed: 0.1 }, 120), 240)
  assert.equal(fluidFps({}, 30), null)
  assert.equal(fluidFps({ speed: 2 }, 30), null)
  assert.equal(fluidFps({ speed: 0.5 }, 0), null)
})

test('con curva de velocidad manda su parte más lenta', () => {
  const curve = [point(0, 2), point(0.5, 0.25), point(1, 2)]
  assert.ok(Math.abs(slowestOf({ curve }) - 0.25) < 0.01)
  assert.equal(fluidFps({ curve }, 30), 120)
})

test('se prepara el tramo usado con un margen, sin salirse del video', () => {
  assert.deepEqual(fluidRange({ from: 10, to: 12 }, 40), { from: 9.5, to: 12.5 })
  assert.deepEqual(fluidRange({ from: 0.2, to: 39.9 }, 40), { from: 0, to: 40 })
})

test('la fluidez se guarda con el proyecto y recuerda el original', () => {
  const clip = { id: 1, mediaId: 'copia', from: 2, to: 4, volume: 1, muted: false, speed: 0.5, fluid: { fps: 60, blend: true, dry: 'original' } }
  const paths: Record<string, string> = { copia: 'c:/copia.mp4', original: 'c:/original.mp4' }
  const saved = serialize(['copia', 'original'], [clip], [], (id) => paths[id])
  const back = restore(parse(JSON.parse(JSON.stringify(saved))), ['A', 'B'])
  assert.deepEqual(back.clips[0].fluid, { fps: 60, blend: true, dry: 'B' })
})
