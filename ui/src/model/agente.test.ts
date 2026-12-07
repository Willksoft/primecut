import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bitacora, filas, frase, leerEvento, reloj, ultimasImagenes, type Registro } from './agente.ts'

const pick = (l: { texto: string; tipo: string }) => ({ texto: l.texto, tipo: l.tipo })
const r = (evento: unknown, en = 0): Registro => ({ evento: leerEvento(evento)!, en })

test('agente: lee solo eventos que entiende', () => {
  assert.equal(leerEvento({ tipo: 'nada' }), null)
  assert.equal(leerEvento('x'), null)
  assert.equal(leerEvento({ tipo: 'fin', resumen: { estado: 'raro' } }), null)
  assert.deepEqual(leerEvento({ tipo: 'resultado', herramienta: 'primecut_ver_cuadros', ok: true, texto: '{}', urls: ['https://primecut.app/media/3', 4] }), {
    tipo: 'resultado',
    herramienta: 'primecut_ver_cuadros',
    ok: true,
    texto: '{}',
    urls: ['https://primecut.app/media/3'],
  })
})

test('agente: la bitácora dice lo hecho en frases, junta lo repetido y acaba con lo que hace ahora', () => {
  const registros = [
    r({ tipo: 'modelo', texto: 'Leo la guía primero. Luego monto.' }, 1000),
    r({ tipo: 'resultado', herramienta: 'primecut_guia', ok: true, texto: '' }, 2000),
    r({ tipo: 'resultado', herramienta: 'primecut_cambiar', ok: true, texto: '' }, 3000),
    r({ tipo: 'resultado', herramienta: 'primecut_cambiar', ok: true, texto: '' }, 4000),
    r({ tipo: 'resultado', herramienta: 'primecut_cambiar', ok: false, texto: 'Error' }, 4500),
    r({ tipo: 'correccion', texto: 'Más rápido' }, 5000),
    r({ tipo: 'resultado', herramienta: 'primecut_ver_cuadros', ok: true, texto: '', urls: ['u1'] }, 6000),
    r({ tipo: 'resultado', herramienta: 'primecut_revisar', ok: true, texto: '{"aprobado":false,"hallazgos":[{"nivel":"aviso","que":"El subtítulo no se lee. Cámbialo."}]}' }, 7000),
    r({ tipo: 'modelo', texto: 'Aclaro el fondo del subtítulo.' }, 8000),
  ]
  const lineas = bitacora(registros, true)
  assert.deepEqual(lineas.map((l) => [l.texto, l.tipo, l.veces ?? 1]), [
    ['Leyó la guía', 'hecho', 1],
    ['Ajustó capas', 'hecho', 2],
    ['Tú: Más rápido', 'tu', 1],
    ['Miró cómo queda', 'hecho', 1],
    ['Revisión: El subtítulo no se lee.', 'aviso', 1],
    ['Aclaro el fondo del subtítulo.', 'ahora', 1],
  ])
  assert.deepEqual(lineas[3].imagenes, ['u1'])
  assert.deepEqual(ultimasImagenes(registros), ['u1'])
  // Parado o terminado, no hay «ahora».
  assert.equal(bitacora(registros, false).some((l) => l.tipo === 'ahora'), false)
})

test('agente: el final: listo, parado o con el motivo', () => {
  const fin = (estado: string, motivo = '') => bitacora([r({ tipo: 'fin', resumen: { estado, motivo, proyecto: 'p', existeProyecto: true, segundos: 1, costeUsd: 0, revision: null } })], false)[0]
  assert.deepEqual(pick(fin('terminado')), { texto: 'Listo y revisado', tipo: 'bien' })
  assert.deepEqual(pick(fin('cancelado')), { texto: 'Parado', tipo: 'aviso' })
  assert.deepEqual(pick(fin('incompleto', 'Se llegó al tope de 60 pasos.')), { texto: 'Se paró sin terminar: Se llegó al tope de 60 pasos.', tipo: 'aviso' })
  assert.equal(bitacora([r({ tipo: 'salida', codigo: 1, error: 'Falta la clave.' })], false)[0].tipo, 'error')
})

test('agente: frases y reloj', () => {
  assert.equal(frase('Hola.   Adiós.'), 'Hola.')
  assert.equal(frase('x'.repeat(200), 10).length, 10)
  assert.equal(reloj(190_500), '3:10')
})

test('agente: las filas del timeline pequeño salen del proyecto', () => {
  const proyecto = {
    version: 1,
    media: ['C:/m/musica.mp3', 'C:/m/foto.png'],
    clips: [],
    items: [
      { media: -2, from: 0, to: 3, volume: 1, at: 0, lane: 2, title: { text: 'Titular\nsegunda', size: 0.1, x: 0.5, y: 0.5, color: '#fff' } },
      { media: -2, from: 0, to: 2, volume: 1, at: 3, lane: 1, name: 'Tarjeta', title: { text: '', size: 0.1, x: 0.5, y: 0.5, color: '#fff', shape: { kind: 'rect' } } },
      { media: 0, from: 0, to: 6, volume: 1, at: 0, lane: -1 },
      { media: 1, from: 0, to: 2, volume: 1, at: 4, lane: 3 },
    ],
  }
  const hecho = filas(proyecto)!
  assert.equal(hecho.total, 6)
  const por = Object.fromEntries(hecho.filas.map((f) => [f.nombre, f.cajas.map((c) => `${c.nombre}@${c.de}-${c.a}`)]))
  assert.deepEqual(por, { Textos: ['Titular@0-3'], Elementos: ['Tarjeta@3-5', 'foto.png@4-6'], Video: [], Sonido: ['musica.mp3@0-6'] })
  assert.equal(filas({ version: 2 }), null)
})
