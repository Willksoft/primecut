import assert from 'node:assert/strict'
import { test } from 'node:test'
import { movesBetween } from './anim.ts'
import { frozenAt, FX_PRESETS, fxAt, fxMoves, mixColor, presetTrack, removeColorKey, removeFxKey, setColorKey, setFxKey, titleAt, trackValue, type FxKeys } from './fxanim.ts'

const blur: FxKeys = { blur: { ease: 'linear', keys: [[1, 0.02], [3, 0]] } }

test('entre claves se interpola y fuera de ellas se queda quieto', () => {
  assert.equal(trackValue(blur.blur!, 0), 0.02)
  assert.equal(trackValue(blur.blur!, 2), 0.01)
  assert.equal(trackValue(blur.blur!, 9), 0)
})

test('solo cambia lo que está puesto en la capa', () => {
  assert.deepEqual(fxAt({ blur: 0.02, hue: 10 }, blur, 2), { blur: 0.01, hue: 10 })
  // Quitada la propiedad, sus claves no la devuelven.
  assert.deepEqual(fxAt({ hue: 10 }, blur, 2), { hue: 10 })
  const glow = { color: '#fff', size: 0.04, strength: 2 }
  assert.equal(fxAt({ glow }, { 'glow.size': { ease: 'linear', keys: [[0, 0], [1, 0.04]] } }, 0.5)!.glow!.size, 0.02)
  assert.equal(glow.size, 0.04)
})

test('se sabe en qué tramos hay que dibujar cuadro a cuadro', () => {
  assert.equal(fxMoves(blur, 0, 1), false)
  assert.equal(fxMoves(blur, 0.5, 1.5), true)
  assert.equal(fxMoves(blur, 3, 5), false)
  assert.equal(fxMoves({ hue: { keys: [[0, 30], [4, 30]] } }, 0, 4), false)
  // El planificador de la exportación cuenta con ellas, con el recorte de la capa.
  assert.equal(movesBetween({ fxKeys: blur }, 1.2, 2, 5), true)
  assert.equal(movesBetween({ fxKeys: blur }, 3.2, 4, 5), false)
  assert.equal(movesBetween({ fxKeys: blur, fxShift: 2 }, 0, 0.5, 5), true)
})

test('las claves se ponen, se cambian y se quitan en orden', () => {
  let track = setFxKey(undefined, 2, 1)
  track = setFxKey(track, 0, 0)
  track = setFxKey(track, 2.005, 3)
  assert.deepEqual(track.keys, [[0, 0], [2, 3]])
  assert.deepEqual(removeFxKey(track, 0)!.keys, [[2, 3]])
  assert.equal(removeFxKey(removeFxKey(track, 0)!, 2), undefined)
})

test('las animaciones de un clic caben en la capa y van en orden', () => {
  for (const [preset] of FX_PRESETS) {
    const track = presetTrack(preset, 0.5, 2, 4)
    const times = track.keys.map(([t]) => t)
    assert.deepEqual(times, [...times].sort((a, b) => a - b), preset)
    assert.ok(times[0] >= 2 && times.at(-1)! <= 6, preset)
    assert.ok(fxMoves({ blur: track }, 2, 6), preset)
  }
})

test('los colores se mezclan y la capa sale como está en ese instante', () => {
  assert.equal(mixColor('#000000', '#ffffff', 0.5), '#808080')
  assert.equal(mixColor('#f00', '#00f', 0), '#ff0000')
  // La opacidad no se pierde: un borde transparente sigue transparente al pasar de un color a otro.
  assert.equal(mixColor('#ff000000', '#0000ff00', 0.5), '#80008000')
  assert.equal(mixColor('#000000', '#ffffff00', 0.5), '#80808080')
  assert.equal(mixColor('#f008', '#f008', 0.3), '#ff000088')
  const title = {
    text: 'a', color: '#ffffff', gradient: ['#111111', '#222222'], x: 0.5, y: 0.5, size: 0.1, box: false, bold: false, align: 'center' as const,
    fx: { glow: { color: '#000000', size: 0.02, strength: 1 } },
    colorKeys: { color: { ease: 'linear' as const, keys: [[0, '#ff0000'], [2, '#0000ff']] as [number, string][] }, 'glow.color': { keys: [[0, '#00ff00']] as [number, string][] } },
  }
  const half = titleAt(title, 1)
  assert.equal(half.color, '#800080')
  assert.equal(half.gradient, undefined)
  assert.equal(half.fx!.glow!.color, '#00ff00')
  // El original no se toca, y congelada ya no lleva claves.
  assert.equal(title.color, '#ffffff')
  assert.equal(frozenAt(title, 2).colorKeys, undefined)
  assert.equal(movesBetween(title, 0.5, 1, 4), true)
  assert.equal(movesBetween(title, 2.5, 3, 4), false)
  let track = setColorKey(undefined, 1, '#111111')
  track = setColorKey(track, 0, '#222222')
  assert.deepEqual(track.keys, [[0, '#222222'], [1, '#111111']])
  assert.equal(removeColorKey(removeColorKey(track, 0)!, 1), undefined)
})
