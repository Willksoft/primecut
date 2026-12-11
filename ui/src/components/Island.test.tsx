/** La isla de la cabecera: reposo, tareas en marcha, lista con cancelar y «Terminado». */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Island } from './Island'
import { useIslandShown } from '../islandSpace'
import { platform } from '../platform'
import { dismiss, notify, useStore } from '../store'
import { Toaster } from './Toaster'

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
  useStore.setState({ toasts: [], dialog: null, progress: null, progressSince: 0, cutting: {}, recording: false })
})

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.useRealTimers()
  vi.restoreAllMocks()
  useStore.setState({ toasts: [], progress: null, cutting: {} })
})

/** Lo que ve la cabecera: si la isla se está tragando los iconos. */
function Swallowed() {
  return <i data-tragada={useIslandShown() ? 'si' : 'no'} />
}

async function mount(): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<header className="bar"><Island room /><Swallowed /></header>))
  return host
}

const island = (element: HTMLElement) => element.querySelector<HTMLElement>('.isla')!

describe('Island', () => {
  test('sin actividad no hay nada que ver ni que abrir', async () => {
    const element = await mount()
    expect(island(element).dataset.estado).toBe('rest')
    expect(island(element).textContent).toBe('')
    expect(element.querySelector('button.isla-cabeza')).toBeNull()
    expect(element.querySelector<HTMLElement>('i')!.dataset.tragada).toBe('no')
  })

  test('mientras hay actividad se traga los iconos y al acabar los suelta', async () => {
    const element = await mount()
    const swallowed = () => element.querySelector<HTMLElement>('i')!.dataset.tragada
    await act(async () => useStore.setState({ progress: 0.4, progressSince: Date.now() }))
    expect(swallowed()).toBe('si')
    await act(async () => useStore.setState({ progress: null }))
    // Con el «Terminado» sigue a la vista; al retirarse suelta los iconos.
    expect(swallowed()).toBe('si')
    await act(async () => void vi.advanceTimersByTime(2100))
    expect(swallowed()).toBe('no')
  })

  test('al exportar enseña el avance y se abre un momento al empezar', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.4, progressSince: Date.now() }))
    expect(island(element).dataset.estado).toBe('active')
    expect(island(element).textContent).toContain('Exportando')
    expect(island(element).textContent).toContain('40 %')
    expect(island(element).dataset.abierta).toBe('si')
    // Pasado el momento, se queda cerrada.
    await act(async () => void vi.advanceTimersByTime(2600))
    expect(island(element).dataset.abierta).toBe('no')
  })

  test('con varias tareas, cerrada la primera con su nombre y las demás como iconos; abierta, todas con su nombre', async () => {
    const element = await mount()
    await act(async () => {
      useStore.setState({ progress: 0.25, progressSince: Date.now() })
      notify('Pasando el sonido por los plugins. Puedes seguir editando.', { kind: 'busy', key: 'vst' })
    })
    await act(async () => void vi.advanceTimersByTime(2600))
    expect(element.querySelectorAll('.isla .isla-seg')).toHaveLength(2)
    expect(element.querySelectorAll('.isla .isla-seg .isla-texto')).toHaveLength(1)
    expect(element.querySelector('.isla .isla-seg.chip')?.getAttribute('title')).toContain('Pasando el sonido por los plugins')
    await act(async () => element.querySelector<HTMLButtonElement>('button.isla-cabeza')!.click())
    expect(island(element).dataset.abierta).toBe('si')
    const names = [...element.querySelectorAll('.isla .isla-seg .isla-texto')].map((name) => name.textContent)
    expect(names).toHaveLength(2)
    expect(names[1]).toContain('Pasando el sonido por los plugins')
    expect(names[1]).not.toContain('Puedes seguir editando')
  })

  test('la altura no cambia: abierta o cerrada es una sola fila', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.25, progressSince: Date.now() }))
    expect(element.querySelector('.isla-detalle')).toBeNull()
    expect(element.querySelectorAll('.isla .isla-contenido')).toHaveLength(1)
  })

  test('«Cancelar» para la exportación y no deja «Terminado»', async () => {
    const cancel = vi.spyOn(platform, 'cancelExport').mockImplementation(() => {})
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.3, progressSince: Date.now() }))
    await act(async () => void vi.advanceTimersByTime(2600))
    await act(async () => element.querySelector<HTMLButtonElement>('button.isla-cabeza')!.click())
    await act(async () => element.querySelector<HTMLButtonElement>('.isla-cancelar')!.click())
    expect(cancel).toHaveBeenCalledOnce()
    await act(async () => useStore.setState({ progress: null }))
    expect(island(element).dataset.estado).toBe('rest')
  })

  test('al acabar deja «Terminado» y luego vuelve a reposo', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.9, progressSince: Date.now() }))
    await act(async () => useStore.setState({ progress: null }))
    expect(island(element).dataset.estado).toBe('done')
    expect(island(element).textContent).toContain('Terminado')
    await act(async () => void vi.advanceTimersByTime(2100))
    expect(island(element).dataset.estado).toBe('rest')
  })

  test('si lo que acabó dejó un error, lo cuenta su aviso y la isla se retira', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.5, progressSince: Date.now() }))
    await act(async () => {
      notify('No se pudo exportar', { kind: 'error' })
      useStore.setState({ progress: null })
    })
    expect(island(element).dataset.estado).toBe('rest')
    expect(useStore.getState().toasts).toHaveLength(1)
  })

  test('un resultado corto sale en la isla y no se repite en la esquina', async () => {
    const element = await mount()
    await act(async () => notify('Pasando el sonido por los plugins.', { kind: 'busy', key: 'vst' }))
    await act(async () => {
      dismiss('vst')
      notify('Plugins aplicados. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
    })
    expect(island(element).dataset.estado).toBe('done')
    expect(island(element).textContent).toContain('Plugins aplicados. Ctrl+Z vuelve a como estaba')
    expect(useStore.getState().toasts).toHaveLength(0)
    await act(async () => void vi.advanceTimersByTime(4100))
    expect(island(element).dataset.estado).toBe('rest')
  })

  test('un resultado con botón se queda en su aviso y la isla no lo repite', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.9, progressSince: Date.now() }))
    await act(async () => {
      notify('«Video» exportado en 12 s', { kind: 'success', action: { label: 'Ver en carpeta', run: () => {} } })
      useStore.setState({ progress: null })
    })
    expect(island(element).dataset.estado).toBe('rest')
    expect(useStore.getState().toasts).toHaveLength(1)
  })

  test('lo que está en marcha sale en la isla y no en la esquina', async () => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root!.render(<><Island room /><Toaster /></>))
    await act(async () => {
      useStore.setState({ cutting: { a: 0.2 } })
      notify('Quitando el fondo de la persona. Tarda unos minutos; puedes seguir editando.', { kind: 'busy', key: 'cutout' })
    })
    expect(host.querySelectorAll('.isla .isla-seg')).toHaveLength(1)
    expect(host.querySelector('.toast')).toBeNull()
  })

  test('«Cancelar» también para lo que se puede cancelar desde su aviso', async () => {
    const stop = vi.fn()
    const element = await mount()
    await act(async () => notify('Prerenderizando el tramo: 40 %.', { kind: 'busy', key: 'prerender', action: { label: 'Cancelar', run: stop } }))
    await act(async () => element.querySelector<HTMLButtonElement>('.isla-cancelar')!.click())
    expect(stop).toHaveBeenCalledOnce()
  })

  test('muchos avisos seguidos no quitan lo que está en marcha', async () => {
    const element = await mount()
    await act(async () => notify('Procesando el sonido.', { kind: 'busy', key: 'sound' }))
    await act(async () => {
      for (let i = 0; i < 6; i++) notify(`Aviso ${i}`)
    })
    expect(island(element).dataset.estado).toBe('active')
    expect(useStore.getState().toasts).toHaveLength(5)
  })

  test('Esc cierra la lista abierta', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.3, progressSince: Date.now() }))
    await act(async () => void vi.advanceTimersByTime(2600))
    await act(async () => element.querySelector<HTMLButtonElement>('button.isla-cabeza')!.click())
    expect(island(element).dataset.abierta).toBe('si')
    await act(async () => void document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(island(element).dataset.abierta).toBe('no')
  })

  test('mientras graba la voz lo dice', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ recording: true }))
    expect(island(element).dataset.estado).toBe('recording')
    expect(island(element).textContent).toContain('Grabando')
  })
})
