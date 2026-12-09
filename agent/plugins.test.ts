/**
 * Pruebas de los plugins desde las herramientas: los de serie piden cosas que existen, se usan en capas.json y una IA
 * puede crear uno (va a la biblioteca propia, de prueba aquí) y usarlo.
 */
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { deflateRawSync } from 'node:zlib'
import * as core from './core.ts'
import { problemsOf } from './plugins.ts'
import { call } from './tools.ts'
import { manifestOf, packPlugins } from '../ui/src/model/plugin-package.ts'
import { PLUGINS, tidyPlugin, type PluginDef } from '../ui/src/model/plugins.ts'
import { crc32, directory, localHeader, makeZip, readZip } from '../ui/src/model/zip.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-plugins-'))
process.env.PRIMECUT_LIBRARY = join(folder, 'biblioteca.json')
process.env.PRIMECUT_PLUGINS = join(folder, 'Plugins')
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const project = (name: string) => {
  const file = join(folder, `${name}.primecut`)
  core.newProject(file, { format: '9:16', seconds: 4, overwrite: true })
  return file
}
const itemsOf = (file: string) => core.load(file).items.map((i) => JSON.stringify(i))

test('cada plugin de serie pide animaciones, piezas y transiciones que existen', () => {
  assert.ok(PLUGINS.length >= 6)
  assert.equal(new Set(PLUGINS.map((p) => p.id)).size, PLUGINS.length)
  for (const plugin of PLUGINS) assert.deepEqual(problemsOf(plugin), [], plugin.id)
})

test('en capas.json un plugin cambia la capa o crea la suya', () => {
  const file = project('capas')
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', forma: 'rect', nombre: 'Caja', en: 0, hasta: 4, plugin: 'barrido-de-pixeles', ajustesDelPlugin: { direccion: 'upright', cuando: 'inout', color: '#30f2b6' } },
      { plugin: 'contador', ajustesDelPlugin: { hasta: 472, simbolo: '%', lado: 'despues' }, en: 0, hasta: 4 },
      { tipo: 'texto', texto: 'Hola', en: 0, hasta: 4, plugin: 'animacion-de-texto', ajustesDelPlugin: { estilo: 'scramble', por: 'char', cuando: 'in' } },
    ],
  })
  const items = itemsOf(file)
  const box = items.find((i) => i.includes('"Caja"'))!
  assert.match(box, /"pw-upright"/)
  assert.match(box, /"#30f2b6"/)
  const counter = items.find((i) => i.includes('"num-contador"'))!
  assert.match(counter, /"value":472/)
  assert.match(counter, /"second":"%"/)
  assert.match(counter, /"style":"despues"/)
  assert.match(items.find((i) => i.includes('"Hola"'))!, /"animIn":"scramble/)
  // Un plugin que crea capa no va con «editar»; uno que no existe lo dice.
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Caja', plugin: 'contador' }] }), /crea una capa nueva/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ plugin: 'no-existe', en: 0, hasta: 1 }] }), /No existe el plugin/)
})

test('la cuadrícula entra y sale por baldosas en capas.json, con su espaciado y sus esquinas', () => {
  const file = project('cuadricula')
  call('primecut_capas', {
    proyecto: file,
    capas: [{ tipo: 'forma', forma: 'rect', nombre: 'Panel', en: 0, hasta: 4, plugin: 'cuadricula', ajustesDelPlugin: { cuando: 'inout', rejilla: '4x4', orden: 'spiral', espacio: 0.2, esquinas: 0.5 } }],
  })
  const panel = itemsOf(file).find((i) => i.includes('"Panel"'))!
  assert.match(panel, /"gw-spiral"/)
  assert.match(panel, /"ragged":0\.2/)
  assert.match(panel, /"soft":0\.5/)
  // La animación directa también la acepta, y a las que no son de la cuadrícula ni del barrido se les dice que no.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Panel', animacion: { salida: { animacion: 'gw-checker', cantidad: 1, bordes: 0.1 } } }] })
  assert.match(itemsOf(file).find((i) => i.includes('"Panel"'))!, /"gw-checker"/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Panel', animacion: { entrada: { animacion: 'fade', bordes: 0.1 } } }] }), /no lleva bordes ni suavidad/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Panel', animacion: { entrada: { animacion: 'gw-row', tinte: 0.3 } } }] }), /no lleva tinte/)
})

test('una IA crea un plugin, sale en la lista, se usa y se quita', () => {
  const definicion = {
    id: 'entrada-rapida',
    nombre: 'Entrada rápida',
    grupo: 'Mis plugins',
    ajustes: [{ id: 'segundos', tipo: 'deslizador', nombre: 'Duración', valor: 0.4, min: 0.1, max: 2, unidad: 's' }],
    acciones: [{ capa: { animacion: { entrada: { animacion: 'fade', segundos: '{segundos}' } } } }],
  }
  const saved = call('primecut_plugins', { accion: 'crear', definicion }) as { guardado: { plugin: string } }
  assert.equal(saved.guardado.plugin, 'entrada-rapida')
  const list = call('primecut_plugins', { accion: 'listar' }) as { plugins: { plugin: string; propio: boolean }[] }
  assert.deepEqual(list.plugins[0], { ...list.plugins[0], plugin: 'entrada-rapida', propio: true })
  const tried = call('primecut_plugins', { accion: 'probar', plugin: 'entrada-rapida', ajustes: { segundos: 9 } }) as { resultado: { enLaCapa: { animacion: { entrada: { segundos: number } } } } }
  assert.equal(tried.resultado.enLaCapa.animacion.entrada.segundos, 2, 'se queda dentro de su máximo')
  const file = project('propio')
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', forma: 'rect', nombre: 'Caja', en: 0, hasta: 4, plugin: 'entrada-rapida' }] })
  assert.match(itemsOf(file).find((i) => i.includes('"Caja"'))!, /"fade"/)
  // Lo que no existe o choca con uno de serie no se guarda.
  assert.throws(() => call('primecut_plugins', { accion: 'crear', definicion: { ...definicion, id: 'otro', acciones: [{ capa: { animacion: { entrada: 'no-existe' } } }] } }), /no existen/)
  assert.throws(() => call('primecut_plugins', { accion: 'crear', definicion: { ...definicion, id: 'contador' } }), /de serie/)
  assert.throws(() => call('primecut_plugins', { accion: 'quitar', plugin: 'contador' }), /no es un plugin propio/)
  call('primecut_plugins', { accion: 'quitar', plugin: 'entrada-rapida' })
  const after = call('primecut_plugins', { accion: 'listar' }) as { plugins: { propio: boolean }[] }
  assert.ok(after.plugins.every((p) => !p.propio))
})

test('un plugin se exporta a .json y se instala desde el archivo o la carpeta Plugins', () => {
  const file = join(folder, 'barrido.json')
  call('primecut_plugins', { accion: 'exportar', plugin: 'barrido-de-pixeles', archivo: file })
  const shared = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>
  assert.equal(shared.deSerie, undefined, 'lo exportado no se hace pasar por uno de serie')
  // Uno de serie no se instala encima; con otro id, sí (también guardado por el Bloc de notas, con su marca delante).
  assert.throws(() => call('primecut_plugins', { accion: 'instalar', archivo: file }), /de serie/)
  writeFileSync(file, String.fromCharCode(0xfeff) + JSON.stringify({ ...shared, id: 'mi-barrido', nombre: 'Mi barrido' }))
  const done = call('primecut_plugins', { accion: 'instalar', archivo: file }) as { instalados: string[] }
  assert.deepEqual(done.instalados, ['mi-barrido'])
  // La carpeta: lo que se copia ahí sale en la lista; se quita borrando el archivo.
  mkdirSync(join(folder, 'Plugins'), { recursive: true })
  copyFileSync(file, join(folder, 'Plugins', 'otro.json'))
  writeFileSync(join(folder, 'Plugins', 'roto.json'), '{ esto no es json')
  writeFileSync(join(folder, 'Plugins', 'carpeta.json'), JSON.stringify({ id: 'de-carpeta', nombre: 'De carpeta', acciones: [{ capa: { animacion: { entrada: 'fade' } } }] }))
  const list = call('primecut_plugins', { accion: 'listar' }) as { plugins: { plugin: string; propio: boolean }[] }
  assert.ok(list.plugins.some((p) => p.plugin === 'de-carpeta' && p.propio))
  assert.equal(list.plugins.filter((p) => p.plugin === 'mi-barrido').length, 1, 'el mismo en la biblioteca y la carpeta sale una vez')
  assert.throws(() => call('primecut_plugins', { accion: 'quitar', plugin: 'de-carpeta' }), /carpeta Plugins/)
  const tried = call('primecut_plugins', { accion: 'probar', plugin: 'de-carpeta' }) as { resultado: { enLaCapa: unknown } }
  assert.ok(tried.resultado.enLaCapa)
  call('primecut_plugins', { accion: 'quitar', plugin: 'mi-barrido' })
})

test('el formato propio .pcp: se exporta, se instala, avisa de las versiones y vale en la carpeta', () => {
  const definicion = {
    id: 'con-version',
    nombre: 'Con versión',
    autor: 'Prueba',
    version: '1.0',
    acciones: [{ capa: { animacion: { entrada: 'fade' } } }],
  }
  call('primecut_plugins', { accion: 'crear', definicion })
  const file = join(folder, 'con-version.pcp')
  call('primecut_plugins', { accion: 'exportar', plugin: 'con-version', archivo: file })
  const bytes = readFileSync(file)
  assert.equal(bytes.subarray(0, 2).toString('latin1'), 'PK', 'un .pcp es un zip por dentro')
  const manifest = JSON.parse(new TextDecoder().decode(readZip(new Uint8Array(bytes)).find((f) => f.name === 'plugin.json')!.data)) as { formato: string; plugins: { autor: string; version: string }[] }
  assert.equal(manifest.formato, 'primecut-plugin')
  assert.deepEqual([manifest.plugins[0].autor, manifest.plugins[0].version], ['Prueba', '1.0'])
  // Una versión nueva del mismo plugin dice que es una actualización.
  writeFileSync(file, packPlugins([{ ...(tidyPlugin(definicion) as PluginDef), version: '1.1' }]))
  const done = call('primecut_plugins', { accion: 'instalar', archivo: file }) as { instalados: string[]; actualizados: string[] }
  assert.deepEqual(done.instalados, ['con-version'])
  assert.match(done.actualizados[0], /de la 1\.0 a la 1\.1/)
  assert.equal((call('primecut_plugins', { accion: 'ver', plugin: 'con-version' }) as { version: string }).version, '1.1')
  // Uno hecho con otros programas de zip (comprimido con deflate) también vale, también en la carpeta.
  const text = new TextEncoder().encode(manifestOf([{ ...(tidyPlugin(definicion) as PluginDef), id: 'comprimido', nombre: 'Comprimido' }]))
  writeFileSync(join(folder, 'Plugins', 'comprimido.pcp'), deflatedZip('plugin.json', text))
  const list = call('primecut_plugins', { accion: 'listar' }) as { plugins: { plugin: string }[] }
  assert.ok(list.plugins.some((p) => p.plugin === 'comprimido'))
  // Lo que no es un .pcp, o es de un formato más nuevo, lo dice.
  writeFileSync(join(folder, 'roto.pcp'), 'esto no es un zip')
  assert.throws(() => call('primecut_plugins', { accion: 'instalar', archivo: join(folder, 'roto.pcp') }), /no es un \.pcp/)
  writeFileSync(join(folder, 'futuro.pcp'), makeZip([{ name: 'plugin.json', data: new TextEncoder().encode(JSON.stringify({ formato: 'primecut-plugin', version: 99, plugins: [] })) }]))
  assert.throws(() => call('primecut_plugins', { accion: 'instalar', archivo: join(folder, 'futuro.pcp') }), /más nueva/)
  call('primecut_plugins', { accion: 'quitar', plugin: 'con-version' })
})

/** Un zip con un archivo comprimido con deflate, como los que hacen otros programas. */
function deflatedZip(name: string, data: Uint8Array): Uint8Array {
  const raw = new Uint8Array(deflateRawSync(data))
  const crc = crc32(data)
  const head = localHeader(name, crc, raw.length)
  const v = new DataView(head.buffer)
  v.setUint16(8, 8, true)
  v.setUint32(22, data.length, true)
  const dir = directory([{ name, crc, size: raw.length, offset: 0 }])
  const d = new DataView(dir.buffer)
  d.setUint16(10, 8, true)
  d.setUint32(24, data.length, true)
  const out = new Uint8Array(head.length + raw.length + dir.length)
  out.set(head, 0)
  out.set(raw, head.length)
  out.set(dir, head.length + raw.length)
  return out
}