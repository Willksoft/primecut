import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desfase } from './desfase.ts'

const N = 128

/** Un fondo en degradado con unos bloques claros (como letras), corrido (sx, sy) con muestreo bilineal. */
function dibujo(sx: number, sy: number, brillo = 0, semilla = 7): Float64Array {
  let s = semilla
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const bloques = Array.from({ length: 14 }, () => [10 + azar() * 100, 10 + azar() * 100, 3 + azar() * 12, 2 + azar() * 6])
  const en = (x: number, y: number) => {
    let v = 60 + y * 0.4
    for (const [bx, by, w, h] of bloques) if (x >= bx && x < bx + w && y >= by && y < by + h) v = 230
    return v
  }
  const img = new Float64Array(N * N)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      // Lo de (x, y) viene de (x - sx, y - sy): el dibujo se corre (sx, sy).
      const fx = x - sx
      const fy = y - sy
      const x0 = Math.floor(fx)
      const y0 = Math.floor(fy)
      const tx = fx - x0
      const ty = fy - y0
      const v =
        en(x0, y0) * (1 - tx) * (1 - ty) + en(x0 + 1, y0) * tx * (1 - ty) + en(x0, y0 + 1) * (1 - tx) * ty + en(x0 + 1, y0 + 1) * tx * ty
      img[y * N + x] = v + brillo
    }
  return img
}

test('desfase: mide a subpíxel cuánto mover lo tuyo, aunque cambie el brillo', () => {
  const original = dibujo(0, 0)
  const mia = dibujo(3.4, -2.2, 12)
  const d = desfase(original, mia, N)
  assert.ok(d)
  assert.ok(Math.abs(d.dx - -3.4) < 0.15, `dx ${d.dx}`)
  assert.ok(Math.abs(d.dy - 2.2) < 0.15, `dy ${d.dy}`)
  assert.ok(d.pico > 0.5, `pico ${d.pico}`)
  // Igual que el original: nada que mover.
  const igual = desfase(original, original, N)
  assert.ok(igual && Math.abs(igual.dx) < 0.05 && Math.abs(igual.dy) < 0.05)
})

test('desfase: sin dibujo no inventa y con otro dibujo el pico es bajo', () => {
  const liso = new Float64Array(N * N).fill(90)
  assert.equal(desfase(liso, dibujo(0, 0), N), undefined)
  // Solo comparten el degradado del fondo: algo de pico queda, pero muy por debajo del de un mismo dibujo corrido.
  const otro = desfase(dibujo(0, 0), dibujo(0, 0, 0, 12345), N)
  assert.ok(otro && otro.pico < 0.25, `pico ${otro?.pico}`)
  assert.throws(() => desfase(liso, liso, 4), /al menos 8×8/)
})
