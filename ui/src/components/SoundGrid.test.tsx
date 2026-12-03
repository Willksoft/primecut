/**
 * Pruebas del catálogo de sonidos remotos: se ven sin descargar, se bajan de uno en uno
 * y «Descargar todo» pide en tandas de 20 con refresco de la biblioteca.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { platform, type LibrarySound, type RemoteSound } from '../platform'
import { SoundGrid } from './SoundGrid'

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => {
  vi.spyOn(platform, 'soundLibrary').mockResolvedValue({ folder: '', sounds: [] })
  vi.spyOn(platform, 'remoteSounds').mockResolvedValue({ sounds: [], error: null })
})

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.restoreAllMocks()
})

async function render(): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<SoundGrid filter="" project={null} projectCount={0} />))
  return host
}

/** Deja correr las promesas y los efectos pendientes. */
async function settle(times = 8): Promise<void> {
  for (let i = 0; i < times; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

const exact = (element: HTMLElement, text: string) =>
  [...element.querySelectorAll('button')].find((button) => button.textContent?.trim() === text)

const contains = (element: HTMLElement, text: string) =>
  [...element.querySelectorAll('button')].find((button) => button.textContent?.includes(text))

const track = (index: number, group = 'Cinematic Booms', bytes = 71234): RemoteSound => ({
  id: `01 ${group}/Boom ${String(index).padStart(3, '0')}.mp3`,
  group,
  name: `Boom ${String(index).padStart(3, '0')}`,
  bytes,
})

describe('SoundGrid remoto', () => {
  test('sin catálogo no enseña nada remoto', async () => {
    const element = await render()
    await settle()
    expect(element.querySelectorAll('.remote-sound').length).toBe(0)
    expect(element.textContent).not.toContain('Descargar')
  })

  test('con catálogo enseña los sonidos remotos en su categoría', async () => {
    vi.mocked(platform.remoteSounds).mockResolvedValue({ sounds: [track(1), { ...track(2), bytes: 5000 }], error: null })
    const element = await render()
    await settle()
    expect(element.textContent).toContain('Boom 001')
    expect(element.textContent).toContain('Boom 002')
    expect(element.textContent).toContain('Cinematic Booms')
    expect(element.querySelectorAll('.remote-sound').length).toBe(2)
  })

  test('descargar pide el id y refresca la biblioteca', async () => {
    const sound = track(1)
    const downloaded: LibrarySound = { path: 'C:/sonidos/Cinematic Booms/Boom 001.mp3', name: 'Boom 001', group: 'Cinematic Booms' }
    vi.mocked(platform.remoteSounds).mockResolvedValue({ sounds: [sound], error: null })
    vi.mocked(platform.soundLibrary)
      .mockResolvedValueOnce({ folder: 'C:/sonidos', sounds: [] })
      .mockResolvedValue({ folder: 'C:/sonidos', sounds: [downloaded] })
    const download = vi.spyOn(platform, 'soundDownload').mockResolvedValue({ paths: [downloaded.path], failed: [] })

    const element = await render()
    await settle()
    const button = exact(element, 'Descargar')
    expect(button).toBeTruthy()
    await act(async () => button!.click())
    await settle()

    expect(download).toHaveBeenCalledWith([sound.id])
    expect(platform.soundLibrary).toHaveBeenCalledTimes(2)
    expect(element.querySelectorAll('.remote-sound').length).toBe(0)
    expect(element.textContent).toContain('Boom 001')
  })

  test('«Descargar todo» pide en tandas de 20', async () => {
    const sounds = Array.from({ length: 45 }, (_, i) => track(i + 1, 'Impactos'))
    vi.mocked(platform.remoteSounds).mockResolvedValue({ sounds, error: null })
    const download = vi.spyOn(platform, 'soundDownload').mockResolvedValue({ paths: [], failed: [] })

    const element = await render()
    await settle()
    const button = contains(element, 'Descargar todo')
    expect(button).toBeTruthy()
    await act(async () => button!.click())
    await settle(16)

    expect(download).toHaveBeenCalledTimes(3)
    expect(download.mock.calls.map(([ids]) => ids.length)).toEqual([20, 20, 5])
  })
})
