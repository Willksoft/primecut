/**
 * La ventana «Agentes»: «Conectar» en los ajustes del agente la abre sin apagar nada, se cambia de apartado,
 * «Copiar» usa el portapapeles y sin la aplicación no se rompe.
 */
import { act, useRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { platform, type AiEditorConfig } from '../platform'
import { setPref, usePrefs } from '../preferences'
import { useStore } from '../store'
import { OtrasIA } from './AgentModelos'
import { AgentsDialog } from './AgentsDialog'

let root: Root | null = null
let host: HTMLElement | null = null
const writeText = vi.fn((value: string) => Promise.resolve(value))

const config: AiEditorConfig = {
  nombre: 'Codex',
  archivo: 'C:/casa/.codex/config.toml',
  formato: 'toml',
  bloque: '[mcp_servers.primecut]\ncommand = "node"\n',
  orden: '',
  nota: '',
}

beforeEach(() => {
  useStore.setState({ toasts: [] })
  setPref('aiControl', true)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  setPref('aiControl', false)
  vi.restoreAllMocks()
})

async function settle(times = 8): Promise<void> {
  for (let i = 0; i < times; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

const button = (element: HTMLElement, text: string) => [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)

/** «Otras IA» de los ajustes del agente con la ventana, como los pinta la pantalla «Agente». */
function HeaderWithAgents() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <OtrasIA onOtros={() => dialog.current?.showModal()} />
      <AgentsDialog dialog={dialog} />
    </>
  )
}

async function render(element: ReactNode): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(element))
  return host
}

async function renderOpen(): Promise<HTMLElement> {
  const element = await render(<HeaderWithAgents />)
  await act(async () => element.querySelector<HTMLButtonElement>('.agente-otras button')!.click())
  await settle()
  return element
}

describe('Agentes', () => {
  test('«Conectar» abre la ventana y no apaga el control', async () => {
    const element = await renderOpen()
    const dialog = element.querySelector<HTMLDialogElement>('dialog.agentes')!
    expect(dialog.open).toBe(true)
    expect(usePrefs.getState().aiControl).toBe(true)
    expect(element.querySelector('.ai-dot[data-on]')).toBeTruthy()
  })

  test('con el control apagado el punto es gris', async () => {
    setPref('aiControl', false)
    const element = await render(<HeaderWithAgents />)
    const dot = element.querySelector('.ai-dot')!
    expect(dot.hasAttribute('data-on')).toBe(false)
  })

  test('cambia entre Conectar, MCP y Skills', async () => {
    vi.spyOn(platform, 'aiConfig').mockResolvedValue(config)
    const element = await renderOpen()
    expect(element.textContent).toContain('Permitir que una IA use esta aplicación')

    await act(async () => button(element, 'MCP (copiar y pegar)')!.click())
    await settle()
    expect(element.textContent).toContain('En qué archivo va')
    expect(element.textContent).toContain('C:/casa/.codex/config.toml')

    await act(async () => button(element, 'Skills e instrucciones')!.click())
    await settle()
    expect(element.textContent).toContain('Instrucciones de arranque')
    expect(element.textContent).toContain('Skill «primecut»')
  })

  test('Copiar llama al portapapeles y avisa', async () => {
    vi.spyOn(platform, 'aiConfig').mockResolvedValue(config)
    const element = await renderOpen()
    await act(async () => button(element, 'MCP (copiar y pegar)')!.click())
    await settle()
    await act(async () => button(element, 'Copiar')!.click())
    await settle()
    expect(writeText).toHaveBeenCalledWith(config.bloque)
    expect(useStore.getState().toasts.some((t) => t.text === 'Copiado')).toBe(true)
  })

  test('sin la aplicación explica qué falta y las instrucciones se copian igual', async () => {
    const element = await renderOpen()
    await act(async () => button(element, 'Skills e instrucciones')!.click())
    await settle()
    await act(async () => button(element, 'Copiar')!.click())
    await settle()
    expect(writeText).toHaveBeenCalled()
    const copied = String(writeText.mock.calls[0][0])
    expect(copied).toContain('Prime Cut Pro')
    expect(copied).toContain('primecut_guia')
    expect(useStore.getState().toasts.some((t) => t.text === 'Copiado')).toBe(true)
  })
})
