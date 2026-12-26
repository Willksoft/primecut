import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cortes, fuerza, mejorParte, repartir } from './ritmo.ts'

/** Veinte segundos: diez suaves y diez fuertes, con un golpe cada medio segundo. */
const peaks = Uint8Array.from({ length: 2000 }, (_, i) => (i < 1000 ? 60 : 200))
const golpes = Array.from({ length: 40 }, (_, i) => i / 2)

test('la fuerza va de 0 a 1 y fuera de la canción es cero', () => {
  assert.ok(Math.abs(fuerza(peaks, 0, 10) - 60 / 255) < 1e-6)
  assert.equal(fuerza(peaks, 50, 60), 0)
})

test('se corta en los golpes, más deprisa en lo fuerte', () => {
  const marcas = cortes(peaks, golpes, 'normal', 0, 20)
  assert.equal(marcas[0], 0)
  assert.equal(marcas.at(-1), 20)
  for (const m of marcas) assert.ok(golpes.includes(m) || m === 20, `${m} no es un golpe`)
  const suaves = marcas.filter((m) => m < 9).length
  const fuertes = marcas.filter((m) => m >= 11).length
  assert.ok(fuertes > suaves * 1.5, `${suaves} suaves y ${fuertes} fuertes`)
})

test('rápido corta más que normal, y normal más que tranquilo', () => {
  const [t, n, r] = (['tranquilo', 'normal', 'rapido'] as const).map((ritmo) => cortes(peaks, golpes, ritmo, 0, 20).length)
  assert.ok(r > n && n > t, `${t} ${n} ${r}`)
})

test('un trozo sale de la parte fuerte y cabe entero', () => {
  const desde = mejorParte(peaks, golpes, 8, 0, 20)
  assert.ok(desde >= 10 && desde + 8 <= 20, `empieza en ${desde}`)
  assert.equal(mejorParte(peaks, golpes, 20, 0, 20), 0)
})

test('los huecos se llenan justo, por turnos y con trozos distintos de cada video', () => {
  const marcas = [0, 1, 2, 3.5, 4]
  const huecos = repartir(marcas, [
    { id: 'a', dura: 10 },
    { id: 'foto', dura: Infinity },
  ])
  assert.deepEqual(
    huecos.map((h) => h.id),
    ['a', 'foto', 'a', 'foto'],
  )
  huecos.forEach((h, i) => assert.ok(Math.abs((h.to - h.from) / (h.speed ?? 1) - (marcas[i + 1] - marcas[i])) < 1e-9))
  assert.ok(huecos[2].from >= huecos[0].to)
})

test('un video más corto que su hueco va más lento hasta llenarlo', () => {
  const [h] = repartir([0, 4], [{ id: 'a', dura: 2 }])
  assert.deepEqual(h, { id: 'a', from: 0, to: 2, speed: 0.5 })
  assert.deepEqual(repartir([0, 1], []), [])
})
