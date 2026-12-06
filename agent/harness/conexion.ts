/**
 * Insistir cuando la red o el proveedor fallan, por encima de la conexión de Pi: reintentos
 * acotados (respetando «retry-after»), aviso de cada uno, corte de una respuesta que se queda
 * muda y cancelación también durante la espera. La respuesta se entrega entera al terminar: así
 * un intento que se corta a medias no deja restos en la conversación.
 */
import type { StreamFn } from '@earendil-works/pi-agent-core'
import { createAssistantMessageEventStream, isRetryableAssistantError, retryDelayMs, type AssistantMessage } from '@earendil-works/pi-ai'
import { ocultar } from './secretos.ts'
import type { AvisoRed, OpcionesRed } from './tipos.ts'

export const OPCIONES_RED: OpcionesRed = { reintentos: 4, silencioMs: 180_000, esperaMaximaMs: 60_000 }

/** Estados HTTP con los que vale la pena volver a probar. */
const REINTENTABLES = new Set([408, 409, 425, 429, 500, 502, 503, 504, 520, 524, 529])

/** Espera que se corta si se cancela (devuelve false). */
function esperar(ms: number, senal: AbortSignal | undefined): Promise<boolean> {
  return new Promise((listo) => {
    if (senal?.aborted) return listo(false)
    const alCancelar = () => {
      clearTimeout(reloj)
      listo(false)
    }
    const reloj = setTimeout(() => {
      senal?.removeEventListener('abort', alCancelar)
      listo(true)
    }, ms)
    senal?.addEventListener('abort', alCancelar, { once: true })
  })
}

/** «retry-after» en segundos o como fecha, o «retry-after-ms». */
function leerEspera(cabeceras: Record<string, string>): number | undefined {
  const enMs = Number(cabeceras['retry-after-ms'] ?? NaN)
  if (Number.isFinite(enMs) && enMs >= 0) return enMs
  const valor = cabeceras['retry-after']
  if (!valor) return undefined
  const segundos = Number(valor)
  if (Number.isFinite(segundos) && segundos >= 0) return segundos * 1000
  const fecha = Date.parse(valor)
  return Number.isFinite(fecha) ? Math.max(0, fecha - Date.now()) : undefined
}

export function conReintentos(base: StreamFn, red: OpcionesRed, avisar: (aviso: AvisoRed) => void): StreamFn {
  return (modelo, contexto, opciones) => {
    const salida = createAssistantMessageEventStream()
    const fuera = opciones?.signal

    const unIntento = async () => {
      const control = new AbortController()
      const alCancelar = () => control.abort()
      fuera?.addEventListener('abort', alCancelar, { once: true })
      if (fuera?.aborted) control.abort()
      let colgado = false
      let reloj: ReturnType<typeof setTimeout> | undefined
      const latido = () => {
        clearTimeout(reloj)
        reloj = setTimeout(() => {
          colgado = true
          control.abort()
        }, red.silencioMs)
      }
      let estado: number | undefined
      let espera: number | undefined
      try {
        latido()
        const flujo = await base(modelo, contexto, {
          ...opciones,
          signal: control.signal,
          // Los reintentos los lleva esta función, para poder contarlos.
          maxRetries: 0,
          onResponse: async (respuesta, m) => {
            latido()
            if (respuesta.status >= 400) {
              estado = respuesta.status
              espera = leerEspera(respuesta.headers)
            }
            await opciones?.onResponse?.(respuesta, m)
          },
        })
        for await (const evento of flujo) if (evento.type !== 'error') latido()
        let mensaje = await flujo.result()
        if (colgado) mensaje = { ...mensaje, stopReason: 'error', errorMessage: `El proveedor dejó de mandar datos durante ${Math.round(red.silencioMs / 1000)} s.` }
        return { mensaje, estado, espera, colgado }
      } finally {
        clearTimeout(reloj)
        fuera?.removeEventListener('abort', alCancelar)
      }
    }

    const entregar = (mensaje: AssistantMessage) => {
      if (mensaje.stopReason === 'error' || mensaje.stopReason === 'aborted') salida.push({ type: 'error', reason: mensaje.stopReason, error: mensaje })
      else salida.push({ type: 'done', reason: mensaje.stopReason === 'length' || mensaje.stopReason === 'toolUse' ? mensaje.stopReason : 'stop', message: mensaje })
    }

    const trabajar = async () => {
      for (let intento = 0; ; intento++) {
        const { mensaje, estado, espera, colgado } = await unIntento()
        if (fuera?.aborted) return entregar({ ...mensaje, stopReason: 'aborted' })
        if (mensaje.stopReason !== 'error') return entregar(mensaje)
        const vale = colgado || (estado === undefined ? isRetryableAssistantError(mensaje) : REINTENTABLES.has(estado) && (estado !== 429 || isRetryableAssistantError(mensaje)))
        if (!vale || intento >= red.reintentos) return entregar(mensaje)
        const ms = Math.min(red.esperaMaximaMs, espera ?? retryDelayMs({ baseDelayMs: 1000, maxAgentDelayMs: red.esperaMaximaMs }, intento + 1))
        avisar({ intento: intento + 1, esperaMs: ms, motivo: ocultar(mensaje.errorMessage ?? 'Fallo del proveedor.') })
        if (!(await esperar(ms, fuera))) return entregar({ ...mensaje, stopReason: 'aborted' })
      }
    }

    void trabajar().catch((e: unknown) => {
      entregar({
        role: 'assistant',
        content: [],
        api: modelo.api,
        provider: modelo.provider,
        model: modelo.id,
        usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
        stopReason: 'error',
        errorMessage: ocultar(e instanceof Error ? e.message : String(e)),
        timestamp: Date.now(),
      })
    })
    return salida
  }
}
