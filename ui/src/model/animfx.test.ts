import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANIMATED, COUNT, isStill, paramsAt, PARAMS, REST, tintOf, tunableOf } from './animfx.ts'
import { grade, isAdvanced, isNeutral, lutOf, LUT_SIZE } from './color.ts'
import { compose } from './compose.ts'
import { soundTracks, type Item } from './connected.ts'
import { ADJUSTMENT, ALL_EFFECTS } from './fx.ts'
import { restore, serialize } from './project.ts'
import { effective, newClip, type Clip } from './timeline.ts'

test('cada efecto animado da siempre sus números y todos se mueven', () => {
  assert.ok(ANIMATED.length >= 165, `${ANIMATED.length}`)
  // Dos efectos con el mismo nombre no se podrían distinguir en el panel.
  const repeated = ALL_EFFECTS.filter((e, i) => ALL_EFFECTS.findIndex((o) => o.name === e.name && o.group === e.group) !== i)
  assert.deepEqual(repeated.map((e) => `${e.group}: ${e.name}`), [])
  assert.equal(new Set(ALL_EFFECTS.map((e) => e.id)).size, ALL_EFFECTS.length)
  for (const effect of ANIMATED) {
    const frames = Array.from({ length: 90 }, (_, n) => paramsAt(effect.id, n / 30, 0.7))
    assert.ok(frames.every((f) => f.length === COUNT && f.every(Number.isFinite)), effect.id)
    assert.ok(frames.some((f) => !isStill(f)), `${effect.id} no hace nada`)
    assert.deepEqual(paramsAt(effect.id, 0.5, 0.7), paramsAt(effect.id, 0.5, 0.7))
  }
  // Sin intensidad, los de movimiento no tocan la imagen.
  assert.ok(isStill(paramsAt('a-shake', 1, 0)))
})

test('las ruedas de color empujan su zona de luz y la tabla las recoge', () => {
  assert.deepEqual(grade({}, 0.2, 0.5, 0.8), [0.2, 0.5, 0.8])
  const warm = { shadows: { x: 0, y: -1 } }
  assert.ok(isAdvanced(warm) && !isNeutral(warm))
  const dark = grade(warm, 0.1, 0.1, 0.1)
  const bright = grade(warm, 0.9, 0.9, 0.9)
  assert.ok(dark[0] > dark[2] + 0.1, `${dark}`)
  assert.ok(bright[0] - bright[2] < 0.02, `${bright}`)
  const table = lutOf(warm)
  assert.equal(table.length, LUT_SIZE ** 3 * 3)
  assert.deepEqual([...table.slice(-3)], [255, 255, 255])
})

test('una capa de efectos no suena, no tapa y se guarda', () => {
  const layer: Item = { ...newClip(ADJUSTMENT, 3), muted: true, at: 1, lane: 1, effects: [{ id: 'a-glitch', amount: 1 }] }
  const main = newClip('a', 6)
  const size = () => ({ width: 100, height: 100 })
  const { segments } = compose([main], [layer], { width: 100, height: 100 }, size)
  const middle = segments.find((s) => s.at === 1)!
  assert.deepEqual(middle.layers.map((l) => Boolean(l.adjust)), [false, true])
  assert.equal(middle.layers[1].fxAt, 0)
  assert.equal(soundTracks([main], [layer]).extra.length, 0)
  const file = serialize(['a'], [main], [layer], (id) => (id === 'a' ? 'C:/a.mp4' : undefined))
  const [back] = restore(file, ['m1']).items
  assert.equal(back.mediaId, ADJUSTMENT)
  assert.deepEqual(back.effects, layer.effects)
})

test('una capa de efectos con claves se funde, pero no se mueve ni crece', () => {
  const keys = [
    { at: 0, x: 0.3, y: 0, zoom: 2, rotate: 0, opacity: 0 },
    { at: 2, x: 0.3, y: 0, zoom: 2, rotate: 0, opacity: 1 },
  ]
  const layer: Item = { ...newClip(ADJUSTMENT, 3), muted: true, at: 1, lane: 1, keys, keyEase: 'linear', effects: [{ id: 'a-glitch', amount: 1 }] }
  const size = () => ({ width: 100, height: 100 })
  const { segments } = compose([newClip('a', 6)], [layer], { width: 100, height: 100 }, size)
  const adjust = segments.find((s) => s.at === 1)!.layers[1]
  assert.ok(adjust.adjust && adjust.keyed)
  assert.equal(adjust.keyed!(1).opacity, 0.5)
  assert.deepEqual(adjust.keyed!(1).geometry, adjust.geometry)
})

test('un apartado apagado no se ve pero no se pierde', () => {
  const clip: Clip = { ...newClip('a', 5), look: { zoom: 2, crop: [0.1, 0, 0, 0] }, color: { contrast: 0.5 }, off: ['transform', 'color'] }
  const seen = effective(clip)
  assert.deepEqual(seen.look, { crop: [0.1, 0, 0, 0] })
  assert.equal(seen.color, undefined)
  assert.deepEqual(clip.look!.zoom, 2)
})

test('cada efecto animado se puede ajustar: velocidad, pesos y color', () => {
  const at = (params: number[], name: (typeof PARAMS)[number]) => params[PARAMS.indexOf(name)]
  for (const { id } of ANIMATED) {
    assert.ok(tunableOf(id).length > 0, `${id} no ofrece nada`)
    // Al doble de velocidad, lo mismo ocurre en la mitad de tiempo.
    assert.deepEqual(paramsAt(id, 0.7, 0.8, { speed: 2 }), paramsAt(id, 1.4, 0.8), id)
    // Sin cambiar nada, sale lo de siempre.
    assert.deepEqual(paramsAt(id, 0.9, 0.8, {}), paramsAt(id, 0.9, 0.8), id)
    // Con todo a cero, lo ajustable queda en reposo (menos las cuentas, que no bajan de su mínimo).
    const off = paramsAt(id, 0.9, 0.8, { tune: Object.fromEntries(tunableOf(id).map(([name]) => [name, 0])) })
    for (const [name] of tunableOf(id))
      if (name !== 'bands' && name !== 'waves' && name !== 'flutes') assert.ok(Math.abs(at(off, name) - REST[name]) < 1e-5, `${id}.${name} = ${at(off, name)}`)
  }
  assert.equal(tintOf('a-glitch'), null)
  assert.equal(tintOf('a-leakwarm'), '#ff8c33')
  const blue = paramsAt('a-leakwarm', 0.3, 1, { tint: '#0000ff' })
  assert.deepEqual([at(blue, 'leakR'), at(blue, 'leakG'), at(blue, 'leakB')], [0, 0, 1])
})
