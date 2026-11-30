import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { read } from './cli.ts'
import * as core from './core.ts'
import { handle } from './mcp.ts'
import { setup } from './setup.ts'
import { call, TOOLS } from './tools.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-agente-'))
const library = join(folder, 'sonidos')
process.env.PRIMECUT_SOUNDS = library
after(() => rmSync(folder, { recursive: true, force: true }))

const logo = join(folder, 'logo.svg')
writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>')
const project = join(folder, 'demo.primecut')

test('un proyecto nuevo trae su lienzo negro y no pisa otro', () => {
  const s = core.newProject(project, { format: '9:16', seconds: 6 })
  assert.equal(core.seconds(s), 6)
  assert.ok(existsSync(join(folder, 'Base 9x16.png')))
  assert.equal(readFileSync(join(folder, 'Base 9x16.png')).subarray(1, 4).toString(), 'PNG')
  assert.throws(() => core.newProject(project), /Ya existe/)
  assert.throws(() => core.newProject(join(folder, 'otro.txt')), /primecut/)
  assert.throws(() => core.newProject(join(folder, 'b.primecut'), { format: '3:2' }), /Formato/)
})

test('añadir, cambiar y quitar capas se guarda y se vuelve a leer', () => {
  call('primecut_agregar_pieza', { proyecto: project, tipo: 'nt-stack', en: 1, segundos: 4, app: 'mensajes' })
  call('primecut_agregar_pieza', { proyecto: project, tipo: 'dk-sign', en: 5, segundos: 3, texto: 'Mi marca' })
  call('primecut_agregar_texto', { proyecto: project, texto: 'Hola\nmundo', en: 0, segundos: 2 })
  call('primecut_logo', { proyecto: project, logo })
  let seen = core.describe(core.load(project))
  assert.equal(seen.formato, '9:16')
  // El lienzo se alargó hasta la última pieza.
  assert.equal(seen.segundos, 8)
  assert.deepEqual(seen.capas.map((c: any) => c.pieza ?? c.texto), ['Hola\nmundo', 'nt-stack', 'dk-sign'])
  assert.equal((seen.capas[2] as any).logo, 'logo.svg')
  assert.deepEqual(seen.faltan, [])

  call('primecut_cambiar', { proyecto: project, capa: 2, en: 2, colores: ['#ff0000'], filtro: 'Noir' })
  call('primecut_quitar', { proyecto: project, capa: 1 })
  seen = core.describe(core.load(project))
  assert.equal(seen.capas.length, 2)
  assert.equal(seen.capas[0].en, 2)
  const saved = core.load(project).items.find((i) => i.title?.graphic?.kind === 'nt-stack')!
  assert.deepEqual(saved.title!.graphic!.colors, ['#ff0000'])
  assert.equal(saved.filter?.id, 'noir')
  // El logo se guarda por su posición en la lista de archivos y vuelve a ser la ruta.
  assert.equal(core.load(project).items.find((i) => i.title?.graphic?.kind === 'dk-sign')!.title!.graphic!.logo, logo)
})

test('lo que no existe se dice claro y no cambia el archivo', () => {
  const before = readFileSync(project, 'utf8')
  assert.throws(() => call('primecut_agregar_pieza', { proyecto: project, tipo: 'no-existe' }), /No existe la pieza/)
  assert.throws(() => call('primecut_cambiar', { proyecto: project, capa: 9, en: 1 }), /No hay capa 9/)
  assert.throws(() => call('primecut_cambiar', { proyecto: project, capa: 1, colores: ['rojo'] }), /Color no válido/)
  assert.throws(() => call('primecut_ver', {}), /Falta «proyecto»/)
  assert.throws(() => call('primecut_ver', { proyecto: project, otra: 1 }), /no tiene el dato/)
  assert.throws(() => call('primecut_duracion', { proyecto: project, segundos: 'diez' }), /tipo number/)
  assert.equal(readFileSync(project, 'utf8'), before)
})

test('una plantilla se monta entera y avisa del audio que falta', () => {
  const made = core.fromTemplate('swiss', join(folder, 'suiza.primecut'))
  assert.equal(core.seconds(made.session), 13.933)
  assert.equal(core.load(made.session.file).items.length, 4)
  // El audio original va en el repositorio, aunque tu biblioteca esté vacía.
  assert.deepEqual(made.sinAudio, [])
  assert.ok(core.load(made.session.file).media.some((m) => m.includes('audios-plantillas')))
  assert.throws(() => core.fromTemplate('nada', join(folder, 'n.primecut')), /No existe el proyecto listo/)
  // Todas las plantillas se pueden montar.
  for (const ready of core.readyProjects()) core.fromTemplate(ready.id, join(folder, `p-${ready.id}.primecut`))
})

test('el catálogo se busca por palabras y grupo', () => {
  assert.ok(core.catalog('cristal reproductor').piezas.some((p) => p.tipo === 'lg-player'))
  assert.ok(core.catalog('', 'Notificaciones', 100).total >= 20)
  assert.equal(core.pieceInfo('dk-sign').logo, true)
})

test('las capas se crean y se cambian con todas sus propiedades', () => {
  const path = join(folder, 'capas.primecut')
  core.newProject(path, { format: '4:5', seconds: 3 })
  const made: any = call('primecut_capas', {
    proyecto: path,
    capas: [
      { tipo: 'forma', nombre: 'Fondo', en: 0, hasta: 3, ancho: 0.82, alto: 1.02, color: '#101010' },
      {
        tipo: 'texto', nombre: 'Título', en: 1, hasta: 3, texto: 'Hola', letra: 0.08, x: 0.4, y: 0.45, entrada: 'fade-word',
        claves: [{ en: 1, x: 0.2, opacidad: 0 }, { en: 1.5, x: 0.4, opacidad: 1 }, { en: 2, escala: 1.2 }], curva: 'frena',
        propiedades: { resplandor: { color: '#ffffff', alcance: 0.01 } }, colorClaves: { color: [[1, '#ff0000'], [2, '#ffffff']] },
      },
      { tipo: 'forma', nombre: 'Foto', en: 1, hasta: 3, forma: 'circle', ancho: 0.2, alto: 0.2, foto: 'muestra:lago-montana', propiedadClaves: { desenfoque: [[1, 0.02], [1.5, 0]] } },
      { tipo: 'ajuste', nombre: 'Ajuste', en: 2, hasta: 4, propiedades: { brillo: 0.2 } },
    ],
  })
  assert.deepEqual([made.creadas, made.capas, made.pistaMasAlta, made.segundos], [4, 4, 4, 4])
  const read_ = () => core.load(path).items
  const title = () => read_().find((i) => i.name === 'Título')!
  // Los segundos de las claves son los del video; dentro se guardan desde que entra la capa.
  assert.deepEqual(title().keys!.map((k) => [k.at, k.x, k.opacity, k.zoom]), [[0, -0.2, 0, 1], [0.5, 0, 1, 1], [1, 0, 1, 1.2]])
  assert.equal(title().keyEase, 'brake')
  assert.equal(title().title!.fx!.glow!.strength, 2)
  // Contada con las mismas palabras.
  const number = core.ordered(core.load(path)).findIndex((i) => i.name === 'Título') + 1
  const seen: any = call('primecut_ver', { proyecto: path, capa: number })
  assert.deepEqual([seen.tipo, seen.texto, seen.curva, seen.claves[0].en, seen.claves[0].x], ['texto', 'Hola', 'frena', 1, 0.2])
  assert.deepEqual(seen.colorClaves.color, [[1, '#ff0000'], [2, '#ffffff']])

  // Cambiar una cosa deja las demás.
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Título', y: 0.3, colorClaves: { resplandor: [[1, '#00ff00']] } }] })
  assert.equal(title().title!.y, 0.3)
  assert.equal(title().title!.text, 'Hola')
  assert.deepEqual(Object.keys(title().title!.colorKeys!).sort(), ['color', 'glow.color'])
  assert.equal(title().keys!.length, 3)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Título', escala: 2 }] }), /está animada/)

  // Un fallo en la lista no cambia nada.
  const before = readFileSync(path, 'utf8')
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Fondo', quitar: true }, { tipo: 'forma', en: 0, hasta: 1, forma: 'nada' }] }), /No existe la forma/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ tipo: 'texto', en: 0, hasta: 1, texto: 'x', ancho: 1 }] }), /no tiene «ancho»/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: Array.from({ length: 40 }, () => ({ tipo: 'forma', en: 0, hasta: 1 })) }), /No caben/)
  assert.equal(readFileSync(path, 'utf8'), before)

  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Fondo', quitar: true }] })
  call('primecut_ajustes', { proyecto: path, fps: 30, resolucion: 1080, formato: '9:16' })
  const data = JSON.parse(readFileSync(path, 'utf8'))
  assert.deepEqual([data.fps, data.resolution, data.format, read_().length], [30, 1080, '9:16', 3])
  assert.deepEqual(core.describe(core.load(path)).faltan, [])
})

test('un video de referencia se analiza, y de él salen colores y audio', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const clip = join(folder, 'referencia.mp4')
  // Un segundo en rojo y otro en azul, con un pitido a mitad.
  const made = spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'color=red:s=320x240:d=1', '-f', 'lavfi', '-i', 'color=blue:s=320x240:d=1', '-f', 'lavfi', '-i', 'aevalsrc=if(between(t\\,1\\,1.2)\\,sin(2*PI*600*t)\\,0):d=2', '-filter_complex', '[0][1]concat=n=2[v]', '-map', '[v]', '-map', '2:a', clip])
  assert.equal(made.status, 0, made.stderr.toString().slice(-300))
  const seen: any = call('primecut_analizar_video', { video: clip, cuantos: 4 })
  assert.deepEqual([seen.ancho, seen.alto, seen.audio], [320, 240, true])
  assert.ok(Math.abs(seen.cortes[0] - 1) < 0.1, String(seen.cortes))
  assert.ok(seen.golpesDeSonido.some((h: number) => Math.abs(h - 1) < 0.1), String(seen.golpesDeSonido))
  assert.ok(existsSync(seen.imagenes[0]))
  const [first]: any = call('primecut_color', { video: clip, en: 0.2, puntos: ['0.5,0.5'] })
  assert.match(first.color, /^#f[0-9a-f]00/)
  const sound: any = call('primecut_audio_del_video', { video: clip, destino: join(folder, 'solo-audio') })
  assert.ok(existsSync(sound.audio))
  // El servidor devuelve la hoja como imagen, para que el agente la vea.
  const answer: any = handle({ id: 9, method: 'tools/call', params: { name: 'primecut_cuadros_video', arguments: { video: clip, segundos: [0.5, 1.5] } } })
  assert.equal(answer.result.content[1].type, 'image')
  assert.throws(() => call('primecut_cuadros_video', { video: clip, recorte: '0.9,0,0.5,1' }), /recorte/)
})

test('la consola entiende números, listas y saltos de línea', () => {
  const tool = TOOLS.find((t) => t.name === 'primecut_cambiar')!
  assert.deepEqual(read(['a.primecut', '2', '--en=1,5', '--colores', '#fff|#000', '--texto', 'uno\\ndos'], tool, ['proyecto', 'capa']), {
    proyecto: 'a.primecut', capa: 2, en: 1.5, colores: ['#fff', '#000'], texto: 'uno\ndos',
  })
  assert.throws(() => read(['--nada', '1'], tool, []), /desconocida/)
})

test('la configuración de cada editor apunta al servidor y no escribe sin pedirlo', () => {
  assert.match(setup('codex', false), /\[mcp_servers\.primecut\]/)
  assert.match(setup('opencode', false), /"type": "local"/)
  assert.match(setup('vscode', false), /"servers"/)
  assert.throws(() => setup('otro', false), /desconocido/)
})

test('el protocolo MCP: presentación, lista de herramientas y errores', () => {
  const hello: any = handle({ id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } })
  assert.equal(hello.result.protocolVersion, '2024-11-05')
  assert.equal(handle({ method: 'notifications/initialized' }), null)
  const listed: any = handle({ id: 2, method: 'tools/list' })
  assert.equal(listed.result.tools.length, TOOLS.length)
  const bad: any = handle({ id: 3, method: 'tools/call', params: { name: 'primecut_pieza', arguments: { tipo: 'x' } } })
  assert.equal(bad.result.isError, true)
  assert.equal((handle({ id: 4, method: 'otro' }) as any).error.code, -32601)
})

test('el servidor responde de verdad por la entrada y salida estándar', async () => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('./mcp.ts', import.meta.url))], { stdio: ['pipe', 'pipe', 'pipe'] })
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  const ask = async (message: object) => {
    child.stdin.write(`${JSON.stringify(message)}\n`)
    return JSON.parse((await lines.next()).value)
  }
  try {
    assert.equal((await ask({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })).result.serverInfo.name, 'primecut')
    const result = await ask({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'primecut_catalogo', arguments: { que: 'grupos' } } })
    assert.ok(JSON.parse(result.result.content[0].text).some((g: any) => g.grupo === 'Cristal'))
  } finally {
    child.kill()
  }
})

test('la skill y las configuraciones del repositorio están al día', () => {
  const root = (path: string) => readFileSync(join(core.ROOT, path), 'utf8')
  const skill = root('agent/skills/primecut/SKILL.md')
  assert.equal(root('.claude/skills/primecut/SKILL.md'), skill)
  assert.equal(root('.agents/skills/primecut/SKILL.md'), skill)
  // Cada herramienta aparece en la guía.
  for (const tool of TOOLS) assert.ok(skill.includes(tool.name), tool.name)
  for (const path of ['.mcp.json', '.gemini/settings.json', '.cursor/mcp.json', '.vscode/mcp.json', 'opencode.json'])
    assert.match(JSON.stringify(JSON.parse(root(path))), /agent\/mcp\.ts/)
  assert.match(root('.codex/config.toml'), /agent\/mcp\.ts/)
})
