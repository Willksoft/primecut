/** La cabecera común, el menú de Audio y la carga al bajar. */
import { act, useMemo, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { AudioActions } from './Panels'
import { CamerasPanel } from './CamerasPanel'
import { ModuleHeader } from './ModuleHeader'
import { ShapesPanel } from './ShapesPanel'
import { LoadMore } from './ScrollLoad'
import { useStore } from '../store'

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => {
  useStore.setState({ toasts: [], dialog: null, clips: [] })
})

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  useStore.setState({ dialog: null, clips: [] })
})

async function mount(node: React.ReactNode): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(node))
  return host
}

const buttons = (element: HTMLElement, text: string) =>
  [...element.querySelectorAll<HTMLButtonElement>('button')].filter((button) => button.textContent?.trim() === text)

interface Item {
  id: string
  name: string
  group: string
}

const ITEMS: Item[] = Array.from({ length: 120 }, (_, i) => ({
  id: String(i),
  name: `Ficha ${String(i + 1).padStart(3, '0')}`,
  group: i < 60 ? 'Primeras' : 'Segundas',
}))

function Harness({ tabs }: { tabs?: boolean }) {
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState(ALL)
  const entries = useMemo(() => ITEMS.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase())), [search])
  return (
    <>
      <ModuleHeader
        title="Prueba"
        count={entries.length}
        search={search}
        onSearch={setSearch}
        filterOptions={filterChoices(groupNames(entries))}
        filterValue={chosen}
        onFilter={setChosen}
        tabs={tabs}
      />
      <Catalog
        kind="prueba"
        entries={entries}
        chosen={chosen}
        onChosen={setChosen}
        resetKey={search}
        render={(entry) => (
          <div className="fx-tile" key={entry.id}>
            {entry.name}
          </div>
        )}
      />
    </>
  )
}

describe('la cabecera de los módulos', () => {
  test('las categorías van en pestañas y los favoritos en la estrella', async () => {
    const element = await mount(<Harness />)
    const tab = (name: string) => [...element.querySelectorAll<HTMLButtonElement>('.module-tabs [role="tab"]')].find((one) => one.textContent === name)!
    expect(tab('Todo').getAttribute('aria-selected')).toBe('true')
    await act(async () => tab('Segundas').click())
    expect(element.textContent).not.toContain('Ficha 001')
    expect(element.querySelector('.filter-chip')).toBeNull()
    const star = element.querySelector<HTMLButtonElement>('.module-star')!
    await act(async () => star.click())
    expect(star.getAttribute('aria-pressed')).toBe('true')
    await act(async () => tab('Todo').click())
    expect(element.textContent).toContain('Ficha 001')
  })

  test('busca, filtra por categoría y sin pestañas el chip quita el filtro', async () => {
    const element = await mount(<Harness tabs={false} />)
    expect(element.querySelector('.module-count')?.textContent).toBe('120')
    expect(element.querySelectorAll('.fx-tile').length).toBe(48)

    const filter = element.querySelector<HTMLButtonElement>('.filter-button')!
    await act(async () => filter.click())
    const option = [...document.querySelectorAll<HTMLButtonElement>('.dropdown-list [role="option"]')].find((one) => one.querySelector('span')?.textContent === 'Segundas')
    await act(async () => option!.click())

    expect(element.querySelector('.filter-chip')?.textContent).toContain('Segundas')
    expect(element.querySelectorAll('.fx-tile').length).toBe(48)
    expect(element.textContent).not.toContain('Ficha 001')

    const remove = element.querySelector<HTMLButtonElement>('.filter-chip button')!
    await act(async () => remove.click())
    expect(element.querySelector('.filter-chip')).toBeNull()
    expect(element.textContent).toContain('Ficha 001')
  })

  test('Formas y Cámaras usan la misma cabecera', async () => {
    let element = await mount(<ShapesPanel />)
    expect(element.querySelector('.module-head h2')?.textContent).toContain('Formas')
    expect(element.querySelector('.module-head input[type="search"]')).toBeTruthy()
    expect(element.querySelector('.module-head .filter-button')).toBeTruthy()

    await act(async () => root?.unmount())
    host?.remove()
    element = await mount(<CamerasPanel />)
    expect(element.querySelector('.module-head h2')?.textContent).toContain('Cámaras')
    expect(element.querySelector('.module-dock button')?.textContent).toContain('Añadir cámara')
  })

  test('se piden más al final y al buscar se vuelve al primer tramo', async () => {
    const element = await mount(<Harness />)
    await act(async () => buttons(element, 'Cargar más (48 de 120)')[0].click())
    expect(element.querySelectorAll('.fx-tile').length).toBe(96)
    await act(async () => buttons(element, 'Cargar más (96 de 120)')[0].click())
    expect(element.querySelectorAll('.fx-tile').length).toBe(120)
    expect(element.querySelector('.load-more')).toBeNull()

    const input = element.querySelector<HTMLInputElement>('input[type="search"]')!
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    await act(async () => {
      setter.call(input, 'Ficha 0')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(element.querySelectorAll('.fx-tile').length).toBe(48)
    expect(element.querySelector('.load-more')?.textContent).toContain('de 99')
  })
})

describe('el menú de Audio', () => {
  test('abre con sus apartados, ejecuta una orden y se cierra', async () => {
    const element = await mount(<AudioActions />)
    const open = element.querySelector<HTMLButtonElement>('.menu-button')!
    await act(async () => open.click())

    const menu = document.querySelector('[role="menu"]')
    expect(menu).toBeTruthy()
    expect(menu!.textContent).toContain('Añadir')
    expect(menu!.textContent).toContain('Editar el sonido')
    expect(menu!.textContent).toContain('Marcar ritmo')
    expect(menu!.textContent).toContain('Mi biblioteca')
    const disabled = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((item) => item.textContent?.includes('Añadir a mi biblioteca'))
    expect(disabled?.disabled).toBe(true)
    expect(disabled?.title).toBe('Solo desde el módulo Audio')

    const speak = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((item) => item.textContent?.includes('Narrar un texto'))
    await act(async () => speak!.click())
    expect(useStore.getState().dialog).toBe('speak')
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })

  test('se cierra con Escape', async () => {
    const element = await mount(<AudioActions />)
    await act(async () => element.querySelector<HTMLButtonElement>('.menu-button')!.click())
    expect(document.querySelector('[role="menu"]')).toBeTruthy()
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })
})

describe('la carga al bajar', () => {
  test('al asomar el final pide el tramo siguiente, sin pulsar nada', async () => {
    let report: IntersectionObserverCallback | null = null
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          report = callback
        }
        observe(): void {}
        disconnect(): void {}
      },
    )
    const more = vi.fn()
    await mount(<LoadMore shown={48} total={120} more={more} />)
    await act(async () => report!([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver))
    expect(more).not.toHaveBeenCalled()
    await act(async () => report!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver))
    expect(more).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})
