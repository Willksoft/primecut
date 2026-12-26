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
  proyecto: string
  video: string
  carpeta?: string
  estado: string
  cliente: string
  enElEditor: string
  comentarios: string[]
  estados: { estado: string; videos: { titulo: string }[] }[]
  cambios: string[]
  carpetas: string[]
  proyectos: { nombre: string; atrasados: number; carpetas: string[]; estados: Record<string, number> }[]
}
const orden = (args: Record<string, unknown>) => TOOLS.find((t) => t.name === 'primecut_espacios')!.run(args) as Salida
const archivo = () => join(raiz, 'Tableros', readdirSync(join(raiz, 'Tableros')).find((f) => f.endsWith('.json'))!)

test('crea un proyecto con carpetas, y videos que cambian, se mueven y se comentan', () => {
  assert.deepEqual(orden({}).proyectos, [])
  const nuevo = orden({ accion: 'crear', nombre: 'Clientes', estados: ['Nuevo', 'En marcha', 'Listo'] })
  assert.deepEqual(nuevo.estados.map((e) => e.estado), ['Nuevo', 'En marcha', 'Listo'])
  writeFileSync(join(raiz, 'p1.primecut'), JSON.stringify({ version: 1, name: 'Reel café', media: [], clips: [] }))
  const puesta = orden({ accion: 'video', proyecto: 'clientes', titulo: 'Reel', cliente: 'Café Luna', fecha: '2020-01-31', archivo: 'reel cafe' })
  assert.deepEqual([puesta.estado, puesta.cliente, puesta.enElEditor], ['Nuevo', 'Café Luna', 'Reel café'])
  assert.equal(orden({}).proyectos[0].atrasados, 1)
  assert.equal(orden({ accion: 'video', proyecto: nuevo.proyecto, video: 'reel', estado: 'listo' }).estado, 'Listo')
  assert.equal(orden({}).proyectos[0].atrasados, 0)
  assert.deepEqual(orden({ accion: 'carpeta', proyecto: 'Clientes', nombre: 'Reels' }).carpetas, ['Reels'])
  assert.equal(orden({ accion: 'video', proyecto: 'Clientes', video: 'Reel', carpeta: 'reels' }).carpeta, 'Reels')
  assert.deepEqual(orden({ accion: 'carpeta', proyecto: 'Clientes', carpeta: 'Reels', nombre: 'Verticales' }).carpetas, ['Verticales'])
  assert.equal(orden({ accion: 'video', proyecto: 'Clientes', video: 'Reel', carpeta: '' }).carpeta, undefined)
  assert.throws(() => orden({ accion: 'video', proyecto: 'Clientes', video: 'Reel', carpeta: 'Nada' }), /No hay una carpeta «Nada»/)
  assert.deepEqual(orden({ accion: 'comentar', proyecto: 'Clientes', video: 'Reel', texto: 'Entregado' }).comentarios, ['Agente: Entregado'])
  orden({ accion: 'estado', proyecto: 'Clientes', estado: 'Nuevo', nombre: 'Por hablar' })
  const visto = orden({ accion: 'ver', proyecto: 'Clientes' })
  assert.equal(visto.estados[0].estado, 'Por hablar')
  assert.match(visto.cambios.join('\n'), /Agente movió/)
  orden({ accion: 'quitar', proyecto: 'Clientes', video: 'Reel' })
  assert.deepEqual(orden({}).proyectos[0].estados, { 'Por hablar': 0, 'En marcha': 0, Listo: 0 })
})

test('dice qué falta o qué no existe, y uno que solo se mira no se cambia', () => {
  assert.throws(() => orden({ accion: 'ver', proyecto: 'Otro' }), /No hay un proyecto «Otro»\. Hay: «Clientes»/)
  assert.throws(() => orden({ accion: 'video', proyecto: 'Clientes' }), /Falta «titulo»/)
  assert.throws(() => orden({ accion: 'video', proyecto: 'Clientes', titulo: 'x', fecha: '2026-02-31' }), /2026-12-31/)
  assert.throws(() => orden({ accion: 'video', proyecto: 'Clientes', titulo: 'x', estado: 'Nada' }), /No hay un estado/)
  const guardado = JSON.parse(readFileSync(archivo(), 'utf8')) as { doc: unknown; enlace: unknown }
  const con = (edita: boolean) => writeFileSync(archivo(), JSON.stringify({ ...guardado, enlace: { carpeta: 'c', archivo: 'a', edita, pendiente: false } }))
  con(false)
  assert.throws(() => orden({ accion: 'video', proyecto: 'Clientes', titulo: 'x' }), /solo se puede mirar/)
  con(true)
  orden({ accion: 'video', proyecto: 'Clientes', titulo: 'x' })
  assert.equal((JSON.parse(readFileSync(archivo(), 'utf8')) as { enlace: { pendiente: boolean } }).enlace.pendiente, true, 'la aplicación lo sube después')
})
