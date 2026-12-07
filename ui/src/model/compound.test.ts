import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compose } from './compose.ts'
import { closed, COMPOUND, combine, fadeAt, flatten, group, opened, putCompound, ungroup } from './compound.ts'
import type { Item } from './connected.ts'
import { poseAt } from './keyframes.ts'
import { restore, serialize } from './project.ts'
import { duration, newClip, type Clip } from './timeline.ts'

const canvas = { width: 1920, height: 1080 }
const size = () => canvas
const item = (media: string, at: number, lane: number, seconds = 2): Item => ({ ...newClip(media, seconds), at, lane })

test('juntar principal y encima deja un solo clip que suena y se ve igual', () => {
  const clips = [newClip('a', 3), newClip('b', 4), newClip('c', 2)]
  const items = [item('t', 4, 1), item('u', 8, 2, 1)]
  const made = group(clips, items, new Set([clips[1].id, items[0].id]))!
  assert.deepEqual(made.clips.map((c) => c.mediaId), ['a', COMPOUND, 'c'])
  assert.equal(made.items.length, 1)
  assert.equal(duration(made.clips), 9)
  const flat = flatten(made.clips, made.items, {}, canvas)
  assert.deepEqual(flat.clips.map((c) => c.mediaId), ['a', 'b', 'c'])
  assert.deepEqual(flat.items.map((i) => [i.mediaId, i.at, i.lane]).sort(), [['t', 4, 1], ['u', 8, 2]])
  // Lo mismo que antes de juntar.
  const looks = (c: Clip[], i: Item[]) => compose(c, i, canvas, size).segments.map((s) => [s.duration, s.layers.map((l) => l.mediaId)])
  assert.deepEqual(looks(flat.clips, flat.items), looks(clips, items))
})

test('lo que no va seguido, o uno solo, no se junta', () => {
  const clips = [newClip('a', 3), newClip('b', 4), newClip('c', 2)]
  assert.equal(group(clips, [], new Set([clips[0].id, clips[2].id])), null)
  assert.equal(group(clips, [], new Set([clips[0].id])), null)
})

test('mover y agrandar el compuesto mueve el conjunto; recortarlo recorta lo de dentro', () => {
  const items = [{ ...item('x', 1, 1, 4), look: { x: 0.2, zoom: 0.5 } }, item('y', 2, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items.find((i) => i.mediaId === COMPOUND)!
  assert.deepEqual([compound.at, compound.to, compound.lane], [1, 4, 1])
  const moved = made.items.map((i) => (i === compound ? { ...i, look: { zoom: 0.5, y: 0.1 }, from: 1.5, to: 4 } : i))
  const flat = flatten(made.clips, moved, {}, canvas)
  const x = flat.items.find((i) => i.mediaId === 'x')!
  assert.deepEqual([x.look!.x, x.look!.y, x.look!.zoom], [0.1, 0.1, 0.25])
  assert.equal(x.from, 1.5)
  assert.ok(x.id < 0 && Math.floor(-x.id / 10_000) === compound.id)
  // La capa de arriba sigue arriba.
  assert.ok(flat.items.find((i) => i.mediaId === 'y')!.lane > x.lane)
})

test('un compuesto con claves anima a todos los de dentro', () => {
  const items = [item('x', 0, 1, 2), item('y', 0, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items[0]
  const key = (at: number, x: number) => ({ at, x, y: 0, zoom: 1, rotate: 0, opacity: 1 })
  const flat = flatten(made.clips, [{ ...compound, keys: [key(0, 0), key(2, 0.4)], keyEase: 'linear' }], {}, canvas)
  for (const child of flat.items) assert.ok(Math.abs(poseAt(child.keys!, 1, 'linear').x - 0.2) < 0.01)
  const turned = combine({ x: 0, y: 0, zoom: 2, rotate: 90, opacity: 0.5 }, { x: 0.1, y: 0, zoom: 1, rotate: 10, opacity: 1 }, canvas)
  assert.ok(Math.abs(turned.x) < 1e-9 && Math.abs(turned.y - (0.2 * 1920) / 1080) < 1e-9)
  assert.deepEqual([turned.zoom, turned.rotate, turned.opacity], [2, 100, 0.5])
})

test('lo de dentro de un compuesto que se mueve guarda sus saltos y sus pequeños movimientos', () => {
  const key = (at: number, x: number, opacity = 1) => ({ at, x, y: 0, zoom: 1, rotate: 0, opacity })
  // Una capa que salta a medio cuadro (del 30 al 31), que se desliza 2 píxeles y que se enciende sin moverse.
  const f = (n: number) => n / 60
  const jumping = { ...item('x', 0, 1, 2), keys: [key(0, 0), key(f(30), 0), key(f(30.5), 0.3), key(f(60), 0.3 + 2 / 1920), key(f(90), 0.3 + 2 / 1920, 0), key(f(100), 0.3 + 2 / 1920, 1)], keyEase: 'linear' as const }
  const items = [jumping, item('y', 0, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items[0]
  // El compuesto quieto pero movido, y luego también con claves (que saltan en el cuadro 45).
  for (const outer of [{ ...compound, look: { x: 0.1 } }, { ...compound, keys: [key(0, 0), key(f(44.5), 0), key(f(45), 0.05)], keyEase: 'linear' as const }]) {
    const x = flatten(made.clips, [outer], {}, canvas).items.find((i) => i.mediaId === 'x')!
    const shift = (n: number) => ('look' in outer ? 0.1 : n >= 45 ? 0.05 : 0)
    for (const [n, want] of [[30, 0], [31, 0.3], [45, 0.3 + 1 / 1920], [60, 0.3 + 2 / 1920]] as const) {
      const got = poseAt(x.keys!, f(n), x.keyEase).x
      assert.ok(Math.abs(got - want - shift(n)) < 0.2 / 1920, `cuadro ${n}: ${got} en vez de ${want + shift(n)}`)
    }
    assert.ok(Math.abs(poseAt(x.keys!, f(90), x.keyEase).opacity) < 0.01 && Math.abs(poseAt(x.keys!, f(95), x.keyEase).opacity - 0.5) < 0.01)
  }
})

test('un compuesto con opacidad se funde entero: sus capas guardan sus claves y llevan la opacidad aparte', () => {
  const key = (at: number, x: number, opacity = 1) => ({ at, x, y: 0, zoom: 1, rotate: 0, opacity })
  const moving = { ...item('x', 0, 1, 2), keys: [key(0, 0), key(0.05, 0.1), key(2, 0.4)], keyEase: 'linear' as const }
  const items = [moving, item('y', 1, 2, 1)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items[0]
  // Solo se funde: las claves de cada capa quedan como estaban (no se vuelven a muestrear) y la opacidad va aparte.
  const fading = { ...compound, keys: [key(0, 0, 1), key(1, 0, 0.2), key(2, 0, 0.6)], keyEase: 'linear' as const }
  const flat = flatten(made.clips, [fading], {}, canvas)
  const [first, second] = flat.items
  assert.deepEqual(first.keys, moving.keys)
  assert.equal(first.fadeGroup?.id, compound.id)
  assert.equal(second.fadeGroup?.id, compound.id)
  assert.ok(Math.abs(fadeAt(first.fadeGroup!.keys, 0.5) - 0.6) < 0.01)
  // La segunda empieza en el segundo 1: su pista se cuenta desde ahí.
  assert.ok(Math.abs(fadeAt(second.fadeGroup!.keys, 0) - 0.2) < 0.01 && Math.abs(fadeAt(second.fadeGroup!.keys, 1) - 0.6) < 0.01)
  // compose lo pasa a las capas que dibuja el reproductor.
  const layers = compose(flat.clips, flat.items, canvas, size).segments.flatMap((s) => s.layers).filter((l) => l.mediaId !== 'a')
  assert.ok(layers.length >= 2 && layers.every((l) => l.group?.id === compound.id && l.seeThrough))
  // En el segundo 1,5 el compuesto va por 0,4: lo ve igual cada capa, empiece cuando empiece.
  const at = (l: (typeof layers)[number]) => l.group!.opacityAt(1.5 - l.at)
  assert.ok(layers.filter((l) => l.at <= 1.5).every((l) => Math.abs(at(l) - 0.4) < 0.01))
  // Opacidad fija, sin claves: también se funde entero.
  const still = flatten(made.clips, [{ ...compound, opacity: 0.5 }], {}, canvas)
  assert.ok(still.items.every((i) => i.fadeGroup && fadeAt(i.fadeGroup.keys, 0.3) === 0.5 && i.opacity === undefined))
  // Sin opacidad no hay nada aparte.
  assert.ok(flatten(made.clips, [compound], {}, canvas).items.every((i) => !i.fadeGroup))
})

test('la opacidad de un compuesto que cambia a medio cuadro cae entera en el cuadro siguiente', () => {
  // Como un video a 24 en un proyecto a 60: el compuesto empieza a medio cuadro y cada imagen se mantiene con dos
  // claves; de 0,2 pasa a 0,9 entre el cuadro 10,5 y el 11.
  const f = (n: number) => n / 60
  const key = (at: number, opacity: number) => ({ at, x: 0, y: 0, zoom: 1, rotate: 0, opacity })
  const items = [item('x', f(0.5), 1, 1), item('y', f(0.5), 2, 1)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items[0]
  const fading = { ...compound, keys: [key(0, 0.2), key(f(10), 0.2), key(f(10.5), 0.9), key(f(20), 0.9)], keyEase: 'linear' as const }
  const x = flatten(made.clips, [fading], {}, canvas).items.find((i) => i.mediaId === 'x')!
  // Desde el principio del compuesto: el cuadro 10 va 9,5 cuadros dentro y el 11, 10,5.
  assert.ok(Math.abs(fadeAt(x.fadeGroup!.keys, f(9.5)) - 0.2) < 0.001)
  assert.ok(Math.abs(fadeAt(x.fadeGroup!.keys, f(10.5)) - 0.9) < 0.001, `cuadro 11: ${fadeAt(x.fadeGroup!.keys, f(10.5))}`)
  assert.ok(Math.abs(fadeAt(x.fadeGroup!.keys, f(15)) - 0.9) < 0.001)
})

test('desagrupar devuelve lo que había y el proyecto guarda lo de dentro', () => {
  const clips = [newClip('a', 3), newClip('b', 4)]
  const items = [item('t', 4, 1)]
  const made = group(clips, items, new Set([clips[0].id, clips[1].id, items[0].id]))!
  const back = ungroup(made.clips, made.items, made.made)!
  assert.deepEqual(back.clips.map((c) => c.mediaId), ['a', 'b'])
  assert.deepEqual(back.items.map((i) => [i.mediaId, i.at, i.lane]), [['t', 4, 1]])
  const file = serialize([], made.clips, made.items, (id) => `C:/${id}.mp4`)
  assert.deepEqual([...file.media].sort(), ['C:/a.mp4', 'C:/b.mp4', 'C:/t.mp4'])
  const read = restore(file, file.media.map((path) => path.slice(3, -4)))
  assert.equal(read.clips[0].mediaId, COMPOUND)
  assert.deepEqual(read.clips[0].inner!.clips.map((c) => c.mediaId), ['a', 'b'])
  assert.deepEqual(read.clips[0].inner!.items.map((i) => [i.mediaId, i.at, i.lane]), [['t', 4, 1]])
})

test('entrar y salir sin tocar nada deja el compuesto igual, también el hecho solo de capas', () => {
  const items = [item('x', 1, 1, 4), item('y', 2, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items.find((i) => i.mediaId === COMPOUND)!
  const inside = opened(compound, newClip('negro', 3600))
  // Solo capas: dentro hay un lienzo debajo que dura lo que ellas.
  assert.deepEqual(inside.clips.map((c) => [c.mediaId, c.to, c.canvas]), [['negro', 4, 0]])
  assert.equal(closed(compound, inside.clips, inside.items), compound)
  // Unas capas que venían de pistas altas se editan desde la 1, y eso solo no cuenta como cambio.
  const high = { ...compound, inner: { clips: [], items: compound.inner!.items.map((i) => ({ ...i, lane: i.lane + 15 })) } }
  const shown = opened(high, newClip('negro', 3600))
  assert.deepEqual(shown.items.map((i) => i.lane), [1, 2])
  assert.equal(closed(high, shown.clips, shown.items), high)
})

test('lo cambiado dentro vuelve al compuesto, sin el lienzo de editar, y cambia lo que dura', () => {
  const items = [item('x', 1, 1, 4), item('y', 2, 2, 2)]
  const made = group([newClip('a', 10)], items, new Set(items.map((i) => i.id)))!
  const compound = made.items.find((i) => i.mediaId === COMPOUND)!
  const inside = opened(compound, newClip('negro', 3600))
  const longer = inside.items.map((i) => (i.mediaId === 'y' ? { ...i, at: 5 } : i))
  const next = closed(compound, inside.clips, longer)
  assert.deepEqual(next.inner!.clips, [])
  assert.deepEqual([next.from, next.to], [0, 7])
  // Sin nada dentro no se guarda un compuesto vacío.
  assert.equal(closed(compound, inside.clips, []), compound)
  const placed = putCompound(made.clips, [...made.items, item('z', 6, 1, 1)], next)
  const back = placed.items.find((i) => i.id === compound.id)!
  // Al alargarse pisa a otra capa de su pista: sube a una libre.
  assert.deepEqual([back.at, back.to, back.lane], [1, 7, 2])
})

test('un compuesto de la principal respeta su recorte al volver', () => {
  const clips = [newClip('a', 3), newClip('b', 4), newClip('c', 2)]
  const made = group(clips, [item('t', 8, 1, 1)], new Set([clips[0].id, clips[1].id]))!
  const compound = { ...made.clips[0], from: 1, to: 6 }
  const inside = opened(compound)
  const shorter = [inside.clips[0], { ...inside.clips[1], to: 1 }]
  const next = closed(compound, shorter, inside.items)
  assert.deepEqual([next.from, next.to], [1, 4])
  const placed = putCompound([compound, made.clips[1]], made.items, next)
  assert.equal(duration(placed.clips), 5)
  // Lo conectado a lo que viene detrás se adelanta con él.
  assert.ok(placed.items[0].at < made.items[0].at)
})
