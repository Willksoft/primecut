/** La prueba de elegir varias capas sobre el visor y de «Alinear y repartir». Parte de la prueba del panel. */
import { boundsOf } from './animationTools'
import { commands } from './commands'
import { platform } from './platform'
import { cardTitles, sleep, state } from './selftest-shared'
import { addTitle, commit, player, undo, useStore } from './store'

export async function arranging(checks: Record<string, boolean | string>): Promise<void> {
  // Un montaje limpio con tres textos en sitios distintos, ya quietos.
  commit(state().clips, { items: [], selection: [], time: 0 })
  const spots: [string, number, number][] = [['Primero', 0.3, 0.22], ['Segundo texto', 0.55, 0.5], ['Tres', 0.72, 0.78]]
  for (const [text, x, y] of spots) {
    player.seek(0)
    addTitle()
    await sleep(300)
    commands.setTitle(new Set(state().selection), { text, x, y, size: 0.07, animIn: undefined, animOut: undefined })
    await sleep(200)
  }
  player.seek(1)
  const ids = state().items.map((i) => i.id)
  useStore.setState({ selection: ids })
  await sleep(900)
  const boxes = () => state().items.map((i) => boundsOf(i, player.time))
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values)
  const press = async (name: string) => {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.inspector [data-card="arrange"] button')]
    buttons.find((b) => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === name)?.click()
    await sleep(600)
  }
  checks['varias: sale «Alinear y repartir»'] = cardTitles().includes('Alinear y repartir') || cardTitles().join()
  await press('Alinear a la izquierda')
  const lefts = boxes().map((b) => b.x - b.width / 2)
  checks['varias: alinear a la izquierda'] = spread(lefts) < 0.008 || lefts.join()
  await press('Con el cuadro')
  await press('Alinear a la derecha')
  const rights = boxes().map((b) => b.x + b.width / 2)
  checks['varias: con el cuadro no se salen'] = rights.every((r) => r > 0.9 && r <= 1.002) || rights.join()
  await press('Entre sí')
  await press('Fila')
  const rows = boxes().map((b) => b.y)
  checks['varias: en fila'] = spread(rows) < 0.008 || rows.join()
  await platform.snap('varias-en-fila')
  for (let n = 0; n < 3; n++) undo()
  await sleep(500)
  checks['varias: deshacer las devuelve'] = Math.abs(state().items[0].title!.x - spots[0][1]) < 0.002 || String(state().items[0].title!.x)

  // Sobre el visor: Mayús + clic suma, un recuadro elige y arrastrar mueve todas.
  const canvas = () => document.querySelector<HTMLCanvasElement>('.stage canvas')!
  const send = (type: string, x: number, y: number, shiftKey: boolean) => {
    const r = canvas().getBoundingClientRect()
    canvas().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, buttons: type === 'pointerup' ? 0 : 1, shiftKey, clientX: r.left + x * r.width, clientY: r.top + y * r.height }))
  }
  const gesture = async (from: [number, number], to: [number, number], shiftKey = false, middle?: () => Promise<unknown>) => {
    // El visor cambia de sitio al abrirse el panel: las medidas se toman en cada gesto, en fracciones del cuadro.
    send('pointerdown', ...from, shiftKey)
    await sleep(150)
    if (from[0] !== to[0] || from[1] !== to[1]) for (let n = 1; n <= 5; n++) send('pointermove', from[0] + ((to[0] - from[0]) * n) / 5, from[1] + ((to[1] - from[1]) * n) / 5, shiftKey)
    await sleep(300)
    await middle?.()
    send('pointerup', ...to, shiftKey)
    await sleep(600)
  }
  useStore.setState({ selection: [] })
  await sleep(500)
  for (const box of boxes()) await gesture([box.x, box.y], [box.x, box.y], true)
  checks['visor: Mayús + clic suma capas'] = state().selection.length === 3 || String(state().selection.length)
  checks['visor: contorno en cada elegida'] = document.querySelectorAll('.multi-box').length === 3 || String(document.querySelectorAll('.multi-box').length)
  useStore.setState({ selection: [] })
  await sleep(500)
  await gesture([0.02, 0.02], [0.98, 0.98], false, () => platform.snap('visor-recuadro'))
  checks['visor: un recuadro elige las que toca'] = state().selection.length === 3 || String(state().selection.length)
  const before = state().items.map((i) => i.title!.x)
  const grabbed = boxes()[1]
  await gesture([grabbed.x, grabbed.y], [grabbed.x - 0.08, grabbed.y])
  const moved = state().items.map((i, n) => i.title!.x - before[n])
  checks['visor: arrastrar mueve todas'] = (moved.every((d) => d < -0.05) && spread(moved) < 0.002) || moved.join()
  await platform.snap('varias-elegidas')
}
