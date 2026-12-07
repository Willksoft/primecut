/**
 * El registro de la sesión: un evento JSON por línea en la carpeta de salida. Sin claves (todo
 * pasa por `ocultar`) y sin imágenes en bruto (los eventos solo llevan rutas y cuántas).
 */
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { ocultar } from './secretos.ts'
import type { Evento } from './tipos.ts'

const MAX_CAMPO = 4_000

/** Recorta textos largos y quita cualquier cosa que parezca base64 de una imagen. */
function limpiar(valor: unknown): unknown {
  if (typeof valor === 'string') {
    const sinImagenes = valor.replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g, '[imagen]').replace(/[A-Za-z0-9+/]{400,}={0,2}/g, '[datos en base64]')
    const corto = sinImagenes.length > MAX_CAMPO ? `${sinImagenes.slice(0, MAX_CAMPO)}… [${sinImagenes.length} caracteres]` : sinImagenes
    return ocultar(corto)
  }
  if (Array.isArray(valor)) return valor.map(limpiar)
  if (typeof valor === 'object' && valor !== null) return Object.fromEntries(Object.entries(valor as Record<string, unknown>).map(([k, v]) => [k, limpiar(v)]))
  return valor
}

export class Registro {
  readonly ruta: string
  constructor(ruta: string) {
    this.ruta = ruta
    mkdirSync(dirname(ruta), { recursive: true })
  }
  escribir(evento: Evento | { tipo: string; [clave: string]: unknown }): void {
    try {
      appendFileSync(this.ruta, `${JSON.stringify({ en: new Date().toISOString(), ...(limpiar(evento) as object) })}\n`)
    } catch (e) {
      // Un registro que no se puede escribir no para el trabajo; se avisa por la salida de errores.
      process.stderr.write(`No se pudo escribir el registro: ${ocultar((e as Error).message)}\n`)
    }
  }
}
