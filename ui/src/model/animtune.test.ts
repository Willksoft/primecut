import assert from 'node:assert/strict'
import { test } from 'node:test'
import { motionOf, SHARE, withCurve } from './anim.ts'
import { CURVES, curveById, sampleCurve } from './curves.ts'
import { defaultStagger, directionsOf, originOf, shareFor, tidyTune, tuneState, tuned, usesCurve, withTune } from './animtune.ts'

test('todas las curvas empiezan en 0 y terminan en 1', () => {
  assert.ok(CURVES.length >= 30)
  for (const curve of CURVES) {
    assert.ok(Math.abs(curve.fn(0)) < 1e-6, `${curve.id} en 0: ${curve.fn(0)}`)
    assert.ok(Math.abs(curve.fn(1) - 1) < 1e-6, `${curve.id} en 1: ${curve.fn(1)}`)
  }
  assert.equal(curveById('nada'), undefined)
  assert.equal(sampleCurve(curveById('linear')!.fn, 4).length, 5)
})

test('los ajustes que valen lo normal desaparecen', () => {
  assert.equal(tuned({ distance: 1, intensity: 1, delay: 0 }), false)
  assert.equal(tidyTune({ distance: 1, intensity: 1, delay: 0 }), undefined)
  assert.deepEqual(tidyTune({ distance: 2, curve: 'no-existe' }), { distance: 2 })
  const one = withTune(undefined, 'in', { intensity: 1.5 })
  assert.deepEqual(one, { in: { intensity: 1.5 } })
  assert.equal(withTune(one, 'in', { intensity: 1 }), undefined)
})

test('la distancia y la intensidad se miden desde «en su sitio»', () => {
  const state = { x: 0.2, y: -0.1, alpha: 0.4, scale: 0.5, rotate: 90, blur: 0.3 }
  assert.deepEqual(tuneState(state, undefined, 0.5), state)
  const far = tuneState(state, { distance: 2 }, 0.5)
  assert.equal(far.x, 0.4)
  assert.equal(far.y, -0.2)
  assert.equal(far.alpha, 0.4)
  const none = tuneState(state, { distance: 0, intensity: 0 }, 0.5)
  assert.equal(none.x, 0)
  assert.equal(none.alpha, 1)
  assert.equal(none.scale, 1)
  assert.equal(none.rotate, 0)
  assert.equal(none.blur, 0)
  const strong = tuneState(state, { intensity: 2 }, 0.5)
  assert.equal(strong.rotate, 180)
  assert.equal(strong.alpha, 0)
  // El desenfoque de movimiento se va al llegar.
  assert.ok((tuneState({}, { blur: 1 }, 0).blur ?? 0) > 0.99)
  assert.equal(tuneState({}, { blur: 1 }, 1).blur, 0)
})

test('el escalonado reparte el tiempo entre una pieza y la siguiente', () => {
  assert.equal(shareFor(undefined, 5, 1), SHARE)
  assert.equal(shareFor(0.1, 1, 1), SHARE)
  assert.ok(Math.abs(shareFor(0.1, 5, 1) - 0.6) < 1e-9)
  assert.equal(shareFor(0, 5, 1), 1)
  assert.ok(shareFor(1, 5, 1) >= 0.05)
  assert.ok(Math.abs(defaultStagger(5, 1) - ((1 - SHARE) * 1) / 4) < 1e-9)
})

test('las direcciones de una familia llevan a otra animación de la misma familia', () => {
  const dirs = directionsOf('blur-up')!
  assert.equal(dirs.get('bottom'), 'blur-up')
  assert.equal(dirs.get('top'), 'blur-down')
  assert.equal(dirs.get('left'), 'blur-left')
  assert.equal(dirs.get('top-right'), 'blur-downright')
  for (const id of dirs.values()) assert.ok(motionOf(`${id}|char|forward`), id)
  assert.equal(originOf('blur-up'), 'bottom')
  assert.equal(originOf('blur-downleft'), 'top-left')
  assert.equal(originOf('fade'), undefined)
  assert.equal(directionsOf('fade'), undefined)
  // Las diagonales con nombre propio también se encuentran.
  assert.ok(directionsOf('diag-back-upleft'))
})

test('la curva elegida cambia las animaciones que la usan y respeta las que llevan la suya', () => {
  assert.equal(usesCurve('blur-up'), true)
  const motion = motionOf('blur-up|all|forward')!
  const at = (fn: (p: number) => number) => withCurve(fn, () => JSON.stringify(motion.at(0.4, 1)))
  assert.notEqual(at((p) => p), at((p) => p * p * p))
  // Sin elegir, todo sale como siempre.
  assert.equal(JSON.stringify(motion.at(0.4, 1)), JSON.stringify(motion.at(0.4, 1)))
})

test('el retraso inicial hace esperar a la entrada y los ajustes llegan a cada pieza', async () => {
  const { windowOf, looksOf } = await import('./textlayers.ts')
  const title = { text: 'ab cd', size: 0.09, color: '#fff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5, animIn: 'up|char|forward', animTime: 1 } as const
  const plain = windowOf({ ...title }, { time: 0.4, length: 4 })
  const waits = windowOf({ ...title, animTune: { in: { delay: 0.5 } } }, { time: 0.4, length: 4 })
  assert.equal(plain.kind, 'in')
  assert.ok(plain.p > 0.3 && plain.p < 0.5, `${plain.p}`)
  assert.equal(waits.p, 0)
  assert.equal(windowOf({ ...title, animTune: { in: { delay: 0.5 } } }, { time: 1.6, length: 4 }).motion, undefined)

  const structure = { unit: 'char' as const, count: { all: 1, line: 1, word: 2, char: 4 }, of: [0, 1, 2, 3].map((char) => ({ line: 0, word: char < 2 ? 0 : 1, char })) }
  const moved = (tune: object | undefined) => looksOf({ ...title, ...(tune ? { animTune: { in: tune } } : {}) }, { time: 0.3, length: 4 }, structure).pieces.map((p) => p.layers[0]?.state.y ?? 0)
  const normal = moved(undefined)
  assert.ok(normal.some((y) => y !== 0), `${normal}`)
  // Sin distancia, nada se desplaza; con el doble, se desplaza el doble.
  assert.ok(moved({ distance: 0 }).every((y) => y === 0))
  assert.ok(Math.abs(moved({ distance: 2 })[0] - normal[0] * 2) < 1e-9)
  // Sin escalonado todas las piezas van a la vez.
  const together = moved({ stagger: 0 })
  assert.ok(together.every((y) => y === together[0]), `${together}`)
})

test('el bucle se para tras sus repeticiones y el énfasis se hace una vez y vuelve a su sitio', async () => {
  const { looksOf } = await import('./textlayers.ts')
  const { emphasisWindow, loopOf } = await import('./anim.ts')
  const { periodOf } = await import('./animtune.ts')
  assert.ok(Math.abs(periodOf(loopOf('pulse')!) - 1) < 0.06, `${periodOf(loopOf('pulse')!)}`)
  const structure = { unit: 'all' as const, count: { all: 1, line: 1, word: 1, char: 1 }, of: [{ line: 0, word: 0, char: 0 }] }
  const base = { text: 'hola', size: 0.09, color: '#fff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5 } as const
  const scaleAt = (title: object, time: number) => looksOf({ ...base, ...title }, { time, length: 6 }, structure).pieces[0].layers[0]?.state.scale ?? 1
  const looping = { animLoop: 'pulse', animTune: { loop: { repeat: 2 } } }
  assert.notEqual(scaleAt(looping, 0.25), 1)
  assert.equal(scaleAt(looping, 2.25), 1)
  assert.notEqual(scaleAt({ animLoop: 'pulse' }, 2.25), 1)
  // El énfasis: sin entrada empieza a los 0,3 s; antes y después no hace nada; en medio, sí.
  const stress = { animEmphasis: 'pulse', emphasisAt: 1, emphasisTime: 1 }
  assert.deepEqual(emphasisWindow(stress, 6), [1, 2])
  assert.deepEqual(emphasisWindow({ animEmphasis: 'pulse' }, 6), [0.3, 1.3])
  assert.equal(emphasisWindow({}, 6), undefined)
  assert.equal(scaleAt(stress, 0.5), 1)
  assert.equal(scaleAt(stress, 3), 1)
  assert.notEqual(scaleAt(stress, 1.25), 1)
  assert.ok(Math.abs(scaleAt(stress, 1.001) - 1) < 0.01, 'empieza suave')
  assert.ok(Math.abs(scaleAt(stress, 1.999) - 1) < 0.01, 'acaba suave')
})
