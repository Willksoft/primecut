import assert from 'node:assert/strict'
import test from 'node:test'
import { cambiarEstado, cambiarTarjeta, comentar, comentariosDe, contar, crearEstado, crearTarjeta, cuando, estadosDe, moverEstado, moverTarjeta, quitarEstado, quitarTarjeta, tableroNuevo } from './tablero.ts'
import {
  apuntar,
  codigoDe,
  contarCambios,
  documentoNuevo,
  fusionar,
  haciaDentro,
  haciaFuera,
  iguales,
  leerCodigo,
  leerDocumento,
  pedirTurno,
  poner,
  ponerVersion,
  queToca,
  quienPide,
  repartirMedios,
  soltarTurno,
  textoDe,
  tomarTurno,
  TURNO,
  turnoDe,
  versionDe,
  type Persona,
} from './nube.ts'

const ana: Persona = { id: 'ana', nombre: 'Ana', correo: 'ana@ejemplo.test' }
const luis: Persona = { id: 'luis', nombre: 'Luis', correo: 'luis@ejemplo.test' }

test('dos personas cambian a la vez y no se pierde nada, en el orden que sea', () => {
  const base = tableroNuevo('Videos', 'videos', ana, 1000)
  const [ideas, edicion] = estadosDe(base)
  const { doc: con, id } = crearTarjeta(base, ideas.id, 'Reel', ana, 1100)
  const a = moverTarjeta(con, id, edicion.id, null, ana, 1200)
  const b = cambiarTarjeta(con, id, { cliente: 'Café Luna' }, luis, 1200)
  const una = fusionar(a, b)
  assert.ok(iguales(una, fusionar(b, a)))
  assert.ok(iguales(una, fusionar(una, b)))
  const tarjeta = estadosDe(una)[1].tarjetas[0]
  assert.equal(tarjeta.cliente, 'Café Luna')
  assert.equal(tarjeta.titulo, 'Reel')
  assert.deepEqual(una.historial.map((c) => c.nombre).sort(), ['Ana', 'Ana', 'Ana', 'Luis'])
})

test('el último en cambiar un campo gana, aunque su reloj vaya retrasado', () => {
  const uno = poner(documentoNuevo('tablero'), 'doc', { nombre: 'A' }, 'ana', 5000)
  const dos = poner(uno, 'doc', { nombre: 'B' }, 'luis', 10)
  assert.equal(textoDe(fusionar(uno, dos), 'doc', 'nombre'), 'B')
})

test('mover, ordenar y quitar columnas sin perder tarjetas', () => {
  let doc = tableroNuevo('X', 'vacio', ana, 1)
  const [hacer, haciendo] = estadosDe(doc)
  const ids = ['a', 'b', 'c'].map((t, i) => {
    const r = crearTarjeta(doc, hacer.id, t, ana, 10 + i)
    doc = r.doc
    return r.id
  })
  doc = moverTarjeta(doc, ids[2], hacer.id, ids[0], ana, 20)
  assert.deepEqual(estadosDe(doc)[0].tarjetas.map((t) => t.titulo), ['c', 'a', 'b'])
  assert.equal(moverTarjeta(doc, ids[2], hacer.id, ids[0], ana, 21), doc)
  doc = moverTarjeta(doc, ids[0], haciendo.id, null, ana, 22)
  assert.equal(contar(doc.historial[0]), 'movió «a» de «Por hacer» a «Haciendo»')
  doc = quitarEstado(doc, hacer.id, ana, 30)
  assert.deepEqual(estadosDe(doc)[0].tarjetas.map((t) => t.titulo), ['a', 'c', 'b'])
  doc = moverEstado(doc, haciendo.id, 1, ana, 31)
  assert.deepEqual(estadosDe(doc).map((e) => e.nombre), ['Hecho', 'Haciendo'])
  doc = quitarTarjeta(doc, ids[1], ana, 40)
  assert.equal(estadosDe(doc)[1].tarjetas.length, 2)
})

test('la columna que otra persona borra a la vez no se lleva las tarjetas', () => {
  const base = tableroNuevo('X', 'vacio', ana, 1)
  const [, haciendo] = estadosDe(base)
  const a = quitarEstado(base, haciendo.id, ana, 10)
  const b = crearTarjeta(base, haciendo.id, 'nueva', luis, 10).doc
  assert.equal(estadosDe(fusionar(a, b))[0].tarjetas[0].titulo, 'nueva')
})

test('estados propios y comentarios', () => {
  let doc = crearEstado(tableroNuevo('X', 'vacio', ana, 1), 'Esperando al cliente', luis, 2)
  const nuevo = estadosDe(doc).at(-1)!
  assert.equal(nuevo.nombre, 'Esperando al cliente')
  doc = cambiarEstado(doc, nuevo.id, { nombre: 'Aprobado', color: '#2cc196' }, ana, 3)
  assert.equal(contar(doc.historial[0]), 'cambió el estado «Esperando al cliente» por «Aprobado»')
  const { doc: con, id } = crearTarjeta(doc, nuevo.id, 'Logo', ana, 4)
  assert.deepEqual(comentariosDe(comentar(con, id, 'Más grande', luis, 5), id).map((c) => [c.nombre, c.texto]), [['Luis', 'Más grande']])
  assert.equal(cambiarTarjeta(con, id, { titulo: 'Logo', cliente: '', proyecto: null }, ana, 9), con)
})

test('el turno es de una sola persona y se libera solo', () => {
  const doc = documentoNuevo('proyecto')
  const conAna = tomarTurno(doc, ana, 1000)!
  assert.equal(turnoDe(conAna, 1001)?.nombre, 'Ana')
  assert.equal(tomarTurno(conAna, luis, 2000), null)
  assert.equal(quienPide(pedirTurno(conAna, luis, 2000), 2500)?.nombre, 'Luis')
  assert.ok(tomarTurno(conAna, luis, 1000 + TURNO + 1))
  assert.equal(turnoDe(soltarTurno(conAna, ana, 3000), 3001), null)
  // Los dos lo cogen a la vez: en los dos equipos lo tiene la misma persona.
  const a = tomarTurno(doc, ana, 5000)!
  const b = tomarTurno(doc, luis, 5000)!
  assert.equal(turnoDe(fusionar(a, b), 5001)?.quien, turnoDe(fusionar(b, a), 5001)?.quien)
})

test('qué toca con el proyecto: subir, traer o guardar las dos versiones', () => {
  const uno = ponerVersion(documentoNuevo('proyecto'), ana, 1)
  assert.equal(queToca(uno.version, uno.version.id, false), 'nada')
  assert.equal(queToca(uno.version, uno.version.id, true), 'subir')
  const dos = ponerVersion(uno.doc, luis, 2)
  assert.equal(queToca(dos.version, uno.version.id, false), 'traer')
  assert.equal(queToca(dos.version, uno.version.id, true), 'separar')
  const otra = ponerVersion(uno.doc, ana, 2)
  // Subieron los dos desde la misma: quien no quedó arriba guarda la suya aparte.
  const junto = versionDe(fusionar(dos.doc, otra.doc))!
  const perdedora = junto.id === dos.version.id ? otra : dos
  assert.equal(queToca(junto, perdedora.version.id, false), 'separar')
})

test('los archivos viajan con nombres propios de la carpeta', () => {
  const nombres = repartirMedios(['C:\\a\\foto.png', 'D:\\b\\Foto.png', 'C:\\c\\voz'], {}, ['voz'])
  assert.deepEqual(Object.values(nombres), ['foto.png', 'Foto (2).png', 'voz (2)'])
  const fuera = haciaFuera(['C:\\a\\foto.png', ''], nombres)
  assert.deepEqual(fuera, ['Medios/foto.png', ''])
  assert.deepEqual(haciaDentro([...fuera, 'Medios/otra.mp4'], nombres), ['C:\\a\\foto.png', '', 'Medios/otra.mp4'])
})

test('cuenta las capas que cambian y las dice en palabras', () => {
  assert.deepEqual(contarCambios({ clips: [{ a: 1, b: 2 }], items: [{ x: 1 }] }, { clips: [{ b: 2, a: 1 }], items: [{ x: 2 }, { x: 3 }] }), [1, 0, 1])
  const doc = apuntar(apuntar(documentoNuevo('proyecto'), ana, { que: 'capas', cuenta: [1, 0, 0] }, 1000), ana, { que: 'capas', cuenta: [2, 0, 0] }, 2000)
  assert.equal(doc.historial.length, 1)
  assert.equal(contar(doc.historial[0]), 'añadió 3 capas')
})

test('las invitaciones y los documentos de fuera se comprueban', () => {
  const codigo = codigoDe('1AbCdEfGhIjKlMn', '1zYxWvUtSrQpOn')
  assert.deepEqual(leerCodigo(`Hola, mi código es ${codigo} gracias`), { carpeta: '1AbCdEfGhIjKlMn', archivo: '1zYxWvUtSrQpOn' })
  assert.equal(leerCodigo('primecut:corto.x'), null)
  assert.equal(leerDocumento({ v: 2 }), null)
  const roto = leerDocumento({ v: 1, id: 'x', clase: 'tablero', filas: { doc: { nombre: ['A', 'mal', 'ana'], bien: ['B', 1, 'ana'] }, otra: 3 }, historial: [{ id: 1 }] })
  assert.deepEqual(roto, { v: 1, id: 'x', clase: 'tablero', filas: { doc: { bien: ['B', 1, 'ana'] } }, historial: [] })
  assert.equal(cuando('2026-12-24', '2026-12-25'), 'pasada')
  assert.equal(cuando('', '2026-12-25'), null)
})
