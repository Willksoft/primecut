#!/usr/bin/env node
/**
 * Servidor MCP de Prime Cut Pro por la entrada y salida estándar: un mensaje JSON-RPC por línea.
 * No usa paquetes. Todo lo que no sea el protocolo se escribe por la salida de errores.
 */
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { UsageError } from './core.ts'
import { call, TOOLS } from './tools.ts'

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']

const INSTRUCTIONS =
  'Crea y edita proyectos .primecut de Prime Cut Pro, y recrea videos de referencia en capas editables. Si algo falla o no sabes por dónde empezar, llama a primecut_diagnostico y lee primecut_guia con tema «problemas». Si te piden recrear un video o montar uno, lee antes primecut_guia, primecut_guia con tema «lecciones» (prompt maestro y errores ya cometidos) y con tema «estandares»: ahí están los tiempos, las entradas y la composición que dan la calidad de las plantillas; mira también una plantilla (primecut_desde_plantilla y primecut_ver con capa) antes de empezar. ' +
  'Busca con primecut_catalogo antes de usar un tipo de pieza, estilo, forma o filtro. ' +
  'Subtítulos, voz, silencios, estabilizar, invertir y lo demás que hace la aplicación van con primecut_acciones; exporta (primecut_exportar) solo si te lo piden. ' +
  'Para trabajar sobre lo que la persona tiene en pantalla usa «abierto» como proyecto, y primecut_en_vivo para ver la ventana, hacer clic o arrastrar. ' +
  'Las capas se numeran como en primecut_ver y la numeración cambia al añadir o quitar. Mira tu trabajo con primecut_ver_cuadros o primecut_comparar; exportar lo hace la persona en la aplicación (primecut_abrir).'

type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> }

/** El texto del resultado y, si trae imágenes, las imágenes mismas para que el agente las vea. */
function content(result: unknown): object[] {
  const images = (result as { imagenes?: string[] })?.imagenes ?? []
  return [
    { type: 'text', text: JSON.stringify(result) },
    ...images.slice(0, 4).map((path) => ({ type: 'image', data: readFileSync(path).toString('base64'), mimeType: path.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg' })),
  ]
}

/** La respuesta a un mensaje, o null si no lleva respuesta (avisos). */
export function handle(message: Message): object | null {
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
        instructions: INSTRUCTIONS,
      })
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({
        tools: TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: { type: 'object', properties: t.properties, required: t.required ?? [], additionalProperties: false },
        })),
      })
    case 'tools/call': {
      try {
        const result = call(typeof params?.name === 'string' ? params.name : '', params?.arguments ?? {})
        return reply({ content: content(result) })
      } catch (e) {
        // El fallo se le cuenta al agente para que lo corrija.
        const text = e instanceof UsageError ? e.message : `Error: ${(e as Error).message}`
        return reply({ content: [{ type: 'text', text }], isError: true })
      }
    }
    case 'resources/list':
      return reply({ resources: [] })
    case 'prompts/list':
      return reply({ prompts: [] })
    default:
      return error(-32601, `Método desconocido: ${method}`)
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
      return void send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON no válido' } })
    }
    const answer = handle(message)
    if (answer) send(answer)
  })
}

if (import.meta.main) serve()
