import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANIMATOR_PRESETS, ANIMATOR_SHORTCUTS, blankAnimator, cycleWave, fromPreset, placeOf, stateAtProgress, stateFor, weight, type Animator } from './animators.ts'
import { moving } from './anim.ts'
import { looksOf, structureOfText } from './textlayers.ts'
import { styled, type Title } from './title.ts'

const title = (animators: Animator[], change: Partial<Title> = {}): Title => ({ ...styled('title', 'Hola mundo\nde nuevo'), animators, ...change })

test('los proyectos de antes: un animador sin campos nuevos reparte igual que siempre', () => {
  // La fórmula de antes, tal cual, para comparar.
  const legacy = (a: { start?: number; end?: number; offset?: number }, i: number, n: number) => {
    const u = (i + 0.5) / n
    const [from, to] = [Math.min((a.start ?? 0) + (a.offset ?? 0), (a.end ?? 1) + (a.offset ?? 0)), Math.max((a.start ?? 0) + (a.offset ?? 0), (a.end ?? 1) + (a.offset ?? 0))]
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    return clamp((u - from) * n + 0.5) * clamp((to - u) * n + 0.5)
  }
  for (const n of [1, 5, 11])
    for (const a of [{}, { start: 0.2, end: 0.6 }, { offset: -0.3, end: 0.4 }])
      for (let i = 0; i < n; i++) assert.ok(Math.abs(weight({ unit: 'char', ...a }, i, n, 0) - legacy(a, i, n)) < 1e-12)
})

test('el selector: orden de los bordes, azar con semilla y suavizado', () => {
  // Desde los bordes: los de las puntas van primero y el del centro, el último.
  assert.ok(placeOf('edges', 0, 5) < placeOf('edges', 2, 5))
  assert.equal(placeOf('edges', 0, 5), placeOf('edges', 4, 5))
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => placeOf('random', i, 5)), [0, 1, 2, 3, 4].map((i) => placeOf('random', i, 5, 0)))
  const a = [0, 1, 2, 3, 4, 5].map((i) => placeOf('random', i, 6, 0))
  const b = [0, 1, 2, 3, 4, 5].map((i) => placeOf('random', i, 6, 7))
  assert.notDeepEqual(a, b)
  // Más suavizado: el borde de un tramo deja de ser tajante.
  const hard = { unit: 'char', start: 0.3, end: 0.7, smooth: 0.001 } as const
  const soft = { unit: 'char', start: 0.3, end: 0.7, smooth: 0.4 } as const
  assert.equal(weight(hard, 1, 10, 0), 0)
  assert.ok(weight(soft, 2, 10, 0) > 0 && weight(soft, 2, 10, 0) < 1)
  // La curva da forma a la rampa.
  const ramp = (ease?: Animator['ease']) => weight({ unit: 'char', shape: 'up', start: 0, end: 1, ease }, 2, 5, 0)
  assert.ok(ramp('in') < ramp() && ramp('out') > ramp())
})

test('todo el bloque es un solo trozo y se mueve entero', () => {
  assert.equal(weight({ unit: 'all' }, 0, 1, 0), 1)
  const looks = looksOf(title([{ unit: 'all', rotate: 30 }]), { time: 1, length: 4 }, structureOfText('Hola mundo\nde nuevo', 'all'))
  assert.equal(looks.pieces.length, 1)
  assert.ok(Math.abs(looks.pieces[0].layers[0].state.rotate - (30 * Math.PI) / 180) < 1e-9)
})

test('una palabra gira entera: sus letras comparten el trozo, no giran cada una por su lado', () => {
  const structure = structureOfText('Hola mundo\nde nuevo', 'char')
  const looks = looksOf(title([{ unit: 'word', rotate: 90, start: 0, end: 0.5 }, { unit: 'char', y: 0.2 }]), { time: 1, length: 4 }, structure)
  const groups = looks.pieces.map((p) => p.layers.find((l) => l.unit === 'word')?.group)
  // «Hola» y «mundo» son las dos primeras palabras; sus letras van en el mismo trozo.
  assert.deepEqual(groups.slice(0, 4), [0, 0, 0, 0])
  assert.deepEqual(groups.slice(4, 9), [1, 1, 1, 1, 1])
  assert.ok(looks.pieces.every((p) => p.layers[p.layers.length - 1].unit === 'char'))
})

test('los números nuevos: estirar, espaciado, contorno, barrido', () => {
  const s = stateFor({ unit: 'char', scaleX: 2, scaleY: 0.5, wipe: 0, rise: 0.5 }, 1)
  assert.equal(s.stretch, 2)
  assert.equal(s.tall, 0.5)
  assert.equal(s.wipe, 0)
  assert.equal(s.rise, 0.5)
  assert.equal(stateFor({ unit: 'char' }, 1).stretch, undefined)
  // El espaciado abre hueco tras cada letra: la última queda más a la derecha que la primera.
  const structure = structureOfText('Hola', 'char')
  const looks = looksOf(title([{ unit: 'char', spacing: 0.5, start: 0, end: 1 }], { text: 'Hola', align: 'left' }), { time: 1, length: 4 }, structure)
  const x = looks.pieces.map((p) => p.layers[p.layers.length - 1].state.x)
  assert.ok(x[0] === 0 && x[3] > x[2] && x[2] > x[1] && x[1] > 0)
  // Centrado, el hueco se reparte a los dos lados.
  const centred = looksOf(title([{ unit: 'char', spacing: 0.5, start: 0, end: 1 }], { text: 'Hola', align: 'center' }), { time: 1, length: 4 }, structure)
  const cx = centred.pieces.map((p) => p.layers[p.layers.length - 1].state.x)
  assert.ok(cx[0] < 0 && cx[3] > 0)
  // El contorno y el color se mezclan donde pasa el animador.
  const tinted = looksOf(title([{ unit: 'char', color: '#ff0000', outline: '#0000ff', start: 0, end: 0.5 }], { text: 'Hola', color: '#ffffff' }), { time: 1, length: 4 }, structure)
  assert.equal(tinted.pieces[0].fill, '#ff0000')
  assert.equal(tinted.pieces[0].stroke, '#0000ff')
  assert.equal(tinted.pieces[0].strokeAmount, 1)
  assert.equal(tinted.pieces[3].fill, undefined)
})

test('las animaciones sin fin se repiten y las atadas a la entrada solo se mueven al entrar', () => {
  const wave = { speed: 1, spread: 0 }
  assert.ok(Math.abs(cycleWave(wave, 0, 0.25) - 1) < 1e-9)
  assert.ok(Math.abs(cycleWave(wave, 0, 1.25) - 1) < 1e-9)
  assert.equal(cycleWave({ speed: 1, shape: 'square', duty: 0.5 }, 0, 0.2), 1)
  assert.equal(cycleWave({ speed: 1, shape: 'square', duty: 0.5 }, 0, 0.7), 0)
  const entering: Animator = { unit: 'char', when: 'in', alpha: 0, y: 1, curve: 'linear' }
  assert.equal(stateAtProgress(entering, 0).alpha, 0)
  assert.equal(stateAtProgress(entering, 1).alpha, 1)
  assert.equal(stateAtProgress(entering, 0.5).y, 0.5)
  const t = title([entering], { animTime: 1 })
  assert.equal(moving(t, 0.5, 4), true)
  assert.equal(moving(t, 2, 4), false)
  assert.equal(moving(title([{ unit: 'char', when: 'out', alpha: 0 }], { animTime: 1 }), 3.5, 4), true)
  assert.equal(moving(title([{ unit: 'all', cycle: { speed: 1 }, y: 0.1 }]), 2, 4), true)
  // Entrando, las letras llegan una tras otra; ya entrado, quedan en su sitio.
  const structure = structureOfText('Hola', 'char')
  const half = looksOf(t, { time: 0.5, length: 4 }, structure).pieces.map((p) => p.layers[0]?.state.alpha ?? 1)
  assert.ok(half[0] > half[3])
  assert.deepEqual(looksOf(t, { time: 2, length: 4 }, structure).pieces.map((p) => p.layers.length), [0, 0, 0, 0])
})

test('los ajustes también valen para salir: el selector va al revés y acaba donde acaba la capa', () => {
  const enter = fromPreset('an-fade', 10, 5)!
  const leave = fromPreset('an-fade', 10, 5, 'out')!
  assert.equal(enter.offset!.keys[0][0], 10)
  assert.equal(leave.offset!.keys[1][0], 15)
  assert.ok(leave.offset!.keys[0][1] > leave.offset!.keys[1][1])
  assert.equal(leave.animator.offset, leave.offset!.keys[0][1])
  assert.equal(fromPreset('no-existe', 0, 1), null)
  // Los atajos de un clic existen y los ajustes se llaman distinto unos de otros.
  for (const [id] of ANIMATOR_SHORTCUTS) assert.ok(ANIMATOR_PRESETS.some((p) => p.id === id), id)
  assert.equal(new Set(ANIMATOR_PRESETS.map((p) => p.id)).size, ANIMATOR_PRESETS.length)
  assert.equal(new Set(ANIMATOR_PRESETS.map((p) => p.name)).size, ANIMATOR_PRESETS.length)
  assert.equal(blankAnimator('word').unit, 'word')
})
