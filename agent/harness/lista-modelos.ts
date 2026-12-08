/**
 * Los modelos que se pueden elegir con un proveedor: los que ese proveedor dice tener para la clave (se le pregunta
 * en vivo) y, si no contesta o no hay clave, los del catálogo de Pi. Lo usa la pantalla «Agente» al pegar una clave
 * (`cli.ts --modelos`). La clave solo va en la cabecera de la petición y nunca se escribe.
 */
import { builtinProviders } from '@earendil-works/pi-ai/providers/all'
import { AGENTE_HTTP, CLAVES, type NombreProveedor } from './modelos.ts'
import { ocultar, recordarSecreto } from './secretos.ts'

export interface ModeloListado {
  /** El nombre con el que se pide al proveedor (con sus guiones). */
  id: string
  /** El que pone el catálogo o el proveedor, si lo da. */
  nombre?: string
  /** Si ve imágenes; sin saberlo, no se dice. */
  imagenes?: boolean
}

export interface ListaDeModelos {
  modelos: ModeloListado[]
  /** Si la lista la dio el proveedor para esta clave (y no solo el catálogo). */
  enVivo: boolean
  aviso?: string
}

/** Lo que no es para conversar: voces, imágenes, vectores… */
const NO_CHAT = /(embed|tts|whisper|transcri|dall-e|gpt-image|imagen-|image-gen|moderation|rerank|realtime|audio|speech|search-preview|veo-|lyria|aqa$)/i

type Pedir = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export interface OpcionesLista {
  entorno?: Record<string, string | undefined>
  /** Para las pruebas: otra dirección a la que preguntar. */
  url?: string
  pedir?: Pedir
  msMax?: number
}

const registro = (v: unknown): Record<string, unknown> | undefined => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)
const texto = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

/** El catálogo de Pi para un proveedor (vacío si no lo trae). */
export function catalogo(proveedor: NombreProveedor): ModeloListado[] {
  if (proveedor === 'simulado') return [{ id: 'guion', nombre: 'Guion', imagenes: true }]
  const p = builtinProviders().find((x) => x.id === proveedor)
  return (p?.getModels() ?? []).map((m) => ({ id: m.id, nombre: m.name, imagenes: m.input.includes('image') }))
}

/** A dónde se pregunta y cómo va la clave, según el proveedor. */
function peticion(proveedor: NombreProveedor, clave: string, otra?: string): { url: string; headers: Record<string, string>; forma: 'openai' | 'google' } | undefined {
  const headers: Record<string, string> = { 'User-Agent': AGENTE_HTTP, Accept: 'application/json' }
  if (proveedor === 'anthropic') return { url: `${otra ?? 'https://api.anthropic.com/v1'}/models?limit=1000`, headers: { ...headers, 'x-api-key': clave, 'anthropic-version': '2023-06-01' }, forma: 'openai' }
  if (proveedor === 'google') return { url: `${otra ?? 'https://generativelanguage.googleapis.com/v1beta'}/models?pageSize=1000`, headers: { ...headers, 'x-goog-api-key': clave }, forma: 'google' }
  if (proveedor === 'simulado') return undefined
  // Los demás hablan como OpenAI: su dirección es la de sus modelos compatibles en el catálogo.
  const base =
    otra ??
    builtinProviders()
      .find((x) => x.id === proveedor)
      ?.getModels()
      .find((m) => m.api.startsWith('openai'))?.baseUrl
  if (!base) return undefined
  return { url: `${base.replace(/\/+$/, '')}/models`, headers: { ...headers, Authorization: `Bearer ${clave}` }, forma: 'openai' }
}

/** Lee la respuesta: `{data:[{id, name|display_name}]}` (OpenAI, Anthropic, OpenRouter…) o `{models:[…]}` (Google). */
export function leerRespuesta(datos: unknown, forma: 'openai' | 'google'): ModeloListado[] {
  const raiz = registro(datos)
  if (!raiz) return []
  if (forma === 'google') {
    const lista = Array.isArray(raiz.models) ? raiz.models : []
    return lista.flatMap((m): ModeloListado[] => {
      const r = registro(m)
      const id = texto(r?.name)?.replace(/^models\//, '')
      const metodos = Array.isArray(r?.supportedGenerationMethods) ? r.supportedGenerationMethods : []
      if (!id || !metodos.includes('generateContent')) return []
      const nombre = texto(r?.displayName)
      return [{ id, ...(nombre ? { nombre } : {}) }]
    })
  }
  const lista = Array.isArray(raiz.data) ? raiz.data : []
  return lista.flatMap((m): ModeloListado[] => {
    const r = registro(m)
    const id = texto(r?.id)
    if (!id) return []
    const nombre = texto(r?.display_name) ?? texto(r?.name)
    const entrada = registro(r?.architecture)?.input_modalities
    return [{ id, ...(nombre && nombre !== id ? { nombre } : {}), ...(Array.isArray(entrada) ? { imagenes: entrada.includes('image') } : {}) }]
  })
}

/** Junta lo que dijo el proveedor con el catálogo: manda el proveedor; del catálogo salen el nombre y si ve imágenes. */
export function juntar(vivos: readonly ModeloListado[], conocidos: readonly ModeloListado[]): ModeloListado[] {
  const porId = new Map(conocidos.map((m) => [m.id, m]))
  const vistos = new Set<string>()
  return vivos.flatMap((m): ModeloListado[] => {
    if (vistos.has(m.id) || NO_CHAT.test(m.id)) return []
    vistos.add(m.id)
    const c = porId.get(m.id)
    const nombre = c?.nombre ?? m.nombre
    const imagenes = c?.imagenes ?? m.imagenes
    return [{ id: m.id, ...(nombre ? { nombre } : {}), ...(imagenes !== undefined ? { imagenes } : {}) }]
  })
}

export async function listarModelos(proveedor: NombreProveedor, opciones: OpcionesLista = {}): Promise<ListaDeModelos> {
  const conocidos = catalogo(proveedor)
  if (proveedor === 'simulado') return { modelos: conocidos, enVivo: false }
  const entorno = opciones.entorno ?? process.env
  const clave = (entorno[CLAVES[proveedor]] ?? '').trim()
  if (!clave) return { modelos: conocidos, enVivo: false, aviso: 'Sin clave: estos son los modelos que conoce Prime Cut.' }
  recordarSecreto(clave)
  const p = peticion(proveedor, clave, opciones.url)
  if (!p) return { modelos: conocidos, enVivo: false }
  const pedir: Pedir = opciones.pedir ?? ((url, init) => fetch(url, init))
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), opciones.msMax ?? 10_000)
  try {
    const r = await pedir(p.url, { headers: p.headers, signal: control.signal })
    if (r.status === 401 || r.status === 403) return { modelos: conocidos, enVivo: false, aviso: 'El proveedor no aceptó la clave: revísala.' }
    if (!r.ok) return { modelos: conocidos, enVivo: false, aviso: `El proveedor no dio su lista (${r.status}): estos son los que conoce Prime Cut.` }
    const modelos = juntar(leerRespuesta(await r.json(), p.forma), conocidos)
    return modelos.length ? { modelos, enVivo: true } : { modelos: conocidos, enVivo: false }
  } catch (e) {
    const motivo = control.signal.aborted ? 'no contestó a tiempo' : ocultar((e as Error).message)
    return { modelos: conocidos, enVivo: false, aviso: `No pude preguntar al proveedor (${motivo}): estos son los que conoce Prime Cut.` }
  } finally {
    clearTimeout(reloj)
  }
}
