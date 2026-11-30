import assert from 'node:assert/strict'
import { test } from 'node:test'
import { svgSize } from './svgsize.ts'

test('un SVG se dibuja grande y con sus proporciones', () => {
  assert.deepEqual(svgSize(null, null, '0 0 100 50'), { width: 2048, height: 1024 })
  assert.deepEqual(svgSize('24', '48', '0 0 24 48'), { width: 1024, height: 2048 })
  assert.deepEqual(svgSize('200px', null, '0,0,10,10'), { width: 2048, height: 2048 })
  // Sin viewBox se le pone uno para que escale; los porcentajes no cuentan.
  assert.deepEqual(svgSize('300', '100', null), { width: 2048, height: 683, viewBox: '0 0 300 100' })
  assert.deepEqual(svgSize('100%', '100%', null), { width: 2048, height: 2048 })
})
