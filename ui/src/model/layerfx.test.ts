import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterOf, FX_START, hasLayerFx, LAYER_FX } from './layerfx.ts'

test('sin nada puesto no se filtra', () => {
  assert.equal(hasLayerFx(undefined), false)
  assert.equal(hasLayerFx({}), false)
  assert.equal(hasLayerFx({ brightness: 0 }), false)
  assert.equal(filterOf({}, 1080), 'none')
})

test('las medidas crecen con el alto: igual en la vista previa que al exportar', () => {
  assert.equal(filterOf({ blur: 0.01 }, 540), 'blur(5.4px)')
  assert.equal(filterOf({ blur: 0.01 }, 1080), 'blur(10.8px)')
})

test('la intensidad del resplandor lo suma varias veces, hasta un tope', () => {
  const glow = (strength: number) => filterOf({ glow: { color: '#ff0000', size: 0.02, strength } }, 1000).split('drop-shadow').length - 1
  assert.equal(glow(1), 1)
  assert.equal(glow(3), 3)
  assert.equal(glow(40), 4)
})

test('cada propiedad añadida cambia el dibujo', () => {
  for (const [id] of LAYER_FX) assert.notEqual(filterOf({ [id]: FX_START[id] }, 1080), 'none', id)
})
