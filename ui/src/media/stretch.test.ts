import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Stretcher } from './stretch.ts'

const RATE = 48000
const tone = (hertz: number, seconds: number) =>
  Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hertz * i) / RATE))

/** Pasa el audio a trozos, como llega del decodificador. */
function stretch(input: Float32Array, speed: number): Float32Array {
  const stretcher = new Stretcher(1, speed)
  const out: number[] = []
  for (let i = 0; i < input.length; i += 9600) out.push(...stretcher.push([input.subarray(i, i + 9600)])[0])
  out.push(...stretcher.flush()[0])
  return Float32Array.from(out)
}

/** Frecuencia contando cruces por cero. */
function pitch(samples: Float32Array): number {
  let crossings = 0
  for (let i = 1; i < samples.length; i++) if (samples[i - 1] < 0 && samples[i] >= 0) crossings++
  return (crossings * RATE) / samples.length
}

for (const speed of [0.25, 0.5, 1.5, 2, 4])
  test(`a ${speed}× cambia la duración pero no el tono`, () => {
    const input = tone(440, 3)
    const out = stretch(input, speed)
    assert.ok(Math.abs(out.length - input.length / speed) <= 1, `${out.length} de ${input.length / speed}`)
    const middle = out.subarray(2048, out.length - 4096)
    assert.ok(Math.abs(pitch(middle) - 440) < 6, `${pitch(middle)} Hz`)
    // Sin chasquidos: ningún salto mayor que el de la propia onda, y el volumen se mantiene.
    let jump = 0
    let peak = 0
    for (let i = 1; i < middle.length; i++) {
      jump = Math.max(jump, Math.abs(middle[i] - middle[i - 1]))
      peak = Math.max(peak, Math.abs(middle[i]))
    }
    assert.ok(jump < 0.06, `salto ${jump}`)
    assert.ok(peak > 0.45 && peak < 0.55, `pico ${peak}`)
  })

test('los canales se mueven juntos', () => {
  const left = tone(300, 1)
  const right = left.map((v) => -v)
  const [a, b] = new Stretcher(2, 2).push([left, right])
  assert.ok(a.length > 10000)
  assert.ok(a.every((v, i) => Math.abs(v + b[i]) < 1e-6))
})
