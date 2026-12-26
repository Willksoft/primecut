import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { alAzar, CABEZA, CARA, COLORES, DE_SIEMPRE, ESPALDA, FORMAS, iguales, leerMascota, mascara, MASCOTAS } from './mascotas.ts'

const LISTAS = { FORMAS, COLORES, CABEZA, CARA, ESPALDA, MASCOTAS }

test('cada mascota lista usa formas, colores y atuendos que existen, y no hay dos iguales', () => {
  const todas = Object.entries(MASCOTAS)
  for (const [id, m] of todas) assert.ok(iguales(leerMascota(m), m), id)
  for (const [i, [id, m]] of todas.entries()) assert.equal(todas.slice(i + 1).find(([, otra]) => iguales(m, otra))?.[0], undefined, id)
  assert.ok(iguales(todas[0][1], DE_SIEMPRE))
})

test('lo guardado que ya no existe, o que no es una mascota, vuelve a la de siempre', () => {
  assert.deepEqual(leerMascota(null), DE_SIEMPRE)
  assert.ok(iguales(leerMascota({ forma: 'constructor', color: 7, cabeza: '__proto__', cara: 'gafas' }), { ...DE_SIEMPRE, cara: 'gafas' }))
})

test('al azar siempre sale una que se puede poner', () => {
  for (let i = 0; i < 200; i++) {
    const m = alAzar()
    assert.ok(iguales(leerMascota(m), m))
  }
  assert.ok(FORMAS[alAzar(() => 0.9999).forma])
})

test('todos los nombres están en inglés', () => {
  const en = JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8')) as Record<string, string>
  const nombres = Object.values(LISTAS).flatMap((lista) => Object.values(lista).map((x) => x.nombre))
  assert.deepEqual([...new Set(nombres)].filter((n) => !(n in en)), [])
})

test('lo de la cabeza dice hasta dónde llega, para flotar todo a la misma distancia', () => {
  for (const [id, cosa] of Object.entries(CABEZA)) assert.equal(typeof cosa.suelo, 'number', id)
})

test('con gafas o antifaz los ojos miran menos, para no salirse', () => {
  const css = readFileSync(new URL('../styles/32-personaje.css', import.meta.url), 'utf8')
  for (const id of ['gafas', 'oscuras', 'gafas3d', 'corazones', 'monoculo', 'parche', 'buzo', 'heroe', 'luchador', 'carnaval', 'catrina']) assert.ok(CARA[id].rodea, id)
  for (const nombre of ['ojea', 'vigila', 'mira', 'cavila']) {
    const pasos = css.split(`@keyframes personaje-${nombre} {`)[1].split('\n}')[0]
    for (const [paso] of pasos.matchAll(/translate.*/g)) assert.match(paso, /--ojeada/, nombre)
  }
})

test('los atuendos no se encogen donde la página limite el ancho de sus svg', () => {
  const css = readFileSync(new URL('../styles/43-mascotas.css', import.meta.url), 'utf8')
  assert.match(css, /\n\.personaje-cosa \{[^}]*max-width: none;/)
})

test('la silueta cabe entera en una dirección de CSS', () => {
  for (const { silueta } of Object.values(FORMAS)) if (silueta) assert.ok(!/["\n]/.test(mascara(silueta).slice(5, -2)))
})
