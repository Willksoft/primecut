#!/usr/bin/env node
/** La consola de Prime Cut Pro: `node agent/cli.ts ayuda`. */
import { readFileSync } from 'node:fs'
import { UsageError } from './core.ts'
import { numberOrName } from './lenient.ts'
import { call, TOOLS, type Tool } from './tools.ts'
import { serve } from './mcp.ts'
import { idioma } from './idioma.ts'
import { inEnglish } from './mcp-en.ts'
import { mensajeEnIngles } from './mensajes-en.ts'
import { servidor } from './servidor.ts'
import { vigilar } from './codigo.ts'
import { ask } from './live.ts'
import { EDITORS, OTHER_EDITOR, editorConfig, editorStates, guide, GUIDE_NAMES, repair, setup } from './setup.ts'

/** Comando de consola → [herramienta, datos que van sin nombre y en este orden]. */
const COMMANDS: Record<string, [tool: string, positional: string[]]> = {
  catalogo: ['primecut_catalogo', ['buscar']],
  pieza: ['primecut_pieza', ['tipo']],
  plantillas: ['primecut_plantillas', []],
  nuevo: ['primecut_nuevo', ['proyecto']],
  plantilla: ['primecut_desde_plantilla', ['id', 'proyecto']],
  ver: ['primecut_ver', ['proyecto']],
  agregar: ['primecut_agregar_pieza', ['proyecto', 'tipo']],
  svg: ['primecut_svg', ['proyecto', 'archivo']],
  lottie: ['primecut_lottie', ['orden', 'proyecto']],
  texto: ['primecut_agregar_texto', ['proyecto', 'texto']],
  medio: ['primecut_agregar_medio', ['proyecto', 'archivo']],
  cambiar: ['primecut_cambiar', ['proyecto', 'capa']],
  'crear-pieza': ['primecut_crear_pieza', ['proyecto']],
  quitar: ['primecut_quitar', ['proyecto', 'capa']],
  logo: ['primecut_logo', ['proyecto', 'logo']],
  'logo-sin-fondo': ['primecut_logo_sin_fondo', ['archivo']],
  'intro-logo': ['primecut_intro_logo', ['proyecto']],
  duracion: ['primecut_duracion', ['proyecto', 'segundos']],
  abrir: ['primecut_abrir', ['proyecto']],
  guia: ['primecut_guia', []],
  analizar: ['primecut_analizar_video', ['video']],
  estudiar: ['primecut_estudiar', ['video']],
  borrador: ['primecut_borrador', ['video', 'proyecto']],
  escenas: ['primecut_escenas', ['video']],
  unir: ['primecut_unir', ['proyecto']],
  mas: ['primecut_mas', []],
  cuadros: ['primecut_cuadros_video', ['video']],
  cadencia: ['primecut_cadencia', ['video']],
  ajustar: ['primecut_ajustar', ['que', 'video']],
  medir: ['primecut_medir', ['referencia']],
  seguir: ['primecut_seguir', ['video']],
  muestrario: ['primecut_muestrario', []],
  color: ['primecut_color', ['video', 'en']],
  audio: ['primecut_audio_del_video', ['video', 'destino']],
  capas: ['primecut_capas', ['proyecto', 'capas']],
  organizar: ['primecut_organizar', ['proyecto']],
  estados: ['primecut_estados', ['proyecto']],
  ajustes: ['primecut_ajustes', ['proyecto']],
  mirar: ['primecut_ver_cuadros', ['proyecto']],
  comparar: ['primecut_comparar', ['proyecto', 'video']],
  acciones: ['primecut_acciones', ['proyecto', 'acciones']],
  exportar: ['primecut_exportar', ['proyecto']],
  proyectos: ['primecut_proyectos', ['buscar']],
  paquete: ['primecut_paquete', ['accion']],
  espacios: ['primecut_espacios', ['accion', 'proyecto']],
  intercambio: ['primecut_intercambio', ['accion']],
  vivo: ['primecut_en_vivo', ['orden']],
  variantes: ['primecut_variantes', ['proyecto', 'tabla']],
  diagnostico: ['primecut_diagnostico', []],
  revisar: ['primecut_revisar', ['proyecto']],
  fidelidad: ['primecut_fidelidad', ['proyecto', 'video']],
  versiones: ['primecut_versiones', ['proyecto', 'accion']],
  traer: ['primecut_traer', ['url']],
  web: ['primecut_web', ['accion', 'consulta']],
  marca: ['primecut_marca', ['accion', 'nombre']],
  estimar: ['primecut_estimar', ['proyecto']],
  fondo: ['primecut_quitar_fondo', ['proyecto', 'accion']],
  lote: ['primecut_lote', []],
  referencia: ['primecut_referencia', ['imagen']],
  biblioteca: ['primecut_biblioteca', ['accion']],
  sonidos: ['primecut_biblioteca', ['accion']],
  plugins: ['primecut_plugins', ['accion', 'plugin']],
  interfaz: ['primecut_interfaz', ['proyecto']],
  servir: ['primecut_servidor', ['accion']],
  codigo: ['primecut_codigo', ['archivo']],
}

const toolOf = (name: string): Tool => TOOLS.find((t) => t.name === name)!

/** Los textos fijos de la ayuda, en español o en inglés (los nombres de órdenes y de datos no cambian: son la API). */
const AYUDA = {
  es: {
    titulo: 'Prime Cut Pro desde la consola',
    uso: '  node agent/cli.ts <comando> [datos] [--opciones]',
    opciones: 'Opciones',
    mcp: '  mcp\n      Arranca el servidor MCP (lo usan los editores con agentes).',
    servidor: '  servidor [--puerto N] [--parar]\n      Abre la aplicación entera para un navegador de este equipo y dice su dirección (con clave): una IA que maneja un navegador la usa con window.primecut. Guía: <dirección>/agentes.md.',
    config: (editores: string) => `  config <editor> [--escribir]\n      Muestra o escribe la configuración MCP del editor: ${editores}.`,
    configDatos: '  config <editor> --datos\n      Lo mismo en JSON ({nombre, archivo, formato, bloque, orden, nota}), para copiar y pegar.',
    configGuia: (guias: string) => `  config --guia <nombre>\n      El texto de una guía en JSON: ${guias}.`,
    notas: [
      'Las listas (--colores, --fotos, --efectos, --puntos, --segundos) se separan con «|»; las de números también van en JSON ([604, 619]) y los cuadros, con comas (604,619). En un texto, «\\n» es un salto de línea.',
      '«capas» recibe un archivo .json con la lista de capas (el formato está en «guia»).',
      '«acciones» recibe un .json con lo que la aplicación tiene que hacer: [{"accion": "quitarSilencios"}].',
    ],
  },
  en: {
    titulo: 'Prime Cut Pro from the console',
    uso: '  node agent/cli.ts <command> [data] [--options]',
    opciones: 'Options',
    mcp: '  mcp\n      Starts the MCP server (editors with agents use it).',
    servidor: '  servidor [--puerto N] [--parar]\n      Opens the whole app for a browser on this computer and prints its address (with a key): an AI that drives a browser uses it through window.primecut. Guide: <address>/agentes.md.',
    config: (editores: string) => `  config <editor> [--escribir]\n      Shows or writes the MCP configuration of the editor: ${editores}.`,
    configDatos: '  config <editor> --datos\n      The same as JSON ({nombre, archivo, formato, bloque, orden, nota}), to copy and paste.',
    configGuia: (guias: string) => `  config --guia <nombre>\n      The text of a guide as JSON: ${guias}.`,
    notas: [
      'Command names and parameters stay in Spanish: they are the API.',
      'Lists (--colores, --fotos, --efectos, --puntos, --segundos) are separated with «|»; lists of numbers can also be JSON ([604, 619]) and frames can use commas (604,619). In a text, «\\n» is a line break.',
      '«capas» takes a .json file with the list of layers (the format is in «guia»).',
      '«acciones» takes a .json with what the app has to do: [{"accion": "quitarSilencios"}].',
    ],
  },
}

function help(): string {
  const en = idioma() === 'en'
  const texto = AYUDA[en ? 'en' : 'es']
  const lines = Object.entries(COMMANDS).map(([command, [name, positional]]) => {
    const tool = en ? inEnglish(toolOf(name)) : toolOf(name)
    const options = Object.keys(tool.properties).filter((p) => !positional.includes(p))
    return `  ${command} ${positional.map((p) => `<${p}>`).join(' ')}\n      ${tool.description}${options.length ? `\n      ${texto.opciones}: ${options.map((o) => `--${o}`).join(' ')}` : ''}`
  })
  return [
    texto.titulo,
    '',
    texto.uso,
    '',
    ...lines,
    texto.mcp,
    texto.servidor,
    texto.config([...EDITORS, OTHER_EDITOR].join(', ')),
    texto.configDatos,
    texto.configGuia(GUIDE_NAMES.join(', ')),
    '',
    ...texto.notas,
  ].join('\n')
}
/** Un objeto o una lista: en un archivo JSON o escrita tal cual. */
function readJson(raw: string, key: string, what: string): unknown {
  let text = raw
  try {
    if (!/^\s*[[{]/.test(raw)) text = readFileSync(raw, 'utf8').replace(/^\uFEFF/, '')
    return JSON.parse(text)
  } catch (e) {
    // Lo que no deja duda también vale: {x: 0.5, y: 0.5} es el mismo objeto que {"x": 0.5, "y": 0.5}.
    try {
      return JSON.parse(text.replace(/([{,]\s*)([A-Za-z_][\w-]*)\s*:/g, '$1"$2":'))
    } catch {
      throw new UsageError(`«${key}» es ${what} en JSON (o un archivo .json): ${(e as Error).message}`)
    }
  }
}

/**
 * Una lista de números: «1|2,5|3» (la coma es decimal), «[604, 619]» en JSON o, si son enteros, «604,619,634» o
 * «604 619 634». Antes «604,619» llegaba como un número roto y el error hablaba de «cuadros[1]» sin decir por qué.
 */
function numberList(raw: string, key: string): unknown {
  if (/^\s*\[/.test(raw)) return readJson(raw, key, 'una lista de números')
  const integers = key === 'cuadros' || /^\s*\d+(\s*,\s*\d+){2,}\s*$/.test(raw)
  const parts = (raw.includes('|') ? raw.split('|') : raw.split(integers ? /[\s,;]+/ : /[\s;]+/)).filter((v) => v.trim())
  const values = parts.map((v) => Number(v.trim().replace(',', '.')))
  if (values.some((v) => !Number.isFinite(v))) throw new UsageError(`--${key}: «${raw}» no es una lista de números. Sepáralos con «|» (1|2,5|3) o escríbela en JSON ([604, 619]).`)
  return values
}

/** `--nombre valor`, `--nombre=valor` y los datos sueltos, con cada uno en su tipo. */
export function read(argv: string[], tool: Tool, positional: string[]): Record<string, unknown> {
  const args: Record<string, unknown> = {}
  const loose: string[] = []
  const put = (key: string, raw: string | undefined) => {
    const schema = tool.properties[key]
    if (!schema) throw new UsageError(`Opción desconocida: --${key}`)
    if (schema.type === 'boolean') args[key] = raw === undefined || !['no', 'false', '0'].includes(raw.trim().toLowerCase())
    else if (raw === undefined) throw new UsageError(`Falta el valor de --${key}`)
    else if (numberOrName(schema)) args[key] = /^\s*\d+\s*$/.test(raw) ? Number(raw) : raw
    else if (schema.type === 'number') {
      const value = Number(raw.replace(',', '.'))
      if (!Number.isFinite(value)) throw new UsageError(`--${key} tiene que ser un número`)
      args[key] = value
    } else if (schema.type === 'array') {
      const items = schema.items as { type?: string; anyOf?: { type?: string }[] } | undefined
      const object = items?.type === 'object' || items?.anyOf?.some((one) => one.type === 'object')
      // Donde también valen nombres sueltos, «a|b» es una lista aunque admita objetos.
      const names = items?.anyOf?.some((one) => one.type === 'string') && !/^\s*[[{]|\.json$/i.test(raw)
      if (object && !names) args[key] = readJson(raw, key, 'una lista')
      else if (items?.type === 'number') args[key] = numberList(raw, key)
      else args[key] = raw ? raw.split('|') : []
    } else if (schema.type === 'object') args[key] = readJson(raw, key, 'un objeto')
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
    else if (tool.properties[key]?.type === 'boolean') {
      // «--completo» basta, pero también se entiende «--completo true» o «--diferencia no». Antes ese «true» se
      // quedaba suelto y pasaba a ser lo que se buscaba (y el catálogo devolvía una sola cosa parecida a «true»).
      const next = argv[i + 1]
      put(key, next !== undefined && /^(true|false|s[ií]|no|1|0)$/i.test(next) ? argv[++i] : undefined)
    } else put(key, argv[++i])
  }
  if (loose.length > positional.length) throw new UsageError(`Sobra «${loose[positional.length]}». ¿Faltan comillas?`)
  loose.forEach((value, i) => put(positional[i], value))
  return args
}

async function main(argv: string[]): Promise<void> {
  const [command, ...rest] = argv
  if (!command || command === 'ayuda' || command === '--help') return void console.log(help())
  if (command === 'mcp') return serve()
  if (command === 'servidor') return void console.log(JSON.stringify(await servidor(rest), null, 2))
  if (command === 'config') {
    // Lo que usa la aplicación para pintar Configuración → Agentes.
    if (rest.includes('--estado')) return void console.log(JSON.stringify(editorStates()))
    // Lo pide la aplicación de la Microsoft Store al actualizarse.
    if (rest.includes('--reparar')) return void console.log(repair())
    // Para la ventana «Agentes»: solo leer, sin escribir en la configuración de nadie.
    if (rest.includes('--guia')) {
      const name = rest[rest.indexOf('--guia') + 1] ?? ''
      return void console.log(JSON.stringify(guide(name)))
    }
    const editor = rest.find((w) => !w.startsWith('--')) ?? ''
    if (rest.includes('--datos')) return void console.log(JSON.stringify(editorConfig(editor)))
    return void console.log(setup(editor, rest.includes('--escribir')))
  }
  const found = COMMANDS[command]
  if (!found) throw new UsageError(`No conozco «${command}». Escribe: node agent/cli.ts ayuda`)
  const [name, positional] = found
  // Vigilar no termina: rehace el video cada vez que se guarda el módulo.
  if (command === 'codigo' && rest.includes('--vigilar')) {
    const datos = read(rest.filter((w) => w !== '--vigilar'), toolOf(name), positional)
    return vigilar({ archivo: String(datos.archivo ?? ''), proyecto: typeof datos.proyecto === 'string' ? datos.proyecto : undefined, sobrescribir: datos.sobrescribir === true }, (texto) => console.log(texto), { ask })
  }
  console.log(JSON.stringify(await call(name, read(rest, toolOf(name), positional)), null, 2))
}

/** Lo que se imprime de un fallo: el mensaje de un error de uso, o la traza; en inglés, con el mensaje traducido. */
function salida(e: Error): string {
  const en = idioma() === 'en'
  if (e instanceof UsageError) return en ? mensajeEnIngles(e.message) : e.message
  const traza = e.stack ?? e.message
  return en && e.message ? traza.replace(e.message, mensajeEnIngles(e.message)) : traza
}

export function run(argv: string[]): void {
  main(argv).catch((e: Error) => {
    console.error(salida(e))
    process.exitCode = 1
  })
}

if (import.meta.main) run(process.argv.slice(2))
