import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clampOrbit, OVERVIEW, START_ORBIT, VIEWS, viewCamera } from './viewcam.ts'
import { DISTANCE, placeSolid } from './solid3d.ts'

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)

test('la cámara activa no cambia nada y las demás vistas sí', () => {
  assert.equal(viewCamera('active', START_ORBIT, 16 / 9), null)
  for (const view of VIEWS.filter((v) => v.id !== 'active')) assert.ok(viewCamera(view.id, START_ORBIT, 16 / 9), view.id)
})

test('de frente es la cámara de siempre: una capa en su sitio no se mueve', () => {
  const front = viewCamera('front', START_ORBIT, 16 / 9)!
  const placed = placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, front)
  near(placed.dx, 0)
  near(placed.dy, 0)
  near(placed.scale, 1)
})

test('desde la izquierda y la derecha, la profundidad se ve a los lados', () => {
  for (const [id, sign] of [['left', 1], ['right', -1]] as const) {
    const camera = viewCamera(id, START_ORBIT, 16 / 9)!
    // Una capa más lejos (z > 0) queda hacia un lado de la imagen; una más cerca, hacia el otro.
    const far = placeSolid({ z: 1, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera)
    const close = placeSolid({ z: -1, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera)
    assert.ok(far.visible && close.visible, id)
    assert.ok(Math.sign(far.dx) === sign * 1 || Math.sign(far.dx) === -sign, id)
    assert.ok(far.dx * close.dx < 0, `${id}: lo lejos y lo cerca quedan en lados opuestos`)
    // Se mira de más lejos para que quepa la escena: el centro se ve más pequeño.
    near(placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera).scale, 1 / OVERVIEW, 1e-6)
  }
})

test('desde arriba y desde abajo, lo lejos y lo cerca quedan en lados opuestos de la altura', () => {
  for (const id of ['top', 'bottom'] as const) {
    const camera = viewCamera(id, START_ORBIT, 16 / 9)!
    const far = placeSolid({ z: 1, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera)
    const close = placeSolid({ z: -1, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera)
    assert.ok(far.dy * close.dy < 0, id)
  }
})

test('por detrás la escena se ve al revés', () => {
  const camera = viewCamera('back', START_ORBIT, 16 / 9)!
  const placed = placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera)
  near(placed.scale, 1 / OVERVIEW, 1e-6)
  // Una capa al lado derecho de la imagen pasa al izquierdo.
  const right = placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.8, 0.5], 16 / 9, camera)
  assert.ok(right.dx < 0, 'pasa al lado contrario')
})

test('la vista personalizada gira alrededor sin acercarse ni alejarse', () => {
  for (const orbit of [START_ORBIT, { yaw: 70, pitch: 30 }, { yaw: -120, pitch: -45 }]) {
    const camera = viewCamera('custom', orbit, 16 / 9)!
    near(placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera).scale, 1 / OVERVIEW, 1e-6)
    near(placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera).dx, 0, 1e-9)
    near(placeSolid({ z: 0, rotX: 0, rotY: 0 }, [0.5, 0.5], 16 / 9, camera).dy, 0, 1e-9)
  }
  assert.equal(DISTANCE, 3)
})

test('el giro se acota: la altura no pasa de casi vertical y la vuelta se enrolla', () => {
  assert.equal(clampOrbit({ yaw: 0, pitch: 200 }).pitch, 89)
  assert.equal(clampOrbit({ yaw: 0, pitch: -200 }).pitch, -89)
  near(clampOrbit({ yaw: 190, pitch: 0 }).yaw, -170)
  near(clampOrbit({ yaw: -190, pitch: 0 }).yaw, 170)
})
