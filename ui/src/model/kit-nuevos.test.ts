import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cloudAt, latticeAt, dotFieldSettings, meshAt, meshColor, ringLook, ringWords } from './kit-nuevos.ts'
import { KIT, kitKind } from './kit.ts'
import { GRAPHICS, graphicTitle } from './graphics.ts'

test('las piezas nuevas van delante, en «Nuevos» y con su ficha', () => {
  // El contador del plugin y las piezas del reel de efectos de interfaz son lo último; detrás, las intros de logo, los
  // widgets de iOS y las del video anterior.
  assert.deepEqual(KIT.slice(0, 5).map((k) => k.kind), ['num-contador', 'tx-caen', 'tx-teclea', 'cl-cursor', 'car-curva'])
  const intros = KIT.findIndex((k, i) => i >= 5 && !k.kind.startsWith('li-'))
  assert.equal(intros, 19)
  assert.deepEqual(
    KIT.slice(intros, intros + 10).map((k) => k.kind),
    ['wg-weather', 'wg-upnext', 'wg-music', 'wg-batteries', 'wg-stack', 'nv-mesh', 'nv-orb', 'nv-ringwords', 'nv-globe', 'nv-dotfield'],
  )
  for (const kind of ['nv-mesh', 'nv-orb', 'nv-ringwords', 'nv-globe', 'nv-dotfield', 'se-bubble']) {
    assert.equal(kitKind(kind)?.group, 'Nuevos')
    assert.ok(GRAPHICS.some((g) => g.kind === kind), kind)
  }
  assert.equal(graphicTitle('nv-ringwords').graphic?.colors?.length, 3)
  assert.equal(graphicTitle('nv-globe').graphic?.value, 4)
  assert.ok((kitKind('se-bubble')?.styles?.length ?? 0) >= 2)
  assert.equal(kitKind('nv-appicon')?.app, 'whatsapp')
})

test('el anillo entiende palabras por línea o por punto medio', () => {
  assert.deepEqual(ringWords('uno · dos\ntres'), ['uno', 'dos', 'tres'])
  assert.deepEqual(ringWords('  \n · \n'), [])
  assert.deepEqual(ringWords(undefined), [])
  assert.equal(ringWords(Array.from({ length: 50 }, (_, i) => `p${i}`).join('\n')).length, 40)
})

test('el anillo gira a un lado u otro y cambia de opacidad', () => {
  assert.deepEqual(ringLook(undefined), { direction: 1, opacity: 0.55 })
  assert.deepEqual(ringLook('horario'), { direction: 1, opacity: 0.55 })
  assert.deepEqual(ringLook('antihorario'), { direction: -1, opacity: 0.55 })
  assert.deepEqual(ringLook('tenue'), { direction: 1, opacity: 0.32 })
  assert.deepEqual(ringLook('intenso'), { direction: 1, opacity: 0.85 })
})

test('el campo de puntos ajusta densidad, nube, hueco y tamaño', () => {
  assert.deepEqual(dotFieldSettings(undefined, 20, undefined), { density: 20, glow: 0.55, hole: 0.28, dotSize: 1 })
  assert.deepEqual(dotFieldSettings('0.8|0.4', 30, 1.5), { density: 30, glow: 0.8, hole: 0.4, dotSize: 1.5 })
  assert.deepEqual(dotFieldSettings('2, -1', 0, 0), { density: 20, glow: 1, hole: 0, dotSize: 1 })
  assert.equal(dotFieldSettings(undefined, 200, undefined).density, 48)
  assert.equal(dotFieldSettings(undefined, 2, undefined).density, 8)
})

test('la malla de puntos va entre sus claves y su nube se mezcla casilla a casilla', () => {
  const text = '0 0.2 0 0 0.1 0 0 0;2 0.1 0 0 0.05 0 0 1;n 0 AAAAAAAAAAAAAAAA;n 2 ZGRkZGRkZGRkZGRk'
  const half = latticeAt(text, 1)
  assert.ok(Math.abs(half.u[0] - 0.15) < 1e-9 && Math.abs(half.luz - 0.5) < 1e-9)
  assert.equal(latticeAt(text, 9).u[0], 0.1)
  assert.deepEqual(cloudAt(text, 1), { side: 2, rgb: Array(12).fill(50) })
  assert.equal(cloudAt('0 0.2 0 0 0.1 0 0 0', 1), undefined)
  // Sin claves propias hay un movimiento de muestra.
  assert.ok(latticeAt('', 0).u[0] > latticeAt('', 3.6).u[0])
})

test('el degradado fluido mezcla sus claves y pasa por el color de cada casilla', () => {
  const text = '2x2;0:ff000000ff000000ffffffff;1:000000000000000000000000'
  const start = meshAt(text, 0)!
  assert.deepEqual([start.cols, start.rows, ...start.rgb.slice(0, 3)], [2, 2, 255, 0, 0])
  assert.equal(meshAt(text, 0.5)!.rgb[0], 127.5)
  assert.equal(meshAt(text, 9)!.rgb[0], 0)
  assert.deepEqual(meshColor(start, 0.25, 0.25).map(Math.round), [255, 0, 0])
  assert.deepEqual(meshColor(start, 0.75, 0.75).map(Math.round), [255, 255, 255])
  assert.deepEqual(meshColor(start, 0, 0).map(Math.round), [255, 0, 0])
  assert.equal(meshAt('', 0), undefined)
  assert.equal(meshAt('3x3;0:abc', 0), undefined)
})
