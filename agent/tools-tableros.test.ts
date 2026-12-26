import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

const raiz = mkdtempSync(join(tmpdir(), 'primecut-tableros-'))
process.env.PRIMECUT_PROJECTS = raiz
const { TOOLS } = await import('./tools.ts')
after(() => rmSync(raiz, { recursive: true, force: true }))

interface Salida {
  tablero: string
  tarjeta: string
  estado: string
  cliente: string
  proyecto: string
  comentarios: string[]
  estados: { estado: string; tarjetas: { titulo: string }[] }[]
  cambios: string[]
  tableros: { nombre: string; atrasadas: number; estados: Record<string, number> }[]
}
const orden = (args: Record<string, unknown>) => TOOLS.find((t) => t.name === 'primecut_tableros')!.run(args) as Salida
const archivo = () => join(raiz, 'Tableros', readdirSync(join(raiz, 'Tableros')).find((f) => f.endsWith('.json'))!)

test('crea un tablero, y tarjetas que cambian, se mueven y se comentan', () => {
  assert.deepEqual(orden({}).tableros, [])
  const nuevo = orden({ accion: 'crear', nombre: 'Clientes', estados: ['Nuevo', 'En marcha', 'Listo'] })
  assert.deepEqual(nuevo.estados.map((e) => e.estado), ['Nuevo', 'En marcha', 'Listo'])
  writeFileSync(join(raiz, 'p1.primecut'), JSON.stringify({ version: 1, name: 'Reel café', media: [], clips: [] }))
  const puesta = orden({ accion: 'tarjeta', tablero: 'clientes', titulo: 'Reel', cliente: 'Café Luna', fecha: '2020-01-31', proyecto: 'reel cafe' })
  assert.deepEqual([puesta.estado, puesta.cliente, puesta.proyecto], ['Nuevo', 'Café Luna', 'Reel café'])
  assert.equal(orden({}).tableros[0].atrasadas, 1)
  assert.equal(orden({ accion: 'tarjeta', tablero: nuevo.tablero, tarjeta: 'reel', estado: 'listo' }).estado, 'Listo')
  assert.equal(orden({}).tableros[0].atrasadas, 0)
  assert.deepEqual(orden({ accion: 'comentar', tablero: 'Clientes', tarjeta: 'Reel', texto: 'Entregado' }).comentarios, ['Agente: Entregado'])
  orden({ accion: 'estado', tablero: 'Clientes', estado: 'Nuevo', nombre: 'Por hablar' })
  const visto = orden({ accion: 'ver', tablero: 'Clientes' })
  assert.equal(visto.estados[0].estado, 'Por hablar')
  assert.match(visto.cambios.join('\n'), /Agente movió/)
  orden({ accion: 'quitar', tablero: 'Clientes', tarjeta: 'Reel' })
  assert.deepEqual(orden({}).tableros[0].estados, { 'Por hablar': 0, 'En marcha': 0, Listo: 0 })
})

test('dice qué falta o qué no existe, y uno que solo se mira no se cambia', () => {
  assert.throws(() => orden({ accion: 'ver', tablero: 'Otro' }), /No hay un tablero «Otro»\. Hay: «Clientes»/)
  assert.throws(() => orden({ accion: 'tarjeta', tablero: 'Clientes' }), /Falta «titulo»/)
  assert.throws(() => orden({ accion: 'tarjeta', tablero: 'Clientes', titulo: 'x', fecha: '2026-02-31' }), /2026-12-31/)
  assert.throws(() => orden({ accion: 'tarjeta', tablero: 'Clientes', titulo: 'x', estado: 'Nada' }), /No hay un estado/)
  const guardado = JSON.parse(readFileSync(archivo(), 'utf8')) as { doc: unknown; enlace: unknown }
  const con = (edita: boolean) => writeFileSync(archivo(), JSON.stringify({ ...guardado, enlace: { carpeta: 'c', archivo: 'a', edita, pendiente: false } }))
  con(false)
  assert.throws(() => orden({ accion: 'tarjeta', tablero: 'Clientes', titulo: 'x' }), /solo se puede mirar/)
  con(true)
  orden({ accion: 'tarjeta', tablero: 'Clientes', titulo: 'x' })
  assert.equal((JSON.parse(readFileSync(archivo(), 'utf8')) as { enlace: { pendiente: boolean } }).enlace.pendiente, true, 'la aplicación lo sube después')
})
