import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { CAMERA_PRESETS, MOVE_SECONDS, MOVING, newCamera, still } from './camera-presets.ts'
import { cameraAt, cameraPose, cameraRuns, clashes, controlling, isOn, nextCameraName, nodesOf } from './cameras.ts'
import { CHANNELS } from './channels.ts'
import { compose } from './compose.ts'
import { ADJUSTMENT } from './fx.ts'
import { CAMERA_PROPS, propsFor, propValue, trackOf } from './props.ts'
import { parse, restore, serialize } from './project.ts'
import { aim, fieldOfView, LENSES, NO_CAMERA, placeSolid, STANDARD_LENS, viewDistance } from './solid3d.ts'
import { newClip } from './timeline.ts'
import { TITLE } from './title.ts'

const flat = { z: 0, rotX: 0, rotY: 0 }
const ASPECT = 16 / 9
const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} no se parece a ${b}`)

/** Una cámara como las del timeline: encima de todo, de 0 a `to` segundos. */
const camera = (id: number, lane: number, at: number, to: number, extra: Partial<Item> = {}): Item => ({ ...newClip(ADJUSTMENT, 3600), id, to, at, lane, cam: true, ...extra })

test('con la lente estándar todo queda como antes de que hubiera lentes', () => {
  assert.equal(STANDARD_LENS, 50)
  assert.equal(viewDistance(50), 3)
  const before = placeSolid({ ...flat, z: 1.5, rotY: 20 }, [0.3, 0.6], ASPECT, NO_CAMERA)
  const after = placeSolid({ ...flat, z: 1.5, rotY: 20 }, [0.3, 0.6], ASPECT, { ...NO_CAMERA, lens: 50 })
  assert.deepEqual(before.params, after.params)
  // Lo que está en el plano 0 no cambia de tamaño sea cual sea la lente.
  for (const { mm } of LENSES) near(placeSolid(flat, [0.5, 0.5], ASPECT, { ...NO_CAMERA, lens: mm }).scale, 1)
})

test('la lente cambia la perspectiva: el campo de visión y cuánto encoge lo lejano', () => {
  const view = LENSES.map((l) => fieldOfView(l.mm))
  assert.ok(view.every((v, i) => i === 0 || v < view[i - 1]), 'más milímetros, menos campo de visión')
  assert.ok(fieldOfView(24) > 30 && fieldOfView(135) < 10)
  // Lo que está más lejos se ve más pequeño con un gran angular que con un teleobjetivo.
  const far = (mm: number) => placeSolid({ ...flat, z: 3 }, [0.5, 0.5], ASPECT, { ...NO_CAMERA, lens: mm }).scale
  assert.ok(far(24) < far(50) && far(50) < far(135))
  // Y con lo cercano pasa al revés: con el gran angular crece más.
  const close = (mm: number) => placeSolid({ ...flat, z: -1 }, [0.5, 0.5], ASPECT, { ...NO_CAMERA, lens: mm }).scale
  assert.ok(close(24) > close(50) && close(50) > close(135))
  // La inclinación de una capa se ve con la distancia de verdad: con el gran angular, más perspectiva.
  const persp = (mm: number) => placeSolid({ ...flat, rotY: 30 }, [0.5, 0.5], ASPECT, { ...NO_CAMERA, lens: mm }).persp
  assert.ok(persp(24) < persp(50) && persp(50) < persp(135))
})

test('cualquier lente absurda se queda dentro de lo posible', () => {
  assert.ok(Number.isFinite(viewDistance(0)) && viewDistance(0) > 0)
  assert.equal(viewDistance(9999), viewDistance(300))
  assert.equal(viewDistance(Number.NaN), 3)
})

test('el enfoque se cuenta igual con cualquier lente: 3 sigue siendo el plano 0', () => {
  for (const mm of [24, 50, 135]) {
    const sharp = placeSolid(flat, [0.5, 0.5], ASPECT, { ...NO_CAMERA, lens: mm, aperture: 6 }).blur
    near(sharp, 0)
    assert.ok(placeSolid({ ...flat, z: 3 }, [0.5, 0.5], ASPECT, { ...NO_CAMERA, lens: mm, aperture: 6 }).blur > 0)
  }
})

test('dos nodos: mira siempre al objetivo, ande donde ande la cámara', () => {
  const eye = { ...NO_CAMERA, x: 0.5, y: -0.2, z: 0.4 }
  // Con un nodo y sin girar, el centro de la escena se corre de sitio.
  assert.ok(Math.abs(placeSolid(flat, [0.5, 0.5], ASPECT, eye).dx) > 0.1)
  // Con dos nodos mirando al centro, el centro se queda en el centro.
  const turn = aim(eye, [0, 0, 0], ASPECT)
  const placed = placeSolid(flat, [0.5, 0.5], ASPECT, { ...eye, ...turn })
  near(placed.dx, 0)
  near(placed.dy, 0)
  // Y un objetivo a la derecha hace que mire a la derecha.
  assert.ok(aim(NO_CAMERA, [0.3, 0, 0], ASPECT).rotY > 0)
  assert.ok(aim(NO_CAMERA, [0, -0.3, 0], ASPECT).rotX > 0)
  assert.deepEqual(aim(NO_CAMERA, [0, 0, 0], ASPECT), { rotX: 0, rotY: 0 })
})

test('dos nodos desde una capa: la pose lleva el giro que sale del objetivo', () => {
  const two = camera(1, 1, 0, 4, { look: { nodes: 2, x: 0.4, goalX: 0.4 } })
  const one = camera(2, 1, 0, 4, { look: { x: 0.4, rotY: 7 } })
  assert.equal(nodesOf(two), 2)
  assert.equal(nodesOf(one), 1)
  // Mira al objetivo que está justo delante de ella: no gira.
  assert.ok(Math.abs(cameraPose(two, 0, ASPECT).rotY) < 3)
  assert.equal(cameraPose(one, 0, ASPECT).rotY, 7)
  // Si el objetivo está a la derecha de donde está, gira hacia allí.
  const right = camera(3, 1, 0, 4, { look: { nodes: 2, goalX: 0.5 } })
  assert.ok(cameraPose(right, 0, ASPECT).rotY > 10)
})

test('quién manda: la encendida de la pista más alta; apagada, no cuenta', () => {
  const low = camera(1, 1, 0, 10, { look: { z: 1 } })
  const high = camera(2, 2, 2, 4, { look: { z: 2 } })
  const items = [low, high]
  assert.equal(controlling(items, 1)?.id, 1)
  assert.equal(controlling(items, 3)?.id, 2)
  assert.equal(controlling(items, 7)?.id, 1)
  assert.equal(controlling(items, 11), undefined)
  // Apagar la de arriba devuelve el mando a la de abajo.
  const off = [low, { ...high, hidden: true }]
  assert.equal(isOn(off[1]), false)
  assert.equal(controlling(off, 3)?.id, 1)
  // Sin ninguna encendida, no hay cámara (las capas 3D usan la de siempre).
  assert.equal(cameraAt([{ ...low, hidden: true }], 1, ASPECT), null)
  assert.equal(cameraAt(items, 3, ASPECT)?.z, 2)
  // Dónde manda cada una, para marcarla «activa» en el timeline.
  const runs = cameraRuns(items)
  assert.deepEqual(runs.get(1), [[0, 2], [6, 10]])
  assert.deepEqual(runs.get(2), [[2, 6]])
  assert.deepEqual([...cameraRuns(off).keys()], [1])
  // Las que coinciden se avisan; las apagadas, no.
  assert.equal(clashes(items).length, 1)
  assert.equal(clashes(items)[0].upper.id, 2)
  assert.equal(clashes(off).length, 0)
})

test('las cámaras se llaman «Cámara 1», «Cámara 2»… sin repetir', () => {
  assert.equal(nextCameraName([]), 'Cámara 1')
  assert.equal(nextCameraName([camera(1, 1, 0, 1, { name: 'Cámara 1' }), camera(2, 2, 0, 1, { name: 'Cámara 3' })]), 'Cámara 2')
})

test('una cámara apagada no mueve las capas 3D; encendida sí', () => {
  const base = { ...newClip('v', 10), from: 0, to: 4 }
  const card = { ...newClip(TITLE, 3600), to: 4, at: 0, lane: 1, title: { text: '', x: 0.5, y: 0.5, size: 0.05, color: '#fff', box: false, bold: false, align: 'center' as const, shape: { kind: 'rect', width: 0.3, height: 0.3 } }, look: { z: 3 } }
  const size = (items: Item[]) => compose([base], items, { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 })).tracks.flat().find((l) => l.keyed)!.keyed!(1).geometry.width
  const standard = size([card as Item])
  const wide = camera(9, 2, 0, 4, { look: { lens: 24 } })
  assert.ok(size([card as Item, wide]) < standard)
  assert.equal(size([card as Item, { ...wide, hidden: true }]), standard)
  // La lente estándar es la de siempre.
  assert.equal(size([card as Item, camera(9, 2, 0, 4, { look: { lens: 50 } })]), standard)
})

test('las recetas traen claves válidas: en orden, dentro de la cámara y de lo permitido', () => {
  const ids = new Set<string>()
  for (const preset of CAMERA_PRESETS) {
    assert.ok(!ids.has(preset.id), `id repetido: ${preset.id}`)
    ids.add(preset.id)
    assert.ok(preset.name && preset.hint)
    for (const length of [MOVE_SECONDS, 12]) {
      const made = newCamera('Cámara 1', length, preset)
      for (const [name, track] of Object.entries(made.channels ?? {})) {
        assert.ok(CHANNELS.includes(name as never), `${preset.id}: propiedad desconocida ${name}`)
        const prop = CAMERA_PROPS.find((p) => p.id === name)
        assert.ok(prop, `${preset.id}: ${name} no es de cámara`)
        assert.ok(track!.keys.length >= 2)
        let before = -1
        for (const [at, value] of track!.keys) {
          assert.ok(at >= 0 && at <= length + 1e-6, `${preset.id}: clave fuera de la cámara (${at})`)
          assert.ok(at > before, `${preset.id}: claves sin orden en ${name}`)
          assert.ok(value >= prop.min - 1e-6 && value <= prop.max + 1e-6, `${preset.id}: ${name}=${value} fuera de ${prop.min}..${prop.max}`)
          before = at
        }
        assert.ok(propsFor(made).some((p) => p.id === name), `${preset.id}: ${name} no sale en el panel de propiedades de esa cámara`)
      }
      if (made.look?.lens !== undefined) assert.ok(made.look.lens >= 10 && made.look.lens <= 300)
    }
    // Se puede aplicar encima de otra receta, y dejarla quieta.
    const twice = preset.apply(newCamera('Cámara 1', 5, CAMERA_PRESETS[0]), ASPECT)
    assert.ok(twice.cam)
    assert.deepEqual(Object.keys(still(twice).channels ?? {}).filter((n) => MOVING.includes(n as never)), [])
  }
  // Cada grupo tiene sus recetas, con los de la lista del brief.
  const of = (group: string) => CAMERA_PRESETS.filter((p) => p.group === group).map((p) => p.id)
  assert.deepEqual(of('Tipos'), ['un-nodo', 'dos-nodos'])
  assert.deepEqual(of('Lentes'), ['24mm', '35mm', '50mm', '85mm', '135mm'])
  for (const id of ['empuje-final', 'empuje-paneo', 'retroceso-lento', 'dolly-acercar', 'travelling-derecha', 'orbita-derecha', 'grua-arriba', 'vertigo-clasico', 'mano-suave', 'rack-cerca-a-lejos', 'paneo-derecha']) assert.ok(of('Movimientos').includes(id), id)
  for (const id of ['retrato', 'macro', 'todo-nitido']) assert.ok(of('Profundidad de campo').includes(id), id)
})

test('las lentes ponen los milímetros; la estándar los quita', () => {
  const made = (id: string) => newCamera('Cámara 1', 5, CAMERA_PRESETS.find((p) => p.id === id))
  assert.equal(made('24mm').look?.lens, 24)
  assert.equal(made('135mm').look?.lens, 135)
  assert.equal(made('50mm').look?.lens, undefined)
  // Una lente fija pisa lo que se hubiera animado.
  const animated = newCamera('Cámara 1', 5, CAMERA_PRESETS.find((p) => p.id === 'vertigo-clasico'))
  assert.ok(trackOf(animated, CAMERA_PROPS.find((p) => p.id === 'lens')!))
  const fixed = CAMERA_PRESETS.find((p) => p.id === '85mm')!.apply(animated, ASPECT)
  assert.equal(trackOf(fixed, CAMERA_PROPS.find((p) => p.id === 'lens')!), undefined)
  assert.equal(propValue(fixed, CAMERA_PROPS.find((p) => p.id === 'lens')!, 0), 85)
})

test('los movimientos se mueven de verdad', () => {
  const made = (id: string) => newCamera('Cámara 1', 4, CAMERA_PRESETS.find((p) => p.id === id))
  const at = (id: string, time: number) => cameraPose(made(id), time, ASPECT)
  // Dolly: se acerca; travelling: se desliza; paneo: gira.
  assert.ok(at('dolly-acercar', 4).z > at('dolly-acercar', 0).z + 1)
  assert.ok(at('travelling-derecha', 4).x > at('travelling-derecha', 0).x)
  assert.ok(at('paneo-derecha', 4).rotY > at('paneo-derecha', 0).rotY)
  assert.ok(at('grua-arriba', 4).y < at('grua-arriba', 0).y)
  // Vértigo: la lente se cierra y lo del centro no cambia de tamaño.
  assert.ok(at('vertigo-clasico', 4).lens > at('vertigo-clasico', 0).lens)
  for (const t of [0, 2, 4]) near(placeSolid(flat, [0.5, 0.5], ASPECT, at('vertigo-clasico', t)).scale, 1)
  // Rack focus: el foco pasa de cerca a lejos con el desenfoque puesto.
  assert.ok(at('rack-cerca-a-lejos', 4).focus > at('rack-cerca-a-lejos', 0).focus)
  assert.ok(at('rack-cerca-a-lejos', 0).aperture > 0)
  // La cámara en mano tiembla, pero poco y siempre igual.
  const shake = (t: number) => at('mano-suave', t)
  assert.notEqual(shake(1).rotY, shake(1.5).rotY)
  assert.ok(Math.abs(shake(2).rotY) < 2 && Math.abs(shake(2).x) < 0.05)
  assert.deepEqual(made('mano-suave').channels, made('mano-suave').channels)
})

test('la órbita da la vuelta mirando siempre al centro', () => {
  const cam = newCamera('Cámara 1', 4, CAMERA_PRESETS.find((p) => p.id === 'orbita-derecha'))
  assert.equal(nodesOf(cam), 2)
  const start = cameraPose(cam, 0, ASPECT)
  const end = cameraPose(cam, 4, ASPECT)
  assert.ok(start.x < 0 && end.x > 0 && start.rotY > 0 && end.rotY < 0)
  for (const t of [0, 1, 2, 3, 4]) {
    const placed = placeSolid(flat, [0.5, 0.5], ASPECT, cameraPose(cam, t, ASPECT))
    near(placed.dx, 0, 1e-3)
    near(placed.dy, 0, 1e-3)
    // La capa de frente se ve de lado: ni más grande ni más pequeña de lo que debe, siempre a la misma distancia.
    near(placed.scale, 1, 1e-3)
  }
})

test('la cámara de ayer sigue igual: sin lente, sin nodos, sin objetivo', () => {
  const old = camera(1, 1, 0, 4, { look: { z: 1, rotY: 5, focus: 2, aperture: 3 } })
  const pose = cameraPose(old, 0, ASPECT)
  assert.deepEqual(pose, { x: 0, y: 0, z: 1, focus: 2, aperture: 3, lens: 50, rotX: 0, rotY: 5 })
  assert.deepEqual(propsFor(old).map((p) => p.key), ['x', 'y', 'profundidad', 'inclinacion3D', 'giro3D', 'lente', 'enfoque', 'apertura'])
  assert.deepEqual(propsFor(camera(1, 1, 0, 4, { look: { nodes: 2 } })).map((p) => p.key), ['x', 'y', 'profundidad', 'objetivoX', 'objetivoY', 'objetivoZ', 'lente', 'enfoque', 'apertura'])
})

test('una cámara con todo se guarda y se recupera igual, apagada incluida', () => {
  const cam = camera(1, 1, 1, 6, {
    name: 'Cámara 2',
    hidden: true,
    look: { lens: 85, nodes: 2, goalX: 0.2, goalY: -0.1, goalZ: 1, aperture: 4, focus: 2.5 },
    channels: { goalX: { keys: [[0, 0], [2, 0.3]], ease: 'smooth' }, lens: { keys: [[0, 24], [3, 135]] }, x: { keys: [[0, -0.2], [3, 0.2]] } },
  })
  const file = parse(JSON.parse(JSON.stringify(serialize([], [], [cam], () => undefined))))
  const back = restore(file, []).items[0]
  assert.equal(back.cam, true)
  assert.equal(back.hidden, true)
  assert.equal(back.name, 'Cámara 2')
  assert.deepEqual(back.look, cam.look)
  assert.deepEqual(back.channels, cam.channels)
})

test('un proyecto de antes (sin lente ni nodos) se abre igual', () => {
  const old = camera(1, 1, 0, 4, { look: { focus: 3, aperture: 2 }, channels: { aperture: { keys: [[0, 0], [2, 4]] } } })
  const back = restore(parse(JSON.parse(JSON.stringify(serialize([], [], [old], () => undefined)))), []).items[0]
  assert.equal(back.look?.lens, undefined)
  assert.equal(back.look?.nodes, undefined)
  assert.equal(cameraPose(back, 0, ASPECT).lens, 50)
})
