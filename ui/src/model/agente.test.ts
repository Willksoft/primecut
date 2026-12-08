import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bitacora, esSonido, frase, leerEvento, montaje, reloj, ultimasImagenes, type Registro } from './agente.ts'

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

test('agente: con lo que pide cada orden, la bitácora dice qué hizo en concreto y lo de «ahora» no repite lo hecho', () => {
  const llamada = (id: string, herramienta: string, breve: object) => r({ tipo: 'llamada', id, herramienta, datos: '{"recortado', breve: JSON.stringify(breve) })
  const hecho = (id: string, herramienta: string) => r({ tipo: 'resultado', id, herramienta, ok: true, texto: '' })
  const registros = [
    r({ tipo: 'modelo', texto: 'Creo el proyecto.' }),
    llamada('a', 'primecut_nuevo', { formato: '9:16' }),
    hecho('a', 'primecut_nuevo'),
    llamada('b', 'primecut_mas', { orden: 'primecut_catalogo', datos: { que: 'piezas', buscar: 'logo reveal' } }),
    hecho('b', 'primecut_catalogo'),
    llamada('c', 'primecut_capas', { capas: [{ tipo: 'forma', pista: 'principal' }, { tipo: 'texto', texto: 'Café Oliva' }, { tipo: 'pieza', pieza: 'pn-logo' }] }),
    hecho('c', 'primecut_capas'),
    llamada('d', 'primecut_capas', { capas: [{ editar: 'Título', color: '#fff' }] }),
    hecho('d', 'primecut_capas'),
  ]
  assert.deepEqual(
    bitacora(registros, true).map((l) => l.texto),
    ['Creó el proyecto en 9:16', 'Buscó «logo reveal» en piezas', 'Montó 3 capas: el fondo y «Café Oliva»…', 'Ajustó una capa', 'Pensando el siguiente paso'],
  )
  // Mientras una orden corre, lo dice en gerundio; lo que dijo el modelo antes de lo último hecho no se repite.
  const corriendo = bitacora([...registros, llamada('e', 'primecut_ver_cuadros', { segundos: [1, 2] })], true)
  assert.equal(corriendo.at(-1)!.texto, 'Mirando cómo queda')
  assert.equal(bitacora(registros.slice(0, 3), true).at(-1)!.texto, 'Pensando el siguiente paso')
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

test('agente: el timeline del agente sale del proyecto, como el del editor', () => {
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
  const hecho = montaje(proyecto)!
  assert.equal(hecho.total, 6)
  // Cada capa en su pista y en su momento, como en el editor.
  assert.deepEqual(hecho.items.map((it) => `${it.lane}@${it.at}-${it.at + it.to - it.from}`), ['2@0-3', '1@3-5', '-1@0-6', '3@4-6'])
  assert.equal(hecho.items[1].name, 'Tarjeta')
  // Sin abrir, cada archivo se queda con su ruta; abierto, con el id de la aplicación (así salen sus imágenes).
  assert.ok(hecho.items.some((it) => it.mediaId === 'C:/m/foto.png'))
  const abierta = montaje(proyecto, (ruta) => (ruta.endsWith('foto.png') ? 'abierta-7' : ruta))!
  assert.ok(abierta.items.some((it) => it.mediaId === 'abierta-7'))
  assert.equal(esSonido('C:/m/musica.mp3'), true)
  assert.equal(esSonido('C:/m/foto.png'), false)
  assert.equal(montaje({ version: 2 }), null)
})
