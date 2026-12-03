/** Nombres y colores de las tarjetas y de las pistas, con deshacer; y una orden sin videos. */
import { afterEach, describe, expect, test } from 'vitest'
import { addAdjustment, commands } from '../commands'
import { ADJUSTMENT } from '../model/fx'
import { isBase } from '../model/gaps'
import { namedTrack } from '../model/connected'
import { newClip } from '../model/timeline'
import { get, renameTrack, setTrackColor, undo, useStore } from '../store'

const clip = () => ({ ...newClip('m1', 4), name: undefined, tag: undefined })

const reset = () =>
  useStore.setState({ clips: [], items: [], tracks: {}, selection: [], past: [], future: [], media: {}, order: [] })

afterEach(reset)

describe('Nombre y color', () => {
  test('renombrar un elemento es un solo paso de deshacer', () => {
    const item = clip()
    useStore.setState({ clips: [item], selection: [item.id] })
    commands.renameClip(item.id, '  Toma buena  ')
    expect(get().clips[0].name).toBe('Toma buena')
    undo()
    expect(get().clips[0].name).toBeUndefined()
  })

  test('el color de tarjeta se pone, se quita y se deshace', () => {
    const item = clip()
    useStore.setState({ clips: [item], selection: [item.id] })
    commands.setTag(new Set([item.id]), 'azul')
    expect(get().clips[0].tag).toBe('azul')
    undo()
    expect(get().clips[0].tag).toBeUndefined()
    commands.setTag(new Set([item.id]), 'rosa')
    commands.setTag(new Set([item.id]), undefined)
    expect(get().clips[0].tag).toBeUndefined()
  })

  test('las pistas guardan su nombre y su color y vuelven con Deshacer', () => {
    renameTrack(1, 'Música')
    expect(namedTrack(get().tracks, 1)).toBe('Música')
    undo()
    expect(namedTrack(get().tracks, 1)).toBe('Pista 1')
    setTrackColor(1, 'verde')
    expect(get().tracks[1].color).toBe('verde')
    undo()
    expect(get().tracks[1]?.color).toBeUndefined()
  })
})

describe('Sin videos', () => {
  test('una capa de efectos pone antes el lienzo', () => {
    reset()
    addAdjustment({})
    const state = get()
    expect(state.clips.length).toBeGreaterThan(0)
    expect(state.clips.every(isBase)).toBe(true)
    expect(state.items).toHaveLength(1)
    expect(state.items[0].mediaId).toBe(ADJUSTMENT)
  })
})
