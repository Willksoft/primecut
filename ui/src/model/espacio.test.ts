import assert from 'node:assert/strict'
import test from 'node:test'
import { cosasDe, espacioNuevo, ponerCosa, quitarCosa, renombrarCosa } from './espacio.ts'
import { fusionar, type Persona } from './nube.ts'
import { atrasadas, cambiarTarjeta, carpetasDe, comentariosDe, crearCarpeta, crearTarjeta, enviarVideo, estadosDe, filtrar, guardarEn, moverTarjeta, quitarCarpeta, recibirComentarios, renombrarCarpeta, tableroNuevo } from './tablero.ts'

const ana: Persona = { id: 'ana', nombre: 'Ana', correo: 'ana@ejemplo.test' }
const cliente: Persona = { id: 'cli', nombre: 'Café Luna', correo: 'luna@ejemplo.test' }
const cosa = { id: 't1', clase: 'tablero' as const, nombre: 'Videos', carpeta: 'carpeta-1234', archivo: 'archivo-1234' }

test('dos personas meten cosas en el espacio a la vez y quedan las dos', () => {
  const base = espacioNuevo('Estudio', ana, 1)
  const a = ponerCosa(base, cosa, ana, 2)
  const b = ponerCosa(base, { ...cosa, id: 't2', nombre: 'Clientes' }, cliente, 2)
  assert.deepEqual(cosasDe(fusionar(a, b)).map((c) => c.nombre), ['Clientes', 'Videos'])
  assert.deepEqual(cosasDe(quitarCosa(a, 't1', ana, 3)), [])
  assert.equal(cosasDe(renombrarCosa(a, 't1', 'Reels', ana, 3))[0].nombre, 'Reels')
  assert.equal(renombrarCosa(a, 't1', 'Videos', ana, 3), a)
})

const conTarjeta = () => {
  const base = tableroNuevo('Videos', 'videos', ana, 1)
  return crearTarjeta(base, estadosDe(base)[2].id, 'Reel', ana, 2)
}

test('lo que el cliente escribe en Drive llega una vez, y «Aprobado» aprueba', () => {
  const { doc, id } = conTarjeta()
  const enviada = enviarVideo(doc, id, 'video-12345', ana, 100)
  const ver = (d: typeof doc) => estadosDe(d)[2].tarjetas[0]
  assert.equal(ver(enviada).video?.archivo, 'video-12345')
  const uno = { id: 'c1', texto: 'Más grande el logo', nombre: 'Café Luna', en: 200 }
  const primera = recibirComentarios(enviada, id, [uno], 'Ana')
  assert.equal(primera.nuevos.length, 1)
  assert.deepEqual(ver(primera.doc).revision, { es: 'cambios', nombre: 'Café Luna' })
  assert.equal(comentariosDe(primera.doc, id)[0].en, 200)
  // Otra vuelta con lo mismo no añade nada, y tampoco si lo trajeron dos equipos a la vez.
  assert.equal(recibirComentarios(primera.doc, id, [uno], 'Ana').doc, primera.doc)
  assert.equal(comentariosDe(fusionar(primera.doc, recibirComentarios(enviada, id, [uno], 'Luis').doc), id).length, 1)
  // Lo que contesta quien lo mandó no cuenta como que pidan cambios.
  assert.equal(ver(recibirComentarios(enviada, id, [{ ...uno, nombre: 'Ana' }], 'Ana').doc).revision, null)
  const otra = enviarVideo(primera.doc, id, 'video-12345', ana, 300)
  assert.equal(ver(otra).revision, null)
  const fin = recibirComentarios(otra, id, [uno, { id: 'c2', texto: ' Aprobado! ', nombre: 'Café Luna', en: 400 }], 'Ana')
  assert.deepEqual(ver(fin.doc).revision, { es: 'aprobada', nombre: 'Café Luna' })
  assert.equal(ver(recibirComentarios(otra, id, [{ id: 'c3', texto: 'Aprobado, pero cambia el final', nombre: 'Café Luna', en: 400 }], 'Ana').doc).revision?.es, 'cambios')
})

test('un proyecto tiene carpetas y ellas, sus videos; quitar una no quita lo de dentro', () => {
  const { doc, id } = conTarjeta()
  const con = crearCarpeta(doc, 'Reels', ana, 3)
  const otra = crearCarpeta(con.doc, 'Anuncios', ana, 4)
  const dentro = crearTarjeta(guardarEn(otra.doc, id, con.id, ana, 5), estadosDe(doc)[0].id, 'Otro reel', ana, 6, con.id).doc
  assert.deepEqual(carpetasDe(dentro).map((c) => [c.nombre, c.cuantas]), [['Reels', 2], ['Anuncios', 0]])
  assert.equal(filtrar(estadosDe(dentro), { carpeta: otra.id }).flatMap((e) => e.tarjetas).length, 0)
  assert.equal(guardarEn(dentro, id, con.id, ana, 7), dentro)
  assert.equal(carpetasDe(renombrarCarpeta(dentro, con.id, 'Historias', ana, 7))[0].nombre, 'Historias')
  // A la vez, alguien quita la carpeta y otra persona mete un video en ella: el video no se pierde.
  const junto = fusionar(quitarCarpeta(dentro, con.id, ana, 8), crearTarjeta(dentro, estadosDe(doc)[0].id, 'De Luna', cliente, 8, con.id).doc)
  assert.deepEqual(carpetasDe(junto).map((c) => c.nombre), ['Anuncios'])
  assert.deepEqual(estadosDe(junto).flatMap((e) => e.tarjetas.map((t) => t.carpeta)), ['', '', ''])
})

test('«Lo mío», atrasadas y buscar', () => {
  const { doc, id } = conTarjeta()
  const mia = cambiarTarjeta(doc, id, { persona: 'Ana', fecha: '2026-12-20', cliente: 'Café Luna' }, ana, 3)
  const ver = (f: Parameters<typeof filtrar>[1]) => filtrar(estadosDe(mia), f).flatMap((e) => e.tarjetas).length
  assert.equal(ver({ persona: 'Ana' }), 1)
  assert.equal(ver({ persona: 'Luis' }), 0)
  assert.equal(ver({ texto: 'cafe' }), 1)
  assert.equal(ver({ texto: 'otra' }), 0)
  assert.equal(ver({ antesDe: '2026-12-21' }), 1)
  assert.equal(atrasadas(mia, '2026-12-21'), 1)
  // Lo que ya está en el último estado no va atrasado: está hecho.
  assert.equal(atrasadas(moverTarjeta(mia, id, estadosDe(mia)[3].id, null, ana, 4), '2026-12-21'), 0)
})
