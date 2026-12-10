import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planSync, type SyncSide } from './syncclips.ts'

const near = (value: number, expected: number, margin = 0.02) => assert.ok(Math.abs(value - expected) <= margin, `${value} ≠ ${expected}`)

/** Golpes sueltos, como palmadas y frases: la misma escena que oyen la cámara y la grabadora. */
function scene(): Uint8Array {
  let seed = 11
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  const peaks = new Uint8Array(6000)
  for (let i = 0; i < peaks.length; i += 20 + Math.floor(random() * 90))
    peaks.fill(40 + Math.floor(random() * 200), i, i + 3 + Math.floor(random() * 15))
  return peaks
}

test('la grabadora que empezó 7,3 s después se coloca 7,3 s más tarde que la cámara', () => {
  const all = scene()
  const camera: SyncSide = { peaks: all.slice(0, 5000), videoStart: 0, at: 0, from: 0, to: 50 }
  // La grabadora empezó a grabar en el segundo 7,3 de la escena y no tiene imagen.
  const recorder: SyncSide = { peaks: all.slice(730, 4000), videoStart: 0, at: 3, from: 0, to: 32.7 }
  const plan = planSync(camera, recorder)!
  assert.ok(plan.score > 0.5)
  near(plan.at, 7.3)
  near(plan.from, 0)
})

test('cuenta de dónde empieza el clip fijo en el timeline y qué parte del archivo usa', () => {
  const all = scene()
  // La cámara está en el timeline desde el segundo 10 y usa su archivo desde el segundo 4.
  const camera: SyncSide = { peaks: all.slice(0, 5000), videoStart: 0, at: 10, from: 4, to: 40 }
  const recorder: SyncSide = { peaks: all.slice(730, 4000), videoStart: 0, at: 0, from: 0, to: 32.7 }
  // El segundo 7,3 de la escena (0 de la grabadora) cae 3,3 s después del inicio del clip de la cámara: 10 - 4 + 7,3.
  near(planSync(camera, recorder)!.at, 13.3)
})

test('si caería antes del inicio, se le recorta el principio', () => {
  const all = scene()
  const camera: SyncSide = { peaks: all.slice(730, 4000), videoStart: 0, at: 0, from: 0, to: 32 }
  const recorder: SyncSide = { peaks: all.slice(0, 5000), videoStart: 0, at: 5, from: 0, to: 50 }
  const plan = planSync(camera, recorder)!
  // La grabadora empezó 7,3 s antes que la cámara: empieza en el 0 del timeline y salta sus primeros 7,3 s.
  near(plan.at, 0)
  near(plan.from, 7.3)
})

test('con sonidos distintos no se mueve nada', () => {
  const camera: SyncSide = { peaks: scene().slice(0, 5000), videoStart: 0, at: 0, from: 0, to: 50 }
  const silence: SyncSide = { peaks: new Uint8Array(3000), videoStart: 0, at: 4, from: 0, to: 30 }
  assert.equal(planSync(camera, silence), null)
})
