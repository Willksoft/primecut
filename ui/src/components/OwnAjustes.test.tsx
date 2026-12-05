import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, expect, test } from 'vitest'
import type { Item } from '../model/connected'
import { graphicTitle } from '../model/graphics'
import { PIEZA_PROPIA } from '../model/ownpiece'
import { newClip, type Clip } from '../model/timeline'
import { TITLE } from '../model/title'
import { Inspector } from './Inspector'
import { useStore } from '../store'

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  useStore.setState({ clips: [], items: [], media: {}, order: [], selection: [], inspectorTab: 'style' })
})

const CODIGO = `
  const r = ajuste('Radio', 150, 10, 300, 5)
  const c = ajusteColor('Color', '#ff0000')
  circulo(W * 0.5, H * 0.5, r, c)
`

function piece(code = CODIGO, colors?: string[]): Item {
  const base = newClip(TITLE, 4) as Clip
  const graphic = { ...graphicTitle(PIEZA_PROPIA).graphic!, code, ...(colors ? { colors } : {}) }
  return { ...base, muted: true, at: 0, lane: 1, title: { ...graphicTitle(PIEZA_PROPIA), text: 'Hola', graphic } }
}

async function mount(): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<Inspector />))
  return host
}

test('la pieza propia enseña sus ajustes y el código queda plegado', async () => {
  const item = piece()
  useStore.setState({ items: [item], selection: [item.id], inspectorTab: 'text' })
  const element = await mount()
  expect(element.textContent).toContain('Ajustes de la pieza')
  expect(element.textContent).toContain('Radio')
  expect(element.textContent).toContain('Color')
  const details = element.querySelector('details')
  expect(details).not.toBeNull()
  expect(details!.open).toBe(false)
  expect(details!.textContent).toContain('Código (avanzado)')
})

test('cambiar un ajuste cambia el proyecto sin tocar el código', async () => {
  const item = piece()
  useStore.setState({ items: [item], selection: [item.id], inspectorTab: 'text' })
  const element = await mount()
  const range = element.querySelector<HTMLInputElement>('#pieza-ajuste-0')
  expect(range).not.toBeNull()
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    setter.call(range!, '240')
    range!.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const found = useStore.getState().items.find((i) => i.id === item.id)
  expect(found?.title?.graphic?.ajustes?.Radio).toBe(240)
  expect(found?.title?.graphic?.code).toBe(CODIGO)
})

test('el control enseña el color de la capa y elegir en la lista se puede deshacer', async () => {
  const code = `
    const c = ajusteColor('Tinte', color)
    const forma = ajusteOpcion('Forma', 'redonda', ['redonda', 'cuadrada'])
    circulo(0, 0, forma === 'redonda' ? 10 : 20, c)
  `
  const item = piece(code, ['#123456', '#ffffff', '#000000'])
  useStore.setState({ items: [item], selection: [item.id], inspectorTab: 'text', past: [] })
  const element = await mount()
  const colores = [...element.querySelectorAll<HTMLInputElement>('input[type="color"]')].map((i) => i.value)
  expect(colores[0]).toBe('#123456')
  const select = [...element.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.value === 'cuadrada'))!
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
    setter.call(select, 'cuadrada')
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(useStore.getState().items[0].title?.graphic?.ajustes?.Forma).toBe('cuadrada')
  expect(useStore.getState().past.length).toBe(1)
})

test('no pide texto ni fotos que el guion no lee, y la pestaña no desaparece', async () => {
  const item = piece(`// texto y foto solo en este comentario
    const r = ajuste('Radio', 20, 1, 50)
    circulo(0, 0, r, 'texto')`)
  useStore.setState({ items: [item], selection: [item.id], inspectorTab: 'text' })
  const element = await mount()
  expect(element.textContent).toContain('Ajustes de la pieza')
  expect(element.textContent).not.toContain('Segundo texto')
  expect(element.textContent).not.toContain('Elegir y encuadrar fotos')
  expect([...element.querySelectorAll('label.field > span')].map((s) => s.textContent)).not.toContain('Texto')
})
