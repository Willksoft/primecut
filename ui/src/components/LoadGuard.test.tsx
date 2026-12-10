import { afterEach, expect, test, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { LoadGuard } from './LoadGuard'

let host: HTMLElement | null = null
afterEach(() => {
  host?.remove()
  host = null
  vi.restoreAllMocks()
})

function Broken(): never {
  throw new Error("Failed to execute 'removeChild' on 'Node'")
}

test('si falla la ventana entera, se dice y se puede volver al proyecto', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const seen: string[] = []
  host = document.body.appendChild(document.createElement('div'))
  await act(async () =>
    createRoot(host!).render(
      <LoadGuard whole resetKey="ventana" onError={(error) => seen.push(error.message)}>
        <Broken />
      </LoadGuard>,
    ),
  )
  expect(host.textContent).toContain('La ventana ha fallado.')
  expect(host.querySelector('button')?.textContent).toBe('Volver al proyecto')
  expect(seen).toEqual(["Failed to execute 'removeChild' on 'Node'"])
})