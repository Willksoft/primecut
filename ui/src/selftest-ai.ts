/** Las pruebas del canal de la IA: conexión, ajustes e instalación. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { platform } from './platform'
import { setPref, usePrefs } from './preferences'
import type {} from './model/connected'
import { useStore } from './store'


/**
 * «ia»: enciende el canal de la IA y espera a que quien lo prueba desde fuera
 * (agent/live.e2e.ts) deje un marcador llamado «fin».
 */
export async function aiChannel(): Promise<object> {
  const { createProject } = await import('./store')
  const { startAi } = await import('./ia')
  await createProject('Prueba de la IA')
  startAi()
  setPref('aiControl', true)
  const started = performance.now()
  while (!useStore.getState().markers.some((m) => m.name === 'fin') && performance.now() - started < 360_000) await new Promise((r) => setTimeout(r, 200))
  const checks = {
    'quien probaba dejó el marcador «fin»': useStore.getState().markers.some((m) => m.name === 'fin'),
    'el control sigue encendido: la IA no pudo apagarlo': usePrefs.getState().aiControl,
  }
  setPref('aiControl', false)
  // Se queda un momento abierta, ya apagada: desde fuera se comprueba que no contesta.
  await new Promise((r) => setTimeout(r, 12_000))
  return { checks }
}

/**
 * «ia-ajustes»: Configuración → Agentes como lo usaría la persona. La «descarga» es una copia del archivo
 * que diga PRIMECUT_TEST_NODE y los editores son los de una carpeta de prueba junto al informe.
 */
export async function aiSettings(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === text)
  const page = () => document.querySelector('dialog .settings-page')?.textContent ?? ''
  const waitFor = async (done: () => boolean) => {
    for (let i = 0; i < 300 && !done(); i++) await wait(100)
    return done()
  }
  document.querySelector<HTMLButtonElement>('header button[aria-label="Configuración"]')!.click()
  await wait(400)
  button('Agentes')!.click()
  checks['sin Node se ofrece descargarlo'] = (await waitFor(() => page().includes('Descargar ('))) || page().slice(0, 300)
  checks['y todavía no se puede conectar nada'] = !button('Conectar Codex') || 'hay botón'
  await platform.snap('ajustes-ia-sin-node')
  ;[...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => b.textContent!.startsWith('Descargar ('))!.click()
  const arrived = await waitFor(() => Boolean(button('Conectar Codex')) || useStore.getState().toasts.some((t) => t.kind === 'error'))
  const error = useStore.getState().toasts.find((t) => t.kind === 'error')?.text
  if (error) return { checks: { ...checks, rechazado: error } }
  checks['con Node descargado aparecen los programas'] = (arrived && /Listo \(v24/.test(page())) || page().slice(0, 300)
  button('Conectar Codex')!.click()
  checks['conectar Codex lo deja conectado'] = (await waitFor(() => page().includes('Conectada: ya puede montar'))) || useStore.getState().toasts.map((t) => t.text).join(' | ')
  await wait(500)
  await platform.snap('ajustes-ia-conectada')
  return { checks }
}

/**
 * «ia-incluido»: con el Node que ya hay (en el equipo o junto a la aplicación) no hay que descargar nada, y al encender
 * el permiso se ofrece conectar los programas que se vean (los de una carpeta de prueba).
 */
export async function aiIncluded(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === text)
  const page = () => document.querySelector('dialog .settings-page')?.textContent ?? ''
  const waitFor = async (done: () => boolean) => {
    for (let i = 0; i < 300 && !done(); i++) await wait(100)
    return done()
  }
  document.querySelector<HTMLButtonElement>('header button[aria-label="Configuración"]')!.click()
  await wait(400)
  button('Agentes')!.click()
  checks['Node ya está: no se pide descargar nada'] = (await waitFor(() => page().includes('Listo (v24'))) && !page().includes('Descargar (') || page().slice(0, 300)
  // El permiso viene encendido de fábrica: se apaga primero para comprobar que al encenderlo se ofrece conectar.
  setPref('aiControl', false)
  await wait(200)
  document.querySelector<HTMLInputElement>('dialog input[role="switch"]')!.click()
  checks['al encender, se ofrece conectar lo que se ve'] = (await waitFor(() => Boolean(document.querySelector('dialog.confirm')))) || 'no preguntó'
  button('Conectar')?.click()
  checks['y queda conectado'] = (await waitFor(() => page().includes('Conectada: ya puede montar'))) || page().slice(0, 300)
  await wait(500)
  await platform.snap('ajustes-ia-incluido')
  setPref('aiControl', false)
  return { checks }
}
