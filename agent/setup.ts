/**
 * La configuración MCP de cada editor para usar el servidor desde cualquier carpeta. Por defecto
 * solo la enseña; con `escribir` la añade al archivo del editor, dejando una copia del anterior.
 * Es lo que hace el botón «Conectar» de Configuración → Agentes.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { UsageError } from './core.ts'

const forward = (path: string) => path.replaceAll('\\', '/')

const OWN = forward(fileURLToPath(import.meta.url))
const BUNDLED = OWN.endsWith('.mjs')
const SERVER = BUNDLED ? OWN : forward(resolve(dirname(OWN), 'mcp.ts'))
const ARGS = BUNDLED ? [SERVER, 'mcp'] : [SERVER]
/**
 * Con la aplicación instalada, o con el Node que ella descarga (que no está en el PATH), el editor
 * necesita la ruta completa; desde el código basta «node».
 */
const NODE = BUNDLED || forward(process.execPath).includes('/Prime Cut Pro/') ? forward(process.execPath) : 'node'
const COMMAND = BUNDLED ? `"${NODE}" "${SERVER}"` : 'node agent/cli.ts'

const home = (...parts: string[]) => join(homedir(), ...parts)
const roaming = (...parts: string[]) => join(process.env.APPDATA ?? home('AppData', 'Roaming'), ...parts)

interface Target {
  name: string
  file: () => string
  /** Lo que delata que está instalado. */
  seen: () => string[]
  /** Clave bajo la que van los servidores. */
  key?: string
  entry?: object
  toml?: boolean
  note?: string
  /** Una orden de terminal que hace lo mismo, si el programa la tiene. */
  order?: string
}

const standard = { command: NODE, args: ARGS }

const TARGETS: Record<string, Target> = {
  'claude-code': {
    name: 'Claude Code',
    file: () => home('.claude.json'),
    seen: () => [home('.claude.json'), home('.claude')],
    key: 'mcpServers',
    entry: standard,
    order: `claude mcp add --scope user primecut -- "${NODE}" ${ARGS.map((a) => `"${a}"`).join(' ')}`,
  },
  'claude-desktop': { name: 'Claude (escritorio)', file: () => roaming('Claude', 'claude_desktop_config.json'), seen: () => [roaming('Claude')], key: 'mcpServers', entry: standard },
  codex: { name: 'Codex', file: () => home('.codex', 'config.toml'), seen: () => [home('.codex')], toml: true },
  gemini: { name: 'Gemini CLI', file: () => home('.gemini', 'settings.json'), seen: () => [home('.gemini', 'settings.json')], key: 'mcpServers', entry: standard },
  antigravity: {
    name: 'Antigravity',
    file: () => home('.gemini', 'config', 'mcp_config.json'),
    seen: () => [home('.gemini', 'antigravity'), home('.antigravity')],
    key: 'mcpServers',
    entry: standard,
    note: 'Versiones anteriores de Antigravity leen ~/.gemini/antigravity/mcp_config.json.',
  },
  cursor: { name: 'Cursor', file: () => home('.cursor', 'mcp.json'), seen: () => [home('.cursor')], key: 'mcpServers', entry: standard },
  vscode: { name: 'VS Code', file: () => roaming('Code', 'User', 'mcp.json'), seen: () => [roaming('Code', 'User')], key: 'servers', entry: { type: 'stdio', ...standard } },
  windsurf: { name: 'Windsurf', file: () => home('.codeium', 'windsurf', 'mcp_config.json'), seen: () => [home('.codeium', 'windsurf')], key: 'mcpServers', entry: standard },
  opencode: { name: 'OpenCode', file: () => home('.config', 'opencode', 'opencode.json'), seen: () => [home('.config', 'opencode')], key: 'mcp', entry: { type: 'local', command: [NODE, ...ARGS], enabled: true } },
}

export const EDITORS = Object.keys(TARGETS)

/** El nombre que se elige para cualquier otro cliente MCP. */
export const OTHER_EDITOR = 'otro'

const SECTION = '[mcp_servers.primecut]'
const toml = () => `${SECTION}\ncommand = "${NODE}"\nargs = [${ARGS.map((a) => `"${a}"`).join(', ')}]\n`
const json = (target: Target) => JSON.stringify({ [target.key!]: { primecut: target.entry } }, null, 2)

export interface EditorConfig {
  nombre: string
  /** En qué archivo se pega (o una frase si el cliente lo guarda de otra forma). */
  archivo: string
  formato: 'json' | 'toml'
  bloque: string
  /** La orden de terminal que hace lo mismo; vacía si el programa no tiene. */
  orden: string
  nota: string
}

/** Lo que la aplicación enseña en «MCP (copiar y pegar)»: sin escribir nada. */
export function editorConfig(editor: string): EditorConfig {
  if (editor === OTHER_EDITOR)
    return {
      nombre: 'Otro (cualquier cliente MCP)',
      archivo: 'La configuración MCP de tu cliente',
      formato: 'json',
      bloque: JSON.stringify({ mcpServers: { primecut: standard } }, null, 2),
      orden: '',
      nota: 'El servidor se llama «primecut». Si tu cliente usa TOML, el bloque equivalente es el de Codex.',
    }
  const target = TARGETS[editor]
  if (!target) throw new UsageError(`Editor desconocido «${editor}». Disponibles: ${[...EDITORS, OTHER_EDITOR].join(', ')}.`)
  return {
    nombre: target.name,
    archivo: target.file(),
    formato: target.toml ? 'toml' : 'json',
    bloque: target.toml ? toml() : json(target),
    orden: target.order ?? '',
    nota: target.note ?? '',
  }
}

const SKILLS = join(dirname(OWN), 'skills')

interface GuideFile {
  nombre: string
  /** null cuando el texto se escribe aquí (las instrucciones de arranque). */
  archivo: string | null
}

const GUIDES: Record<string, GuideFile> = {
  instrucciones: { nombre: 'Instrucciones de arranque', archivo: null },
  primecut: { nombre: 'Skill «primecut»', archivo: join(SKILLS, 'primecut', 'SKILL.md') },
  estandares: { nombre: 'Estándares de calidad', archivo: join(SKILLS, 'primecut', 'estandares.md') },
  lecciones: { nombre: 'Lecciones', archivo: join(SKILLS, 'primecut', 'lecciones.md') },
  recrear: { nombre: 'Recrear (recorrido corto)', archivo: join(SKILLS, 'primecut', 'recrear.md') },
  crear: { nombre: 'Crear una pieza propia', archivo: join(SKILLS, 'primecut', 'crear.md') },
  interfaces: { nombre: 'Animar interfaces', archivo: join(SKILLS, 'primecut', 'interfaces.md') },
  catalogo: { nombre: 'Catálogo y variantes', archivo: join(SKILLS, 'primecut', 'catalogo.md') },
  svg: { nombre: 'SVG e iconos', archivo: join(SKILLS, 'primecut', 'svg.md') },
  'promo-primecut': { nombre: 'Skill «promo-primecut»', archivo: join(SKILLS, 'promo-primecut', 'SKILL.md') },
}

/** Los nombres cerrados que acepta `config --guia`: nada de rutas libres. */
export const GUIDE_NAMES = Object.keys(GUIDES)

const instructions = () =>
  [
    'Eres un agente que ayuda con Prime Cut Pro, un editor de video para Windows. Montas proyectos .primecut, miras cómo quedan y, solo si te lo piden, exportas el video.',
    `Para trabajar usa el servidor MCP «primecut» o la consola (${COMMAND}). La consola empieza por «ayuda»: ${COMMAND} ayuda.`,
    'Antes de empezar, llama a primecut_diagnostico para comprobar Node, FFmpeg y la aplicación. Si vas a recrear un video o montar uno, lee SOLO primecut_guia con tema «recrear»; los demás temas, cuando hagan falta. tools/list trae lo imprescindible y primecut_mas, la puerta que lista, detalla o ejecuta cualquier otra orden.',
    'Con la aplicación abierta y un encargo nuevo, crea primero un proyecto nuevo en la ventana (primecut_en_vivo con orden «nuevo» y un nombre) y trabaja después sobre «abierto». Nunca escribas sobre el proyecto que la persona ya tenía abierto salvo que te lo pida. Si no hay aplicación, trabaja sobre el archivo.',
    'No exportes ni borres proyectos sin que la persona te lo pida. Lo que hagas se puede deshacer con Ctrl+Z.',
  ].join('\n\n')

/** El texto de una guía para pegar en el agente. Este no escribe en ningún archivo. */
export function guide(name: string): { nombre: string; texto: string } {
  const found = GUIDES[name]
  if (!found) throw new UsageError(`Guía desconocida «${name}». Disponibles: ${GUIDE_NAMES.join(', ')}.`)
  const texto = found.archivo ? readFileSync(found.archivo, 'utf8').replace(/^\uFEFF/, '') : instructions()
  return { nombre: found.nombre, texto }
}

const textOf = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8') : '')

/** El archivo TOML sin la sección de antes (y sus subsecciones). */
function without(text: string): string {
  const kept: string[] = []
  let inside = false
  for (const line of text.split(/\r?\n/)) {
    if (line.trim().startsWith('[')) inside = line.trim() === SECTION || line.trim().startsWith('[mcp_servers.primecut.')
    if (!inside) kept.push(line)
  }
  return kept.join('\n')
}

function connected(target: Target): boolean {
  const text = textOf(target.file()).replace(/^\uFEFF/, '')
  if (target.toml) return text.includes(SECTION)
  try {
    return Boolean(JSON.parse(text)?.[target.key!]?.primecut)
  } catch {
    return false
  }
}

export interface EditorState {
  id: string
  nombre: string
  instalado: boolean
  conectado: boolean
}

/** Qué editores se ven en el equipo y cuáles ya tienen el servidor. */
export const editorStates = (): EditorState[] =>
  Object.entries(TARGETS)
    .map(([id, target]) => ({ id, nombre: target.name, instalado: target.seen().some((path) => existsSync(path)), conectado: connected(target) }))
    .sort((a, b) => Number(b.instalado) - Number(a.instalado))

/** Lo que quedó apuntando a la carpeta de una versión de la Microsoft Store, que cambia al actualizarse. */
const STORE = '/WindowsApps/WillkSoft.PrimeCutPro_'

/** Pone la ruta de ahora en los programas ya conectados que apuntan a una versión que ya no está. */
export function repair(): string {
  const stale = Object.entries(TARGETS).filter(([, target]) => connected(target) && textOf(target.file()).includes(STORE))
  return stale.map(([id]) => setup(id, true)).join('\n') || 'Nada que reparar.'
}

export function setup(editor: string, write: boolean): string {
  const target = TARGETS[editor]
  if (!target) throw new UsageError(`Editor desconocido «${editor}». Disponibles: ${EDITORS.join(', ')}.`)
  const file = target.file()
  const snippet = target.toml ? toml() : json(target)
  const note = target.note ? `\n${target.note}` : ''
  const order = target.order ? `\nTambién vale: ${target.order}` : ''
  if (!write) return `Añade esto a ${file}:\n\n${snippet}\n${note}${order}\nPara que lo escriba yo: ${COMMAND} config ${editor} --escribir`

  const before = textOf(file)
  let after: string
  if (target.toml) {
    const rest = without(before).trimEnd()
    after = `${rest}${rest ? '\n\n' : ''}${toml()}`
  } else {
    let data: Record<string, unknown>
    try {
      data = before.trim() ? JSON.parse(before.replace(/^\uFEFF/, '')) : {}
    } catch {
      throw new UsageError(`${file} no es JSON simple (¿tiene comentarios?). Añade el bloque a mano:\n\n${snippet}`)
    }
    const old = data[target.key!]
    data[target.key!] = { ...(typeof old === 'object' && old !== null ? old : {}), primecut: target.entry }
    after = `${JSON.stringify(data, null, 2)}\n`
  }
  if (after === before) return `${target.name} ya estaba conectado. Reinícialo si no lo ve.`
  mkdirSync(dirname(file), { recursive: true })
  if (before) copyFileSync(file, `${file}.antes-de-primecut`)
  writeFileSync(file, after)
  return `Escrito en ${file}${before ? ` (copia del anterior: ${file}.antes-de-primecut)` : ''}. Reinicia el editor.${note}`
}
