/**
 * Lo que comparten todas las órdenes del agente: cómo se describe una, cómo se leen los datos que
 * llegan de fuera y cómo se guarda un cambio. Cada tema puede tener sus órdenes en su archivo
 * («tools-<tema>.ts») y sumarlas a la lista de «tools.ts».
 */
import * as core from './core.ts'
import { briefly, snapshot } from './brief.ts'

export const fail = (message: string): never => {
  throw new core.UsageError(message)
}

/** Lo que llega de fuera (MCP o consola): tidy() lo deja con el tipo de su esquema, pero el compilador no lo sabe; cada dato se estrecha con un lector explícito. */
export type Args = Record<string, unknown>

export type Schema = Record<string, unknown>
export interface Tool {
  name: string
  description: string
  properties: Record<string, Schema>
  required?: string[]
  run: (args: Args) => unknown
}

/** Lectores de un dato de fuera: dan su tipo o paran con un mensaje claro (nunca un `any`). */
export const str = (value: unknown, name: string): string => (typeof value === 'string' ? value : fail(value === undefined ? `Falta «${name}».` : `«${name}» tiene que ser texto.`))
export const num = (value: unknown, name: string): number => (typeof value === 'number' && Number.isFinite(value) ? value : fail(value === undefined ? `Falta «${name}».` : `«${name}» tiene que ser un número.`))
export const optStr = (value: unknown, name: string): string | undefined => (value === undefined ? undefined : str(value, name))
export const optNum = (value: unknown, name: string): number | undefined => (value === undefined ? undefined : num(value, name))
export const optBool = (value: unknown, name: string): boolean | undefined => (value === undefined ? undefined : typeof value === 'boolean' ? value : fail(`«${name}» tiene que ser sí o no.`))
export const optStrings = (value: unknown, name: string): string[] | undefined => (value === undefined ? undefined : Array.isArray(value) && value.every((v) => typeof v === 'string') ? value : fail(`«${name}» tiene que ser una lista de textos.`))
export const optNumbers = (value: unknown, name: string): number[] | undefined => (value === undefined ? undefined : Array.isArray(value) && value.every((v) => typeof v === 'number') ? value : fail(`«${name}» tiene que ser una lista de números.`))
export const optOneOf = <T extends string>(value: unknown, allowed: readonly T[], name: string): T | undefined =>
  value === undefined ? undefined : allowed.find((x) => x === value) ?? fail(`«${name}» es uno de: ${allowed.join(', ')}.`)
export const optNumOrStr = (value: unknown, name: string): number | string | undefined => (value === undefined ? undefined : typeof value === 'number' || typeof value === 'string' ? value : fail(`«${name}» tiene que ser un número o un nombre.`))
/** Capas o acciones por número o nombre. */
/** Una lista de objetos (capas, acciones, efectos): cada uno se estrecha después, donde se usa. */
export const optObjects = (value: unknown, name: string): Record<string, unknown>[] | undefined =>
  value === undefined ? undefined : Array.isArray(value) && value.every((v) => typeof v === 'object' && v !== null && !Array.isArray(v)) ? (value as Record<string, unknown>[]) : fail(`«${name}» tiene que ser una lista de objetos.`)
export const objects_ = (value: unknown, name: string): Record<string, unknown>[] => optObjects(value, name) ?? fail(`Falta «${name}».`)
export const mixedOrObjects = (value: unknown, name: string): (string | Record<string, unknown>)[] | undefined =>
  value === undefined ? undefined : Array.isArray(value) && value.every((v) => typeof v === 'string' || (typeof v === 'object' && v !== null && !Array.isArray(v))) ? value : fail(`«${name}» tiene que ser una lista de nombres u objetos.`)
export const optRecord = (value: unknown, name: string): Record<string, unknown> | undefined =>
  value === undefined ? undefined : typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : fail(`«${name}» tiene que ser un objeto de nombre → valor.`)

export const string = (description: string) => ({ type: 'string', description })
export const number = (description: string) => ({ type: 'number', description })
export const boolean = (description: string) => ({ type: 'boolean', description })
export const list = (description: string) => ({ type: 'array', items: { type: 'string' }, description })
export const numbers = (description: string) => ({ type: 'array', items: { type: 'number' }, description })
export const objects = (description: string) => ({ type: 'array', items: { type: 'object' }, description })

export const project = string('Ruta del archivo .primecut, o «abierto»: el que la persona tiene en la aplicación (hay que encender Configuración → Agentes)')
export const layerRefs: Schema = { type: 'array', items: {}, description: 'Varias: números o nombres' }
export const INSIDE: Schema = { type: 'string', description: 'Para ver o cambiar lo de DENTRO de un clip compuesto: número o nombre de su capa, o «principal:N»' }

export const edit = <T>(path: string, work: (s: core.Session) => T): T & { proyecto: unknown } => {
  const s = core.load(path)
  const before = snapshot(s)
  const result = work(s)
  core.save(s)
  return { ...(result as T), proyecto: briefly(before, s) }
}
