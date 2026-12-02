import assert from 'node:assert/strict'
import { test } from 'node:test'
import { combine, motionOf, MOTIONS, ownMoves, REST } from './anim.ts'
import { expressLoop, expressMotion } from './animexpress.ts'
import { ANIMATOR_FIELDS, ANIMATOR_PRESETS, remapAnimatorKeys, withAnimator, type Animator } from './animators.ts'
import { restore, serialize } from './project.ts'
import { propsFor, withValue } from './props.ts'
import { looksOf, structureOfText } from './textlayers.ts'
import { newClip } from './timeline.ts'
import { restyled, STYLES, styled, TITLE, type Title } from './title.ts'
import type { Item } from './connected.ts'
import { titleAt } from './fxanim.ts'
import { slotsOf } from './animslots.ts'
import { ADJUSTMENT } from './fx.ts'

const text = (change: Partial<Title> = {}): Title => ({ ...styled('title', 'Hola mundo'), ...change })
const clipOf = (title: Title): Item => ({ ...newClip(TITLE, 4), title, at: 0, lane: 1, muted: true })

test('cambiar el estilo de un texto no le quita sus animadores ni las claves de sus números', () => {
  const made = withAnimator(text({ animIn: 'fade' }), { animator: { unit: 'char', alpha: 0, offset: -0.25 }, offset: { keys: [[0, -0.25], [1, 1]], ease: 'linear' } })
  made.propKeys = { ...made.propKeys, size: { keys: [[0, 0.1], [1, 0.2]] } }
  const after = restyled(made, STYLES.find((s) => s.id === 'neon')!.style)
  assert.equal(after.animIn, 'fade')
  assert.equal(after.animators!.length, 1)
  assert.deepEqual(after.propKeys, { 'anim.0.offset': made.propKeys!['anim.0.offset'] })
  assert.equal(after.glow, '#00d4ff')
})

test('los animadores con todos sus campos nuevos se guardan en el proyecto y se leen igual', () => {
  const animators: Animator[] = [
    { unit: 'word', order: 'edges', shape: 'triangle', smooth: 0.2, ease: 'smooth', seed: 3, x: 0.5, scaleX: 1.4, scaleY: 0.8, spacing: 0.3, color: '#ff0000', outline: '#00ff00', wipe: 0.2 },
    { unit: 'all', when: 'out', share: 0.6, curve: 'back', curves: { y: 'bounce' }, alphaRate: 1.6, step: false, scramble: true, from: 'fade|all|forward', name: 'Salida: Fundido' },
    { unit: 'char', cycle: { speed: 1.5, spread: 0.4, shape: 'half', power: 3, invert: true } },
  ]
  const item = clipOf(text({ animators }))
  const back = restore(serialize([], [newClip('a', 5)], [item], () => undefined), ['m1'])
  assert.deepEqual(back.items[0].title!.animators, animators)
})

test('un proyecto de antes, con animadores sin campos nuevos, se ve igual que antes', () => {
  const old: Animator = { unit: 'char', shape: 'up', start: 0, end: 0.25, alpha: 0, y: 0.9, offset: 0.4 }
  const structure = structureOfText('Hola mundo', 'char')
  const looks = looksOf(text({ animators: [old] }), { time: 1, length: 4 }, structure)
  // Con el selector en 0,4: las primeras letras ya están en su sitio y las últimas siguen escondidas.
  const alpha = looks.pieces.map((p) => p.layers.reduce((s, l) => combine(s, l.state), REST).alpha)
  assert.ok(alpha[0] === 1 && alpha[8] === 0, `${alpha}`)
})

test('todos los números de un animador se pueden animar con fotogramas clave', () => {
  const title = text({ animators: [{ unit: 'char', x: 0.5 }, { unit: 'all', when: 'in', y: 1 }] })
  const clip = clipOf(title)
  const props = propsFor(clip)
  for (const f of ANIMATOR_FIELDS.filter((f) => f.group !== 'Entrada y salida' && f.group !== 'Selector')) assert.ok(props.some((p) => p.id === `anim.0.${f.field}`), f.field)
  // El de entrada no tiene selector, pero sí el reparto entre piezas.
  assert.ok(props.some((p) => p.id === 'anim.1.share'))
  assert.ok(!props.some((p) => p.id === 'anim.1.offset'))
  assert.ok(props.some((p) => p.key === 'moverX1'))
  assert.ok(props.some((p) => p.key === 'estirarAncho1'))
  // Con claves, el número cambia con el tiempo y el dibujo lo sigue.
  const prop = props.find((p) => p.id === 'anim.0.scaleX')!
  const keyed = { ...title, propKeys: { 'anim.0.scaleX': { keys: [[0, 1], [2, 3]] as [number, number][] } } }
  assert.equal(titleAt(keyed, 1).animators![0].scaleX, 2)
  assert.deepEqual(withValue(clip, prop, 2.5).title!.animators![0].scaleX, 2.5)
  // Una forma o una pieza también las ofrece.
  const shape = clipOf({ ...text(), shape: { kind: 'rect', width: 0.3, height: 0.3 }, animators: [{ unit: 'all', rotate: 90 }] })
  assert.ok(propsFor(shape).some((p) => p.id === 'anim.0.rotate'))
})

test('las claves de los animadores siguen a su animador al copiarlo, moverlo o quitarlo', () => {
  const keys = { 'anim.0.offset': { keys: [[0, 0]] }, 'anim.1.y': { keys: [[0, 1]] }, size: { keys: [[0, 0.1]] } } as never
  const copied = remapAnimatorKeys(keys, 0, 'copy')!
  assert.deepEqual(Object.keys(copied).sort(), ['anim.0.offset', 'anim.1.offset', 'anim.2.y', 'size'])
  assert.notEqual(copied['anim.0.offset' as 'size'], copied['anim.1.offset' as 'size'])
  const swapped = remapAnimatorKeys(keys, 0, 'swap', 1)!
  assert.deepEqual(Object.keys(swapped).sort(), ['anim.0.y', 'anim.1.offset', 'size'])
  const removed = remapAnimatorKeys(keys, 0, 'remove')!
  assert.deepEqual(Object.keys(removed).sort(), ['anim.0.y', 'size'])
  assert.equal(remapAnimatorKeys({ 'anim.0.offset': { keys: [[0, 0]] } } as never, 0, 'remove'), undefined)
})

test('una forma o una pieza entra, sale y se repite como un bloque con las mismas animaciones', () => {
  const structure = { unit: 'all' as const, count: { all: 1, line: 1, word: 1, char: 1 }, of: [{ line: 0, word: 0, char: 0 }] }
  // Una entrada de letras sobre una forma la mueve entera.
  const shape = { ...text(), shape: { kind: 'rect', width: 0.3, height: 0.3 }, animIn: 'grow|char|forward', animTime: 1 } as Title
  const half = looksOf(shape, { time: 0.4, length: 4 }, structure, 0.4, true)
  assert.equal(half.pieces[0].layers.length, 1)
  assert.equal(half.pieces[0].layers[0].unit, 'all')
  assert.ok(half.pieces[0].layers[0].state.scale < 1)
  // Un animador de letras sobre un bloque cuenta como un solo trozo.
  const block = looksOf({ ...shape, animIn: undefined, animators: [{ unit: 'char', rotate: 45 }] }, undefined, structure, 0, true)
  assert.ok(Math.abs(block.pieces[0].layers[0].state.rotate - Math.PI / 4) < 1e-9)
  // Y se nota que se mueve para repintarla solo cuando toca.
  assert.equal(ownMoves(shape, 0.4, 4), true)
  assert.equal(ownMoves(shape, 2, 4), false)
})

test('un texto con entrada, salida y bucle conserva lo que tenía cuando se pasa a números', () => {
  const t = text({ animIn: 'grow|word|forward', animOut: 'blur|char|reverse', animLoop: 'wave' })
  assert.ok(expressMotion(t.animIn, 'in'))
  assert.ok(expressMotion(t.animOut, 'out'))
  assert.ok(expressLoop(t.animLoop))
  // Cada una se pasa por separado y las demás se quedan.
  assert.ok(motionOf(t.animIn) && motionOf(t.animOut))
  assert.ok(MOTIONS.length > 1000)
})

test('los ajustes de letras tienen versión para salir y se llaman distinto', () => {
  const sweeping = ANIMATOR_PRESETS.filter((p) => p.sweep)
  assert.ok(sweeping.length >= 15)
})

test('toda capa con título ofrece entrada, salida y bucle de texto y animadores, esté o no ya animada', () => {
  const graphic = { ...text(), graphic: { kind: 'tx-wave' } } as Title
  const shape = { ...text(), shape: { kind: 'rect', width: 0.3, height: 0.3 } } as Title
  const layers: [string, Title][] = [
    ['texto', text()],
    ['texto que ya viene animado', text({ animIn: 'grow|char|forward', animators: [{ unit: 'char', alpha: 0 }] })],
    ['forma', shape],
    ['pieza de texto animado', graphic],
  ]
  for (const [name, title] of layers) {
    const slots = slotsOf(clipOf(title))
    assert.equal(slots.textMotion, true, name)
    assert.equal(slots.animators, true, name)
    assert.equal(slots.clipMotion, true, name)
    assert.equal(slots.keyframes, true, name)
    assert.equal(slots.asBlock, Boolean(title.shape || title.graphic), name)
  }
  // Una capa de efectos solo mueve la imagen de debajo; un clip compuesto no se anima por dentro; una cámara tiene lo suyo.
  assert.deepEqual(slotsOf({ ...newClip(ADJUSTMENT, 3) }), { textMotion: false, asBlock: false, animators: false, clipMotion: true, keyframes: false })
  assert.equal(slotsOf({ ...newClip('a', 3), inner: { clips: [], items: [] } } as never).clipMotion, false)
  assert.equal(slotsOf({ ...newClip('a', 3), cam: true } as never).clipMotion, false)
  assert.equal(slotsOf(undefined).keyframes, false)
})
