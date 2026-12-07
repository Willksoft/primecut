/**
 * Para las pruebas: un servidor HTTP local que imita la API de mensajes de Anthropic y la de chat
 * completions de OpenAI, en streaming, y responde con el guion de `simulado.ts`. Apunta lo
 * que recibe (cabeceras, cuerpos, imágenes) y puede fallar a propósito (429, 500, JSON roto, 401).
 * No sale a internet.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { encargoDe, guionDemo, type PasoGuion } from './simulado.ts'

export type Fallo =
  | { tipo: 'estado'; estado: number; cuerpo?: string; retryAfter?: string }
  | { tipo: 'malformado' }
  | { tipo: 'sse-roto' }
  | { tipo: 'cortar' }
  /** Empieza a contestar y no manda nada más. */
  | { tipo: 'mudo' }
  /** Una llamada cuyos datos no son un JSON válido. */
  | { tipo: 'datos-rotos' }

export interface Recibido {
  api: 'anthropic' | 'openai'
  cabeceras: Record<string, string | string[] | undefined>
  cuerpo: Record<string, unknown>
  /** Cuántas imágenes llegaron en el último mensaje (resultados de herramientas). */
  imagenesUltimo: number
  /** Bytes en base64 de esas imágenes (para comprobar que son las de verdad). */
  base64Ultimo: string[]
}

export interface ServidorSimulado {
  url: string
  recibidos: Recibido[]
  fallos: Fallo[]
  guion: (sistema: string, ronda: number, encargo: string) => PasoGuion
  cerrar(): Promise<void>
}

/** Lectores de lo que llega en las peticiones. */
const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const texto = (v: unknown): string => (typeof v === 'string' ? v : '')
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
/** El contenido de un mensaje, venga como texto o en partes. */
const letras = (v: unknown): string => (typeof v === 'string' ? v : lista(v).filter(esObjeto).map((p) => texto(p.text)).join(''))

const leer = (req: IncomingMessage) =>
  new Promise<string>((listo, mal) => {
    const trozos: Buffer[] = []
    req.on('data', (t: Buffer) => trozos.push(t))
    req.on('end', () => listo(Buffer.concat(trozos).toString('utf8')))
    req.on('error', mal)
  })

function imagenesAnthropic(mensajes: unknown[]): string[] {
  // Detrás puede ir un mensaje de sistema sin texto (ajustes del turno); no cuenta.
  const ultimo = mensajes.filter(esObjeto).filter((m) => m.role !== 'system').at(-1)
  const out: string[] = []
  for (const bloque of lista(ultimo?.content).filter(esObjeto)) {
    if (bloque.type !== 'tool_result') continue
    for (const parte of lista(bloque.content).filter(esObjeto)) if (parte.type === 'image' && esObjeto(parte.source)) out.push(texto(parte.source.data))
  }
  return out
}

function imagenesOpenAI(mensajes: unknown[]): string[] {
  const todos = mensajes.filter(esObjeto)
  // Las imágenes de la última ronda van en el mensaje de usuario que sigue a los mensajes «tool».
  const ultimo = todos.at(-1)
  if (!ultimo || ultimo.role !== 'user') return []
  return lista(ultimo.content)
    .filter(esObjeto)
    .filter((p) => p.type === 'image_url' && esObjeto(p.image_url))
    .map((p) => texto((p.image_url as Record<string, unknown>).url).replace(/^data:[^,]+,/, ''))
}

function sse(res: ServerResponse, eventos: { nombre?: string; datos: unknown }[], roto = false) {
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  for (const e of eventos) res.write(`${e.nombre ? `event: ${e.nombre}\n` : ''}data: ${typeof e.datos === 'string' ? e.datos : JSON.stringify(e.datos)}\n\n`)
  if (roto) res.write('data: {"esto no es JSON\n\n')
  res.end()
}

function respuestaAnthropic(res: ServerResponse, paso: PasoGuion, ronda: number, roto: boolean) {
  const bloques = [
    { type: 'thinking', thinking: '', signature: `firma-${ronda}` },
    { type: 'text', text: paso.texto },
    ...paso.llamadas.map((l, i) => ({ type: 'tool_use', id: `toolu_${ronda}_${i}`, name: l.nombre, input: l.datos })),
  ]
  const parada = paso.llamadas.length ? 'tool_use' : 'end_turn'
  const uso = { input_tokens: 1000, output_tokens: 50, cache_read_input_tokens: 200, cache_creation_input_tokens: 10 }
  const eventos: { nombre?: string; datos: unknown }[] = [{ nombre: 'message_start', datos: { type: 'message_start', message: { id: `msg_${ronda}`, type: 'message', role: 'assistant', content: [], usage: { ...uso, output_tokens: 1 } } } }]
  bloques.forEach((b, index) => {
    if (b.type === 'tool_use') {
      const { input, ...sinInput } = b as { input: unknown }
      eventos.push({ nombre: 'content_block_start', datos: { type: 'content_block_start', index, content_block: { ...sinInput, input: {} } } })
      const json = JSON.stringify(input)
      const mitad = Math.floor(json.length / 2)
      eventos.push({ nombre: 'content_block_delta', datos: { type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: json.slice(0, mitad) } } })
      eventos.push({ nombre: 'content_block_delta', datos: { type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: json.slice(mitad) } } })
    } else if (b.type === 'text') {
      eventos.push({ nombre: 'content_block_start', datos: { type: 'content_block_start', index, content_block: { type: 'text', text: '' } } })
      eventos.push({ nombre: 'content_block_delta', datos: { type: 'content_block_delta', index, delta: { type: 'text_delta', text: paso.texto } } })
    } else {
      eventos.push({ nombre: 'content_block_start', datos: { type: 'content_block_start', index, content_block: { type: 'thinking', thinking: '', signature: '' } } })
      eventos.push({ nombre: 'content_block_delta', datos: { type: 'content_block_delta', index, delta: { type: 'signature_delta', signature: `firma-${ronda}` } } })
    }
    eventos.push({ nombre: 'content_block_stop', datos: { type: 'content_block_stop', index } })
  })
  eventos.push({ nombre: 'ping', datos: { type: 'ping' } })
  eventos.push({ nombre: 'message_delta', datos: { type: 'message_delta', delta: { stop_reason: parada }, usage: { output_tokens: 50 } } })
  eventos.push({ nombre: 'message_stop', datos: { type: 'message_stop' } })
  sse(res, eventos, roto)
}

function respuestaOpenAI(res: ServerResponse, paso: PasoGuion, ronda: number, roto: boolean, datosRotos: boolean) {
  const llamadas = paso.llamadas.map((l, i) => ({ id: `call_${ronda}_${i}`, type: 'function', function: { name: l.nombre, arguments: datosRotos ? '{"proyecto": no' : JSON.stringify(l.datos) } }))
  const razon = llamadas.length ? 'tool_calls' : 'stop'
  const uso = { prompt_tokens: 1200, completion_tokens: 60, prompt_tokens_details: { cached_tokens: 200 } }
  const eventos: { datos: unknown }[] = [{ datos: { choices: [{ index: 0, delta: { role: 'assistant', content: paso.texto } }] } }]
  llamadas.forEach((l, index) => {
    const args = l.function.arguments
    const mitad = Math.floor(args.length / 2)
    eventos.push({ datos: { choices: [{ index: 0, delta: { tool_calls: [{ index, id: l.id, type: 'function', function: { name: l.function.name, arguments: args.slice(0, mitad) } }] } }] } })
    eventos.push({ datos: { choices: [{ index: 0, delta: { tool_calls: [{ index, function: { arguments: args.slice(mitad) } }] } }] } })
  })
  eventos.push({ datos: { choices: [{ index: 0, delta: {}, finish_reason: razon }] } })
  eventos.push({ datos: { choices: [], usage: uso } })
  eventos.push({ datos: '[DONE]' })
  sse(res, eventos, roto)
}

export async function arrancarServidor(guion: ServidorSimulado['guion'] = guionDemo): Promise<ServidorSimulado> {
  const estado: Omit<ServidorSimulado, 'url' | 'cerrar'> = { recibidos: [], fallos: [], guion }
  const servidor = createServer(async (req, res) => {
    const crudo = await leer(req)
    let cuerpo: Record<string, unknown> = {}
    try {
      const leido: unknown = JSON.parse(crudo)
      if (esObjeto(leido)) cuerpo = leido
    } catch {
      // Un cuerpo que no es JSON se registra vacío; la prueba lo verá.
      cuerpo = {}
    }
    const api = req.url?.includes('/chat/completions') ? 'openai' : 'anthropic'
    const mensajes = lista(cuerpo.messages)
    const imagenes = api === 'anthropic' ? imagenesAnthropic(mensajes) : imagenesOpenAI(mensajes)
    estado.recibidos.push({ api, cabeceras: req.headers, cuerpo, imagenesUltimo: imagenes.length, base64Ultimo: imagenes })
    const fallo = estado.fallos.shift()
    if (fallo?.tipo === 'estado') {
      res.writeHead(fallo.estado, { 'content-type': 'application/json', ...(fallo.retryAfter ? { 'retry-after': fallo.retryAfter } : {}) })
      res.end(fallo.cuerpo ?? JSON.stringify({ type: 'error', error: { type: 'x', message: `fallo ${fallo.estado} de prueba` } }))
      return
    }
    if (fallo?.tipo === 'malformado') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end('{"esto": no es json')
      return
    }
    if (fallo?.tipo === 'cortar') {
      req.socket.destroy()
      return
    }
    if (fallo?.tipo === 'mudo') {
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      res.write(': espera\n\n')
      return
    }
    const ronda = mensajes.filter(esObjeto).filter((m) => m.role === 'assistant').length
    const objetos = mensajes.filter(esObjeto)
    const sistema = api === 'anthropic' ? letras(cuerpo.system) : letras(objetos.find((m) => m.role === 'system')?.content)
    const textoUsuario = letras(objetos.find((m) => m.role === 'user')?.content)
    const paso = estado.guion(sistema, ronda, encargoDe(textoUsuario))
    if (api === 'anthropic') respuestaAnthropic(res, paso, ronda, fallo?.tipo === 'sse-roto')
    else respuestaOpenAI(res, paso, ronda, fallo?.tipo === 'sse-roto', fallo?.tipo === 'datos-rotos')
  })
  await new Promise<void>((listo) => servidor.listen(0, '127.0.0.1', listo))
  const { port } = servidor.address() as AddressInfo
  return Object.assign(estado, {
    url: `http://127.0.0.1:${port}`,
    cerrar: () =>
      new Promise<void>((listo) => {
        servidor.closeAllConnections()
        servidor.close(() => listo())
      }),
  })
}
