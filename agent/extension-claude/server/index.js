/**
 * La extensión de Claude de escritorio (.mcpb): pasa la conversación al servidor MCP que trae Prime Cut Pro, con su
 * propio Node. Si la aplicación no está instalada, contesta ella misma con una sola herramienta que dice cómo instalarla,
 * en vez de salir como «servidor desconectado».
 */
const { spawn } = require('node:child_process')
const { existsSync } = require('node:fs')
const { homedir } = require('node:os')
const path = require('node:path')
const readline = require('node:readline')

const local = process.env.LOCALAPPDATA || path.join(homedir(), 'AppData', 'Local')
const app = path.join(local, 'Programs', 'Prime Cut Pro')
const node = path.join(app, 'node', 'node.exe')
const server = path.join(app, 'agent', 'primecut.mjs')

if (existsSync(node) && existsSync(server)) {
  // Por tuberías y no heredando: Claude puede ejecutar esto dentro de su propio proceso.
  const child = spawn(node, [server, 'mcp'], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: process.env })
  process.stdin.pipe(child.stdin)
  child.stdout.pipe(process.stdout)
  child.stderr.pipe(process.stderr)
  child.stdin.on('error', () => process.exit(1))
  child.on('error', (error) => {
    console.error(`No se pudo arrancar el servidor de Prime Cut Pro: ${error.message}`)
    process.exit(1)
  })
  child.on('exit', (code) => process.exit(code ?? 0))
  process.on('exit', () => child.kill())
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0))
} else missing()

function missing() {
  const text =
    'Prime Cut Pro no está instalado en este equipo. Pide a la persona que lo descargue gratis de https://primecutpro.app/descargar, lo instale y reinicie Claude. / ' +
    'Prime Cut Pro is not installed. Ask the person to download it for free from https://primecutpro.app/en/download, install it and restart Claude.'
  const answer = (id, body) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, ...body })}\n`)
  readline.createInterface({ input: process.stdin }).on('line', (line) => {
    let message
    try {
      message = JSON.parse(line)
    } catch {
      return // Una línea que no es JSON no se puede contestar: no trae a quién.
    }
    const { id, method, params } = message
    if (id === undefined || id === null) return
    if (method === 'initialize')
      answer(id, {
        result: {
          protocolVersion: params?.protocolVersion ?? '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: { name: 'primecut', version: '1.0.0' },
          instructions: text,
        },
      })
    else if (method === 'tools/list')
      answer(id, { result: { tools: [{ name: 'primecut_instalar', description: 'Cómo instalar Prime Cut Pro. / How to install Prime Cut Pro.', inputSchema: { type: 'object', properties: {} } }] } })
    else if (method === 'tools/call') answer(id, { result: { content: [{ type: 'text', text }] } })
    else if (method === 'ping') answer(id, { result: {} })
    else answer(id, { error: { code: -32601, message: 'Method not found' } })
  })
}
