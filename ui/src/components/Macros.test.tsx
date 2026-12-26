import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { commands } from '../commands'
import { removeMacro, runMacro, startMacro, stopMacro } from '../macros'
import { addMacros, useMacros } from '../myMacros'
import type { Item } from '../model/connected'
import type { Clip } from '../model/timeline'
import { styled } from '../model/title'
import { beginChange, commit, player, useStore } from '../store'

const title = (id: number, at: number, text: string): Item => ({ id, mediaId: 'title', from: 0, to: 3, volume: 1, muted: false, at, lane: 1, title: styled('lower', text) })
const base = (): Clip => ({ id: 900, mediaId: '', from: 0, to: 30, volume: 1, muted: true, canvas: 30 })
const layer = (id: number) => useStore.getState().items.find((i) => i.id === id)!

beforeEach(() => {
  vi.spyOn(player, 'seek').mockImplementation((time: number) => {
    player.time = time
  })
  player.time = 0
  useStore.setState({ clips: [base()], items: [title(901, 0, 'Uno'), title(902, 5, 'Dos'), title(903, 10, 'Tres')], selection: [901], past: [], future: [], toasts: [], tracks: {} })
})
afterEach(() => {
  stopMacro()
  for (const macro of useMacros.getState().list) removeMacro(macro.id)
  vi.restoreAllMocks()
})

/** Como un deslizador del panel: muchos cambios y un solo paso de historial. */
function drag(id: number, sizes: number[]) {
  const done = beginChange()
  for (const size of sizes) commands.setTitle(new Set([id]), { size })
  done()
}

test('lo grabado en una capa se repite en otra, con un solo deshacer', async () => {
  startMacro()
  drag(901, [0.1, 0.2, 0.3])
  commands.setTitle(new Set([901]), { color: '#ff0000' })
  commit(useStore.getState().clips, { items: useStore.getState().items.map((i) => (i.id === 901 ? { ...i, opacity: 0.5 } : i)) })
  const made = stopMacro('Rojo')!
  expect(made.steps).toHaveLength(1)
  useStore.setState({ selection: [902] })
  const before = layer(902)
  const depth = useStore.getState().past.length
  expect(await runMacro(made.id)).toBe(true)
  expect(layer(902).title!.size).toBe(0.3)
  expect(layer(902).opacity).toBe(0.5)
  expect(layer(902).title!.text).toBe('Dos')
  expect(layer(903).opacity).toBeUndefined()
  expect(useStore.getState().past).toHaveLength(depth + 1)
  commands.undo()
  expect(layer(902)).toBe(before)
})

test('con varias capas elegidas se usa en cada una, también lo que corta', async () => {
  player.time = 1
  startMacro()
  commands.split()
  commands.duplicate()
  const made = stopMacro()!
  expect(made.steps.map((s) => (s.do === 'order' ? s.name : s.do))).toContain('split')
  commands.undo()
  commands.undo()
  useStore.setState({ selection: [902] })
  player.time = 6
  await runMacro(made.id)
  expect(useStore.getState().items.filter((i) => i.title!.text === 'Dos').length).toBeGreaterThan(1)

  const color = (() => {
    useStore.setState({ selection: [901] })
    startMacro()
    drag(901, [0.44])
    return stopMacro()!
  })()
  useStore.setState({ selection: [901, 903] })
  await runMacro(color.id)
  expect([layer(901).title!.size, layer(903).title!.size]).toEqual([0.44, 0.44])
})

test('deshacer mientras se graba quita ese paso y rehacer lo devuelve', () => {
  startMacro()
  drag(901, [0.2])
  drag(901, [0.4])
  commands.undo()
  expect(useMacros.getState().steps).toBe(1)
  commands.redo()
  expect(useMacros.getState().steps).toBe(2)
  commands.undo()
  const made = stopMacro()!
  expect(JSON.stringify(made.steps)).toContain('0.2')
  expect(JSON.stringify(made.steps)).not.toContain('0.4')
})

test('sin cambios no se guarda nada y sin clip elegido lo pide', async () => {
  startMacro()
  expect(stopMacro()).toBeUndefined()
  expect(useMacros.getState().list).toHaveLength(0)
  startMacro()
  drag(901, [0.2])
  const made = stopMacro()!
  useStore.setState({ selection: [] })
  expect(await runMacro(made.id)).toBe(false)
  expect(useStore.getState().toasts.at(-1)?.text).toContain('Elige primero')
})

test('los macros de un archivo se suman una sola vez, y lo que no lo es se ignora', () => {
  useMacros.setState({ list: [] })
  const one = { id: 'a', name: 'Uno', steps: [{ do: 'order', name: 'duplicate' }] }
  expect(addMacros([one, { nada: 1 }])).toBe(1)
  expect(addMacros([one])).toBe(0)
  expect(addMacros('texto')).toBe(0)
  expect(useMacros.getState().list.map((m) => m.name)).toEqual(['Uno'])
})
