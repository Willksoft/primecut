/**
 * La configuración MCP de cada editor para usar el servidor desde cualquier carpeta. Por defecto
 * solo la enseña; con `escribir` la añade al archivo del editor, dejando una copia del anterior.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { UsageError } from './core.ts'

const SERVER = resolve(dirname(fileURLToPath(import.meta.url)), 'mcp.ts').replaceAll('\\', '/')

const home = (...parts: string[]) => join(homedir(), ...parts)
const roaming = (...parts: string[]) => join(process.env.APPDATA ?? home('AppData', 'Roaming'), ...parts)

interface Target {
  file: () => string
  /** Clave bajo la que van los servidores. */
  key?: string
  entry?: object
  toml?: boolean
  note?: string
}

const standard = { command: 'node', args: [SERVER] }

const TARGETS: Record<string, Target> = {
  'claude-code': { file: () => home('.claude.json'), key: 'mcpServers', entry: standard, note: 'También vale: claude mcp add --scope user primecut -- node "' + SERVER + '"' },
  'claude-desktop': { file: () => roaming('Claude', 'claude_desktop_config.json'), key: 'mcpServers', entry: standard },
  gemini: { file: () => home('.gemini', 'settings.json'), key: 'mcpServers', entry: standard },
  codex: { file: () => home('.codex', 'config.toml'), toml: true },
  opencode: { file: () => home('.config', 'opencode', 'opencode.json'), key: 'mcp', entry: { type: 'local', command: ['node', SERVER], enabled: true } },
  cursor: { file: () => home('.cursor', 'mcp.json'), key: 'mcpServers', entry: standard },
  vscode: { file: () => roaming('Code', 'User', 'mcp.json'), key: 'servers', entry: { type: 'stdio', ...standard } },
  windsurf: { file: () => home('.codeium', 'windsurf', 'mcp_config.json'), key: 'mcpServers', entry: standard },
  antigravity: {
    file: () => home('.gemini', 'config', 'mcp_config.json'),
    key: 'mcpServers',
    entry: standard,
    note: 'Versiones anteriores de Antigravity leen ~/.gemini/antigravity/mcp_config.json.',
  },
}

export const EDITORS = Object.keys(TARGETS)

const toml = () => `[mcp_servers.primecut]\ncommand = "node"\nargs = ["${SERVER}"]\n`

export function setup(editor: string, write: boolean): string {
  const target = TARGETS[editor]
  if (!target) throw new UsageError(`Editor desconocido «${editor}». Disponibles: ${EDITORS.join(', ')}.`)
  const file = target.file()
  const snippet = target.toml ? toml() : JSON.stringify({ [target.key!]: { primecut: target.entry } }, null, 2)
  const note = target.note ? `\n${target.note}` : ''
  if (!write) return `Añade esto a ${file}:\n\n${snippet}\n${note}\nPara que lo escriba yo: node agent/cli.ts config ${editor} --escribir`

  const before = existsSync(file) ? readFileSync(file, 'utf8') : ''
  let after: string
  if (target.toml) {
    if (before.includes('[mcp_servers.primecut]')) return `${file} ya tiene el servidor: no se toca.`
    after = `${before.trimEnd()}${before.trim() ? '\n\n' : ''}${toml()}`
  } else {
    let data: Record<string, any>
    try {
      data = before.trim() ? JSON.parse(before) : {}
    } catch {
      throw new UsageError(`${file} no es JSON simple (¿tiene comentarios?). Añade el bloque a mano:\n\n${snippet}`)
    }
    data[target.key!] = { ...data[target.key!], primecut: target.entry }
    after = `${JSON.stringify(data, null, 2)}\n`
  }
  mkdirSync(dirname(file), { recursive: true })
  if (before) copyFileSync(file, `${file}.antes-de-primecut`)
  writeFileSync(file, after)
  return `Escrito en ${file}${before ? ` (copia del anterior: ${file}.antes-de-primecut)` : ''}. Reinicia el editor.${note}`
}
