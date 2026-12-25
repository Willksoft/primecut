/** Traducir subtítulos (traducir.ts) con un modelo simulado: sin red ni claves. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { contentText } from '@earendil-works/pi-ai'
import { proveedorSimulado, type PasoGuion } from './simulado.ts'
import { guionTraductor, leerEncargo, leerTraduccion, traducir } from './traducir.ts'

const lineas = (n: number) => Array.from({ length: n }, (_, i) => `phrase ${i + 1}`)
const di = (texto: string): PasoGuion => ({ texto, llamadas: [] })

test('van por tandas y vuelven todas en su orden, con las anteriores de contexto', async () => {
  const pedidas: { before: unknown[]; phrases: string[] }[] = []
  const proveedor = proveedorSimulado((s, r, e, mensajes) => {
    pedidas.push(JSON.parse(contentText(mensajes.findLast((m) => m.role === 'user')!.content)))
    assert.match(s, /into Spanish/)
    return guionTraductor(s, r, e, mensajes)
  })
  const hechas = await traducir(proveedor, { idioma: 'es', lineas: lineas(95) })
  assert.deepEqual(hechas, lineas(95).map((l) => `Traducido: ${l}`))
  assert.deepEqual(pedidas.map((p) => p.phrases.length), [40, 40, 15])
  assert.deepEqual(pedidas[1].before.at(-1), { original: 'phrase 40', translation: 'Traducido: phrase 40' })
})

test('si faltan frases se repite y luego se parte en dos', async () => {
  const cuantas: number[] = []
  const proveedor = proveedorSimulado((s, r, e, mensajes) => {
    const n = (JSON.parse(contentText(mensajes.findLast((m) => m.role === 'user')!.content)) as { phrases: string[] }).phrases.length
    cuantas.push(n)
    return n > 2 ? di('["una sola"]') : guionTraductor(s, r, e, mensajes)
  })
  assert.equal((await traducir(proveedor, { idioma: 'en', lineas: lineas(4) })).length, 4)
  assert.deepEqual(cuantas, [4, 4, 2, 2])
})

test('un modelo que no traduce o falla lo dice', async () => {
  await assert.rejects(traducir(proveedorSimulado(() => di('No puedo.')), { idioma: 'en', lineas: ['hola'] }), /otro modelo/)
  await assert.rejects(traducir(proveedorSimulado(() => ({ texto: '', llamadas: [], parada: 'error', error: 'Clave no válida' })), { idioma: 'en', lineas: ['hola'] }), /Clave no válida/)
})

test('lee la respuesta aunque venga envuelta, y no acepta huecos', () => {
  assert.deepEqual(leerTraduccion('Aquí va:\n```json\n["Hola", " qué\\n tal "]\n```', 2), ['Hola', 'qué tal'])
  assert.equal(leerTraduccion('["Hola", ""]', 2), undefined)
  assert.equal(leerTraduccion('["Hola"', 1), undefined)
})

test('el encargo se comprueba', () => {
  assert.throws(() => leerEncargo({ idioma: 'klingon', lineas: ['a'] }), /idioma/)
  assert.throws(() => leerEncargo({ idioma: 'es', lineas: [] }), /No hay frases/)
  assert.throws(() => leerEncargo({ idioma: 'es', lineas: ['a', 3] }), /texto/)
})

test('por la consola sale una línea JSON', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'traducir-'))
  try {
    const archivo = join(carpeta, 'frases.json')
    writeFileSync(archivo, JSON.stringify({ idioma: 'es', lineas: ['Welcome home', 'Come in'] }))
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'cli.ts'), '--traducir', archivo, '--proveedor', 'simulado'], { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    assert.deepEqual(JSON.parse(r.stdout), { lineas: ['Traducido: Welcome home', 'Traducido: Come in'] })
  } finally {
    rmSync(carpeta, { recursive: true, force: true })
  }
})
