import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LIBRARY, MUSIC } from './motionplans.ts'
import { buildBoard, SCENE_KINDS, sceneOf, STARTS, TRANSITION_CHOICES } from './storyboard.ts'

test('cada punto de partida monta escenas seguidas, con sus fondos y sonidos', () => {
  for (const start of STARTS) {
    const board = start.board()
    const plan = buildBoard(board, ['a', 'b'])
    const scenes = plan.items.filter((i) => i.lane === 2)
    assert.equal(scenes.length, board.scenes.length, start.id)
    let at = 0
    for (const scene of scenes) {
      assert.ok(Math.abs(scene.at - at) < 0.002, `${start.id}: hueco antes de ${scene.title!.graphic!.kind}`)
      at = scene.at + scene.to
    }
    assert.ok(Math.abs(plan.seconds - at) < 0.002)
    for (const item of plan.items) assert.ok(item.at >= 0 && item.at + item.to <= plan.seconds + 0.61, start.id)
    for (const sound of plan.sounds) {
      assert.ok(LIBRARY[sound.id], `sonido sin archivo: ${sound.id}`)
      assert.ok(sound.at >= 0 && sound.at < plan.seconds)
    }
    if (plan.music) assert.ok(MUSIC[plan.music])
  }
})

test('cualquier escena y cualquier cambio se pueden montar', () => {
  for (const [change] of TRANSITION_CHOICES) {
    const plan = buildBoard({ ratio: '9:16', theme: 'azul', pace: 'rapido', change, sounds: true, music: '', scenes: SCENE_KINDS.map((k) => sceneOf(k.kind)) })
    assert.ok(plan.seconds > 20 && plan.items.length >= SCENE_KINDS.length)
    assert.ok(plan.items.every((i) => Number.isFinite(i.at) && Number.isFinite(i.to) && i.to > 0))
  }
  // Sin sonidos no se pide ninguno.
  assert.equal(buildBoard({ ...STARTS[0].board(), sounds: false }).sounds.length, 0)
})
