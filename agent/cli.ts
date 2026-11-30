#!/usr/bin/env node
/** La consola de Prime Cut Pro: `node agent/cli.ts ayuda`. */
import { UsageError } from './core.ts'
import { call, TOOLS, type Tool } from './tools.ts'
import { serve } from './mcp.ts'
import { EDITORS, setup } from './setup.ts'

/** Comando de consola → [herramienta, datos que van sin nombre y en este orden]. */
const COMMANDS: Record<string, [tool: string, positional: string[]]> = {
  catalogo: ['primecut_catalogo', ['buscar']],
  pieza: ['primecut_pieza', ['tipo']],
  plantillas: ['primecut_plantillas', []],
  nuevo: ['primecut_nuevo', ['proyecto']],
  plantilla: ['primecut_desde_plantilla', ['id', 'proyecto']],
  ver: ['primecut_ver', ['proyecto']],
  agregar: ['primecut_agregar_pieza', ['proyecto', 'tipo']],
  texto: ['primecut_agregar_texto', ['proyecto', 'texto']],
  medio: ['primecut_agregar_medio', ['proyecto', 'archivo']],
  cambiar: ['primecut_cambiar', ['proyecto', 'capa']],
  quitar: ['primecut_quitar', ['proyecto', 'capa']],
  logo: ['primecut_logo', ['proyecto', 'logo']],
  duracion: ['primecut_duracion', ['proyecto', 'segundos']],
  abrir: ['primecut_abrir', ['proyecto']],
}

const toolOf = (name: string): Tool => TOOLS.find((t) => t.name === name)!

function help(): string {
  const lines = Object.entries(COMMANDS).map(([command, [name, positional]]) => {
    const tool = toolOf(name)
    const options = Object.keys(tool.properties).filter((p) => !positional.includes(p))
    return `  ${command} ${positional.map((p) => `<${p}>`).join(' ')}\n      ${tool.description}${options.length ? `\n      Opciones: ${options.map((o) => `--${o}`).join(' ')}` : ''}`
  })
  return [
    'Prime Cut Pro desde la consola',
    '',
    '  node agent/cli.ts <comando> [datos] [--opciones]',
    '',
    ...lines,
    '  mcp\n      Arranca el servidor MCP (lo usan los editores con agentes).',
    `  config <editor> [--escribir]\n      Muestra o escribe la configuración MCP del editor: ${EDITORS.join(', ')}.`,
    '',
    'Las listas (--colores, --fotos, --efectos) se separan con «|». En un texto, «\\n» es un salto de línea.',
  ].join('\n')
}

/** `--nombre valor`, `--nombre=valor` y los datos sueltos, con cada uno en su tipo. */
export function read(argv: string[], tool: Tool, positional: string[]): Record<string, unknown> {
  const args: Record<string, unknown> = {}
  const loose: string[] = []
  const put = (key: string, raw: string | undefined) => {
    const schema = tool.properties[key]
    if (!schema) throw new UsageError(`Opción desconocida: --${key}`)
    if (schema.type === 'boolean') args[key] = raw === undefined || !['no', 'false', '0'].includes(raw)
    else if (raw === undefined) throw new UsageError(`Falta el valor de --${key}`)
    else if (schema.type === 'number') {
      const value = Number(raw.replace(',', '.'))
      if (!Number.isFinite(value)) throw new UsageError(`--${key} tiene que ser un número`)
      args[key] = value
    } else if (schema.type === 'array') args[key] = raw ? raw.split('|') : []
    else args[key] = raw.replaceAll('\\n', key === 'texto' || key === 'segundoTexto' ? '\n' : '\\n')
  }
  for (let i = 0; i < argv.length; i++) {
    const word = argv[i]
    if (!word.startsWith('--')) {
      loose.push(word)
      continue
    }
    const [key, ...rest] = word.slice(2).split('=')
    if (rest.length) put(key, rest.join('='))
    else if (tool.properties[key]?.type === 'boolean') put(key, undefined)
    else put(key, argv[++i])
  }
  if (loose.length > positional.length) throw new UsageError(`Sobra «${loose[positional.length]}». ¿Faltan comillas?`)
  loose.forEach((value, i) => put(positional[i], value))
  return args
}

async function main(argv: string[]): Promise<void> {
  const [command, ...rest] = argv
  if (!command || command === 'ayuda' || command === '--help') return void console.log(help())
  if (command === 'mcp') return serve()
  if (command === 'config') {
    const editor = rest.find((w) => !w.startsWith('--')) ?? ''
    return void console.log(setup(editor, rest.includes('--escribir')))
  }
  const found = COMMANDS[command]
  if (!found) throw new UsageError(`No conozco «${command}». Escribe: node agent/cli.ts ayuda`)
  const [name, positional] = found
  console.log(JSON.stringify(call(name, read(rest, toolOf(name), positional)), null, 2))
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch((e: Error) => {
    console.error(e instanceof UsageError ? e.message : (e.stack ?? e.message))
    process.exitCode = 1
  })
}
