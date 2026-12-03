import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fullPose } from './channels.ts'
import { compose } from './compose.ts'
import { is3D } from './channels.ts'
import { NO_CAMERA, orient, placeSolid } from './solid3d.ts'
import { newClip } from './timeline.ts'
import { restore, serialize } from './project.ts'
import { TITLE } from './title.ts'
import { ADJUSTMENT } from './fx.ts'
import { COUNT } from './animfx.ts'

const flat = { z: 0, rotX: 0, rotY: 0 }

test('sin profundidad ni cámara una capa se queda donde está', () => {
  const p = placeSolid(flat, [0.3, 0.6], 16 / 9)
  assert.ok(Math.abs(p.dx) < 1e-9 && Math.abs(p.dy) < 1e-9 && Math.abs(p.scale - 1) < 1e-9 && p.visible)
})

test('más lejos se ve más pequeña y hacia el centro; más cerca, al revés', () => {
  const far = placeSolid({ ...flat, z: 3 }, [0.2, 0.5], 16 / 9)
  assert.ok(far.scale < 1 && far.dx > 0)
  const near = placeSolid({ ...flat, z: -1.5 }, [0.2, 0.5], 16 / 9)
  assert.ok(near.scale > 1 && near.dx < 0)
})

test('la cámara que se acerca agranda; detrás de ella no se ve', () => {
  const closer = placeSolid(flat, [0.5, 0.5], 16 / 9, { ...NO_CAMERA, z: 1.5 })
  assert.ok(closer.scale > 1.9 && closer.scale < 2.1)
  assert.equal(placeSolid(flat, [0.5, 0.5], 16 / 9, { ...NO_CAMERA, z: 3 }).visible, false)
})

test('el desenfoque de campo es cero en el foco y crece con la distancia', () => {
  const lens = { ...NO_CAMERA, aperture: 4, focus: 3 }
  const blur = (z: number) => placeSolid({ ...flat, z }, [0.5, 0.5], 16 / 9, lens).params[35]
  assert.equal(blur(0), 0)
  assert.ok(blur(3) > 0 && blur(6) > blur(3))
  assert.equal(placeSolid({ ...flat, z: 9 }, [0.5, 0.5], 16 / 9).params[35], 0)
})

test('la matriz de giro es una rotación', () => {
  const m = orient(30, 40)
  const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6])
  assert.ok(Math.abs(det - 1) < 1e-9)
})

test('una capa con profundidad o giro es 3D y trae sus números; la cámara no se dibuja', () => {
  const base = { ...newClip('v', 10), from: 0, to: 4 }
  const card = { ...newClip(TITLE, 3600), to: 4, at: 0, lane: 1, title: { text: '', x: 0.5, y: 0.5, size: 0.05, color: '#fff', box: false, bold: false, align: 'center' as const, shape: { kind: 'rect', width: 0.3, height: 0.3 } }, look: { z: 1.5, rotY: 25 } }
  const cam = { ...newClip(ADJUSTMENT, 3600), to: 4, at: 0, lane: 2, cam: true, channels: { z: { keys: [[0, 0], [4, 2]] as [number, number][] } } }
  assert.ok(is3D(card) && !is3D(cam))
  const canvas = { width: 1920, height: 1080 }
  const { tracks } = compose([base], [card, cam], canvas, () => canvas)
  const layers = tracks.flat()
  assert.equal(layers.filter((l) => l.adjust).length, 0)
  const drawn = layers.find((l) => l.solid)!
  assert.ok(drawn.keyed && drawn.solid!(0).length === COUNT)
  // La cámara se acerca con el tiempo: la capa crece.
  assert.ok(drawn.keyed!(3.5).geometry.width > drawn.keyed!(0).geometry.width)
  assert.equal(fullPose(cam, 4).z, 2)
})

test('la cámara se guarda y se recupera', () => {
  const cam = { ...newClip(ADJUSTMENT, 3600), to: 4, at: 0, lane: 1, cam: true }
  const saved = serialize([], [], [cam], () => undefined)
  assert.equal(saved.items![0].cam, true)
  const back = restore(saved, [])
  assert.equal(back.items[0].cam, true)
})
