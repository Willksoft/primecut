/**
 * Sonidos bajo demanda: catálogo, lista y descarga contra un servidor http local (127.0.0.1).
 * También se prueban las entradas peligrosas: rutas con «..», base http que no es local,
 * hash que no coincide y tamaño mayor del declarado.
 *
 * El servidor va en un proceso aparte (`remoteSounds-server.mjs`) porque la descarga usa curl de
 * forma síncrona: si compartiera proceso, el servidor no podría contestar.
 */
import assert from 'node:assert/strict'
import { spawn, type ChildProcessByStdio } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { Readable } from 'node:stream'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { downloadRemote, listRemote } from './remoteSounds.ts'

const root = mkdtempSync(join(tmpdir(), 'primecut-sonidos-'))
const soundFolder = join(root, 'sonidos')
const catalogFile = join(root, 'sonidos-remotos.json')
const serverFile = join(dirname(fileURLToPath(import.meta.url)), 'remoteSounds-server.mjs')

let server: ChildProcessByStdio<null, Readable, Readable>
let base = ''

const hash = (data: Buffer): string => createHash('sha256').update(data).digest('hex')

function writeCatalog(sounds: unknown[], options: { base?: string; version?: number } = {}): void {
  writeFileSync(catalogFile, JSON.stringify({ version: options.version ?? 1, base: options.base ?? base, sounds }), 'utf8')
}

function entry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const body = Buffer.from('sonido')
  return { group: 'Efectos', name: 'Boom', file: 'efectos/boom.mp3', bytes: body.length, sha256: hash(body), ...overrides }
}

before(async () => {
  server = spawn(process.execPath, [serverFile], { stdio: ['ignore', 'pipe', 'pipe'] })
  server.stdout.setEncoding('utf8')
  const port = await new Promise<number>((resolve, reject) => {
    let text = ''
    server.stdout.on('data', (chunk: string) => {
      text += chunk
      const first = text.split(/\r?\n/)[0].trim()
      if (/^\d+$/.test(first)) resolve(Number(first))
    })
    server.stderr.setEncoding('utf8')
    server.stderr.on('data', (chunk: string) => process.stderr.write(chunk))
    server.once('error', reject)
    server.once('exit', (code) => reject(new Error(`El servidor de prueba terminó (${code ?? 'sin código'}).`)))
  })
  base = `http://127.0.0.1:${port}/sfx/`
})

beforeEach(() => {
  rmSync(soundFolder, { recursive: true, force: true })
  rmSync(catalogFile, { force: true })
  process.env.PRIMECUT_SOUNDS = soundFolder
  process.env.PRIMECUT_REMOTE_SOUNDS = catalogFile
})

after(async () => {
  if (server.exitCode === null) {
    await new Promise<void>((resolve) => {
      server.once('exit', () => resolve())
      server.kill()
    })
  }
  rmSync(root, { recursive: true, force: true })
})

test('lista los sonidos que faltan y descarta las entradas que no cumplen las reglas', () => {
  const uno = Buffer.from('uno')
  const dos = Buffer.from('dos')
  writeCatalog([
    { group: 'Efectos', name: 'Uno', file: 'efectos/uno.mp3', bytes: uno.length, sha256: hash(uno) },
    { group: 'Efectos', name: 'Dos', file: 'efectos/dos.mp3', bytes: dos.length, sha256: hash(dos) },
    // Ruta que se sale de la base: se ignora.
    { group: 'Efectos', name: 'Fuera', file: '../fuera.mp3', bytes: uno.length, sha256: hash(uno) },
    // Segmento «..» en medio: también se ignora.
    { group: 'Efectos', name: 'Fuera 2', file: 'efectos/../../fuera2.mp3', bytes: uno.length, sha256: hash(uno) },
    // Nombre reservado de Windows: se ignora.
    { group: 'Música', name: 'CON', file: 'musica/con.mp3', bytes: uno.length, sha256: hash(uno) },
    // Peso fuera del máximo: se ignora.
    { group: 'Música', name: 'Enorme', file: 'musica/enorme.mp3', bytes: 60_000_000, sha256: hash(uno) },
    // sha256 que no es hexadecimal de 64: se ignora.
    { group: 'Música', name: 'Hash', file: 'musica/hash.mp3', bytes: uno.length, sha256: 'no' },
  ])

  const all = listRemote()
  assert.equal(all.error, null)
  assert.deepEqual(all.sonidos.map((sound) => sound.id), ['efectos/uno.mp3', 'efectos/dos.mp3'])
  assert.deepEqual(all.categorias, [{ group: 'Efectos', faltan: 2, bytes: uno.length + dos.length }])

  assert.deepEqual(listRemote({ buscar: 'DOS' }).sonidos.map((sound) => sound.id), ['efectos/dos.mp3'])
  assert.deepEqual(listRemote({ categoria: 'efectos' }).sonidos.map((sound) => sound.id), ['efectos/uno.mp3', 'efectos/dos.mp3'])
  assert.equal(listRemote({ limite: 1 }).sonidos.length, 1)
})

test('descarga un sonido, comprueba tamaño y sha256 y lo deja en su carpeta', () => {
  const body = Buffer.from('contenido de prueba')
  writeCatalog([entry({ bytes: body.length, sha256: hash(body) })])

  const result = downloadRemote({ ids: ['efectos/boom.mp3'] })
  assert.deepEqual(result.fallidos, [])
  assert.deepEqual(result.rutas, [join(soundFolder, 'Efectos', 'Boom.mp3')])
  assert.equal(readFileSync(result.rutas[0], 'utf8'), 'contenido de prueba')
  assert.equal(existsSync(`${result.rutas[0]}.parte`), false)

  // Ya descargado: fuera de la lista de remotos y no se vuelve a bajar.
  assert.deepEqual(listRemote().sonidos, [])
  writeFileSync(result.rutas[0], 'no me pises', 'utf8')
  const again = downloadRemote({ ids: ['efectos/boom.mp3'] })
  assert.deepEqual(again.rutas, result.rutas)
  assert.equal(readFileSync(result.rutas[0], 'utf8'), 'no me pises')
})

test('descarga una categoría entera', () => {
  const uno = Buffer.from('uno')
  const dos = Buffer.from('dos')
  writeCatalog([
    { group: 'Efectos', name: 'Uno', file: 'efectos/uno.mp3', bytes: uno.length, sha256: hash(uno) },
    { group: 'Efectos', name: 'Dos', file: 'efectos/dos.mp3', bytes: dos.length, sha256: hash(dos) },
  ])

  const result = downloadRemote({ categoria: 'efectos' })
  assert.deepEqual(result.fallidos, [])
  assert.equal(result.rutas.length, 2)
  assert.ok(result.rutas.every((path) => existsSync(path)))
  assert.deepEqual(listRemote().sonidos, [])
})

test('un sha256 que no coincide no deja el sonido', () => {
  const body = Buffer.from('otro contenido')
  writeCatalog([entry({ file: 'efectos/otro.mp3', name: 'Otro', bytes: body.length, sha256: hash(Buffer.from('lo que se esperaba')) })])

  const result = downloadRemote({ ids: ['efectos/otro.mp3'] })
  assert.equal(result.rutas.length, 0)
  assert.equal(result.fallidos.length, 1)
  assert.match(result.fallidos[0].error, /sha256/i)
  assert.equal(existsSync(join(soundFolder, 'Efectos', 'Otro.mp3')), false)
  assert.equal(existsSync(join(soundFolder, 'Efectos', 'Otro.mp3.parte')), false)
})

test('un archivo mayor de lo que dice el catálogo se corta y se borra', () => {
  const body = Buffer.alloc(4096, 7)
  writeCatalog([entry({ file: 'efectos/grande.mp3', name: 'Grande', bytes: 1024, sha256: hash(body.subarray(0, 1024)) })])

  const result = downloadRemote({ ids: ['efectos/grande.mp3'] })
  assert.equal(result.rutas.length, 0)
  assert.equal(result.fallidos.length, 1)
  assert.match(result.fallidos[0].error, /pesa|peso|bytes|catálogo/i)
  assert.equal(existsSync(join(soundFolder, 'Efectos', 'Grande.mp3')), false)
  assert.equal(existsSync(join(soundFolder, 'Efectos', 'Grande.mp3.parte')), false)
})

test('las rutas con «..» no se listan ni se descargan', () => {
  writeCatalog([entry({ file: '../fuera.mp3', name: 'Fuera' })])

  assert.deepEqual(listRemote().sonidos, [])
  const result = downloadRemote({ ids: ['../fuera.mp3'] })
  assert.equal(result.rutas.length, 0)
  assert.equal(result.fallidos.length, 1)
  assert.match(result.fallidos[0].error, /catálogo/i)
})

test('una base http que no es local da error y lista vacía', () => {
  writeCatalog([entry()], { base: 'http://ejemplo.com/sfx/' })

  const listed = listRemote()
  assert.deepEqual(listed.sonidos, [])
  assert.deepEqual(listed.categorias, [])
  assert.match(listed.error ?? '', /base|http|localhost|127\.0\.0\.1/i)

  const result = downloadRemote({ ids: ['efectos/boom.mp3'] })
  assert.equal(result.rutas.length, 0)
  assert.equal(result.fallidos.length, 1)
  assert.match(result.fallidos[0].error, /base|http|localhost|127\.0\.0\.1/i)
})

test('un sonido ya descargado no sale en la lista ni se vuelve a bajar', () => {
  const existing = join(soundFolder, 'Efectos', 'Boom.mp3')
  mkdirSync(dirname(existing), { recursive: true })
  writeFileSync(existing, 'ya está', 'utf8')
  writeCatalog([entry()])

  assert.deepEqual(listRemote().sonidos, [])
  const result = downloadRemote({ ids: ['efectos/boom.mp3'] })
  assert.deepEqual(result.fallidos, [])
  assert.deepEqual(result.rutas, [existing])
  assert.equal(readFileSync(existing, 'utf8'), 'ya está')
})

test('una versión del catálogo que no se entiende da error y lista vacía', () => {
  writeCatalog([entry()], { version: 2 })
  const listed = listRemote()
  assert.deepEqual(listed.sonidos, [])
  assert.match(listed.error ?? '', /versión|version/i)
})
