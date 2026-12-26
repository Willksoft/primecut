/** La isla de la cabecera: reposo, tareas en marcha, lista con cancelar y «Terminado». */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { FloatingIsland, Island } from './Island'
import { AgentButton } from './AgentButton'
import { esperarAlSalto, saltarALaIsla, useIslandShown } from '../islandSpace'
import { activarMascota } from '../mascota'
import { platform } from '../platform'
import { dismiss, notify, useStore } from '../store'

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
    expect(element.querySelector<HTMLElement>('[data-tragada]')!.dataset.tragada).toBe('no')
  })

  test('mientras hay actividad se traga los iconos y al acabar los suelta', async () => {
    const element = await mount()
    const swallowed = () => element.querySelector<HTMLElement>('[data-tragada]')!.dataset.tragada
    await act(async () => useStore.setState({ progress: 0.4, progressSince: Date.now() }))
    expect(swallowed()).toBe('si')
    await act(async () => useStore.setState({ progress: null }))
    // Con el «Terminado» sigue a la vista; al retirarse suelta los iconos.
    expect(swallowed()).toBe('si')
    await act(async () => void vi.advanceTimersByTime(2100))
    expect(swallowed()).toBe('no')
  })

  test('la primera tarea la lleva el personaje, y las demás, su icono', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.4, progressSince: Date.now(), cutting: { a: 0.2 } }))
    expect(element.querySelectorAll('.isla .personaje').length).toBe(1)
    expect(element.querySelector('.isla-seg .personaje')?.getAttribute('data-animo')).toBe('atento')
  })

  test('mientras el personaje está en la isla, en el botón «Agente» queda solo el texto', async () => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root!.render(<header className="bar"><Island room /><AgentButton onOpen={() => {}} /></header>))
    const enElBoton = () => host!.querySelectorAll('.agente-boton .personaje').length
    expect(enElBoton()).toBe(1)
    // Eligiendo dónde guardar, sigue en su botón.
    await act(async () => {
      esperarAlSalto(true)
      useStore.setState({ progress: 0, progressSince: Date.now() })
    })
    expect(enElBoton()).toBe(1)
    expect(host.querySelector('.isla .personaje')).toBeNull()
    await act(async () => saltarALaIsla())
    expect(enElBoton()).toBe(0)
    expect(host.querySelector('.agente-boton')!.textContent).toBe('Agente')
    expect(host.querySelectorAll('.isla .personaje').length).toBe(1)
    await act(async () => useStore.setState({ progress: null }))
    expect(enElBoton()).toBe(1)
  })

  test('un video exportado lo celebra el personaje; un aviso cualquiera, no', async () => {
    const element = await mount()
    await act(async () => notify('Guardado.', { kind: 'success' }))
    expect(element.querySelector('.isla-aviso .personaje')).toBeNull()
    await act(async () => notify('Listo.', { kind: 'success', gesto: 'celebra' }))
    expect(element.querySelector('.isla-aviso .personaje')).not.toBeNull()
  })

  test('con la mascota apagada no sale en ningún sitio: cada tarea lleva su icono', async () => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root!.render(<header className="bar"><Island room /><AgentButton onOpen={() => {}} /></header>))
    await act(async () => activarMascota(false))
    try {
      await act(async () => useStore.setState({ progress: 0.4, progressSince: Date.now() }))
      await act(async () => notify('Listo.', { kind: 'success', gesto: 'celebra' }))
      expect(host.querySelector('.personaje')).toBeNull()
      expect(host.querySelector('.agente-boton svg')).not.toBeNull()
    } finally {
      await act(async () => activarMascota(true))
    }
    expect(host.querySelector('.personaje')).not.toBeNull()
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

  test('un error sale en la isla, entero, y la equis lo quita', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.5, progressSince: Date.now() }))
    await act(async () => {
      notify('No se pudo exportar: el disco está lleno.', { kind: 'error' })
      useStore.setState({ progress: null })
    })
    expect(island(element).dataset.estado).toBe('notice')
    expect(element.querySelector('.isla-aviso.error .isla-aviso-texto')!.textContent).toBe('No se pudo exportar: el disco está lleno.')
    await act(async () => element.querySelector<HTMLButtonElement>('.isla-cerrar')!.click())
    expect(island(element).dataset.estado).toBe('rest')
    expect(useStore.getState().toasts).toHaveLength(0)
  })

  test('un resultado se va solo y no deja además un «Terminado»', async () => {
    const element = await mount()
    await act(async () => notify('Pasando el sonido por los plugins.', { kind: 'busy', key: 'vst' }))
    await act(async () => {
      dismiss('vst')
      notify('Plugins aplicados.', { kind: 'success' })
    })
    expect(island(element).textContent).toContain('Plugins aplicados.')
    await act(async () => void vi.advanceTimersByTime(8100))
    expect(island(element).dataset.estado).toBe('rest')
    expect(useStore.getState().toasts).toHaveLength(0)
  })

  test('con el ratón encima, el aviso espera', async () => {
    const element = await mount()
    await act(async () => notify('Copiado'))
    await act(async () => void element.querySelector('.isla-aviso')!.dispatchEvent(new MouseEvent('pointerover', { bubbles: true })))
    await act(async () => void vi.advanceTimersByTime(20000))
    expect(island(element).dataset.estado).toBe('notice')
    await act(async () => void element.querySelector('.isla-aviso')!.dispatchEvent(new MouseEvent('pointerout', { bubbles: true })))
    await act(async () => void vi.advanceTimersByTime(8100))
    expect(island(element).dataset.estado).toBe('rest')
  })

  test('el botón de un aviso hace lo suyo y lo quita', async () => {
    const run = vi.fn()
    const element = await mount()
    await act(async () => notify('«Video» exportado en 12 s', { kind: 'success', action: { label: 'Ver en carpeta', run } }))
    await act(async () => element.querySelector<HTMLButtonElement>('.isla-accion')!.click())
    expect(run).toHaveBeenCalledOnce()
    expect(island(element).dataset.estado).toBe('rest')
  })

  test('el último aviso es el que se ve; un error tapado vuelve y uno ya leído no', async () => {
    const element = await mount()
    const text = () => element.querySelector('.isla-aviso-texto')?.textContent
    await act(async () => notify('Falló algo', { kind: 'error' }))
    await act(async () => void vi.advanceTimersByTime(1500))
    await act(async () => notify('Copiado'))
    expect(text()).toBe('Copiado')
    await act(async () => void vi.advanceTimersByTime(1500))
    await act(async () => notify('Pegado'))
    expect(text()).toBe('Pegado')
    await act(async () => element.querySelector<HTMLButtonElement>('.isla-cerrar')!.click())
    expect(text()).toBe('Falló algo')
  })

  test('un aviso deja a la vista el anillo de lo que sigue en marcha', async () => {
    const element = await mount()
    await act(async () => useStore.setState({ progress: 0.4, progressSince: Date.now() }))
    await act(async () => notify('Copiado'))
    expect(element.querySelectorAll('.isla-tareas .isla-seg')).toHaveLength(1)
    await act(async () => element.querySelector<HTMLButtonElement>('.isla-tareas')!.click())
    expect(island(element).dataset.estado).toBe('active')
    expect(island(element).dataset.abierta).toBe('si')
  })

  test('un toque en la barra quita un aviso pasajero, pero no un error', async () => {
    const element = await mount()
    const press = () => act(async () => void element.querySelector('header')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })))
    await act(async () => notify('Copiado'))
    await press()
    expect(island(element).dataset.estado).toBe('rest')
    await act(async () => notify('Falló algo', { kind: 'error' }))
    await press()
    expect(island(element).dataset.estado).toBe('notice')
  })

  test('sin sitio en la cabecera, o con un diálogo encima, sale la que flota', async () => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    const render = (room: boolean) => act(async () => root!.render(<><header className="bar"><Island room={room} /></header><FloatingIsland /></>))
    const where = () => [...document.querySelectorAll('.isla-zona')].filter((z) => (z as HTMLElement).dataset.visible === 'si').map((z) => (z.closest('dialog') ? 'diálogo' : z.classList.contains('flotante') ? 'flota' : 'cabecera'))
    await render(true)
    await act(async () => notify('Falló algo', { kind: 'error' }))
    expect(where()).toEqual(['cabecera'])
    await render(false)
    expect(where()).toEqual(['flota'])
    await render(true)
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.setAttribute('open', '')
    await act(async () => void vi.advanceTimersByTime(300))
    expect(where()).toEqual(['diálogo'])
    dialog.remove()
    await act(async () => void vi.advanceTimersByTime(300))
    expect(where()).toEqual(['cabecera'])
  })

  test('lo que está en marcha sale una sola vez', async () => {
    const element = await mount()
    await act(async () => {
      useStore.setState({ cutting: { a: 0.2 } })
      notify('Quitando el fondo de la persona. Tarda unos minutos; puedes seguir editando.', { kind: 'busy', key: 'cutout' })
    })
    expect(element.querySelectorAll('.isla .isla-seg')).toHaveLength(1)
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
    expect(element.querySelectorAll('.isla-tareas .isla-seg')).toHaveLength(1)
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
