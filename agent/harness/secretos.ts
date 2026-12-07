/**
 * Que ninguna clave salga de la memoria: todo texto que va al registro, a la consola o a un
 * mensaje de error pasa por `ocultar`. Se tapan las claves que se conocen (las de las variables
 * de entorno usadas) y lo que tiene pinta de clave aunque no se conozca.
 */

const TAPADO = '[clave oculta]'

const conocidas = new Set<string>()

/** Apunta un valor secreto para taparlo siempre (solo si es lo bastante largo para no tapar palabras). */
export function recordarSecreto(valor: string | undefined): void {
  if (valor && valor.trim().length >= 6) conocidas.add(valor.trim())
}

const PATRONES: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{8,}/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /((?:x-api-key|api[_-]?key|authorization|access[_-]?token)["']?\s*[:=]\s*["']?)[^\s"',}]{6,}/gi,
]

export function ocultar(texto: string): string {
  let out = texto
  for (const clave of conocidas) out = out.split(clave).join(TAPADO)
  for (const patron of PATRONES) out = out.replace(patron, (todo: string, prefijo?: string) => (typeof prefijo === 'string' && todo.startsWith(prefijo) ? `${prefijo}${TAPADO}` : TAPADO))
  return out
}
