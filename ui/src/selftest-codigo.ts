/**
 * «codigo»: el módulo «Código» como lo usaría la persona. Con un proyecto suyo abierto, «Ver» monta el ejemplo en uno
 * nuevo (sin tocar el suyo); al cambiar el código y volver a «Ver» se rehace ese mismo, y Ctrl+Z vuelve atrás; un error
 * de sintaxis se dice sin cambiar nada. Necesita Node (en la prueba, el que viaja junto a la aplicación).
 */
import { platform } from './platform'
import { duration } from './model/timeline'
import { setPref } from './preferences'
import { createProject, refreshProjects, undo } from './store'
import { markStep, sleep, state, until } from './selftest-shared'

/** Escribe en el editor como si se tecleara: React solo se entera con el evento «input». */
function escribir(caja: HTMLTextAreaElement, texto: string): void {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(caja, texto)
  caja.dispatchEvent(new Event('input', { bubbles: true }))
}

const boton = (texto: string) => [...document.querySelectorAll<HTMLButtonElement>('.code-panel button')].find((b) => b.textContent?.trim() === texto)
const aviso = () => document.querySelector('.code-panel .code-status')?.textContent ?? ''

export async function codeModule(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  localStorage.removeItem('codigo-texto')
  localStorage.removeItem('codigo-ruta')
  localStorage.removeItem('codigo-proyecto')
  // Un proyecto de la persona, abierto; al salir de él se guarda solo (sin preguntar).
  setPref('saveMode', 'auto')
  await createProject('Mi proyecto')
  const suyo = state().projectId

  markStep('abrir el módulo «Código»')
  document.querySelector<HTMLButtonElement>('.sections button[title="Código"], .sections button[aria-label="Código"]')!.click()
  await until(() => Boolean(document.querySelector('.code-panel textarea')), 'ver el editor del código')
  const caja = document.querySelector<HTMLTextAreaElement>('.code-panel textarea')!
  checks['el módulo trae un ejemplo listo'] = caja.value.includes('export default') || caja.value.slice(0, 80)

  markStep('ver el ejemplo')
  boton('Ver')!.click()
  await until(() => aviso() !== '', 'montar el ejemplo con la consola', 120_000)
  checks['«Ver» lo monta'] = /capas/.test(aviso()) || aviso()
  checks['en un proyecto nuevo, sin tocar el abierto'] = (state().projectId !== suyo && state().project === 'Video en código') || `${state().projectId} · ${state().project}`
  checks['con sus capas en el timeline'] = state().items.length >= 4 || `${state().items.length} capas`
  checks['de 5 segundos'] = Math.abs(duration(state().clips) - 5) < 0.05 || String(duration(state().clips))
  const nuevo = state().projectId
  await sleep(600)
  await platform.snap('codigo-ejemplo')

  markStep('cambiar el código y volver a ver')
  escribir(caja, caja.value.replace('segundos: 5,', 'segundos: 7,').replaceAll('hasta: 5', 'hasta: 7'))
  boton('Ver')!.click()
  await until(() => aviso() !== '', 'rehacerlo', 120_000)
  checks['rehace el mismo proyecto'] = state().projectId === nuevo || `${state().projectId}`
  checks['con el cambio puesto'] = Math.abs(duration(state().clips) - 7) < 0.05 || String(duration(state().clips))
  checks['y dice cómo volver atrás'] = aviso().includes('Ctrl+Z') || aviso()
  undo()
  await sleep(300)
  checks['Ctrl+Z vuelve a lo de antes'] = Math.abs(duration(state().clips) - 5) < 0.05 || String(duration(state().clips))

  markStep('un error en el código')
  const capas = state().items.length
  escribir(caja, 'export default { capas: [ { texto: "sin cerrar" ')
  boton('Ver')!.click()
  await until(() => aviso() !== '', 'leer el error', 120_000)
  checks['un error se dice'] = (Boolean(document.querySelector('.code-panel .code-status[role="alert"]')) && /cargar|Unexpected|SyntaxError/i.test(aviso())) || aviso()
  checks['y no cambia nada'] = (state().projectId === nuevo && state().items.length === capas) || `${state().items.length} capas`
  await platform.snap('codigo-error')

  markStep('el proyecto de antes sigue como estaba')
  await refreshProjects()
  checks['el proyecto de antes sigue en la lista'] = (suyo !== null && state().projects.some((p) => p.id === suyo)) || 'no está'
  checks['y el del código también'] = state().projects.some((p) => p.id === nuevo) || 'no está'
  return { checks }
}
