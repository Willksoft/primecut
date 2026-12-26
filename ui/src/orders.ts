/** Deja que el grabador de macros vea las órdenes de los botones y los atajos. Aparte de commands.ts para no cruzar importaciones. */
import { ORDERS, type OrderName } from './model/macro'

/** Recibe la orden, su dato si lleva uno y cómo hacerla; devuelve lo que devuelva. */
export type Watcher = (name: OrderName, value: string | number | undefined, run: () => unknown) => unknown

let watcher: Watcher | null = null

export const watchOrders = (next: Watcher | null): void => {
  watcher = next
}

/** Pone el vigía delante de las órdenes que un macro sabe repetir; sin él, cada una hace lo de siempre. */
export function watched<T extends Record<OrderName, unknown>>(commands: T): T {
  const all = commands as Record<string, unknown>
  for (const name of ORDERS) {
    const run = commands[name] as (...args: unknown[]) => unknown
    all[name] = (...args: unknown[]) => {
      if (!watcher) return run(...args)
      // Un botón pasa el evento del ratón: eso no es un dato de la orden.
      const value = typeof args[0] === 'string' || typeof args[0] === 'number' ? args[0] : undefined
      return watcher(name, value, () => run(...args))
    }
  }
  return commands
}
