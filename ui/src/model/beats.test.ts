import assert from 'node:assert/strict'
import { test } from 'node:test'
import { detectBeats, detectPeaks } from './beats.ts'

test('los puntos altos caen donde el sonido sube, aunque no haya ritmo', () => {
  const sound = new Uint8Array(1000).fill(10)
  for (const at of [130, 410, 480, 877]) sound.fill(200, at, at + 20)
  // 410 y 480 están a 0,7 s: cuentan los dos con 0,6 de separación y uno solo con la de siempre.
  assert.deepEqual(detectPeaks(sound, 0, 10, 0.6), [1.3, 4.1, 4.8, 8.77])
  assert.equal(detectPeaks(sound, 0, 10).length, 3)
  assert.deepEqual(detectPeaks(new Uint8Array(1000).fill(60), 0, 10), [])
})
import { stages } from './color.ts'
import { matchColor, tonesOf } from './match.ts'

/** Un golpe cada `every` segundos desde `first`, con algo de ruido entre medias. */
function track(seconds: number, first: number, every: number): Uint8Array {
  const peaks = new Uint8Array(seconds * 100)
  for (let i = 0; i < peaks.length; i++) peaks[i] = 12 + ((i * 7) % 9)
  for (let at = first; at < seconds; at += every) {
    const i = Math.round(at * 100)
    for (let k = 0; k < 8 && i + k < peaks.length; k++) peaks[i + k] = 220 - k * 22
  }
  return peaks
}

test('encuentra el pulso aunque no caiga en centésimas enteras', () => {
  for (const [first, every] of [[0.2, 0.5], [0.35, 0.4688], [0.1, 0.6]]) {
    const beats = detectBeats(track(20, first, every), 0, 20)
    assert.ok(beats.length >= Math.floor((20 - first) / every) - 1, `${every}: ${beats.length}`)
    for (const beat of beats.slice(1, -1)) {
      const off = Math.abs(((beat - first + every / 2) % every) - every / 2)
      assert.ok(off < 0.06, `golpe a ${beat} s fuera de sitio (${off})`)
    }
  }
})

test('sin pulso no se inventa nada', () => {
  assert.deepEqual(detectBeats(new Uint8Array(1000).fill(60), 0, 10), [])
  assert.deepEqual(detectBeats(track(2, 0, 0.5), 0, 2), [])
})

test('igualar color acerca la luz y el tono al de referencia', () => {
  const flat = (r: number, g: number, b: number) => new Uint8Array(Array.from({ length: 64 }, () => [r, g, b, 255]).flat())
  const dark = tonesOf(flat(70, 70, 90))
  const warm = tonesOf(flat(150, 130, 110))
  const color = matchColor(dark, warm)
  const { gain } = stages(color)
  assert.ok(color.exposure! > 0.5 && color.temperature! > 0.5)
  // La temperatura tiene tope: se acerca todo lo que puede, de azulado a cálido.
  assert.ok((70 * gain[0]) / (90 * gain[2]) > 1)
  // Igualado consigo mismo no cambia nada.
  assert.deepEqual(matchColor(warm, warm), { exposure: 0, contrast: 0, saturation: 0, temperature: 0 })
})
