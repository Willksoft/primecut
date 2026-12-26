import assert from 'node:assert/strict'
import test from 'node:test'
import { arrastrar, avanzar, brincar, pieza, rozar } from './muelles.ts'

const OREJA = { x: 0.3, y: -0.5 }
const CUADRO = 1 / 60

test('se queda atrás cuando el cuerpo se mueve, se pasa de largo y acaba en su sitio', () => {
  const p = pieza(OREJA, 0)
  for (let i = 0; i < 8; i++) {
    arrastrar(p, 0.1, 0)
    avanzar(p, CUADRO)
  }
  assert.ok(p.x < -0.05, 'va detrás')
  assert.ok(p.giro < 0, 'se inclina hacia atrás')
  let mayor = 0
  let cuadros = 0
  while (avanzar(p, CUADRO) && cuadros < 600) {
    mayor = Math.max(mayor, p.x)
    cuadros++
  }
  assert.ok(mayor > 0.01, 'rebota al otro lado')
  assert.ok(cuadros > 20 && cuadros < 300, `tarda ${cuadros} cuadros`)
  assert.deepEqual([p.x, p.y, p.giro], [0, 0, 0])
})

test('cada una lleva su ritmo', () => {
  const [a, b] = [pieza(OREJA, 0), pieza(OREJA, 1)]
  for (const p of [a, b]) arrastrar(p, 0.3, 0)
  for (let i = 0; i < 12; i++) [a, b].forEach((p) => avanzar(p, CUADRO))
  assert.ok(Math.abs(a.x - b.x) > 0.005)
})

test('el ratón solo aparta lo que tiene cerca', () => {
  const [cerca, lejos] = [pieza(OREJA, 0), pieza({ x: -0.6, y: 0.4 }, 0)]
  for (const p of [cerca, lejos]) rozar(p, { x: 0.35, y: -0.5 }, { x: 5, y: 0 })
  assert.ok(cerca.vx > 0.5 && cerca.vgiro > 0)
  assert.deepEqual([lejos.vx, lejos.vgiro], [0, 0])
})

test('con un clic salen hacia fuera, sin irse nunca lejos', () => {
  const p = pieza({ x: 0, y: -0.75 }, 0)
  for (let i = 0; i < 9; i++) brincar(p, { x: 0, y: 0 }, () => 0.9)
  let arriba = 0
  for (let i = 0; i < 60; i++) {
    avanzar(p, CUADRO)
    arriba = Math.min(arriba, p.y)
    assert.ok(Math.abs(p.x) <= 0.26 && Math.abs(p.y) <= 0.26 && Math.abs(p.giro) <= 42)
  }
  assert.ok(arriba < -0.15)
})

test('ni un cambio de sitio ni un parón la descolocan', () => {
  const p = pieza(OREJA, 0)
  arrastrar(p, 12, 3)
  assert.equal(p.x, 0)
  brincar(p, { x: 0, y: 0 })
  avanzar(p, 5)
  assert.ok(Number.isFinite(p.x) && Math.abs(p.x) <= 0.26)
})
