/**
 * Un audio se puede colocar aunque no haya ningún video: con el timeline vacío se pone antes el lienzo.
 * (Fallaba: «Añadir» y arrastrar solo daban el aviso «Primero añade un video» y no pasaba nada.)
 */
import { afterEach, describe, expect, test } from 'vitest'
import { isBase } from '../model/gaps'
import type { MediaDto } from '../platform'
import { appendMedia, connectMedia, useStore, type Media } from '../store'

const info: MediaDto = {
  id: 'a1',
  name: 'Blick.wav',
  duration: 0.4,
  width: 0,
  height: 0,
  fps: 0,
  codec: 'pcm',
  hasAudio: true,
  audioOnly: true,
  image: false,
  path: 'C:/sonidos/Blick.wav',
  preparing: null,
  missing: false,
  error: null,
} as MediaDto

/** Un audio ya abierto: lo mínimo que mira el almacén para colocarlo. */
const audio = { info, asset: { media: { duration: 0.4, video: [], audio: [], videoConfig: null, audioConfig: null } } } as unknown as Media

const empty = () => useStore.setState({ clips: [], items: [], media: { a1: audio }, order: ['a1'], selection: [], past: [], future: [] })

afterEach(() => useStore.setState({ clips: [], items: [], media: {}, order: [], selection: [], past: [], future: [] }))

describe('Audio con el timeline vacío', () => {
  test.each([
    ['el botón Añadir (o doble clic)', () => appendMedia('a1')],
    ['soltarlo o conectarlo', () => connectMedia('a1', 0, true)],
  ])('%s lo coloca sobre el lienzo', (_, place) => {
    empty()
    place()
    const { clips, items } = useStore.getState()
    expect(clips.length).toBeGreaterThan(0)
    expect(clips.every(isBase)).toBe(true)
    expect(items.map((item) => item.mediaId)).toEqual(['a1'])
    expect(items[0].lane).toBeLessThan(0)
  })
})
