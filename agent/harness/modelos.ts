/**
 * La única puerta a los modelos: de una configuración sale un `Proveedor` (tipos.ts). La conexión
 * con cada proveedor la pone Pi (@earendil-works/pi-ai).
 * Las claves se leen SOLO de variables de entorno y se apuntan para taparlas en todo lo que se escribe.
 */
import type { StreamFn } from '@earendil-works/pi-agent-core'
import { createProvider, envApiKeyAuth, type Api, type Model, type Provider, type SimpleStreamOptions, type ThinkingLevel } from '@earendil-works/pi-ai'
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy'
import { builtinProviders } from '@earendil-works/pi-ai/providers/all'
import { OPCIONES_RED } from './conexion.ts'
import { recordarSecreto } from './secretos.ts'
import { proveedorSimulado } from './simulado.ts'
import type { OpcionesRed, Proveedor } from './tipos.ts'

/** Cada proveedor que se ofrece y la variable de entorno donde se espera su clave. */
export const CLAVES = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
  opencode: 'OPENCODE_API_KEY',
  'opencode-go': 'OPENCODE_API_KEY',
  google: 'GEMINI_API_KEY',
  groq: 'GROQ_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  xai: 'XAI_API_KEY',
} as const

export type NombreProveedor = keyof typeof CLAVES | 'simulado'

export const NOMBRES: readonly NombreProveedor[] = [...(Object.keys(CLAVES) as (keyof typeof CLAVES)[]), 'simulado']

export const esProveedor = (nombre: string): nombre is NombreProveedor => (NOMBRES as readonly string[]).includes(nombre)

export const ESFUERZOS: readonly ThinkingLevel[] = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max']

export interface ConfigModelo {
  proveedor: NombreProveedor
  modelo?: string
  /** Otra dirección. Con «openai», cualquier servidor compatible con chat completions. */
  url?: string
  /** Variable de entorno con la clave (por defecto, la de CLAVES). */
  claveEnv?: string
  imagenes?: boolean
  esfuerzo?: string
  parametroTokens?: 'max_tokens' | 'max_completion_tokens'
  red?: Partial<OpcionesRed>
  /** Variables de entorno de donde leer (las pruebas pasan las suyas). */
  entorno?: Record<string, string | undefined>
}

export const MODELO_ANTHROPIC = 'claude-opus-5-5'

/** Con qué nombre se presenta el harness a los proveedores: genérico, sin datos del proyecto ni de nadie. */
export const AGENTE_HTTP = 'video-agent-harness/1.0'

const local = (url: string | undefined) => !!url && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(url)

const SIN_COSTE = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }

/** Un servidor compatible con chat completions que no está en el catálogo de Pi. */
function compatible(config: ConfigModelo, url: string, id: string, variable: string): { proveedor: Provider; modelo: Model<Api> } {
  const modelo: Model<'openai-completions'> = {
    id,
    name: id,
    api: 'openai-completions',
    provider: 'compatible',
    baseUrl: url,
    reasoning: !!config.esfuerzo,
    input: ['text', 'image'],
    cost: SIN_COSTE,
    contextWindow: 128_000,
    maxTokens: 32_000,
    compat: {
      // Lo que entiende cualquier servidor, aunque no sea OpenAI.
      supportsStore: false,
      supportsDeveloperRole: false,
      supportsReasoningEffort: !!config.esfuerzo,
      supportsStrictMode: false,
      maxTokensField: config.parametroTokens ?? 'max_tokens',
    },
  }
  const proveedor = createProvider({ id: 'compatible', baseUrl: url, auth: { apiKey: envApiKeyAuth('Clave', [variable]) }, models: [modelo], api: openAICompletionsApi() })
  return { proveedor, modelo }
}

/** Un modelo del catálogo de Pi, con la dirección que se haya pedido. */
function delCatalogo(config: ConfigModelo, nombre: string, id: string): { proveedor: Provider; modelo: Model<Api> } {
  const proveedor = builtinProviders().find((p) => p.id === nombre)
  if (!proveedor) throw new Error(`Pi no trae el proveedor «${nombre}».`)
  const modelos = proveedor.getModels()
  let modelo = modelos.find((m) => m.id === id)
  // Con otra dirección (un intermediario) vale un nombre que no esté en el catálogo.
  if (!modelo && config.url && nombre === 'anthropic') modelo = { id, name: id, api: 'anthropic-messages', provider: 'anthropic', baseUrl: config.url, reasoning: false, input: ['text', 'image'], cost: SIN_COSTE, contextWindow: 200_000, maxTokens: 32_000 }
  // Uno que el proveedor ofrece (sale en su lista, lista-modelos.ts) pero que el catálogo aún no trae: por su dirección
  // compatible con OpenAI, si la tiene.
  const compatibleBase = config.url ?? modelos.find((m) => m.api === 'openai-completions')?.baseUrl
  if (!modelo && compatibleBase) return compatible(config, compatibleBase, id, config.claveEnv ?? CLAVES[nombre as keyof typeof CLAVES])
  if (!modelo) {
    const parecidos = modelos.filter((m) => m.id.includes(id.split(/[-/]/)[0])).slice(0, 12)
    throw new Error(`«${nombre}» no tiene el modelo «${id}». Algunos de los suyos: ${(parecidos.length ? parecidos : modelos.slice(0, 12)).map((m) => m.id).join(', ')}.`)
  }
  return { proveedor, modelo: config.url ? { ...modelo, baseUrl: config.url } : modelo }
}

export function crearProveedor(config: ConfigModelo): Proveedor {
  const entorno = config.entorno ?? process.env
  if (config.proveedor === 'simulado') return proveedorSimulado()
  const nombre = config.proveedor
  const variable = config.claveEnv ?? CLAVES[nombre]
  const clave = (entorno[variable] ?? '').trim()
  recordarSecreto(clave)
  const id = config.modelo ?? (nombre === 'anthropic' ? MODELO_ANTHROPIC : undefined)
  if (!id) throw new Error(`Con --proveedor ${nombre} hay que decir el modelo (--modelo)${nombre === 'openai' ? ', por ejemplo gpt-5 o llama3.1' : ''}.`)
  if (!clave && !local(config.url)) throw new Error(`Falta la clave: define la variable de entorno ${variable} (o di otra con --clave-env). Solo un servidor local (localhost) puede ir sin clave.`)
  const esfuerzo = ESFUERZOS.find((e) => e === config.esfuerzo)
  if (config.esfuerzo && !esfuerzo) throw new Error(`«--esfuerzo» es ${ESFUERZOS.join(', ')}.`)
  const { proveedor, modelo: base } = nombre === 'openai' && config.url ? compatible(config, config.url, id, variable) : delCatalogo(config, nombre, id)
  const veImagenes = config.imagenes !== false && base.input.includes('image')
  const modelo: Model<Api> = veImagenes ? base : { ...base, input: ['text'] }
  // Pi pide siempre alguna clave; a un servidor local le da igual cuál.
  const opciones: SimpleStreamOptions = { apiKey: clave || 'sin-clave', identity: { userAgent: { custom: AGENTE_HTTP } }, ...(esfuerzo ? { reasoning: esfuerzo } : {}) }
  const pedir: StreamFn = (m, contexto, o) => proveedor.streamSimple(m, contexto, o)
  return { nombre, modelo, veImagenes, pedir, opciones, red: { ...OPCIONES_RED, ...config.red } }
}
