import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { buildPlugin, draftOf, newRecipe } from './plugin-builder.ts'
import { pluginsInFile } from './plugin-check.ts'
import { FORMAT_VERSION, isPackage, manifestOf, manifestText, packageName, packPlugins, PLUGIN_FORMAT } from './plugin-package.ts'
import { compareVersions, PLUGINS, tidyPlugin, versionOf } from './plugins.ts'
import { crc32, directory, localHeader, makeZip } from './zip.ts'

const made = buildPlugin({ nombre: 'Entrada suave', grupo: 'Mis plugins', descripcion: '', autor: 'Ana', version: '1.2', receta: { ...newRecipe('clip'), elegidos: ['fade'] } })

/** Un zip con un archivo comprimido con deflate, como los que hacen otros programas. */
function deflatedZip(name: string, data: Uint8Array): Uint8Array {
  const raw = new Uint8Array(deflateRawSync(data))
  const crc = crc32(data)
  const head = localHeader(name, crc, raw.length)
  new DataView(head.buffer).setUint16(8, 8, true)
  new DataView(head.buffer).setUint32(22, data.length, true)
  const dir = directory([{ name, crc, size: raw.length, offset: 0 }])
  new DataView(dir.buffer).setUint16(10, 8, true)
  new DataView(dir.buffer).setUint32(24, data.length, true)
  const out = new Uint8Array(head.length + raw.length + dir.length)
  out.set(head, 0)
  out.set(raw, head.length)
  out.set(dir, head.length + raw.length)
  return out
}

test('un .pcp es un zip con plugin.json, y vuelve igual (con autor y versión)', async () => {
  const bytes = packPlugins([made, PLUGINS[0]])
  assert.ok(isPackage(bytes))
  assert.equal(packageName(made), 'entrada-suave.pcp')
  const raws = pluginsInFile(JSON.parse(await manifestText(bytes)) as unknown)
  assert.equal(raws.length, 2)
  const back = tidyPlugin(raws[0])!
  assert.deepEqual([back.autor, back.version], ['Ana', '1.2'])
  assert.equal((raws[1] as { deSerie?: boolean }).deSerie, undefined, 'lo compartido no se hace pasar por uno de serie')
  assert.equal(draftOf(back)?.autor, 'Ana', 'el creador lo vuelve a abrir con su autor')
})

test('un .pcp rehecho con otro programa (deflate, dentro de una carpeta) se lee si hay con qué descomprimir', async () => {
  const zipped = deflatedZip('carpeta/plugin.json', new TextEncoder().encode(manifestOf([made])))
  await assert.rejects(manifestText(zipped), /comprimido/)
  const read = await manifestText(zipped, (raw) => new Uint8Array(inflateRawSync(raw)))
  assert.equal((JSON.parse(read) as { plugins: { nombre: string }[] }).plugins[0].nombre, 'Entrada suave')
})

test('lo que no es un .pcp, o es de un formato más nuevo, lo dice claro', async () => {
  await assert.rejects(manifestText(new TextEncoder().encode('hola')), /no es un archivo \.pcp/)
  await assert.rejects(manifestText(makeZip([{ name: 'otro.txt', data: new Uint8Array(3) }])), /plugin\.json/)
  assert.throws(() => pluginsInFile({ formato: PLUGIN_FORMAT, version: FORMAT_VERSION + 1, plugins: [] }), /más nueva/)
  // Los .json de antes siguen valiendo.
  assert.equal(pluginsInFile({ plugins: [1, 2] }).length, 2)
  assert.equal(pluginsInFile(made).length, 1)
})

test('las versiones se leen y se comparan', () => {
  assert.equal(versionOf('v1.2'), '1.2')
  assert.equal(versionOf(2), '2')
  assert.equal(versionOf('uno'), '')
  assert.ok(compareVersions('1.10', '1.9') > 0)
  assert.ok(compareVersions('1.0', '1.0.1') < 0)
  assert.equal(compareVersions('2', '2.0'), 0)
  assert.equal(compareVersions(undefined, '1.0'), 0)
})
