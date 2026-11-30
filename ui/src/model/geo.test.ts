import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countryCode, decode, findLand, spot, type Topology } from './geo.ts'

// Dos cuadrados que comparten un lado: el segundo lo recorre al revés.
const topology: Topology = {
  transform: { scale: [1, 1], translate: [0, 0] },
  arcs: [
    [[10, 0], [0, 10]],
    [[10, 10], [-10, 0], [0, -10], [10, 0]],
    [[10, 0], [10, 0], [0, 10], [-10, 0]],
  ],
  objects: {
    countries: {
      geometries: [
        { type: 'Polygon', arcs: [[0, 1]], properties: { name: 'Spain' } },
        { type: 'Polygon', arcs: [[2, -1]], properties: { name: 'Dominican Rep.' } },
      ],
    },
  },
}

test('los contornos se arman con los arcos, también al revés', () => {
  const [a, b] = decode(topology)
  assert.deepEqual([...a.rings[0]], [10, 0, 10, 10, 0, 10, 0, 0, 10, 0])
  assert.deepEqual(a.box, [0, 0, 10, 10])
  assert.deepEqual(b.box, [10, 0, 20, 10])
})

test('países y lugares se encuentran escritos como sea', () => {
  const lands = decode(topology)
  assert.equal(countryCode('República Dominicana'), 'DO')
  assert.equal(countryCode('españa'), 'ES')
  assert.equal(findLand(lands, 'Republica dominicana')?.name, 'Dominican Rep.')
  assert.equal(findLand(lands, 'España')?.name, 'Spain')
  assert.deepEqual(spot('Santo Domingo', '', lands), { name: 'Santo Domingo', lat: 18.47, lon: -69.9 })
  assert.deepEqual(spot('Mi tienda', '18.5, -69.8', lands), { name: 'Mi tienda', lat: 18.5, lon: -69.8 })
  assert.deepEqual(spot('España', '', lands), { name: 'España', lat: 5, lon: 5 })
  assert.equal(spot('ningún sitio', '', lands), null)
})
