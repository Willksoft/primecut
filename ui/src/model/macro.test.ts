import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { applyPatch, applyStep, cursorStep, joined, MacroError, parseMacros, patchOf, selectStep, stepsOf, summary, type Stage, type Step, type World } from './macro.ts'
import { length, place, type Clip } from './timeline.ts'
import { styled } from './title.ts'
import { EFFECTS, FILTERS } from './fx.ts'
import { READY_MACROS } from './macro-ready.ts'
import { COMBOS, ENTRANCES } from './motion.ts'

const clip = (id: number, from = 0, to = 4, more: Partial<Clip> = {}): Clip => ({ id, mediaId: `m${id}`, from, to, volume: 1, muted: false, ...more })
const item = (id: number, at: number, lane = 1, more: Partial<Item> = {}): Item => ({ ...clip(id, 0, 2), at, lane, ...more })
const world: World = { tracks: {}, lengthOf: () => 20, has: () => true, snap: (_, t) => t }
const stage = (clips: Clip[], items: Item[] = [], selection: number[] = [], time = 0): Stage => ({ clips, items, selection, time })
const run = (from: Stage, steps: Step[]) => steps.reduce((s, step) => (step.do === 'order' ? s : applyStep(s, step, world)), from)

test('un cambio de color y tamaño se repite en otro clip sin tocar lo demás que ese tenga', () => {
  const was = clip(1, 0, 4, { look: { x: 0.2 } })
  const now = { ...was, look: { x: 0.2, zoom: 1.4 }, color: { saturation: 0.5 } }
  const found = stepsOf({ clips: [was, clip(2)], items: [], selection: [1] }, { clips: [now, clip(2)], items: [] }, 0)!
  const other = clip(3, 5, 9, { look: { y: -0.1, zoom: 0.8 }, color: { contrast: 0.3 } })
  const [done] = run(stage([other], [], [3]), found.steps).clips
  assert.deepEqual(done.look, { y: -0.1, zoom: 1.4 })
  assert.deepEqual(done.color, { contrast: 0.3, saturation: 0.5 })
  assert.equal(done.id, 3)
  assert.equal(done.from, 5)
  assert.deepEqual(summary(found.steps), ['Posición y tamaño', 'Color'])
})

test('los fotogramas clave caen en el mismo momento del otro clip', () => {
  const pose = { x: 0, y: 0, rotate: 0, opacity: 1 }
  const was = clip(1, 10, 14)
  const now = { ...was, keys: [{ ...pose, at: 10, zoom: 1 }, { ...pose, at: 11.5, zoom: 1.3 }], points: [[12, 0.5] as [number, number]] }
  const done = applyPatch(clip(2, 3, 8), patchOf(was, now)!)
  assert.deepEqual(done.keys!.map((k) => k.at), [3, 4.5])
  assert.deepEqual(done.points, [[5, 0.5]])
})

test('un efecto se añade a los que ya lleve el otro clip, y quitar uno solo quita ese', () => {
  const blur = { id: 'blur', amount: 0.5 }
  const glow = { id: 'glow', amount: 0.2 }
  const put = patchOf(clip(1), clip(1, 0, 4, { effects: [blur] }))!
  assert.deepEqual(applyPatch(clip(2, 0, 4, { effects: [glow] }), put).effects, [glow, blur])
  const off = patchOf(clip(1, 0, 4, { effects: [blur, glow] }), clip(1, 0, 4, { effects: [glow] }))!
  assert.deepEqual(applyPatch(clip(2, 0, 4, { effects: [blur] }), off).effects, undefined)
})

test('lo de un texto no convierte en texto a un video, y dos textos conservan lo suyo', () => {
  const title = styled('lower', 'Hola')
  const was = item(1, 0, 1, { mediaId: 'title', title })
  const patch = patchOf(was, { ...was, title: { ...title, size: 0.3 } })!
  const video = clip(2)
  assert.equal(applyPatch(video, patch), video)
  const other = item(3, 0, 1, { mediaId: 'title', title: styled('lower', 'Adiós') })
  assert.equal(applyPatch(other, patch).title!.text, 'Adiós')
  assert.equal(applyPatch(other, patch).title!.size, 0.3)
})

test('recortar un borde se repite en segundos y respeta lo que dura el archivo', () => {
  const found = stepsOf({ clips: [clip(1)], items: [], selection: [1] }, { clips: [clip(1, 1, 3)], items: [] }, 0)!
  const [done] = run(stage([clip(2, 0, 10)], [], [2]), found.steps).clips
  assert.deepEqual([done.from, done.to], [1, 9])
})

test('cambiar la velocidad en la principal arrastra lo que lleva encima', () => {
  const was = clip(1)
  const found = stepsOf({ clips: [was, clip(2)], items: [], selection: [1] }, { clips: [{ ...was, speed: 2 }, clip(2)], items: [] }, 0)!
  const done = run(stage([clip(5), clip(6)], [item(7, 5)], [5]), found.steps)
  assert.equal(length(done.clips[0]), 2)
  assert.equal(done.items[0].at, 3)
})

test('una capa nueva entra a la misma distancia del cursor, con su propio identificador, y queda elegida', () => {
  const text = item(9, 6, 1, { mediaId: 'title', title: styled('lower', 'Hola') })
  const found = stepsOf({ clips: [clip(1, 0, 20)], items: [], selection: [] }, { clips: [clip(1, 0, 20)], items: [text] }, 5)!
  const done = run(stage([clip(2, 0, 20)], [], [], 10), found.steps)
  assert.equal(done.items[0].at, 11)
  assert.notEqual(done.items[0].id, 9)
  assert.deepEqual(done.selection, [done.items[0].id])
  assert.throws(() => applyStep(stage([clip(2)]), found.steps[0] as Exclude<Step, { do: 'order' }>, { ...world, has: () => false }), MacroError)
})

test('mover una capa y cambiar el orden de la principal se repiten por la distancia', () => {
  const lifted = stepsOf({ clips: [clip(1, 0, 20)], items: [item(2, 1)], selection: [2] }, { clips: [clip(1, 0, 20)], items: [item(2, 2.5, 2)] }, 0)!
  const done = run(stage([clip(1, 0, 20)], [item(5, 4)], [5]), lifted.steps)
  assert.deepEqual([done.items[0].at, done.items[0].lane], [5.5, 2])
  const [a, b, c] = [clip(1), clip(2), clip(3)]
  const swapped = stepsOf({ clips: [a, b, c], items: [], selection: [1] }, { clips: [b, a, c], items: [] }, 0)!
  assert.deepEqual(run(stage([c, a, b], [], [3]), swapped.steps).clips.map((x) => x.id), [1, 3, 2])
})

test('elegir el siguiente y poner el cursor dentro del clip valen para otros clips', () => {
  const scene = { clips: [clip(1), clip(2), clip(3)], items: [] }
  const next = selectStep(scene, [1], [2], 0) as Exclude<Step, { do: 'order' }>
  assert.deepEqual(applyStep(stage(scene.clips, [], [2]), next, world).selection, [3])
  assert.throws(() => applyStep(stage(scene.clips, [], [3]), next, world), MacroError)
  // Tras dividir no queda nada elegido: el trozo se dice por el cursor.
  const half = selectStep(scene, [], [1], place(scene.clips)[1].start) as Exclude<Step, { do: 'order' }>
  assert.deepEqual(applyStep(stage(scene.clips, [], [], 8), half, world).selection, [2])
  const aim = cursorStep(scene, [2], 0, 5) as Exclude<Step, { do: 'order' }>
  assert.deepEqual(aim, { do: 'cursor', inside: 1 })
  assert.equal(applyStep(stage(scene.clips, [], [3]), aim, world).time, 9)
})

test('lo que sale de analizar un archivo no se graba, y borrar lo elegido es una orden', () => {
  assert.equal(stepsOf({ clips: [clip(1)], items: [], selection: [1] }, { clips: [clip(1, 0, 4, { mediaId: 'otro' })], items: [] }, 0), null)
  assert.deepEqual(stepsOf({ clips: [clip(1), clip(2)], items: [], selection: [2] }, { clips: [clip(1)], items: [] }, 0)!.steps, [{ do: 'order', name: 'deleteSelection' }])
})

test('los macros que trae la aplicación usan cosas que existen y dejan lo que el clip ya llevaba', () => {
  assert.equal(new Set(READY_MACROS.map((m) => m.id)).size, READY_MACROS.length)
  const known = (list: { id: string }[], id?: string) => id === undefined || list.some((x) => x.id === id)
  for (const macro of READY_MACROS) {
    const [done] = run(stage([clip(1, 2, 8, { color: { contrast: 0.3 }, look: { zoom: 1.2 } })], [], [1]), macro.steps).clips
    assert.ok(summary(macro.steps).length > 0, macro.name)
    assert.deepEqual([done.color, done.look, done.from, done.to], [{ contrast: 0.3 }, { zoom: 1.2 }, 2, 8], macro.name)
    assert.ok(known(ENTRANCES, done.motion?.in?.id) && known(ENTRANCES, done.motion?.out?.id) && known(COMBOS, done.motion?.combo?.id), macro.name)
    assert.ok(known(FILTERS, done.filter?.id) && (done.effects ?? []).every((e) => known(EFFECTS, e.id)), macro.name)
  }
  assert.deepEqual(parseMacros(JSON.stringify(READY_MACROS)), JSON.parse(JSON.stringify(READY_MACROS)))
})

test('varios ajustes seguidos quedan en un paso y lo guardado dañado se ignora', () => {
  const step = (a: Clip, b: Clip): Step => ({ do: 'change', patches: [patchOf(a, b)!] })
  const steps = joined([step(clip(1), clip(1, 0, 4, { look: { zoom: 1.1 } }))], step(clip(1, 0, 4, { look: { zoom: 1.1 } }), clip(1, 0, 4, { look: { zoom: 1.2, x: 0.1 } })))
  assert.equal(steps.length, 1)
  assert.deepEqual(run(stage([clip(4)], [], [4]), steps).clips[0].look, { zoom: 1.2, x: 0.1 })
  const good = { id: 'a', name: 'Bueno', steps }
  assert.deepEqual(parseMacros(JSON.stringify([good, { id: 'b', name: 'Malo', steps: [{ do: 'nada' }] }, 7])), JSON.parse(JSON.stringify([good])))
  assert.deepEqual(parseMacros('{'), [])
})
