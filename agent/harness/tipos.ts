/**
 * Los tipos que comparten el motor del harness, la puerta a los modelos y la consola. La
 * conversación y la conexión con cada proveedor son las de Pi (@earendil-works/pi-ai y
 * pi-agent-core); aquí solo está lo propio de Prime Cut Pro.
 */
import type { StreamFn } from '@earendil-works/pi-agent-core'
import type { Api, Model, SimpleStreamOptions } from '@earendil-works/pi-ai'

/** Una imagen que devolvió una herramienta, ya leída: sus bytes no cambian aunque el archivo cambie después. */
export interface Imagen {
  mime: 'image/png' | 'image/jpeg'
  base64: string
  /** De dónde salió (solo para el registro y los textos de sustitución). */
  ruta: string
  bytes: number
}

export interface DefinicionHerramienta {
  nombre: string
  descripcion: string
  /** Esquema JSON del objeto de datos. */
  esquema: Record<string, unknown>
}

export interface Uso {
  entrada: number
  salida: number
  cacheLeida: number
  cacheEscrita: number
}

export const usoVacio = (): Uso => ({ entrada: 0, salida: 0, cacheLeida: 0, cacheEscrita: 0 })

/** Cómo se insiste cuando la red o el proveedor fallan. */
export interface OpcionesRed {
  /** Cuántas veces se reintenta como mucho (además del primer intento). */
  reintentos: number
  /** Milisegundos sin recibir nada antes de dar la petición por colgada. */
  silencioMs: number
  /** Espera máxima entre reintentos. */
  esperaMaximaMs: number
}

/** Un aviso de la red mientras se pide (reintentos). */
export interface AvisoRed {
  intento: number
  esperaMs: number
  motivo: string
}

/** Un modelo listo para usar: sale de `modelos.ts` (o del guion simulado de las pruebas). */
export interface Proveedor {
  readonly nombre: string
  readonly modelo: Model<Api>
  /** Si el modelo recibe imágenes; si no, se le dice en texto que las hay y dónde. */
  readonly veImagenes: boolean
  /** Pide una respuesta al modelo (la forma que espera el ciclo de Pi). */
  readonly pedir: StreamFn
  /** Lo propio de cada petición: clave, razonamiento, cabeceras. */
  readonly opciones: SimpleStreamOptions
  readonly red: OpcionesRed
}

/** Un encargo anterior de la misma conversación: lo que se pidió y lo que contó el modelo al acabar. */
export interface TurnoAnterior {
  encargo: string
  resumen?: string
  /** No montó nada: contestó con preguntas y sugerencias («resumen» es lo que le dijo). */
  pregunto?: boolean
}

/** Cómo acabó una sesión. «pregunta»: no montó nada, contestó con preguntas y sugerencias y espera a la persona. */
export type EstadoFinal = 'terminado' | 'pregunta' | 'incompleto' | 'cancelado' | 'error'

export interface Resumen {
  estado: EstadoFinal
  motivo: string
  proveedor: string
  modelo: string
  pasos: number
  llamadas: number
  segundos: number
  tokens: Uso & { total: number }
  /** Coste en dólares según el catálogo de precios de Pi (0 si no se conoce). */
  costeUsd: number
  salida: string
  proyecto: string
  existeProyecto: boolean
  revision: { aprobado: boolean; vuelta?: string; pendientes: string[] } | null
  resumenDelModelo?: string
  /** Con «pregunta»: encargos que la persona puede elegir con un clic. */
  sugerencias?: string[]
  archivosCreados: string[]
  registro: string
}

/** Lo que el motor va contando: la consola lo escribe y un panel de la aplicación podría pintarlo. */
export type Evento =
  | { tipo: 'inicio'; salida: string; proyecto: string; proveedor: string; modelo: string; herramientas: number }
  | { tipo: 'paso'; paso: number; maximo: number }
  | { tipo: 'modelo'; texto: string }
  | { tipo: 'correccion'; texto: string }
  /** `breve`: lo que pide, reducido a lo que sirve para contarlo (breve.ts), en JSON entero. */
  | { tipo: 'llamada'; id: string; herramienta: string; datos: string; breve?: string }
  | { tipo: 'resultado'; id: string; herramienta: string; ok: boolean; texto: string; imagenes: number; ms: number; rutas: string[] }
  /** El proyecto de la sesión cambió en el disco (para quien lo enseña mientras se monta). */
  | { tipo: 'cambio'; proyecto: string; cambios: number }
  | { tipo: 'aviso'; texto: string }
  | { tipo: 'reintento'; intento: number; esperaMs: number; motivo: string }
  | { tipo: 'tokens'; uso: Uso; total: number; contexto: number }
  | { tipo: 'recorte'; imagenes: number; textos: number; rondas: number }
  | { tipo: 'fin'; resumen: Resumen }
