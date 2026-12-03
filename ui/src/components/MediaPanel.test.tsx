import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { newClip } from '../model/timeline'
import type { MediaDto } from '../platform'
import { usePrefs } from '../preferences'
import { useStore, type Media } from '../store'
import { MediaPanel } from './MediaPanel'

let root: Root | null = null
let host: HTMLElement | null = null

const dto = (over: Partial<MediaDto>): MediaDto => ({
  id: 'm1',
  name: 'toma.mp4',
  path: 'C:/videos/toma.mp4',
  size: 1_000_000,
  duration: 8,
  width: 1920,
  height: 1080,
  codec: 'h264',
  fps: 30,
  hasAudio: true,
  videoStart: 0,
  audioOnly: false,
  previewUrl: null,
  previewSize: 0,
  preparing: null,
  peaksUrl: null,
  exportProblem: null,
  signature: '1920x1080',
  error: null,
  ...over,
})

interface FileSpec {
  id: string
  info: Partial<MediaDto>
}

function put(files: FileSpec[]): void {
  const media: Record<string, Media> = {}
  for (const file of files) media[file.id] = { info: dto({ id: file.id, ...file.info }) }
  useStore.setState({
    media,
    order: files.map((file) => file.id),
    clips: [],
    items: [],
    selection: [],
    activeMedia: null,
  })
}

const names = (): (string | null)[] => [...host!.querySelectorAll('.media-item .media-name')].map((name) => name.textContent)

const card = (name: string): HTMLElement =>
  [...host!.querySelectorAll<HTMLElement>('.media-item')].find((item) => item.querySelector('.media-name')?.textContent === name)!

async function mount(): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<MediaPanel />))
  return host
}

async function pick(dropdown: string, option: string): Promise<void> {
  const button = [...host!.querySelectorAll<HTMLButtonElement>('.dropdown')].find((one) => one.getAttribute('aria-label')?.startsWith(`${dropdown}:`))!
  await act(async () => button.click())
  const choice = [...document.querySelectorAll<HTMLButtonElement>('.dropdown-list [role="option"]')].find(
    (one) => one.querySelector('span')?.textContent === option,
  )!
  await act(async () => choice.click())
}

async function search(text: string): Promise<void> {
  const input = host!.querySelector<HTMLInputElement>('input[type="search"]')!
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  await act(async () => {
    setter.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

beforeEach(() => {
  usePrefs.setState({ mediaView: 'grid', mediaOrder: 'added' })
})

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  useStore.setState({ media: {}, order: [], clips: [], items: [], selection: [], activeMedia: null })
  usePrefs.setState({ mediaView: 'grid', mediaOrder: 'added' })
})

describe('el panel de medios', () => {
  test('cuenta los archivos y deja fuera los recortes de «Quitar fondo»', async () => {
    put([
      { id: 'a', info: { name: 'Plano.mp4' } },
      { id: 'b', info: { name: 'Voz.m4a', audioOnly: true, duration: 0.3, codec: 'mp4a' } },
      { id: 'c', info: { name: 'Retrato.png', image: true, width: 4032, height: 3024 } },
      { id: 'd', info: { name: 'Plano - fondo 0123456789.mp4' } },
    ])
    await mount()
    expect(host!.querySelector('.module-count')?.textContent).toBe('3')
    expect(names()).toEqual(['Plano.mp4', 'Voz.m4a', 'Retrato.png'])
  })

  test('filtra por tipo y vuelve a todos', async () => {
    put([
      { id: 'a', info: { name: 'Plano.mp4' } },
      { id: 'b', info: { name: 'Voz.m4a', audioOnly: true, duration: 3, codec: 'mp4a' } },
      { id: 'c', info: { name: 'Retrato.png', image: true, width: 4032, height: 3024 } },
    ])
    await mount()
    await pick('Filtros', 'Audios')
    expect(names()).toEqual(['Voz.m4a'])
    await pick('Filtros', 'Fotos')
    expect(names()).toEqual(['Retrato.png'])
    await pick('Filtros', 'Todos')
    expect(names()).toHaveLength(3)
  })

  test('ordena por nombre', async () => {
    put([
      { id: 'a', info: { name: 'Zeta.mp4' } },
      { id: 'b', info: { name: 'alfa.mp4' } },
      { id: 'c', info: { name: 'Beta.mp4' } },
    ])
    await mount()
    await pick('Orden', 'Nombre')
    expect(names()).toEqual(['alfa.mp4', 'Beta.mp4', 'Zeta.mp4'])
  })

  test('enseña la duración corta con coma', async () => {
    put([{ id: 'a', info: { name: 'Corto.m4a', audioOnly: true, duration: 0.3, codec: 'mp4a' } }])
    await mount()
    const one = card('Corto.m4a')
    expect(one.querySelector('.poster b')?.textContent).toBe('0,3 s')
    expect(one.querySelector('.media-data')?.textContent).toBe('Audio · 0,3 s')
  })

  test('marca «En uso» lo que ya está en el timeline', async () => {
    put([
      { id: 'a', info: { name: 'Dentro.mp4' } },
      { id: 'b', info: { name: 'Fuera.mp4' } },
    ])
    useStore.setState({ clips: [newClip('a', 8)] })
    await mount()
    expect(card('Dentro.mp4').querySelector('.media-use')?.textContent).toBe('En uso')
    expect(card('Fuera.mp4').querySelector('.media-use')).toBeNull()
  })

  test('cambia a lista y quita los filtros cuando no hay resultados', async () => {
    put([
      { id: 'a', info: { name: 'Plano.mp4' } },
      { id: 'b', info: { name: 'Voz.m4a', audioOnly: true, duration: 3, codec: 'mp4a' } },
    ])
    await mount()
    await act(async () => host!.querySelector<HTMLButtonElement>('button[aria-label="Lista"]')!.click())
    expect(host!.querySelector('ul')?.className).toBe('media-list')

    await search('no existe')
    expect(host!.querySelector('.media-empty p')?.textContent).toContain('No hay medios')
    await act(async () => [...host!.querySelectorAll<HTMLButtonElement>('button')].find((one) => one.textContent === 'Quitar filtros')!.click())
    expect(names()).toEqual(['Plano.mp4', 'Voz.m4a'])
  })
})
