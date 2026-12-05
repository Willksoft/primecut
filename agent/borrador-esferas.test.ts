import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reachBack } from './borrador-esferas.ts'
import { sphereShine, type Figura } from './borrador-figuras.ts'
import type { Cuadros, Punto } from './rastreo.ts'

test('de una esfera medida tarde se recuperan los cuadros en que ya se veía su borde', () => {
  const [side, radii] = [120, [0, 50, 38, 30]]
  const data = Buffer.alloc(side * side * 3 * radii.length, 150)
  radii.forEach((radius, i) => {
    if (!radius) return
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) if (Math.hypot(x - 60, y - 60) <= radius) data.fill(110, (i * side * side + y * side + x) * 3, (i * side * side + y * side + x) * 3 + 3)
    }
  })
  const c = { fps: 6, width: side, height: side, aspect: 1, frame: { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth: side, cropHeight: side, fullHeight: side }, data, count: radii.length } as Cuadros
  const point = { en: 0.5, x: 0.5, y: 0.5, ancho: 0.5, alto: 0.5, color: '#6e6e6e', fuerza: 40, esquinas: 1, lleno: 0.78, tipo: 'circulo', dentro: false } as Punto
  const sphere: Figura = { clase: 'esfera', desde: 0.42, hasta: 0.58, x: 0.5, y: 0.5, ancho: 0.5, alto: 0.5, color: point.color, esquinas: 1, lleno: 0.78, redonda: true, puntos: [point] }
  const found = reachBack(c, sphere)
  assert.equal(found.puntos.length, 3)
  assert.ok(Math.abs(found.puntos[0].alto - 100 / 120) < 0.05, String(found.puntos[0].alto))
  assert.ok(found.desde < 0.1, String(found.desde))
  assert.equal(reachBack(c, { ...sphere, clase: 'forma' }).puntos.length, 1)
})

test('una esfera sin nada blanco dentro no lleva destello blanco', () => {
  const side = 60
  const frame = (white: boolean) => {
    const data = Buffer.alloc(side * side * 3)
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) data.set(white && Math.hypot(x - 26, y - 34) < 7 ? [255, 250, 250] : [180, 80, 60], (y * side + x) * 3)
    return { fps: 1, width: side, height: side, aspect: 1, frame: { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth: side, cropHeight: side, fullHeight: side }, data, count: 1 } as Cuadros
  }
  const point = { en: 0, x: 0.5, y: 0.5, ancho: 0.8, alto: 0.8, color: '#b4503c', fuerza: 40, esquinas: 1, lleno: 0.78, tipo: 'circulo', dentro: false } as Punto
  assert.equal(sphereShine(frame(false), [point], ['#c04828', '#88a8d0']), '#a4787c')
  assert.equal(sphereShine(frame(true), [point], ['#c04828', '#88a8d0']), '#ffffff')
})
