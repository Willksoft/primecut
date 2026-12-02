/** Lo que comparten todas las autopruebas: el estado, esperar a que algo pase y elegir en los desplegables. */
import type {} from './model/connected'
import { useStore } from './store'


export const state = () => useStore.getState()
/** Último paso alcanzado, por si algo se cuelga. */
let step = 'arranque'
/** Dice por qué paso va la prueba (y lo recuerda por si algo se cuelga). */
export const markStep = (what: string): void => {
  step = what
}
export const currentStep = (): string => step
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function until(condition: () => boolean, what: string, limit = 60_000): Promise<void> {
  step = what
  const started = performance.now()
  while (!condition()) {
    if (performance.now() - started > limit) throw new Error(`Se agotó el tiempo esperando: ${what}`)
    await sleep(20)
  }
}

/** Elige, en los desplegables de categoría de la biblioteca, la opción con ese nombre (false si no está). */
export async function chooseOption(text: string): Promise<boolean> {
  for (const drop of document.querySelectorAll<HTMLButtonElement>('.library .dropdown')) {
    drop.click()
    await sleep(80)
    const option = [...document.querySelectorAll<HTMLButtonElement>('.dropdown-list [role="option"]')].find((o) => o.querySelector('span')?.textContent === text)
    if (option) {
      option.click()
      await sleep(80)
      return true
    }
    drop.click()
  }
  return false
}

/** Configuración (proyecto, mi biblioteca, ajustes y ayuda), preguntar antes de guardar y audio de las plantillas. No exporta. */
