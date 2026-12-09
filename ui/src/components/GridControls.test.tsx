import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { commands } from '../commands'
import { GridTransitionControls, gridTransitionOf } from './GridControls'

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  vi.restoreAllMocks()
})

async function show(id: string): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<GridTransitionControls id={id} />))
  return host
}

describe('GridControls', () => {
  test('parte una transición de cuadrícula en tamaño, orden y ritmo, y deja pasar las demás', () => {
    expect(gridTransitionOf('k-gw-3x3-spiral')).toEqual({ size: '3x3', order: 'spiral', rhythm: '' })
    expect(gridTransitionOf('k-gw-5x3-edges~2')).toEqual({ size: '5x3', order: 'edges', rhythm: '~2' })
    expect(gridTransitionOf('k-fade')).toBeNull()
  })

  test('enseña la cuadrícula y el orden elegidos y cambia uno sin perder el otro', async () => {
    const set = vi.spyOn(commands, 'setTransition').mockImplementation(() => undefined)
    const view = await show('k-gw-3x3-spiral')
    const sizes = [...view.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
    expect(sizes.map((b) => b.textContent)).toEqual(['2×2', '3×3', '4×4', '5×3'])
    expect(sizes.find((b) => b.getAttribute('aria-checked') === 'true')?.textContent).toBe('3×3')
    const order = view.querySelector('select')!
    expect(order.value).toBe('spiral')
    await act(async () => sizes[2].click())
    expect(set).toHaveBeenLastCalledWith('k-gw-4x4-spiral')
    order.value = 'checker'
    await act(async () => order.dispatchEvent(new Event('change', { bubbles: true })))
    expect(set).toHaveBeenLastCalledWith('k-gw-3x3-checker')
  })

  test('no pinta nada con una transición de otra clase', async () => {
    expect((await show('k-fade')).innerHTML).toBe('')
  })
})
