import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blurSamples, keyBlur, layerBlur, legacyBlur, moveBlur, ownBlur, pieceBlur, projectBlur } from './blur.ts'
import { graphicTitle } from './graphics.ts'
import { PIEZA_PROPIA } from './ownpiece.ts'
import type { Clip } from './timeline.ts'

const clip = (change: Partial<Clip>): Clip => ({ id: 1, mediaId: 'a', from: 0, to: 2, volume: 1, muted: false, ...change })

test('sin tocar nada, cada mecanismo conserva su valor de antes', () => {
  const keyed = clip({ motionBlur: true })
  assert.equal(ownBlur(keyed), undefined)
  assert.equal(legacyBlur(keyed), 1)
  assert.equal(keyBlur(keyed), 1)
  assert.equal(moveBlur(keyed), 0)
  const moving = clip({ motion: { blur: true } })
  assert.equal(keyBlur(moving), 0)
  assert.equal(moveBlur(moving), 1)
})

test('una pieza conserva su obturador y los fondos no se emborronan', () => {
  const piece = clip({ title: graphicTitle(PIEZA_PROPIA) })
  assert.equal(pieceBlur(piece), 3)
  const background = clip({ title: graphicTitle('bg-starfield') })
  assert.equal(pieceBlur(background), 0)
  assert.equal(layerBlur(background), 0)
})

test('la estela de la capa manda sobre los tres controles antiguos', () => {
  const mixed = clip({
    estela: 2,
    motionBlur: true,
    motion: { blur: true },
    title: graphicTitle(PIEZA_PROPIA),
  })
  assert.equal(ownBlur(mixed), 2)
  assert.equal(keyBlur(mixed), 2)
  assert.equal(moveBlur(mixed), 2)
  assert.equal(pieceBlur(mixed), 2)
  assert.equal(layerBlur(mixed), 2)
})

test('el desenfoque del proyecto multiplica y se queda entre 0 y 2', () => {
  assert.equal(projectBlur(undefined), 1)
  assert.equal(projectBlur(1.5), 1.5)
  assert.equal(projectBlur(-3), 0)
  assert.equal(projectBlur(9), 2)
  assert.equal(projectBlur(Number.NaN), 1)
})

test('los instantes que se promedian crecen con la estela y se quedan en 16', () => {
  assert.equal(blurSamples(0, 12), 1)
  assert.equal(blurSamples(1, 12), 12)
  assert.ok(blurSamples(2, 12) > blurSamples(1, 12))
  assert.equal(blurSamples(6, 12), 16)
})
