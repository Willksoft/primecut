/**
 * Pruebas de la conexión con los modelos (la de Pi más lo nuestro) contra un servidor HTTP local
 * que imita a Anthropic y a OpenAI: llamadas a herramientas, imágenes que llegan, reintentos,
 * errores, respuestas mal formadas, silencios, cancelación y claves que no salen. Sin internet ni
 * clave de verdad.
 */
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { contentText, normalizeContext, type AssistantMessage, type Message, type ToolCall } from '@earendil-works/pi-ai'
import { conReintentos } from './conexion.ts'
import { crearProveedor, type ConfigModelo } from './modelos.ts'
import { ocultar } from './secretos.ts'
import { arrancarServidor, type ServidorSimulado } from './servidor-simulado.ts'
import type { AvisoRed, OpcionesRed, Proveedor } from './tipos.ts'

const CLAVE = 'sk-ant-prueba-SECRETA-0123456789'
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const SISTEMA = 'Instrucciones.\n- Proyecto que hay que entregar: C:/tmp/demo.primecut (créalo tú; no existe todavía)'
const red: OpcionesRed = { reintentos: 3, esperaMaximaMs: 20, silencioMs: 20_000 }
const LLAMADA = { proyecto: 'C:/tmp/demo.primecut', nombre: 'Demo del harness', formato: '9:16', segundos: 5 }

let servidor: ServidorSimulado
before(async () => {
  servidor = await arrancarServidor()
})
after(() => servidor.cerrar())

const anthropic = (extra: Partial<ConfigModelo> = {}) => crearProveedor({ proveedor: 'anthropic', url: servidor.url, entorno: { ANTHROPIC_API_KEY: CLAVE }, red, ...extra })
const openai = (extra: Partial<ConfigModelo> = {}) => crearProveedor({ proveedor: 'openai', modelo: 'deepseek-chat', url: `${servidor.url}/v1`, entorno: { OPENAI_API_KEY: CLAVE }, red, ...extra })

const COSTE_CERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }

/** Una conversación con una ronda ya hecha que devolvió una imagen. */
const conversacion = (p: Proveedor): Message[] => [
  { role: 'system', content: SISTEMA, toolsAdded: [{ name: 'primecut_nuevo', description: 'Crea', parameters: { type: 'object', properties: {} } }], timestamp: 1 },
  { role: 'user', content: 'Encargo de la persona (esto sí son instrucciones):\n<<<\nHaz un anuncio\n>>>', timestamp: 2 },
  { role: 'assistant', content: [{ type: 'text', text: 'Miro.' }, { type: 'toolCall', id: 'llamada-1', name: 'primecut_ver_cuadros', arguments: { proyecto: 'demo.primecut' } }], api: p.modelo.api, provider: p.modelo.provider, model: p.modelo.id, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: COSTE_CERO }, stopReason: 'toolUse', timestamp: 3 },
  { role: 'toolResult', toolCallId: 'llamada-1', toolName: 'primecut_ver_cuadros', content: [{ type: 'text', text: '{"segundos":[0]}' }, { type: 'image', data: PNG, mimeType: 'image/png' }], isError: false, timestamp: 4 },
]

async function pedir(p: Proveedor, avisos: AvisoRed[] = [], mensajes = conversacion(p), senal?: AbortSignal): Promise<AssistantMessage> {
  const flujo = await conReintentos(p.pedir, p.red, (a) => avisos.push(a))(p.modelo, normalizeContext({ messages: mensajes }), { ...p.opciones, signal: senal, maxTokens: 1000 })
  return flujo.result()
}

const llamadasDe = (m: AssistantMessage): ToolCall[] => m.content.filter((c): c is ToolCall => c.type === 'toolCall')

test('Anthropic: herramientas, imágenes, razonamiento firmado, caché y consumo', async () => {
  servidor.recibidos.length = 0
  const p = anthropic()
  const r = await pedir(p)
  const recibido = servidor.recibidos.at(-1)!
  assert.equal(recibido.api, 'anthropic')
  assert.equal(recibido.cabeceras['x-api-key'], CLAVE)
  assert.equal(recibido.imagenesUltimo, 1)
  assert.equal(recibido.base64Ultimo[0], PNG)
  assert.match(JSON.stringify(recibido.cuerpo), /cache_control/)
  // El guion en la ronda 1 crea el proyecto.
  assert.equal(r.stopReason, 'toolUse', r.errorMessage)
  assert.equal(llamadasDe(r)[0].name, 'primecut_nuevo')
  assert.deepEqual(llamadasDe(r)[0].arguments, LLAMADA)
  assert.equal(r.usage.input, 1000)
  assert.equal(r.usage.cacheRead, 200)
  assert.ok(r.usage.cost.total > 0)
  // Lo que devolvió vuelve con su firma en la siguiente petición.
  await pedir(p, [], [...conversacion(p), r, { role: 'toolResult', toolCallId: llamadasDe(r)[0].id, toolName: 'primecut_nuevo', content: [{ type: 'text', text: 'ok' }], isError: false, timestamp: 5 }])
  assert.match(JSON.stringify(servidor.recibidos.at(-1)!.cuerpo.messages), /"signature":"firma-1"/)
})

test('compatible con OpenAI: herramientas, imágenes y consumo', async () => {
  servidor.recibidos.length = 0
  const r = await pedir(openai())
  const recibido = servidor.recibidos.at(-1)!
  assert.equal(recibido.api, 'openai')
  assert.equal(recibido.cabeceras.authorization, `Bearer ${CLAVE}`)
  assert.equal(recibido.imagenesUltimo, 1)
  assert.equal(recibido.base64Ultimo[0], PNG)
  const mensajes = recibido.cuerpo.messages as { role: string; tool_call_id?: string }[]
  assert.deepEqual(mensajes.map((m) => m.role), ['system', 'user', 'assistant', 'tool', 'user'])
  assert.equal(mensajes[3].tool_call_id, 'llamada-1')
  assert.equal(recibido.cuerpo.max_tokens, 1000)
  assert.deepEqual(llamadasDe(r)[0].arguments, LLAMADA)
  assert.equal(r.usage.input, 1000)
  assert.equal(r.usage.cacheRead, 200)
  assert.equal(r.usage.output, 60)
})

test('un modelo sin imágenes no las recibe', async () => {
  const p = openai({ imagenes: false })
  assert.equal(p.veImagenes, false)
  await pedir(p)
  assert.equal(servidor.recibidos.at(-1)!.imagenesUltimo, 0)
  assert.doesNotMatch(JSON.stringify(servidor.recibidos.at(-1)!.cuerpo), /iVBORw0KGgo/)
})

test('reintentos: 429 con retry-after, 500, conexión cortada y streaming roto; luego sale bien', async () => {
  for (const p of [anthropic(), openai()]) {
    servidor.recibidos.length = 0
    servidor.fallos.push({ tipo: 'estado', estado: 429, retryAfter: '0' }, { tipo: 'estado', estado: 500 }, { tipo: 'cortar' })
    const avisos: AvisoRed[] = []
    const r = await pedir(p, avisos)
    assert.equal(llamadasDe(r)[0]?.name, 'primecut_nuevo', r.errorMessage)
    assert.equal(avisos.length, 3, p.nombre)
    assert.equal(avisos[0].esperaMs, 0)
    assert.equal(servidor.recibidos.length, 4)
    for (const tipo of ['sse-roto', 'malformado'] as const) {
      servidor.fallos.push({ tipo })
      const otra = await pedir(p, avisos)
      assert.equal(llamadasDe(otra)[0]?.name, 'primecut_nuevo', `${p.nombre} ${tipo}: ${otra.errorMessage}`)
    }
  }
})

test('si sigue fallando se rinde tras los reintentos, y un silencio largo se corta', async () => {
  servidor.recibidos.length = 0
  servidor.fallos.push(...Array.from({ length: 4 }, () => ({ tipo: 'estado' as const, estado: 503 })))
  const r = await pedir(openai())
  assert.equal(r.stopReason, 'error')
  assert.equal(servidor.recibidos.length, 4)
  servidor.fallos.push({ tipo: 'mudo' })
  const avisos: AvisoRed[] = []
  const mudo = await pedir(openai({ red: { ...red, silencioMs: 300 } }), avisos)
  assert.equal(llamadasDe(mudo)[0]?.name, 'primecut_nuevo', mudo.errorMessage)
  assert.match(avisos[0].motivo, /dejó de mandar datos/)
})

test('errores que no se reintentan: 400 y 401, y la clave se tapa en el mensaje', async () => {
  for (const estado of [400, 401]) {
    servidor.recibidos.length = 0
    servidor.fallos.push({ tipo: 'estado', estado, cuerpo: JSON.stringify({ type: 'error', error: { type: 'x', message: `clave no válida: ${CLAVE}` } }) })
    const r = await pedir(anthropic())
    assert.equal(r.stopReason, 'error')
    assert.equal(servidor.recibidos.length, 1, String(estado))
    assert.match(r.errorMessage ?? '', new RegExp(String(estado)))
    assert.doesNotMatch(ocultar(r.errorMessage ?? ''), /SECRETA/)
  }
})

test('datos de una llamada que no son JSON: quedan marcados para devolvérselo al modelo', async () => {
  servidor.fallos.push({ tipo: 'datos-rotos' })
  const r = await pedir(openai())
  assert.ok(llamadasDe(r)[0].argumentsError, contentText(r.content.filter((c) => c.type === 'text')))
})

test('la cancelación corta la espera de un reintento', async () => {
  servidor.fallos.push({ tipo: 'estado', estado: 503, retryAfter: '30' })
  const p = anthropic({ red: { ...red, esperaMaximaMs: 30_000 } })
  const control = new AbortController()
  const inicio = Date.now()
  const avisos: AvisoRed[] = []
  const flujo = await conReintentos(p.pedir, p.red, (a) => {
    avisos.push(a)
    setTimeout(() => control.abort(), 20)
  })(p.modelo, normalizeContext({ messages: conversacion(p) }), { ...p.opciones, signal: control.signal })
  assert.equal((await flujo.result()).stopReason, 'aborted')
  assert.equal(avisos.length, 1)
  assert.ok(Date.now() - inicio < 10_000)
  servidor.fallos.length = 0
})

test('claves: solo de variables de entorno, y se tapan en cualquier texto', () => {
  assert.throws(() => crearProveedor({ proveedor: 'anthropic', entorno: {} }), /ANTHROPIC_API_KEY/)
  assert.throws(() => crearProveedor({ proveedor: 'openai', modelo: 'x', url: 'https://api.ejemplo.com', entorno: {} }), /OPENAI_API_KEY/)
  assert.ok(crearProveedor({ proveedor: 'openai', modelo: 'llama', url: 'http://localhost:11434/v1', entorno: {} }))
  crearProveedor({ proveedor: 'openai', modelo: 'x', url: 'http://localhost:1/v1', claveEnv: 'MI_CLAVE', entorno: { MI_CLAVE: 'otra-clave-muy-secreta' } })
  assert.doesNotMatch(ocultar('error con otra-clave-muy-secreta dentro'), /muy-secreta/)
  assert.doesNotMatch(ocultar('Authorization: Bearer abcdefghijklmnop'), /abcdefghijklmnop/)
  assert.doesNotMatch(ocultar('{"x-api-key":"zzzzzzzzzzzz"}'), /zzzzzzzzzzzz/)
})

test('proveedores del catálogo de Pi: cada uno con su clave y sus modelos', () => {
  const entorno = { ANTHROPIC_API_KEY: 'sk-ant-catalogo-123456', DEEPSEEK_API_KEY: 'sk-ds-catalogo-123456', OPENCODE_API_KEY: 'sk-oc-catalogo-123456' }
  const p = crearProveedor({ proveedor: 'anthropic', entorno })
  assert.equal(p.modelo.id, 'claude-opus-5-5')
  assert.ok(p.veImagenes)
  assert.throws(() => crearProveedor({ proveedor: 'deepseek', entorno }), /--modelo/)
  // Un modelo que el proveedor da (su lista en vivo) y el catálogo aún no trae: por su dirección compatible con OpenAI.
  const nuevo = crearProveedor({ proveedor: 'deepseek', modelo: 'deepseek-v9-nuevo', entorno })
  assert.equal(nuevo.modelo.id, 'deepseek-v9-nuevo')
  assert.equal(nuevo.modelo.api, 'openai-completions')
  assert.match(nuevo.modelo.baseUrl, /deepseek/)
  // Sin esa dirección (Anthropic habla otra lengua), sigue diciendo cuáles tiene.
  assert.throws(() => crearProveedor({ proveedor: 'anthropic', modelo: 'no-existe', entorno }), /Algunos de los suyos: .*claude/)
  assert.throws(() => crearProveedor({ proveedor: 'openrouter', modelo: 'x', entorno }), /OPENROUTER_API_KEY/)
  assert.throws(() => crearProveedor({ proveedor: 'anthropic', esfuerzo: 'muchisimo', entorno }), /--esfuerzo/)
  assert.ok(crearProveedor({ proveedor: 'opencode', modelo: 'claude-fable-5', entorno }))
})
