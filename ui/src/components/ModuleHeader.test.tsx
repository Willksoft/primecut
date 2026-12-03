/** La cabecera común, el menú de Audio y el paginador global. */
import { act, useMemo, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { AudioActions } from './Panels'
import { CamerasPanel } from './CamerasPanel'
import { ModuleHeader } from './ModuleHeader'
import { ShapesPanel } from './ShapesPanel'
import { Pager } from './Pager'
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

function Harness() {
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
  test('busca, filtra por categoría y el chip quita el filtro', async () => {
    const element = await mount(<Harness />)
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
    expect(element.querySelector('.module-head .module-actions button')?.textContent).toContain('Añadir')
  })

  test('al buscar se vuelve a la primera página', async () => {
    const element = await mount(<Harness />)
    await act(async () => buttons(element, 'Siguiente ›')[0].click())
    expect(element.textContent).toContain('Página 2 de 3')

    const input = element.querySelector<HTMLInputElement>('input[type="search"]')!
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    await act(async () => {
      setter.call(input, 'Ficha 00')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    // Con una sola página no se dibuja el paginador.
    expect(element.querySelector('.pager')).toBeNull()
    expect(element.querySelectorAll('.fx-tile').length).toBe(9)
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

describe('el paginador', () => {
  test('dice la página, pasa a la siguiente y salta a la primera y la última', async () => {
    const onPage = vi.fn()
    const element = await mount(<Pager page={2} pages={28} onPage={onPage} />)
    expect(element.textContent).toContain('Página 2 de 28')

    await act(async () => buttons(element, 'Siguiente ›')[0].click())
    expect(onPage).toHaveBeenLastCalledWith(3)
    await act(async () => buttons(element, '‹ Anterior')[0].click())
    expect(onPage).toHaveBeenLastCalledWith(1)
    await act(async () => element.querySelector<HTMLButtonElement>('[aria-label="Última página"]')!.click())
    expect(onPage).toHaveBeenLastCalledWith(28)
    await act(async () => element.querySelector<HTMLButtonElement>('[aria-label="Primera página"]')!.click())
    expect(onPage).toHaveBeenLastCalledWith(1)
  })
})
