import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fullPose, baked, heading } from './channels.ts'
import { madeGlass, backdropOf, GLASS_BLUR } from './glass.ts'
import { poseAt, tidyKeys } from './keyframes.ts'
import { shapedPath, smoothPaths } from './paths.ts'
import { freed, insertPoint, onEveryKey, pathAt, penOf, removePoint, toggleCurve, type PathKey } from './pen.ts'
import { deform } from './pathops.ts'
import { fromPreset, stateFor, weight } from './animators.ts'
import { dressed, MATERIAL_PRESETS, undressed } from './material-presets.ts'
import { PATH_PRESETS } from './path-presets.ts'
import { MASK } from './mask.ts'
import { ANIMATED_ENTRIES, paramsAt } from './animfx.ts'
import type { Line as PathLine } from './pathflat.ts'
import { compose } from './compose.ts'
import type { Item } from './connected.ts'
import { titleAt, trackValue } from './fxanim.ts'
import { Recorder, trimmed } from './pathflat.ts'
import { changeProp, curveProp, PROPS, propsFor, propValue, togglePropKey, withTrack } from './props.ts'
import { parse, restore, serialize } from './project.ts'
import { gap } from './gaps.ts'
import { newClip } from './timeline.ts'
import { TITLE } from './title.ts'
import { layer, shape, text } from './layered.ts'

const named = (key: string) => PROPS.find((p) => p.key === key)!
const ring = () => layer('Anillo', shape({ kind: 'circle', width: 0.4, height: 0.4 }, 0.25, 0.5, '#fff'), 0, 4, 1)

test('cada propiedad tiene sus claves y su curva, sin tocar las demás', () => {
  let item = ring()
  item = { ...item, ...togglePropKey(item, named('escalaX'), 0) } as Item
  item = { ...item, ...changeProp(item, named('escalaX'), 0.5, 0) } as Item
  item = { ...item, ...changeProp(item, named('escalaX'), 1.5, 2) } as Item
  item = { ...item, ...changeProp(item, named('giro'), 90, 0) } as Item
  assert.equal(propValue(item, named('escalaX'), 1), 1)
  assert.equal(propValue(item, named('giro'), 1), 90)
  assert.equal(item.look!.rotate, 90)
  item = { ...item, ...curveProp(item, named('escalaX'), 0, [0.9, 0, 1, 0.1]) } as Item
  assert.ok(propValue(item, named('escalaX'), 1) < 0.6, 'arranca despacio')
  assert.equal(fullPose(item, 2).scaleX, 1.5)
  // Al quitar la última clave se queda como estaba.
  item = { ...item, ...togglePropKey(item, named('escalaX'), 2) } as Item
  item = { ...item, ...togglePropKey(item, named('escalaX'), 0) } as Item
  assert.equal(item.channels, undefined)
  assert.equal(item.look!.scaleX, 0.5)
})

test('los números del dibujo cambian con el tiempo y solo se ofrecen los que valen', () => {
  let item = ring()
  item = { ...item, ...withTrack(item, named('recorteFin'), { keys: [[0, 0], [2, 1]], ease: 'linear' }) } as Item
  assert.equal(titleAt(item.title!, 1).shape!.trimEnd, 0.5)
  assert.ok(propsFor(item).some((p) => p.key === 'copias'))
  assert.ok(!propsFor(item).some((p) => p.key === 'letra'))
  const words = layer('Letras', text('Hola', 0.5, 0.5, 0.1, '#fff'), 0, 4, 1)
  assert.ok(propsFor(words).some((p) => p.key === 'letra'))
  assert.ok(!propsFor(newClip('video', 2)).some((p) => p.key === 'inclinacion'))
  assert.ok(Math.abs(trackValue({ keys: [[0, 0, [0.5, 0, 0.5, 1]], [1, 10]] }, 0.5) - 5) < 1e-4)
})

test('estirar y anclar colocan la capa alrededor de su punto', () => {
  const canvas = { width: 1920, height: 1080 }
  const base: Item = { ...ring(), look: { scaleX: 2 } }
  const main = [{ ...gap(4) }]
  const placed = compose(main, [base], canvas, () => canvas).tracks[1][0].keyed!(1).geometry
  assert.equal(placed.width, 2)
  // El centro de la forma (a la cuarta parte del ancho) no se mueve: crece desde él.
  const centre = placed.x + (0.25 - 0.5) * 2
  assert.ok(Math.abs(centre - 0.25) < 1e-6, String(centre))
  const anchored: Item = { ...ring(), look: { zoom: 2, anchorX: 0.1 } }
  const g = compose(main, [anchored], canvas, () => canvas).tracks[1][0].keyed!(1).geometry
  // El punto de anclaje (0,35) es el que se queda quieto.
  assert.ok(Math.abs(g.x + (0.35 - 0.5) * 2 - 0.35) < 1e-6)
})

test('las pistas se guardan y, donde solo hay claves, se convierten en ellas', () => {
  let item = ring()
  item = { ...item, ...withTrack(item, named('x'), { keys: [[0, 0], [4, 0.4]], ease: 'linear' }) } as Item
  item = { ...item, ...withTrack(item, named('escalaY'), { keys: [[0, 1, [0, 0, 1, 1]], [4, 2]] }) } as Item
  const data = serialize([], [gap(4)], [item], () => undefined)
  const back = restore(parse(JSON.parse(JSON.stringify(data))), [])
  assert.deepEqual(back.items[0].channels, item.channels)
  const flat = baked(item)
  assert.ok(flat.keys!.length > 100)
  assert.deepEqual(Object.keys(flat.channels!), ['scaleY'])
  assert.ok(Math.abs(fullPose(flat, 2).x - 0.2) < 1e-3)
  assert.equal(TITLE.length > 0, true)
})

const at = (t: number, x: number, y = 0) => ({ at: t, x, y, zoom: 1, rotate: 0, opacity: 1 })

test('una trayectoria curva pasa por las claves y se aparta en medio', () => {
  const [a, b] = [at(0, -0.3), at(2, 0.3)]
  const keys = [{ ...a, path: shapedPath(a, b, 'arc', 16 / 9) }, b]
  assert.equal(poseAt(keys, 0, 'linear').x, -0.3)
  assert.equal(poseAt(keys, 2, 'linear').x, 0.3)
  assert.ok(poseAt(keys, 1, 'linear').y < -0.1, 'por arriba')
  assert.ok(Math.abs(poseAt(keys, 1, 'linear').x) < 1e-9)
  assert.equal(shapedPath(a, b, 'straight', 1), undefined)
  assert.equal(tidyKeys([{ ...a, path: [1, 2] }])[0].path, undefined)
  const smooth = smoothPaths([at(0, 0), at(1, 0.2, 0.2), at(2, 0.4)])
  assert.ok(smooth[0].path && smooth[1].path && !smooth[2].path)
})

test('al orientarse gira hacia donde va, también dentro del montaje', () => {
  const canvas = { width: 1920, height: 1080 }
  const down: Item = { ...ring(), keys: [at(0, 0), at(2, 0, 0.3)], orient: true }
  assert.ok(Math.abs(heading(down, 1, canvas) - 90) < 0.5)
  const layer = compose([gap(4)], [{ ...down, motionBlur: true }], canvas, () => canvas).tracks[1][0]
  assert.equal(layer.smear, true)
  assert.ok(Math.abs(layer.keyed!(1).geometry.rotate - 90) < 0.5)
  const back = restore(parse(JSON.parse(JSON.stringify(serialize([], [gap(4)], [{ ...down, motionBlur: true }], () => undefined)))), [])
  assert.deepEqual([back.items[0].orient, back.items[0].motionBlur], [true, true])
})

test('lo que se hizo para parecer cristal desenfoca, también en proyectos de antes', () => {
  const box = shape({ kind: 'rect', width: 0.4, height: 0.2 }, 0.5, 0.5, '#ffffff2e')
  assert.equal(backdropOf(box), 0)
  assert.equal(backdropOf(madeGlass(box, 'Aviso: cristal')), GLASS_BLUR)
  assert.equal(backdropOf(madeGlass(box, 'Tarjeta')), 0)
  assert.equal(backdropOf(shape({ kind: 'rect', width: 0.4, height: 0.2, paint: 'cristal' }, 0.5, 0.5, '#ffffff')), GLASS_BLUR)
  const caption = text('Hola', 0.5, 0.5, 0.05, '#fff', { box: true, boxColor: '#ffffff', boxOpacity: 0.22 })
  assert.equal(backdropOf(madeGlass(caption, undefined)), GLASS_BLUR)
  assert.equal(backdropOf({ ...box, backdrop: 0 }), 0)
})

test('la pluma parte, quita y transforma puntos sin romper la figura', () => {
  const square = penOf({ kind: 'free', width: 1, height: 1, closed: true, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] })
  const more = insertPoint(square, 0, true)
  assert.deepEqual(more.points[1], [0, -0.5])
  assert.equal(more.points.length, 5)
  assert.equal(removePoint(more, 1).points.length, 4)
  const curved = toggleCurve(square, 0)
  assert.ok(curved.handles[0])
  assert.equal(toggleCurve(curved, 0).handles[0], null)
  const circle = freed({ kind: 'circle', width: 1, height: 1 })!
  const half = insertPoint(penOf(circle), 0, true)
  // El punto nuevo cae sobre el círculo.
  assert.ok(Math.abs(Math.hypot(...half.points[1]) - 0.5) < 0.002, String(half.points[1]))
  const both = onEveryKey([[0, square.points, square.handles], [1, square.points, square.handles, [0, 0, 1, 1]]], (p) => insertPoint(p, 0, true))
  assert.deepEqual(both.map((k) => k[1].length), [5, 5])
  assert.deepEqual(both[1][3], [0, 0, 1, 1])
  const keys: PathKey[] = [[0, [[0, 0], [1, 0]], [null, null]], [2, [[0, 1], [1, 1]], [null, null]]]
  assert.deepEqual(pathAt(keys, 1).points[0], [0, 0.5])
})

test('los deformadores cambian el trazado y la máscara y los efectos se animan', () => {
  const square = new Recorder()
  square.rect(-50, -50, 100, 100)
  // Al abultar, las esquinas se recogen y el medio de cada lado sale.
  const bloated = deform(square.lines, { bloat: 0.8 }, 100, 0)[0].points
  const corner = Math.max(...bloated.filter(([x, y]) => x > 0 && Math.abs(x - y) < 2).map((p) => Math.hypot(...p)))
  const side = Math.max(...bloated.filter(([x, y]) => x > 0 && Math.abs(y) < 2).map(([x]) => x))
  assert.ok(corner < 45 && side > 70, `${corner} ${side}`)
  const circle = new Recorder()
  circle.ellipse(0, 0, 50, 50, 0, 0, Math.PI * 2)
  assert.equal(deform(circle.lines, { wiggle: 0.05 }, 100, 0)[0].closed, true)
  assert.equal(deform(square.lines, { zigzag: 0.1, zigzagRidges: 10 }, 100, 0)[0].points.length, 20)
  assert.notDeepEqual(deform(square.lines, { wiggle: 0.1 }, 100, 0), deform(square.lines, { wiggle: 0.1 }, 100, 0.5))
  assert.ok(deform(square.lines, { roundAll: 0.2 }, 100, 0)[0].points.length > 20)

  let words = layer('Letras', text('Hola', 0.5, 0.5, 0.1, '#fff'), 0, 4, 1)
  words = { ...words, mask: { ...MASK, width: 1 } }
  const width = propsFor(words).find((p) => p.key === 'mascaraAncho')!
  words = { ...words, ...withTrack(words, width, { keys: [[0, 0], [2, 1]], ease: 'linear' }) } as Item
  const shown = compose([gap(4)], [words], { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 })).tracks[1][0]
  assert.equal(shown.mask, undefined)
  assert.equal(titleAt(shown.title!, 1).clipMask!.mask.width, 0.5)

  const effect = ANIMATED_ENTRIES[0].id
  assert.notDeepEqual(
    paramsAt(effect, 1, 1, { amountKeys: { keys: [[0, 0], [2, 1]], ease: 'linear' }, clock: { shift: 0, rate: 1 } }),
    paramsAt(effect, 1, 1),
  )
})

test('el selector de un animador reparte el cambio por el texto y se puede animar', () => {
  const ramp = { unit: 'char' as const, shape: 'up' as const, start: 0, end: 0.25, offset: 0.25 }
  assert.equal(weight(ramp, 0, 10, 0), 0)
  assert.equal(weight(ramp, 9, 10, 0), 1)
  const centre = { unit: 'char' as const, shape: 'smooth' as const, start: 0, end: 1 }
  assert.ok(weight(centre, 5, 11, 0) > weight(centre, 1, 11, 0))
  assert.equal(stateFor({ unit: 'char', alpha: 0, y: 1 }, 1).alpha, 0)
  assert.equal(stateFor({ unit: 'char', alpha: 0, y: 1 }, 0).y, 0)
  const made = fromPreset('an-rise', 0, 5)!
  let words = layer('Letras', text('Hola', 0.5, 0.5, 0.1, '#fff', { animators: [made.animator], propKeys: { 'anim.0.offset': made.offset } }), 0, 5, 1)
  assert.equal(titleAt(words.title!, 0).animators![0].offset, -0.25)
  assert.equal(titleAt(words.title!, 4).animators![0].offset, 1)
  assert.ok(propsFor(words).some((p) => p.key === 'recorrido1'))
  assert.ok(new Set(PATH_PRESETS.map((p) => p.id)).size === PATH_PRESETS.length)
  for (const preset of PATH_PRESETS) {
    const times = preset.keys(3).map((k) => k.at)
    assert.ok(times[0] >= 0 && times.at(-1)! <= 3.001 && JSON.stringify(times) === JSON.stringify([...times].sort((a, b) => a - b)), preset.id)
  }
  words = { ...words, title: dressed(words.title!, MATERIAL_PRESETS.find((p) => p.id === 'metal-cromo')!) }
  assert.equal(words.title!.material!.kind, 'metal')
  assert.equal(undressed(words.title!).material, undefined)
  assert.equal(new Set(MATERIAL_PRESETS.map((p) => p.id)).size, MATERIAL_PRESETS.length)
})

test('un trazado se mide y se recorta, también dando la vuelta', () => {
  const path = new Recorder()
  path.rect(0, 0, 10, 10)
  const length = (lines: ReturnType<typeof trimmed>) =>
    lines.reduce((sum, l) => sum + l.points.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l.points[i - 1][0], p[1] - l.points[i - 1][1]) : 0), 0), 0)
  assert.ok(Math.abs(length(trimmed(path.lines, 0, 0.25)) - 10) < 1e-6)
  const around = trimmed(path.lines, 0, 0.5, 0.75)
  assert.equal(around.length, 2)
  assert.ok(Math.abs(length(around) - 20) < 1e-6)
  assert.deepEqual(trimmed(path.lines, 0.3, 0.3), [])
  const circle = new Recorder()
  circle.ellipse(0, 0, 10, 10, 0, 0, Math.PI * 2)
  assert.ok(Math.abs(length(trimmed(circle.lines, 0, 0.5)) - Math.PI * 10) < 0.2)
  const round = new Recorder()
  round.roundRect(0, 0, 20, 10, 5)
  assert.ok(round.lines.length === 1 && round.lines[0].closed)
})

test('el cristal líquido de antes (con casi nada de desenfoque) desenfoca lo de detrás como el de ahora', async () => {
  const { materialOf, filled, LIQUID_BLUR } = await import('./material.ts')
  assert.equal(filled(materialOf('liquid')).frost, LIQUID_BLUR)
  const old = text('Hola', 0.5, 0.5, 0.1, '#fff', { material: { ...materialOf('liquid'), frost: 0.004 } })
  assert.equal(madeGlass(old, 'Texto').material?.frost, LIQUID_BLUR)
  // Lo que se ajustó a mano se respeta.
  const mine = text('Hola', 0.5, 0.5, 0.1, '#fff', { material: { ...materialOf('liquid'), frost: 0.03 } })
  assert.equal(madeGlass(mine, 'Texto').material?.frost, 0.03)
})
