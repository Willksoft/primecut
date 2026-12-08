/**
 * Que ninguna IA reciba un fallo del código: toda orden, con datos buenos, mal escritos o basura,
 * o hace lo que dice o contesta con un mensaje de uso (UsageError) que explica qué corregir.
 * Un «falló por dentro» es un error del código y esta prueba lo cuenta como fallo.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import * as core from './core.ts'
import { content, handle } from './mcp.ts'
import { inputSchemaOf, toolsForList } from './mcp-compact.ts'
import { nearest, plain, resolveTool, sameWord, tidy } from './lenient.ts'
import { crashReason, halfway } from './render.ts'
import { call, TOOLS } from './tools.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-robusto-'))
const here = process.cwd()
process.env.PRIMECUT_SOUNDS = join(folder, 'sonidos')
process.env.PRIMECUT_BRANDS = join(folder, 'marcas')
process.env.PRIMECUT_RESOURCES = join(folder, 'recursos')
process.env.PRIMECUT_PROJECTS = join(folder, 'proyectos')
// Las órdenes con basura también guardan en la biblioteca: nunca en la de la persona.
process.env.PRIMECUT_LIBRARY = join(folder, 'mi-biblioteca', 'biblioteca.json')
// Sin la aplicación a mano ni el canal abierto: lo que necesita la aplicación tiene que decirlo, no romperse.
process.env.PRIMECUT_PIPE = `PrimeCutPro.NoExiste.${process.pid}`
after(() => {
  process.chdir(here)
  // En Windows un antivirus o un archivo recién cerrado puede tardar en soltarse.
  rmSync(folder, { recursive: true, force: true, maxRetries: 60, retryDelay: 500 })
})

const names = TOOLS.map((t) => t.name)
const shape = (name: string) => TOOLS.find((t) => t.name === name)!

test('el nombre de la orden se entiende aunque venga distinto', () => {
  assert.equal(resolveTool('ver', names), 'primecut_ver')
  assert.equal(resolveTool('PrimeCut-Ver', names), 'primecut_ver')
  assert.equal(resolveTool(' primecut_ver_cuadros ', names), 'primecut_ver_cuadros')
  assert.equal(resolveTool('ver cuadros', names), 'primecut_ver_cuadros')
  assert.throws(() => resolveTool('primecut_vr', names), /¿Quisiste decir «primecut_ver»\?/)
  assert.throws(() => resolveTool(undefined, names), /No existe la orden/)
  assert.throws(() => call('nada-de-nada', {}), /Las que hay:/)
})

test('los datos se corrigen cuando no hay duda y se rechazan con ayuda cuando la hay', () => {
  const tool = shape('primecut_agregar_pieza')
  // Mayúsculas, acentos y números escritos como texto.
  const ok = tidy(tool, { Proyecto: 'a.primecut', TIPO: 'dk-sign', En: '1,5', segundos: ' 4 ', Tamaño: '2' })
  assert.deepEqual([ok.proyecto, ok.tipo, ok.en, ok.segundos, ok.tamano], ['a.primecut', 'dk-sign', 1.5, 4, 2])
  // Nulos y vacíos: como si no estuvieran.
  assert.deepEqual(Object.keys(tidy(tool, { proyecto: 'a.primecut', tipo: 'x', en: null, texto: undefined })), ['proyecto', 'tipo'])
  // Un valor donde va una lista, y una lista escrita como JSON.
  assert.deepEqual(tidy(tool, { proyecto: 'p.primecut', tipo: 'x', colores: '#ff0000' }).colores, ['#ff0000'])
  assert.deepEqual(tidy(tool, { proyecto: 'p.primecut', tipo: 'x', colores: '["#ff0000","#00ff00"]' }).colores, ['#ff0000', '#00ff00'])
  assert.deepEqual(tidy(tool, { proyecto: 'p.primecut', tipo: 'x', colores: '#111|#222' }).colores, ['#111', '#222'])
  assert.deepEqual(tidy(shape('primecut_ver_cuadros'), { proyecto: 'p.primecut', segundos: '1; 2,5' }).segundos, [1, 2.5])
  // Los datos enteros como un texto JSON.
  assert.deepEqual(tidy(shape('primecut_ver'), '{"proyecto":"p.primecut","capa":"3"}'), { proyecto: 'p.primecut', capa: 3 })
  // Un sí o un no escrito de otra manera.
  assert.equal(tidy(shape('primecut_catalogo'), { buscar: 'x' }).buscar, 'x')
  assert.equal(tidy(shape('primecut_agregar_medio'), { proyecto: 'p.primecut', archivo: 'a.mp4', donde: 'Principal' }).donde, 'principal')
  // Lo que no se puede entender dice qué esperaba.
  assert.throws(() => tidy(tool, { proyecto: 'p.primecut', tipo: 'x', en: 'pronto' }), /«en» tiene que ser un número \(llegó pronto\)/)
  assert.throws(() => tidy(tool, { proyecto: 'p.primecut', tipo: 'x', proyecto2: 1 }), /no tiene el dato/)
  assert.throws(() => tidy(tool, { proyecto: 'p.primecut', tipo: 'x', segundo: 4 }), /¿Quisiste decir «segundos»\?/)
  assert.throws(() => tidy(shape('primecut_versiones'), { proyecto: 'p.primecut', accion: 'borrar' }), /tiene que ser una de estas: listar, guardar, restaurar, comparar/)
  assert.throws(() => tidy(shape('primecut_versiones'), { proyecto: 'p.primecut', accion: 'restauar' }), /¿Quisiste decir «restaurar»\?/)
  assert.throws(() => tidy(tool, { tipo: 'x' }), /Falta «proyecto»/)
  assert.throws(() => tidy(tool, { proyecto: '   ', tipo: 'x' }), /Falta «proyecto»/)
  assert.throws(() => tidy(tool, [1, 2]), /objeto JSON/)
  assert.throws(() => tidy(tool, 'no es json'), /objeto JSON/)
  assert.throws(() => tidy(tool, { proyecto: 'p.primecut', tipo: 'x', texto: { a: 1 } }), /tiene que ser un texto/)
  assert.throws(() => tidy(tool, { proyecto: 'p.primecut', tipo: 'x', texto: 'x'.repeat(300_000) }), /demasiado largo/)
  assert.throws(() => tidy(shape('primecut_capas'), { proyecto: 'p.primecut', capas: '[{"tipo":' }), /JSON/)
  assert.deepEqual(tidy(shape('primecut_capas'), { proyecto: 'p.primecut', capas: { tipo: 'texto' } }).capas, [{ tipo: 'texto' }])
  assert.equal(plain('Tamaño de la Letra'), 'tamanodelaletra')
  assert.equal(nearest('proyeto', ['proyecto', 'capa']), 'proyecto')
  assert.equal(nearest('zzzzzz', ['proyecto', 'capa']), undefined)
  assert.equal(sameWord('CAPA', ['capa', 'otra']), 'capa')
})

/** Valores que un agente despistado puede mandar donde no toca. */
const JUNK: unknown[] = ['', 'x'.repeat(300), '../..', '{"a":', 0, -1, Number.NaN, true, [], [null], { a: 1 }, [1, 'a', {}]]

/** Con la aplicación en marcha estas abrirían una ventana o tardarían: solo se prueban con un proyecto que no existe. */
const NEEDS_APP = new Set(['primecut_abrir', 'primecut_exportar', 'primecut_ver_cuadros', 'primecut_comparar', 'primecut_fidelidad', 'primecut_acciones', 'primecut_lote', 'primecut_en_vivo'])

const filler = (schema: Record<string, unknown>): unknown =>
  schema.type === 'number' ? 1 : schema.type === 'boolean' ? true : schema.type === 'array' ? [] : Array.isArray(schema.enum) ? schema.enum[0] : 'x'

test('ninguna orden se rompe por dentro con datos basura', { timeout: 280_000 }, () => {
  process.chdir(folder)
  mkdirSync(join(folder, 'proyectos'), { recursive: true })
  const bad: string[] = []
  const attempt = (name: string, args: unknown) => {
    try {
      call(name, args)
    } catch (e) {
      const message = (e as Error).message ?? String(e)
      if (!(e instanceof core.UsageError) || /falló por dentro/.test(message) || !message.trim()) bad.push(`${name} ${JSON.stringify(args).slice(0, 120)} → ${message.slice(0, 160)}`)
    }
  }
  for (const tool of TOOLS) {
    // «primecut_servidor» abre la aplicación de verdad y se queda abierta: tiene su propia prueba, que no la arranca.
    if (tool.name === 'primecut_servidor') continue
    const file = join(folder, `${tool.name}.primecut`)
    core.newProject(file, { format: '9:16', seconds: 6, overwrite: true })
    call('primecut_capas', {
      proyecto: file,
      capas: [
        { tipo: 'texto', nombre: 'Titular', texto: 'Hola', en: 0, hasta: 4, x: 0.5, y: 0.5 },
        { tipo: 'pieza', nombre: 'Pieza', pieza: 'dk-sign', en: 1, hasta: 5, texto: 'Marca' },
        { tipo: 'ajuste', nombre: 'Ajuste', en: 0, hasta: 6, efectos: ['a-zoomblur'] },
      ],
    })
    const project = NEEDS_APP.has(tool.name) ? join(folder, 'no-existe.primecut') : file
    const base: Record<string, unknown> = { proyecto: project }
    for (const key of tool.required ?? []) if (key !== 'proyecto') base[key] = filler(tool.properties[key])
    if (!('proyecto' in tool.properties)) delete base.proyecto
    attempt(tool.name, base)
    attempt(tool.name, {})
    attempt(tool.name, 'basura')
    // «primecut_en_vivo» abre una conexión por llamada (más de un segundo cada una): con las de «orden» basta.
    const entries = Object.entries(tool.properties).filter(([key]) => tool.name !== 'primecut_en_vivo' || key === 'orden')
    for (const [key, schema] of entries) {
      if (key === 'proyecto') {
        for (const junk of JUNK) attempt(tool.name, { ...base, proyecto: junk })
        continue
      }
      // Las direcciones y rutas basura no deben llegar a descargar ni a escribir fuera de la carpeta de la prueba.
      for (const junk of JUNK) attempt(tool.name, { ...base, [key]: junk })
      attempt(tool.name, { ...base, [key]: filler(schema) })
    }
  }
  assert.deepEqual(bad.slice(0, 30), [], `${bad.length} fallos internos`)
})

test('el servidor del navegador responde en diferido y por MCP llega su respuesta, sin arrancar nada', async () => {
  // Solo «estado» y datos malos que se rechazan antes de lanzar la aplicación.
  const state = await handle({ id: 1, method: 'tools/call', params: { name: 'primecut_servidor', arguments: { accion: 'estado' } } })
  const text = (state as { result: { content: { text: string }[] } }).result.content[0].text
  assert.match(text, /enMarcha|direccion/)
  const bad = await handle({ id: 2, method: 'tools/call', params: { name: 'primecut_servidor', arguments: { accion: 'zzz' } } })
  assert.equal((bad as { result: { isError?: boolean } }).result.isError, true)
  await assert.rejects(async () => call('primecut_servidor', { accion: 'zzz' }), (e: Error) => e instanceof core.UsageError)
})

test('lo que necesita la aplicación lo dice en vez de romperse', () => {
  const file = join(folder, 'sola.primecut')
  core.newProject(file, { format: '16:9', seconds: 3, overwrite: true })
  for (const [name, args] of [
    ['primecut_en_vivo', { orden: 'estado' }],
    ['primecut_ver', { proyecto: 'abierto' }],
  ] as const)
    assert.throws(() => call(name, args), (e: Error) => e instanceof core.UsageError && /Prime Cut Pro|aplicación|Agentes/.test(e.message), name)
})

test('si la aplicación se cae al pintar cuadros, se dice por qué', () => {
  const app = 'C:/tmp/app-agente/Prime Cut Pro.dll'
  const sinDll = "Unhandled exception. System.Windows.Markup.XamlParseException: ...\n ---> System.IO.FileNotFoundException: Could not load file or assembly 'Microsoft.Web.WebView2.Wpf, Version=1.0.4370.26'"
  assert.match(crashReason(sinDll, app) ?? '', /le falta Microsoft\.Web\.WebView2\.Wpf\.dll \(C:\/tmp\/app-agente\).*compilarla/)
  const otroNet = "You must install or update .NET to run this application.\n\nApp: x\nArchitecture: x64\nFramework: 'Microsoft.NETCore.App', version '10.0.0' (x64)"
  assert.match(crashReason(otroNet, app) ?? '', /falta Microsoft\.NETCore\.App 10\.0\.0: la variable DOTNET_ROOT/)
  assert.match(crashReason('Unhandled exception. System.InvalidOperationException: algo', app) ?? '', /falló: System\.InvalidOperationException: algo/)
  assert.equal(crashReason('', app), undefined)
})

test('las hojas de cuadros dicen qué textos se ven a medias porque aún entran o ya salen', () => {
  // En la prueba «Widgets», DeepSeek vio «Your day, at a glan» a mitad de su entrada, lo tomó por un fallo y le
  // quitó la entrada, aunque el original la tenía.
  const file = join(folder, 'medias.primecut')
  core.newProject(file, { format: '1:1', seconds: 6, overwrite: true })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'texto', nombre: 'Escribe', texto: 'Your day, at a glance.', en: 1, hasta: 4, entrada: { efecto: 'step', por: 'letra' }, tiempoAnim: 0.8 },
      { tipo: 'texto', nombre: 'Quieto', texto: 'Sin entrada', en: 0, hasta: 6 },
      { tipo: 'texto', nombre: 'Sale', texto: 'Adiós', en: 0, hasta: 5, salida: 'fade', tiempoAnim: 0.5 },
    ],
  })
  const s = core.load(file)
  const note = halfway(s, [1.4, 2, 4.7]) ?? ''
  assert.match(note, /«Your day, at a glance\.» aún entra en 1\.4 s \(acaba en 1\.8\)/)
  assert.match(note, /«Adiós» ya sale en 4\.7 s \(desde 4\.5\)/)
  assert.match(note, /no le quites la entrada/)
  assert.doesNotMatch(note, /Sin entrada/)
  assert.equal(halfway(s, [2, 3]), undefined)
})

test('probar comprueba una lista de capas sin guardar nada', () => {
  const file = join(folder, 'probar.primecut')
  core.newProject(file, { format: '9:16', seconds: 4, overwrite: true })
  const capas = [{ tipo: 'texto', nombre: 'Titular', texto: 'Hola', en: 0, hasta: 3, x: 0.5, y: 0.5 }]
  const before = core.load(file).items.length
  const trial = call('primecut_capas', { proyecto: file, capas, probar: true }) as { probado: boolean }
  assert.equal(trial.probado, true)
  assert.equal(core.load(file).items.length, before, 'no se guardó')
  // Una lista mala se rechaza igual que al aplicarla.
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', textoo: 'x' }], probar: true }), /Capa 1/)
  call('primecut_capas', { proyecto: file, capas })
  assert.equal(core.load(file).items.length, before + 1)
})

/** Un mensaje que un cliente puede mandar, incluido lo que no es un objeto de datos. */
interface RpcMessage {
  jsonrpc?: string
  id?: string | number | null
  method?: string
  params?: Record<string, unknown> | null
}

/** Lo que estas pruebas leen de las respuestas JSON-RPC del servidor. */
interface ListedTool {
  name: string
  description: string
  inputSchema: {
    type: string
    properties: Record<string, { type?: unknown; description?: unknown; enum?: unknown }>
    required?: string[]
  }
}

interface RpcReply {
  result: { isError?: boolean; content: { text: string }[]; tools: ListedTool[] }
  error: { code: number }
}

test('el servidor MCP contesta con un error claro a mensajes mal hechos y nunca se cae', () => {
  const answer = (message: RpcMessage) => handle(message as Parameters<typeof handle>[0]) as RpcReply
  for (const params of [undefined, null, {}, { name: 'primecut_ver' }, { name: 'nada', arguments: {} }, { name: 'primecut_ver', arguments: 'basura' }, { name: 'primecut_ver', arguments: [1] }, { name: 7, arguments: {} }]) {
    const reply = answer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params })
    assert.equal(reply.result.isError, true, JSON.stringify(params))
    assert.ok(reply.result.content[0].text.length > 10)
  }
  assert.equal(answer({ jsonrpc: '2.0', id: 2, method: 'no/existe' }).error.code, -32601)
  assert.equal(answer({ jsonrpc: '2.0', method: 'notifications/initialized' }), null)
  const listed = answer({ jsonrpc: '2.0', id: 3, method: 'tools/list' }).result.tools
  assert.equal(listed.length, toolsForList(TOOLS).length)
  assert.equal(toolsForList(TOOLS, true).length, TOOLS.length)
  assert.ok(listed.some((t) => t.name === 'primecut_mas'))
  // Cada orden tiene descripción y un esquema que un cliente puede usar: JSON Schema sin claves propias (Gemini rechaza
  // «aliases») ni «required» vacío.
  assert.doesNotMatch(JSON.stringify(listed), /"aliases"|"required":\[\]/)
  assert.doesNotMatch(JSON.stringify(TOOLS.map(inputSchemaOf)), /"aliases"/)
  for (const tool of listed) {
    assert.ok(tool.description.length > 20, tool.name)
    assert.equal(tool.inputSchema.type, 'object')
    for (const key of tool.inputSchema.required ?? []) assert.ok(key in tool.inputSchema.properties, `${tool.name}.${key}`)
    for (const [key, schema] of Object.entries(tool.inputSchema.properties)) assert.ok(schema.type && (schema.description || schema.enum || ['proyecto'].includes(key) || key.length), `${tool.name}.${key}`)
  }
})

test('el servidor MCP solo adjunta imágenes que son archivos y nunca pierde un resultado por ellas', () => {
  // primecut_cadencia devuelve «imagenes» como texto («0+4 4+4…»): el servidor lo tomaba por una lista de archivos,
  // fallaba al adjuntar y la IA recibía «t.slice.map is not a function…» en vez del resultado (prueba 16 de DeepSeek).
  const missing = join(folder, 'no-existe.jpg')
  for (const imagenes of ['0+4 4+4 8+3', 7, null, { a: 1 }, [3, null], [missing]]) {
    const parts = content({ imagenes, nota: 'bien' }) as { type: string; text?: string }[]
    assert.equal(parts.length, 1, JSON.stringify(imagenes))
    assert.deepEqual(JSON.parse(parts[0].text ?? ''), { imagenes, nota: 'bien' })
  }
  const photo = join(folder, 'cuadro.png')
  writeFileSync(photo, Buffer.from('89504e470d0a1a0a', 'hex'))
  const withImage = content({ imagenes: [photo, missing] }) as { type: string; mimeType?: string }[]
  assert.deepEqual(
    withImage.map((p) => p.type),
    ['text', 'image'],
  )
  assert.equal(withImage[1].mimeType, 'image/png')
})

test('la consola lista todas las órdenes y la referencia las incluye', () => {
  const help = spawnSync(process.execPath, [join(here, 'agent', 'cli.ts'), 'ayuda'], { encoding: 'utf8' }).stdout
  const reference: string = (call('primecut_guia', { tema: 'herramientas' }) as { herramientas: string }).herramientas
  for (const tool of TOOLS) {
    assert.ok(help.includes(tool.description.slice(0, 40)), `la consola no lista ${tool.name}`)
    assert.ok(reference.includes(`## ${tool.name}`), `la referencia no tiene ${tool.name}`)
  }
  assert.ok((call('primecut_guia', { tema: 'problemas' }) as { problemas: string }).problemas.includes('primecut_diagnostico'))
  const doctor = call('primecut_diagnostico', {}) as {
    todoBien: boolean
    comprobaciones: { que?: string; detalle?: unknown; ok?: boolean; arreglo?: string }[]
  }
  assert.equal(typeof doctor.todoBien, 'boolean')
  assert.ok(doctor.comprobaciones.every((c) => c.que && c.detalle !== undefined && (c.ok || c.arreglo)))
})
