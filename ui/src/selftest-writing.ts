/** La prueba de escribir y borrar sobre el propio visor. Parte de la prueba del panel (selftest-panel.ts). */
import { platform } from './platform'
import { sleep, state } from './selftest-shared'
import { undo, useStore } from './store'
import { useViewerUi } from './viewerUi'

/** Con un texto elegido: se escribe en el visor, se borra entero, se termina con Esc y vacío se quita. */
export async function viewerWriting(checks: Record<string, boolean | string>): Promise<void> {
  const written = state().selection[0]
  const wordsOf = () => state().items.find((i) => i.id === written)?.title?.text
  const over = () => document.querySelector<HTMLTextAreaElement>('.viewer-writing')
  const typeOver = async (value: string) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(over(), value)
    over()!.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(300)
  }
  useViewerUi.getState().edit(written)
  await sleep(700)
  checks['visor: se puede escribir'] = Boolean(over())
  await typeOver('')
  checks['visor: borrado todo, se sigue escribiendo'] = Boolean(over())
  await typeOver('Desde el visor')
  checks['visor: lo escrito llega al texto'] = wordsOf() === 'Desde el visor' || String(wordsOf())
  await platform.snap('visor-escribiendo')
  over()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await sleep(400)
  checks['visor: Esc termina'] = !over()
  useViewerUi.getState().edit(written)
  await sleep(500)
  await typeOver('')
  useViewerUi.getState().edit(null)
  await sleep(400)
  checks['visor: un texto vacío se quita'] = wordsOf() === undefined || String(wordsOf())
  undo()
  await sleep(400)
  checks['visor: deshacer lo devuelve'] = wordsOf() === 'Desde el visor' || String(wordsOf())
  useStore.setState({ selection: [written] })
  await sleep(300)
}
