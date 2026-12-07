/**
 * Pruebas del catálogo de sonidos remotos: se ven sin descargar, se bajan de uno en uno
 * y «Descargar todo» pide en tandas de 20 con refresco de la biblioteca.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { resetWaves } from '../media/waves'
import { platform, type LibrarySound, type RemoteSound } from '../platform'
import { useStore } from '../store'
import { SoundGrid } from './SoundGrid'

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => {
  resetWaves()
  vi.spyOn(platform, 'soundLibrary').mockResolvedValue({ folder: '', sounds: [] })
  vi.spyOn(platform, 'remoteSounds').mockResolvedValue({ sounds: [], error: null })
  useStore.setState({ toasts: [] })
})

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.restoreAllMocks()
})

async function render(filter = ''): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<SoundGrid filter={filter} project={null} projectCount={0} />))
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

  test('«Descargar todo» con buscador baja solo los filtrados, no toda la categoría', async () => {
    const booms = Array.from({ length: 30 }, (_, i) => track(i + 1, 'Impactos'))
    const rains: RemoteSound[] = Array.from({ length: 5 }, (_, i) => ({
      id: `01 Impactos/Rain ${String(i + 1).padStart(3, '0')}.mp3`,
      group: 'Impactos',
      name: `Rain ${String(i + 1).padStart(3, '0')}`,
      bytes: 2048,
    }))
    vi.mocked(platform.remoteSounds).mockResolvedValue({ sounds: [...booms, ...rains], error: null })
    const download = vi.spyOn(platform, 'soundDownload').mockResolvedValue({ paths: [], failed: [] })

    const element = await render('boom')
    await settle()
    expect(contains(element, 'Descargar todo (30')).toBeTruthy()
    const button = contains(element, 'Descargar todo')
    expect(button).toBeTruthy()
    await act(async () => button!.click())
    await settle(16)

    const asked = download.mock.calls.flatMap(([ids]) => ids)
    expect(asked.length).toBe(30)
    expect(asked.every((id) => id.includes('Boom'))).toBe(true)
    expect(asked.some((id) => id.includes('Rain'))).toBe(false)
  })

  test('un solo aviso por tanda aunque fallen varios sonidos', async () => {
    const sounds = Array.from({ length: 25 }, (_, i) => track(i + 1, 'Impactos'))
    vi.mocked(platform.remoteSounds).mockResolvedValue({ sounds, error: null })
    let call = 0
    vi.spyOn(platform, 'soundDownload').mockImplementation(async (ids) => {
      call++
      if (call === 1) return { paths: [], failed: ids.slice(0, 10).map((id) => ({ id, error: 'Sin conexión' })) }
      return { paths: ids, failed: [] }
    })

    const element = await render()
    await settle()
    await act(async () => contains(element, 'Descargar todo')!.click())
    await settle(16)

    expect(platform.soundDownload).toHaveBeenCalledTimes(2)
    const toasts = useStore.getState().toasts
    expect(toasts.length).toBe(1)
    expect(toasts[0].text).toBe('No se pudieron descargar 10 sonidos: Sin conexión')
    expect(toasts[0].kind).toBe('error')
    expect(toasts[0].key).toBe('sonidos-remotos')
  })

  test('si falla una tanda entera, «Descargar todo» se detiene', async () => {
    const sounds = Array.from({ length: 45 }, (_, i) => track(i + 1, 'Impactos'))
    vi.mocked(platform.remoteSounds).mockResolvedValue({ sounds, error: null })
    const download = vi.spyOn(platform, 'soundDownload').mockImplementation(async (ids) => ({
      paths: [],
      failed: ids.map((id) => ({ id, error: 'Sin conexión' })),
    }))

    const element = await render()
    await settle()
    await act(async () => contains(element, 'Descargar todo')!.click())
    await settle(16)

    expect(download).toHaveBeenCalledTimes(1)
    const toasts = useStore.getState().toasts
    expect(toasts.length).toBe(1)
    expect(toasts[0].text).toBe('No se pudieron descargar 20 sonidos: Sin conexión')
    expect(toasts[0].key).toBe('sonidos-remotos')
  })
})

const localSound = (group: string, index: number, name = `Sonido ${index}`): LibrarySound => ({
  path: `C:/sonidos/${group}/${name}.mp3`,
  name,
  group,
})

async function openMenu(element: HTMLElement): Promise<void> {
  const button = element.querySelector<HTMLButtonElement>('.menu-button')
  expect(button).toBeTruthy()
  await act(async () => button!.click())
  await settle()
}

async function menuItem(text: string): Promise<HTMLButtonElement> {
  const item = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((one) => one.textContent?.includes(text))
  expect(item).toBeTruthy()
  return item!
}

async function chooseFilter(element: HTMLElement, option: string): Promise<void> {
  const button = element.querySelector<HTMLButtonElement>('.filter-button')
  expect(button).toBeTruthy()
  await act(async () => button!.click())
  await settle(2)
  const choice = [...document.querySelectorAll<HTMLButtonElement>('.dropdown-list [role="option"]')].find((one) => one.querySelector('span')?.textContent === option)
  expect(choice).toBeTruthy()
  await act(async () => choice!.click())
  await settle(2)
}

describe('SoundGrid importar carpeta', () => {
  test('copia la carpeta, refresca la biblioteca y avisa con el resumen', async () => {
    const addFolder = vi.spyOn(platform, 'soundAddFolder').mockResolvedValue({ added: 2, skipped: 1, failed: 0, categories: 1 })

    const element = await render()
    await settle()
    await openMenu(element)
    const button = await menuItem('Importar carpeta')
    await act(async () => button.click())
    await settle()

    expect(addFolder).toHaveBeenCalledTimes(1)
    expect(platform.soundLibrary).toHaveBeenCalledTimes(2)
    const toasts = useStore.getState().toasts
    expect(toasts.length).toBe(1)
    expect(toasts[0].text).toBe('Se añadieron 2 sonidos en 1 categoría; 1 ya estaba.')
  })
})

describe('SoundGrid carga al bajar', () => {
  test('5.000 sonidos se dibujan de 100 en 100 según se baja', async () => {
    const sounds: LibrarySound[] = []
    for (let category = 1; category <= 90 && sounds.length < 5000; category++) {
      const group = `Categoría ${String(category).padStart(2, '0')}`
      for (let index = 1; index <= 56 && sounds.length < 5000; index++) sounds.push(localSound(group, index))
    }
    vi.mocked(platform.soundLibrary).mockResolvedValue({ folder: '', sounds })

    const element = await render()
    await settle()

    const sections = [...element.querySelectorAll('section')]
    expect(sections.length).toBeLessThanOrEqual(2)
    expect(element.querySelectorAll('.sound-tile').length).toBe(100)
    expect(element.textContent).toContain('Cargar más (100 de 5000)')
    expect(contains(element, 'Ver más categorías')).toBeUndefined()
  })

  test('al pedir más llegan todos y al cambiar de categoría vuelve al primer tramo', async () => {
    const sounds = Array.from({ length: 150 }, (_, i) => localSound('Cat Grande', i + 1))
    vi.mocked(platform.soundLibrary).mockResolvedValue({ folder: '', sounds })

    const element = await render()
    await settle()
    expect(element.querySelectorAll('.sound-tile').length).toBe(100)
    await act(async () => exact(element, 'Cargar más (100 de 150)')!.click())
    await settle()
    expect(element.querySelectorAll('.sound-tile').length).toBe(150)
    expect(element.querySelector('.load-more')).toBeNull()

    await chooseFilter(element, 'Cat Grande')
    expect(element.querySelectorAll('.sound-tile').length).toBe(100)
    expect(element.textContent).toContain('Cargar más (100 de 150)')
  })

  test('el buscador encuentra uno que no estaba dibujado', async () => {
    const sounds: LibrarySound[] = []
    for (let category = 1; category <= 20; category++) {
      const group = `Grupo ${category}`
      for (let index = 1; index <= 5; index++) sounds.push(localSound(group, index))
    }
    sounds.push(localSound('Grupo 90', 1, 'Aguja'))
    vi.mocked(platform.soundLibrary).mockResolvedValue({ folder: '', sounds })

    const element = await render()
    await settle()
    expect(element.textContent).not.toContain('Aguja')

    await act(async () => root?.unmount())
    host?.remove()
    const filtered = await render('aguja')
    await settle()
    expect(filtered.textContent).toContain('Aguja')
  })
})

/** Un IntersectionObserver de mentira: los cuadros se hacen visibles cuando la prueba lo pide. */
class VisibleObserver {
  static all: VisibleObserver[] = []
  root = null
  rootMargin = '0px'
  thresholds: number[] = []
  private readonly targets = new Set<Element>()

  constructor(private readonly callback: IntersectionObserverCallback) {
    VisibleObserver.all.push(this)
  }

  observe(target: Element): void {
    this.targets.add(target)
  }

  unobserve(target: Element): void {
    this.targets.delete(target)
  }

  disconnect(): void {
    this.targets.clear()
  }

  takeRecords(): IntersectionObserverEntry[] {
    return []
  }

  static show(): void {
    for (const observer of [...VisibleObserver.all]) {
      const entries = [...observer.targets].map((target) => ({ isIntersecting: true, target }) as unknown as IntersectionObserverEntry)
      if (entries.length) observer.callback(entries, observer as unknown as IntersectionObserver)
    }
  }
}

async function showVisible(): Promise<void> {
  await act(async () => {
    VisibleObserver.show()
    await new Promise((resolve) => setTimeout(resolve, 80))
  })
  await settle(4)
}

const peakBars = (value: number): string => btoa(String.fromCharCode(...new Array(85).fill(value)))

describe('SoundGrid ondas por tandas', () => {
  const original = globalThis.IntersectionObserver

  beforeEach(() => {
    VisibleObserver.all = []
    globalThis.IntersectionObserver = VisibleObserver as unknown as typeof IntersectionObserver
  })

  afterEach(() => {
    globalThis.IntersectionObserver = original
  })

  test('pide en una sola llamada las ondas de los cuadros visibles', async () => {
    const sounds = Array.from({ length: 4 }, (_, i) => localSound('Ondas', i + 1))
    vi.mocked(platform.soundLibrary).mockResolvedValue({ folder: '', sounds })
    const ask = vi.spyOn(platform, 'soundPeaks').mockImplementation(async (paths) =>
      paths.map((path, i) => ({ path, peaks: peakBars(64 + i), seconds: i + 1 })),
    )

    const element = await render()
    await settle()
    await showVisible()

    expect(ask).toHaveBeenCalledTimes(1)
    expect([...ask.mock.calls[0][0]].sort()).toEqual(sounds.map((sound) => sound.path).sort())
    expect(element.textContent).toContain('1.0 s')
    expect(element.textContent).toContain('4.0 s')
  })

  test('lo ya pedido se recuerda y no se vuelve a pedir', async () => {
    const sounds = Array.from({ length: 3 }, (_, i) => localSound('Ondas', i + 1))
    vi.mocked(platform.soundLibrary).mockResolvedValue({ folder: '', sounds })
    const ask = vi.spyOn(platform, 'soundPeaks').mockImplementation(async (paths) =>
      paths.map((path, i) => ({ path, peaks: peakBars(80), seconds: i + 3 })),
    )

    await render()
    await settle()
    await showVisible()
    expect(ask).toHaveBeenCalledTimes(1)

    await act(async () => root?.unmount())
    host?.remove()
    const again = await render()
    await settle()
    expect(again.textContent).toContain('3.0 s')

    await showVisible()
    expect(ask).toHaveBeenCalledTimes(1)
  })

  test('si falla la llamada, el cuadro queda sin onda y no se reintenta en bucle', async () => {
    const sounds = [localSound('Ondas', 1)]
    vi.mocked(platform.soundLibrary).mockResolvedValue({ folder: '', sounds })
    const ask = vi.spyOn(platform, 'soundPeaks').mockRejectedValue(new Error('sin ffmpeg'))

    const element = await render()
    await settle()
    await showVisible()

    expect(ask).toHaveBeenCalledTimes(1)
    expect(element.querySelector('.sound-tile .detail')?.textContent).toBe('Ondas')

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200))
    })
    expect(ask).toHaveBeenCalledTimes(1)
  })
})
