import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Geometry } from './compose.ts'
import { arrastreEnPieza, puntoEnVisor, type Colocacion } from './ownpiece-place.ts'
import { REST } from './poses.ts'

const QUIETA: Geometry = { crop: [0, 0, 0, 0], width: 1, height: 1, x: 0.5, y: 0.5, rotate: 0 }
const base: Colocacion = { x: 0.5, y: 0.5, escala: 1, pose: null, geometry: QUIETA, ancho: 1000, alto: 500 }
const cerca = (a: { x: number; y: number }, x: number, y: number) =>
  assert.ok(Math.abs(a.x - x) < 1e-6 && Math.abs(a.y - y) < 1e-6, `${a.x}, ${a.y} no es ${x}, ${y}`)

test('sin nada puesto, el punto cae donde dice', () => {
  cerca(puntoEnVisor({ x: 0.25, y: 0.5 }, base), 250, 250)
})

test('la capa movida, reducida y girada se lleva el punto consigo', () => {
  const c: Colocacion = { ...base, geometry: { ...QUIETA, x: 0.75, width: 0.5, height: 0.5, rotate: 90 } }
  // 250 a la izquierda del centro, a la mitad: 125; girado un cuarto de vuelta, queda 125 arriba.
  cerca(puntoEnVisor({ x: 0.25, y: 0.5 }, c), 750, 125)
})

test('la posición, el tamaño y la entrada de la pieza también cuentan', () => {
  const c: Colocacion = { ...base, x: 0.6, escala: 0.5, pose: { ...REST, sx: 2, sy: 2, dx: 0.1 } }
  cerca(puntoEnVisor({ x: 0.75, y: 0.5 }, c), 600 + 250 + 100, 250)
})

test('arrastrar en el visor mueve el punto justo debajo del puntero', () => {
  const c: Colocacion = {
    x: 0.4, y: 0.6, escala: 1.3,
    pose: { ...REST, sx: 0.8, sy: 1.1, angle: 0.4, skew: 0.2 },
    geometry: { crop: [0.1, 0, 0, 0.2], width: 0.7, height: 0.9, x: 0.3, y: 0.55, rotate: -35 },
    ancho: 640, alto: 360,
  }
  const antes = { x: 0.3, y: 0.7 }
  const delta = arrastreEnPieza(40, -25, c)
  const despues = puntoEnVisor({ x: antes.x + delta.x, y: antes.y + delta.y }, c)
  const origen = puntoEnVisor(antes, c)
  cerca(despues, origen.x + 40, origen.y - 25)
})

test('una capa aplastada no dispara el punto', () => {
  cerca(arrastreEnPieza(10, 10, { ...base, pose: { ...REST, sx: 0 } }), 0, 0)
})
