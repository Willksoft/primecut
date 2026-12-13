/** Los módulos diferidos llegan de verdad y se pueden montar (paneles y diálogos). */
import { lazy, Suspense } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { Library, loadSection } from './Library'
import { useStore } from '../store'

const ExportDialog = lazy(() => import('./ExportDialog').then((m) => ({ default: m.ExportDialog })))

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => {
  useStore.setState({ toasts: [], dialog: null, clips: [], section: 'media' })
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

/** Deja terminar la carga diferida que React suspendió. */
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))))

test('cada módulo de la biblioteca se carga por su cuenta', async () => {
  for (const section of ['text', 'captions', 'transitions', 'effects', 'shapes', 'materials', 'animations', 'plugins', 'cameras', 'graphics', 'filters', 'templates', 'audio', 'code']) {
    expect(await loadSection(section), section).toBeTruthy()
  }
})

test('un panel diferido se pinta al elegir su módulo', async () => {
  useStore.setState({ section: 'graphics' })
  const element = await mount(<Library />)
  await settle()
  expect(element.textContent).toContain('Gráficos')
})

test('el módulo «Código» trae su editor con el ejemplo y el botón «Ver»', async () => {
  localStorage.removeItem('codigo-texto')
  useStore.setState({ section: 'code' })
  const element = await mount(<Library />)
  await settle()
  const editor = element.querySelector<HTMLTextAreaElement>('textarea.code-editor')
  expect(editor?.value).toContain('export default')
  expect([...element.querySelectorAll('button')].some((b) => b.textContent === 'Ver')).toBe(true)
})

test('un diálogo diferido se monta y se ve', async () => {
  // Se pide el archivo como lo haría el navegador; después React.lazy lo monta igual.
  await import('./ExportDialog')
  useStore.setState({ dialog: 'export' })
  const element = await mount(
    <Suspense fallback={<span>cargando</span>}>
      <ExportDialog />
    </Suspense>,
  )
  await settle()
  expect(element.textContent).toContain('Exportar')
})
