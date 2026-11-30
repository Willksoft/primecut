import assert from 'node:assert/strict'
import { test } from 'node:test'
import { backdrop, CHROMA, keying } from './chroma.ts'
import { compose } from './compose.ts'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'

test('el color elegido se compara en las mismas coordenadas que el video', () => {
  const green = keying({ ...CHROMA, color: '#00b140' })
  assert.deepEqual([green.u, green.v, green.blue], [105, 58, false])
  assert.equal(keying({ ...CHROMA, color: '#0047bb' }).blue, true)
})

test('el fondo se detecta en los bordes y no en el centro', () => {
  const width = 40
  const height = 30
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const centre = x > 8 && x < 32 && y > 6
      pixels.set(centre ? [200, 40, 40, 255] : [10, 180, 60, 255], (y * width + x) * 4)
    }
  assert.equal(backdrop(pixels, width, height), '#0ab43c')
  assert.equal(backdrop(new Uint8ClampedArray(width * height * 4), width, height), null)
})

test('un clip con croma deja ver lo de debajo y se guarda con el proyecto', () => {
  const clip: Clip = { ...newClip('a', 5), chroma: CHROMA }
  const { segments } = compose([clip], [], { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 }))
  const [layer] = segments[0].layers
  assert.ok(layer.chroma && !layer.plain && layer.seeThrough)
  const [back] = restore(serialize(['a'], [clip], [], () => 'C:/a.mp4'), ['m1']).clips
  assert.deepEqual(back.chroma, CHROMA)
})
