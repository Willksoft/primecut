#!/usr/bin/env node
/**
 * Servidor MCP de Prime Cut Pro por la entrada y salida estándar: un mensaje JSON-RPC por línea.
 * No usa paquetes. Todo lo que no sea el protocolo se escribe por la salida de errores.
 */
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { UsageError } from './core.ts'
import { call, TOOLS } from './tools.ts'
import { inputSchemaOf, toolsForList } from './mcp-compact.ts'
import { idioma } from './idioma.ts'
import { INSTRUCTIONS_EN, inEnglish } from './mcp-en.ts'
import { mensajeEnIngles } from './mensajes-en.ts'

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']

const INSTRUCTIONS =
  'Crea y edita proyectos .primecut de Prime Cut Pro, y recrea videos de referencia en capas editables. Si algo falla o no sabes por dónde empezar, llama a primecut_diagnostico y lee primecut_guia con tema «problemas». Si te piden recrear un video o montar uno, lee SOLO primecut_guia con tema «recrear»: el recorrido, las unidades, las trampas y lo prohibido. Los temas «lecciones» y «estandares» son de consulta cuando hagan falta. ' +
  'Busca con primecut_catalogo antes de usar un tipo de pieza, estilo, forma o filtro; mira el muestrario (primecut_muestrario) cuando haya que elegir por la vista. Si falta una pieza, créala con primecut_crear_pieza (guía «crear»), no pegues recortes del video. ' +
  'Subtítulos, voz, silencios, estabilizar, invertir y lo demás que hace la aplicación van con primecut_acciones; exporta (primecut_exportar) solo si te lo piden. ' +
  'Con la aplicación abierta y un encargo nuevo, crea primero un proyecto nuevo en la ventana (primecut_en_vivo, orden «nuevo» con nombre) y trabaja sobre «abierto»; nunca sobre el que la persona ya tenía abierto salvo que lo pida. ' +
  'Las capas se numeran como en primecut_ver y la numeración cambia al añadir o quitar. Mira tu trabajo con primecut_ver_cuadros o primecut_comparar; exportar lo hace la persona en la aplicación (primecut_abrir).'

/** Los mensajes que salen hacia la IA: en inglés solo en el modo inglés. */
const saliente = (texto: string): string => (idioma() === 'en' ? mensajeEnIngles(texto) : texto)

type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> }

/**
 * Las rutas de las imágenes que trae un resultado: «imagenes» cuando es una lista de archivos. Algún resultado usa
 * «imagenes» para otra cosa (en primecut_cadencia es el texto «604+4 608+4…»): eso no se adjunta.
 */
function imagePaths(result: unknown): string[] {
  const list = typeof result === 'object' && result !== null ? (result as Record<string, unknown>).imagenes : undefined
  return Array.isArray(list) ? list.filter((path): path is string => typeof path === 'string') : []
}

/** El texto del resultado y, si trae imágenes, las imágenes mismas para que el agente las vea. */
export function content(result: unknown): object[] {
  const images: object[] = []
  for (const path of imagePaths(result).slice(0, 4)) {
    try {
      images.push({ type: 'image', data: readFileSync(path).toString('base64'), mimeType: path.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg' })
    } catch {
      // Una imagen que no se puede leer no tumba el resultado: la orden ya se hizo y su ruta va en el texto.
    }
  }
  return [{ type: 'text', text: JSON.stringify(result) }, ...images]
}

/** La respuesta a un mensaje (una promesa si la orden responde en diferido), o null si no lleva respuesta (avisos). */
export function handle(message: Message): object | Promise<object> | null {
  const { id, method, params } = message
  if (id === undefined || id === null) return null
  const reply = (result: object) => ({ jsonrpc: '2.0', id, result })
  const error = (code: number, text: string) => ({ jsonrpc: '2.0', id, error: { code, message: text } })
  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: typeof params?.protocolVersion === 'string' && VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'primecut', title: 'Prime Cut Pro', version: '1.0.0' },
        instructions: idioma() === 'en' ? INSTRUCTIONS_EN : INSTRUCTIONS,
      })
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({
        tools: toolsForList(TOOLS)
          .map((t) => (idioma() === 'en' ? inEnglish(t) : t))
          .map((t) => ({ name: t.name, description: t.description, inputSchema: inputSchemaOf(t) })),
      })
    case 'tools/call': {
      const done = (result: unknown) => reply({ content: content(result) })
      // El fallo se le cuenta al agente para que lo corrija.
      const failed = (e: unknown) => reply({ content: [{ type: 'text', text: e instanceof UsageError ? saliente(e.message) : `Error: ${saliente((e as Error).message)}` }], isError: true })
      try {
        const result = call(typeof params?.name === 'string' ? params.name : '', params?.arguments ?? {})
        return result instanceof Promise ? result.then(done, failed) : done(result)
      } catch (e) {
        return failed(e)
      }
    }
    case 'resources/list':
      return reply({ resources: [] })
    case 'prompts/list':
      return reply({ prompts: [] })
    default:
      return error(-32601, saliente(`Método desconocido: ${method}`))
  }
}

export function serve(): void {
  // Nada ajeno al protocolo debe salir por la salida normal.
  console.log = console.info = (...values: unknown[]) => console.error(...values)
  const send = (value: object) => process.stdout.write(`${JSON.stringify(value)}\n`)
  createInterface({ input: process.stdin, crlfDelay: Infinity }).on('line', (line) => {
    if (!line.trim()) return
    let message: Message
    try {
      message = JSON.parse(line)
    } catch {
      return void send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: saliente('JSON no válido') } })
    }
    const answer = handle(message)
    if (answer instanceof Promise) void answer.then(send)
    else if (answer) send(answer)
  })
}

if (import.meta.main) serve()
