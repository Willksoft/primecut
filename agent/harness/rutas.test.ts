/**
 * Pruebas del harness: rutas hostiles y política de herramientas. Sin red, sin clave y sin la
 * aplicación (solo órdenes que trabajan con archivos).
 */
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { comprobarDatos, comprobarRuta, pareceRuta } from './rutas.ts'
import { definiciones, ejecutar, type Contexto, type Politica } from './herramientas.ts'

const raiz = mkdtempSync(join(tmpdir(), 'primecut-harness-rutas-'))
const S = join(raiz, 'salida')
const L = join(raiz, 'sonidos')
const fuera = join(raiz, 'fuera')
mkdirSync(S, { recursive: true })
mkdirSync(L, { recursive: true })
mkdirSync(fuera, { recursive: true })
after(() => rmSync(raiz, { recursive: true, force: true }))

const escribir = (v: string) => comprobarRuta(v, { salida: S, lectura: [L], escritura: true, clave: 'proyecto' })
const leer = (v: string) => comprobarRuta(v, { salida: S, lectura: [L], escritura: false, clave: 'archivo' })

test('rutas hostiles: se rechazan', () => {
  const hostiles = [
    '..\\..\\x.primecut',
    '../fuera/x.primecut',
    'sub/../../x.primecut',
    'C:\\Windows\\System32\\x.primecut',
    '\\\\servidor\\compartido\\x.primecut',
    '\\\\?\\C:\\x.primecut',
    '//servidor/x',
    '/etc/passwd',
    'file:///C:/x.primecut',
    '~/x.primecut',
    'nota.txt:flujo',
    'CON',
    'sub/nul.txt',
    'COM1.primecut',
    join(S, '..', 'fuera', 'x.primecut'),
    join(fuera, 'x.primecut'),
  ]
  for (const h of hostiles) assert.throws(() => escribir(h), /fuera de la carpeta|no se permiten|file:|«:»|dispositivo/, h)
})

test('rutas buenas: dentro de la carpeta, relativas o absolutas', () => {
  assert.equal(escribir('p.primecut'), join(S, 'p.primecut'))
  assert.equal(escribir('sub/p.primecut'), join(S, 'sub', 'p.primecut'))
  assert.equal(escribir(join(S, 'p.primecut')), join(S, 'p.primecut'))
  if (process.platform === 'win32') assert.ok(escribir(join(S, 'p.primecut').toUpperCase()))
  // Los sonidos de la persona se leen, no se escriben.
  assert.equal(leer(join(L, 'a.mp3')), join(L, 'a.mp3'))
  assert.throws(() => escribir(join(L, 'a.primecut')), /fuera de la carpeta/)
})

test('un enlace dentro de la carpeta que apunta fuera no sirve para escapar', (t) => {
  const enlace = join(S, 'enlace')
  try {
    symlinkSync(fuera, enlace, 'junction')
  } catch {
    return t.skip('no se pueden crear enlaces aquí')
  }
  assert.throws(() => escribir(join(enlace, 'x.primecut')), /fuera de la carpeta/)
  rmSync(enlace, { recursive: true, force: true })
})

test('datos anidados: rutas comprobadas; textos, animaciones y referencias del catálogo, intactos', () => {
  const como = { salida: S, lectura: [L], escribe: (k: string) => k === 'proyecto' }
  assert.throws(() => comprobarDatos({ proyecto: 'p.primecut', capas: [{ tipo: 'forma', foto: 'C:\\Windows\\win.ini' }] }, como), /fuera de la carpeta/)
  assert.throws(() => comprobarDatos({ proyecto: 'p.primecut', capas: [{ tipo: 'foto', archivo: '../../secreto.png' }] }, como), /fuera de la carpeta/)
  assert.throws(() => comprobarDatos({ proyecto: 'p.primecut', capas: [{ tipo: 'forma', foto: 'muestra:x\\..\\..\\..\\y.png' }] }, como))
  const datos = { proyecto: 'p.primecut', capas: [{ tipo: 'texto', texto: 'C:\\esto es un texto', entrada: 'up-word', salida: 'fade', foto: 'muestra:ciudad', fuente: 'web:inter:latin:400-700:Inter', color: '#ffffff' }] }
  const hecho = comprobarDatos(datos, como) as { proyecto: string; capas: Record<string, unknown>[] }
  assert.equal(hecho.proyecto, join(S, 'p.primecut'))
  assert.deepEqual(hecho.capas[0], datos.capas[0])
  assert.equal(pareceRuta('Espera...', 'nombre'), false)
  assert.equal(pareceRuta('..\\x', 'nombre'), true)
})

const politica = (cambios: Partial<Politica> = {}): Politica => ({ salida: S, lectura: [L], exportar: false, ventana: false, todas: false, conReferencia: false, ...cambios })
const ctx = (cambios: Partial<Politica> = {}): Contexto => ({ politica: politica(cambios), minutosRestantes: 10, veImagenes: true })

test('política: lo que no está permitido se rechaza con un mensaje para el modelo', () => {
  const casos: [string, unknown, RegExp][] = [
    ['primecut_traer', { url: 'https://example.com/a.png', carpeta: fuera }, /fuera de la carpeta/],
    ['primecut_proyectos', {}, /no está disponible/],
    ['primecut_lote', { carpeta: S }, /no está disponible/],
    ['primecut_paquete', { accion: 'importar', archivo: 'x.zip' }, /no está disponible/],
    ['primecut_exportar', { proyecto: 'p.primecut' }, /exportar no está permitido/],
    ['primecut_en_vivo', { orden: 'captura' }, /aplicación abierta no está permitido/],
    ['primecut_abrir', { proyecto: 'p.primecut' }, /aplicación abierta no está permitido/],
    ['primecut_biblioteca', { accion: 'guardarMaterial', nombre: 'x' }, /solo puede ser listar, listarSonidos/],
    ['primecut_marca', { accion: 'borrar', nombre: 'x' }, /solo puede ser/],
    ['primecut_crear_pieza', { proyecto: 'p.primecut', guardarComo: 'x' }, /guardarComo/],
    ['primecut_referencia', { imagen: 'a.png', guardar: 'x' }, /guardar/],
    ['primecut_acciones', { proyecto: 'p.primecut', acciones: [{ accion: 'exportar' }] }, /exportar no está permitido/],
    ['primecut_nuevo', { proyecto: 'abierto' }, /proyecto abierto/],
    ['primecut_capas', { proyecto: 'ABIERTO', capas: [] }, /proyecto abierto/],
    ['primecut_nuevo', { proyecto: '..\\fuera.primecut' }, /fuera de la carpeta/],
    ['primecut_audio_del_video', { video: 'v.mp4', destino: join(fuera, 'a.m4a') }, /fuera de la carpeta/],
    ['primecut_inventada', {}, /No existe la orden/],
  ]
  for (const [nombre, datos, motivo] of casos) {
    const hecho = ejecutar(nombre, datos, ctx())
    assert.equal(hecho.error, true, nombre)
    assert.match(hecho.texto, motivo, nombre)
  }
  assert.equal(existsSync(join(raiz, 'fuera.primecut')), false)
  // Con su opción, la ventana solo deja mirar y abrir lo de la carpeta.
  assert.match(ejecutar('primecut_en_vivo', { orden: 'clic', x: 1, y: 1 }, ctx({ ventana: true })).texto, /solo puede ser/)
  assert.match(ejecutar('primecut_en_vivo', { orden: 'abrirArchivo', ruta: join(fuera, 'x.primecut') }, ctx({ ventana: true })).texto, /fuera de la carpeta/)
})

test('la puerta solo enseña y ejecuta lo permitido', () => {
  const lista = ejecutar('primecut_mas', {}, ctx())
  assert.equal(lista.error, false)
  assert.doesNotMatch(lista.texto, /primecut_proyectos|primecut_exportar"|primecut_en_vivo/)
  assert.match(lista.texto, /primecut_acciones/)
  // Internet sí: buscar y leer para documentarse, y bajar recursos dentro de la carpeta de trabajo.
  assert.match(lista.texto, /primecut_web/)
  assert.match(lista.texto, /primecut_traer/)
  assert.match(ejecutar('primecut_mas', { orden: 'primecut_proyectos', datos: {} }, ctx()).texto, /no está disponible/)
  assert.match(ejecutar('primecut_mas', { orden: 'primecut_nuevo', datos: { proyecto: join(fuera, 'x.primecut') } }, ctx()).texto, /fuera de la carpeta/)
  const hecho = ejecutar('primecut_mas', { orden: 'nuevo', datos: { proyecto: 'puerta.primecut', segundos: 3 } }, ctx())
  assert.equal(hecho.error, false, hecho.texto)
  assert.ok(existsSync(join(S, 'puerta.primecut')))
})

test('la puerta da el detalle también si se pide dentro de «datos», sin ejecutar nada', () => {
  const hecho = ejecutar('primecut_mas', { orden: 'primecut_nuevo', datos: { detalle: true } }, ctx())
  assert.equal(hecho.error, false, hecho.texto)
  assert.match(hecho.texto, /detalle/)
  assert.match(hecho.texto, /proyecto/)
})

test('definiciones: las de la sesión, sin datos internos, con la orden de terminar', () => {
  const nombres = definiciones(politica()).map((d) => d.nombre)
  for (const n of ['primecut_guia', 'primecut_capas', 'primecut_ver_cuadros', 'primecut_revisar', 'primecut_mas', 'harness_terminar']) assert.ok(nombres.includes(n), n)
  for (const n of ['primecut_exportar', 'primecut_traer', 'primecut_en_vivo', 'primecut_comparar']) assert.ok(!nombres.includes(n), n)
  assert.ok(definiciones(politica({ exportar: true })).some((d) => d.nombre === 'primecut_exportar'))
  assert.ok(definiciones(politica({ conReferencia: true })).some((d) => d.nombre === 'primecut_comparar'))
  // Con imágenes de la persona (quizá un logo en JPG), se ofrece limpiar el logo; sin ellas, no ocupa sitio.
  assert.ok(definiciones(politica({ conImagenes: true })).some((d) => d.nombre === 'primecut_logo_sin_fondo'))
  assert.ok(!nombres.includes('primecut_logo_sin_fondo'))
  assert.doesNotMatch(JSON.stringify(definiciones(politica({ todas: true }))), /"aliases"/)
  assert.ok(new Set(nombres).size === nombres.length)
})
