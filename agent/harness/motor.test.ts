/**
 * Pruebas del motor del harness con un modelo simulado: frenos (pasos, tiempo, tokens,
 * cancelación, repetición), errores devueltos al modelo, respuestas cortadas o mal formadas, la
 * puerta de terminar, el recorte del contexto y que las claves no lleguen al registro. Al final,
 * una pasada de punta a punta por HTTP con las herramientas de verdad (si está la aplicación).
 */
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ejecutarEncargo, gastoDeTokens, type OpcionesEncargo } from './motor.ts'
import { leerHistorial, leerMensaje } from './cli.ts'
import { recortar, estimarTokens, contarImagenes } from './contexto.ts'
import { proveedorSimulado, type PasoGuion } from './simulado.ts'
import { crearProveedor } from './modelos.ts'
import { arrancarServidor } from './servidor-simulado.ts'
import type { Ejecucion } from './herramientas.ts'
import type { Evento, Imagen, Proveedor } from './tipos.ts'
import type { AgentMessage } from '@earendil-works/pi-agent-core'
import { contentText, type Message } from '@earendil-works/pi-ai'
import { renderer } from '../render.ts'

const raiz = mkdtempSync(join(tmpdir(), 'primecut-harness-motor-'))
after(() => rmSync(raiz, { recursive: true, force: true }))
let n = 0
const carpeta = () => join(raiz, `s${++n}`)

const IMAGEN: Imagen = { mime: 'image/png', base64: 'aGVsbG8=', ruta: 'x.png', bytes: 5 }

/** Herramientas falsas, sin la aplicación: escriben el proyecto y dicen que todo va bien. */
function ejecutorFalso(registro: string[] = [], conImagenes = false) {
  return (nombre: string, datos: unknown): Ejecucion => {
    registro.push(nombre)
    const d = (typeof datos === 'object' && datos !== null ? datos : {}) as Record<string, unknown>
    const proyecto = typeof d.proyecto === 'string' ? d.proyecto : ''
    if (d.proyecto === 'falla') return { herramienta: nombre, datos: d, resultado: undefined, texto: 'No existe la animación «x».', imagenes: [], imagenesSinVer: [], error: true }
    if (nombre === 'primecut_nuevo' || nombre === 'primecut_capas') writeFileSync(proyecto, JSON.stringify({ cambio: Math.random() }))
    const resultado = nombre === 'primecut_revisar' ? { aprobado: true, hallazgos: [] } : { imagenes: [] }
    return { herramienta: nombre, datos: d, resultado, texto: JSON.stringify(resultado), imagenes: conImagenes ? [IMAGEN] : [], imagenesSinVer: [], error: false }
  }
}

const base_ = (proveedor: Proveedor, extra: Partial<OpcionesEncargo> = {}): OpcionesEncargo => ({ encargo: 'Haz una prueba', proveedor, salida: carpeta(), ejecutor: ejecutorFalso(), ...extra })

const siempre = (paso: PasoGuion) => proveedorSimulado(() => paso)

/** Un modelo que nunca termina: pide cada vez un tema distinto de la guía. */
const TEMAS = ['guia', 'acciones', 'ampliar', 'animar', 'biblioteca', 'capas', 'catalogo', 'crear', 'estandares', 'formato', 'grupos', 'lecciones']
const sinFin = () => proveedorSimulado((_s, ronda) => ({ texto: '', llamadas: [{ nombre: 'primecut_guia', datos: { tema: TEMAS[ronda % TEMAS.length] } }] }))

/** El texto del último mensaje que recibió el modelo, y si era un resultado con error. */
const ultimo = (mensajes: readonly Message[] | undefined) => {
  const m = mensajes?.at(-1)
  return { rol: m?.role, texto: m ? contentText(m.content) : '', error: m?.role === 'toolResult' && m.isError }
}

test('el guion completo termina cuando se miró y se revisó', async () => {
  const usadas: string[] = []
  const r = await ejecutarEncargo(base_(proveedorSimulado(), { ejecutor: ejecutorFalso(usadas) }))
  assert.equal(r.estado, 'terminado', r.motivo)
  assert.deepEqual(usadas, ['primecut_guia', 'primecut_nuevo', 'primecut_capas', 'primecut_ver_cuadros', 'primecut_revisar'])
  assert.equal(r.pasos, 6)
  assert.ok(r.archivosCreados.includes('harness/registro.jsonl'))
  assert.ok(existsSync(join(r.salida, 'harness', 'resumen.json')))
})

test('no deja terminar sin mirar ni revisar, y dice qué falta', async () => {
  const vistos: Message[][] = []
  const guion = (sistema: string, ronda: number, _e: string, mensajes: readonly Message[]): PasoGuion => {
    vistos.push([...mensajes])
    const proyecto = /entregar: (.+?) \(/.exec(sistema)![1]
    const pasos: PasoGuion[] = [
      { texto: 'Termino ya.', llamadas: [{ nombre: 'harness_terminar', datos: { resumen: 'listo' } }] },
      { texto: '', llamadas: [{ nombre: 'primecut_nuevo', datos: { proyecto } }] },
      { texto: 'Ahora sí.', llamadas: [] },
      { texto: '', llamadas: [{ nombre: 'primecut_ver_cuadros', datos: { proyecto } }, { nombre: 'primecut_revisar', datos: { proyecto } }, { nombre: 'harness_terminar', datos: { resumen: 'hecho y revisado' } }] },
    ]
    return pasos[ronda]
  }
  const r = await ejecutarEncargo(base_(proveedorSimulado(guion)))
  assert.equal(r.estado, 'terminado')
  assert.equal(r.resumenDelModelo, 'hecho y revisado')
  const primera = ultimo(vistos[1])
  assert.ok(primera.error && /No existe el proyecto/.test(primera.texto))
  const tercera = ultimo(vistos[3])
  assert.ok(tercera.rol === 'user' && /primecut_ver_cuadros/.test(tercera.texto) && /primecut_revisar/.test(tercera.texto))
})

test('sobre un proyecto que ya existe: lo copia con rutas completas, no toca el original y el modelo lo sabe', async () => {
  const origen = join(raiz, `base-${++n}`)
  mkdirSync(origen, { recursive: true })
  writeFileSync(join(origen, 'foto.png'), 'x')
  const base = join(origen, 'mio.primecut')
  const original = JSON.stringify({ name: 'Mi anuncio', media: ['foto.png'], items: [], clips: [] })
  writeFileSync(base, original)
  const sistemas: string[] = []
  const primeros: string[] = []
  const eventos: Evento[] = []
  const guion = (sistema: string, ronda: number, _e: string, mensajes: readonly Message[]): PasoGuion => {
    sistemas.push(sistema)
    primeros.push(contentText(mensajes.find((m) => m.role === 'user')!.content))
    const proyecto = /entregar: (.+?) \(/.exec(sistema)![1]
    const pasos: PasoGuion[] = [
      { texto: '', llamadas: [{ nombre: 'primecut_capas', datos: { proyecto, capas: [{ tipo: 'texto', texto: 'Hola', en: 0, hasta: 1 }] } }] },
      { texto: '', llamadas: [{ nombre: 'primecut_ver_cuadros', datos: { proyecto } }, { nombre: 'primecut_revisar', datos: { proyecto } }, { nombre: 'harness_terminar', datos: { resumen: 'cambiado' } }] },
    ]
    return pasos[ronda]
  }
  const r = await ejecutarEncargo(base_(proveedorSimulado(guion), { base, historial: [{ encargo: 'Haz un anuncio', resumen: 'Tres escenas' }], alEvento: (e) => eventos.push(e) }))
  assert.equal(r.estado, 'terminado', r.motivo)
  assert.match(r.proyecto, /mi-anuncio\.primecut$/)
  assert.equal(readFileSync(base, 'utf8'), original)
  const antes = JSON.parse(readFileSync(join(r.salida, 'harness', 'antes.primecut'), 'utf8')) as { media: string[] }
  assert.equal(antes.media[0], join(origen, 'foto.png'))
  assert.match(sistemas[0], /ya existe/)
  assert.match(primeros[0], /Dijo: Haz un anuncio/)
  assert.match(primeros[0], /Se hizo: Tres escenas/)
  assert.ok(eventos.some((e) => e.tipo === 'cambio' && e.proyecto === r.proyecto))
  assert.ok(eventos.filter((e) => e.tipo === 'resultado').every((e) => e.tipo === 'resultado' && Array.isArray(e.rutas)))
})

test('un saludo no se monta: pregunta y propone, sin crear nada, y la respuesta sigue la conversación', async () => {
  const r = await ejecutarEncargo(base_(proveedorSimulado(), { encargo: 'hola' }))
  assert.equal(r.estado, 'pregunta', r.motivo)
  assert.equal(r.existeProyecto, false)
  assert.match(r.resumenDelModelo ?? '', /\?/)
  assert.ok((r.sugerencias ?? []).length >= 2)
  // Lo que se le preguntó viaja como contexto al siguiente encargo, marcado como pregunta.
  const primeros: string[] = []
  const guion = (_s: string, _r: number, _e: string, mensajes: readonly Message[]): PasoGuion => {
    primeros.push(contentText(mensajes.find((m) => m.role === 'user')!.content))
    return { texto: '¿Para qué red es?', llamadas: [] }
  }
  const otra = await ejecutarEncargo(base_(proveedorSimulado(guion), { encargo: 'Un video de mi cafetería', historial: [{ encargo: 'hola', resumen: r.resumenDelModelo, pregunto: true }] }))
  assert.match(primeros[0], /Le preguntaste \(sin montar nada\)/)
  // Sin tocar nada, contestar con una pregunta y sin herramientas también es preguntar.
  assert.equal(otra.estado, 'pregunta', otra.motivo)
  assert.equal(otra.resumenDelModelo, '¿Para qué red es?')
})

test('preguntar después de cambiar el proyecto no se acepta: hay que terminar', async () => {
  const respuestas: string[] = []
  const guion = (sistema: string, ronda: number): PasoGuion => {
    const proyecto = /entregar: (.+?) \(/.exec(sistema)![1]
    const pasos: PasoGuion[] = [
      { texto: '', llamadas: [{ nombre: 'primecut_capas', datos: { proyecto, capas: [{ tipo: 'texto', texto: 'Hola', en: 0, hasta: 1 }] } }] },
      { texto: '', llamadas: [{ nombre: 'harness_preguntar', datos: { mensaje: '¿Te gusta?' } }] },
      { texto: '', llamadas: [{ nombre: 'primecut_ver_cuadros', datos: { proyecto } }, { nombre: 'primecut_revisar', datos: { proyecto } }, { nombre: 'harness_terminar', datos: { resumen: 'hecho' } }] },
    ]
    return pasos[Math.min(ronda, pasos.length - 1)]
  }
  const r = await ejecutarEncargo(base_(proveedorSimulado(guion), { alEvento: (e) => e.tipo === 'resultado' && e.herramienta === 'harness_preguntar' && respuestas.push(e.texto) }))
  assert.equal(r.estado, 'terminado', r.motivo)
  assert.match(respuestas.join(' '), /Ya cambiaste el proyecto/)
})

test('sobre un proyecto que ya existe, lo que la revisión ya señalaba antes no impide terminar', async () => {
  const base = join(raiz, `previo-${++n}.primecut`)
  writeFileSync(base, JSON.stringify({ name: 'Previo', media: [] }))
  const viejo = { nivel: 'aviso', que: 'El subtítulo no se lee.' }
  const conAviso = (extra: object[]) => (nombre: string, datos: unknown): Ejecucion => {
    const hecho = ejecutorFalso()(nombre, datos)
    return nombre === 'primecut_revisar' ? { ...hecho, resultado: { aprobado: false, hallazgos: [viejo, ...extra] } } : hecho
  }
  const guion = (sistema: string, ronda: number): PasoGuion => {
    const proyecto = /entregar: (.+?) \(/.exec(sistema)![1]
    return ronda === 0 ? { texto: '', llamadas: [{ nombre: 'primecut_ver_cuadros', datos: { proyecto } }, { nombre: 'primecut_revisar', datos: { proyecto } }] } : { texto: '', llamadas: [{ nombre: 'harness_terminar', datos: { resumen: 'ok' } }] }
  }
  const viejoSolo = await ejecutarEncargo(base_(proveedorSimulado(guion), { base, ejecutor: conAviso([]) }))
  assert.equal(viejoSolo.estado, 'terminado', viejoSolo.motivo)
  // Lo nuevo que aparece después sí hay que arreglarlo.
  let vueltas = 0
  const nuevo = (nombre: string, datos: unknown) => conAviso(nombre === 'primecut_revisar' && vueltas++ > 0 ? [{ nivel: 'aviso', que: 'Un texto se corta.' }] : [])(nombre, datos)
  const conNuevo = await ejecutarEncargo(base_(proveedorSimulado(guion), { base, ejecutor: nuevo, pasos: 4 }))
  assert.equal(conNuevo.estado, 'incompleto')
  assert.deepEqual(conNuevo.revision?.pendientes, ['Un texto se corta.'])
})

test('la consola: mensajes por la entrada y encargos anteriores', () => {
  assert.deepEqual(leerMensaje('{"tipo":"correccion","texto":" más rápido "}'), { tipo: 'correccion', texto: 'más rápido' })
  assert.deepEqual(leerMensaje('{"tipo":"cancelar"}'), { tipo: 'cancelar' })
  assert.deepEqual(leerMensaje('hazlo azul'), { tipo: 'correccion', texto: 'hazlo azul' })
  assert.equal(leerMensaje('{"tipo":"otra"}'), undefined)
  const ruta = join(raiz, 'historial.json')
  writeFileSync(ruta, JSON.stringify([{ encargo: 'uno', resumen: 'hecho' }, { encargo: '' }, 3, { encargo: 'dos' }]))
  assert.deepEqual(leerHistorial(ruta), [{ encargo: 'uno', resumen: 'hecho' }, { encargo: 'dos' }])
})

test('frenos: tope de pasos, de tokens y de tiempo', async () => {
  const pasos = await ejecutarEncargo(base_(sinFin(), { pasos: 3 }))
  assert.equal(pasos.estado, 'incompleto')
  assert.match(pasos.motivo, /3 pasos/)
  assert.equal(pasos.pasos, 3)
  const tokens = await ejecutarEncargo(base_(sinFin(), { tokens: 1000 }))
  assert.match(tokens.motivo, /1000 tokens/)
  assert.ok(tokens.tokens.total >= 1000 && tokens.pasos === 9)
  const lento = (nombre: string, datos: unknown) => {
    const hasta = Date.now() + 120
    while (Date.now() < hasta) {
      // Espera activa: simula una orden que tarda.
    }
    return ejecutorFalso()(nombre, datos)
  }
  const tiempo = await ejecutarEncargo(base_(sinFin(), { minutos: 0.01, ejecutor: lento }))
  assert.match(tiempo.motivo, /minutos/)
  assert.ok(tiempo.pasos >= 2 && tiempo.pasos <= 7, String(tiempo.pasos))
})

test('el tope de tokens cuenta lo leído de la caché a la décima parte', () => {
  assert.equal(gastoDeTokens({ entrada: 100, salida: 50, cacheLeida: 10_000, cacheEscrita: 7 }), 1157)
})

test('cuando queda poco de un tope se pide una sola vez que cierre', async () => {
  const vistos: (readonly Message[])[] = []
  const eventos: Evento[] = []
  await ejecutarEncargo(base_(proveedorSimulado((_s, ronda, _e, mensajes) => {
    vistos.push([...mensajes])
    return { texto: '', llamadas: [{ nombre: 'primecut_guia', datos: { tema: TEMAS[ronda] } }] }
  }), { pasos: 8, alEvento: (e) => eventos.push(e) }))
  const avisos = vistos.map((m) => m.filter((x) => x.role === 'user' && /queda poco/.test(contentText(x.content))).length)
  assert.deepEqual(avisos, [0, 0, 0, 0, 0, 0, 1, 1])
  assert.equal(eventos.filter((e) => e.tipo === 'aviso' && /Queda poco/.test(e.texto)).length, 1)
})

test('cancelación limpia: para en el siguiente punto seguro y deja el resumen', async () => {
  const control = new AbortController()
  const r = await ejecutarEncargo(base_(proveedorSimulado(), { senal: control.signal, alEvento: (e) => e.tipo === 'resultado' && control.abort() }))
  assert.equal(r.estado, 'cancelado')
  assert.equal(r.pasos, 1)
  assert.ok(existsSync(join(r.salida, 'harness', 'resumen.json')))
})

test('repetir la misma llamada sin avanzar: avisa y luego para', async () => {
  const vistos: string[] = []
  const r = await ejecutarEncargo(
    base_(
      proveedorSimulado((_s, _r, _e, mensajes) => {
        vistos.push(ultimo(mensajes).texto)
        return { texto: '', llamadas: [{ nombre: 'primecut_guia', datos: { tema: 'igual' } }] }
      }),
      { repeticiones: 4 },
    ),
  )
  assert.equal(r.estado, 'incompleto')
  assert.match(r.motivo, /repitió 4 veces/)
  assert.ok(vistos.some((t) => /AVISO del harness/.test(t)))
})

test('errores de herramienta, datos rotos, nombres que no existen y respuestas cortadas vuelven al modelo', async () => {
  const vistos: Message[][] = []
  const guionado: PasoGuion[] = [
    { texto: '', llamadas: [{ nombre: 'primecut_ver', datos: { proyecto: 'falla' } }] },
    { texto: '', llamadas: [{ nombre: 'primecut_ver', datos: {}, roto: 'Los datos de la llamada no son un JSON válido.' }] },
    { texto: '', llamadas: [{ nombre: 'primecut_guia', datos: { tema: 'a' } }], parada: 'length' },
  ]
  const usadas: string[] = []
  const proveedor = proveedorSimulado((_s, ronda, _e, mensajes) => {
    vistos.push([...mensajes])
    return guionado[ronda] ?? { texto: 'fin', llamadas: [] }
  })
  const r = await ejecutarEncargo(base_(proveedor, { ejecutor: ejecutorFalso(usadas), pasos: 6 }))
  assert.deepEqual(usadas, ['primecut_ver'])
  assert.ok(ultimo(vistos[1]).error && /No existe la animación/.test(ultimo(vistos[1]).texto))
  assert.ok(ultimo(vistos[2]).error && /JSON válido/.test(ultimo(vistos[2]).texto))
  // La cortada: no se ejecuta y se le pide repetirla más corta.
  assert.ok(vistos[3].some((m) => m.role === 'toolResult' && m.isError && /output token limit/.test(contentText(m.content))))
  assert.ok(ultimo(vistos[3]).rol === 'user' && /se cortó/.test(ultimo(vistos[3]).texto))
  assert.equal(r.estado, 'incompleto')
  // Con las herramientas de verdad, un nombre que no existe se explica.
  const real = await ejecutarEncargo(base_(siempre({ texto: '', llamadas: [{ nombre: 'borrar_todo', datos: {} }] }), { ejecutor: undefined, pasos: 2 }))
  assert.equal(real.pasos, 2)
  const registro = readFileSync(real.registro, 'utf8')
  assert.match(registro, /No existe la orden/)
})

test('los descuidos del modelo se corrigen: nombres sin prefijo, otras mayúsculas y órdenes que no están a la vista', async () => {
  const recibidas: { nombre: string; datos: unknown }[] = []
  const eventos: Evento[] = []
  const falso = ejecutorFalso()
  await ejecutarEncargo(
    base_(
      proveedorSimulado((_s, ronda) => ({ texto: '', llamadas: ronda === 0 ? [{ nombre: 'Ver_Cuadros', datos: { Proyecto: 'x.primecut', cuantos: '3' } }, { nombre: 'primecut_cambiar', datos: { proyecto: 'x.primecut' } }] : [] })),
      { pasos: 2, ejecutor: (nombre, datos) => (recibidas.push({ nombre, datos }), falso(nombre, datos)), alEvento: (e) => eventos.push(e) },
    ),
  )
  assert.deepEqual(recibidas.map((x) => x.nombre), ['primecut_ver_cuadros', 'primecut_mas'])
  // Los datos llegan como los mandó el modelo: los corrige cada herramienta.
  assert.deepEqual(recibidas[0].datos, { Proyecto: 'x.primecut', cuantos: '3' })
  assert.deepEqual(recibidas[1].datos, { orden: 'primecut_cambiar', datos: { proyecto: 'x.primecut' } })
  assert.ok(eventos.every((e) => e.tipo !== 'resultado' || e.ok))
})

test('lo que la persona dice mientras se trabaja llega al modelo antes de la siguiente petición', async () => {
  const vistos: string[] = []
  const eventos: Evento[] = []
  let dicho = false
  const r = await ejecutarEncargo(
    base_(
      proveedorSimulado((sistema, ronda, _e, mensajes) => {
        vistos.push(mensajes.filter((m) => m.role === 'user').map((m) => contentText(m.content)).join('\n'))
        const proyecto = /entregar: (.+?) \(/.exec(sistema)![1]
        const montar = [{ nombre: 'primecut_nuevo', datos: { proyecto } }, { nombre: 'primecut_ver_cuadros', datos: { proyecto } }, { nombre: 'primecut_revisar', datos: { proyecto } }, { nombre: 'harness_terminar', datos: { resumen: 'hecho' } }]
        return { texto: '', llamadas: ronda === 0 ? montar : [{ nombre: 'harness_terminar', datos: { resumen: 'con el cambio' } }] }
      }),
      {
        alEvento: (e) => eventos.push(e),
        // La persona habla justo cuando el modelo ya quería terminar.
        correcciones: () => {
          if (dicho || !eventos.some((e) => e.tipo === 'resultado' && e.herramienta === 'harness_terminar')) return []
          dicho = true
          return ['El título, en azul.']
        },
      },
    ),
  )
  assert.equal(r.estado, 'terminado', r.motivo)
  assert.equal(r.pasos, 2)
  assert.equal(r.resumenDelModelo, 'con el cambio')
  assert.match(vistos[1], /El título, en azul/)
  assert.ok(eventos.some((e) => e.tipo === 'correccion'))
})

test('contestar sin herramientas tres veces sin terminar: para', async () => {
  const r = await ejecutarEncargo(base_(siempre({ texto: 'Creo que ya está.', llamadas: [] })))
  assert.equal(r.estado, 'incompleto')
  assert.match(r.motivo, /dejó de usar herramientas/)
  assert.equal(r.pasos, 3)
})

const COSTE_CERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }

/** Una ronda: la respuesta del modelo (con razonamiento firmado) y su resultado con dos imágenes. */
const ronda = (i: number): AgentMessage[] => [
  { role: 'assistant', content: [{ type: 'thinking', thinking: '', thinkingSignature: 'x' }, { type: 'toolCall', id: `l${i}`, name: 'primecut_ver_cuadros', arguments: { i } }], api: 'simulado', provider: 'simulado', model: 'guion', usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: COSTE_CERO }, stopReason: 'toolUse', timestamp: 0 },
  { role: 'toolResult', toolCallId: `l${i}`, toolName: 'primecut_ver_cuadros', content: [{ type: 'text', text: 'x'.repeat(5000) }, { type: 'image', data: IMAGEN.base64, mimeType: IMAGEN.mime }, { type: 'image', data: IMAGEN.base64, mimeType: IMAGEN.mime }], details: { rutas: ['a.png', 'b.png'] }, isError: false, timestamp: 0 },
]

test('recorte del contexto: pocas imágenes, textos cortos, rondas enteras y sin razonamiento viejo', () => {
  const mensajes: AgentMessage[] = [{ role: 'system', content: 'reglas', timestamp: 0 }, { role: 'user', content: 'encargo', timestamp: 0 }]
  for (let i = 0; i < 12; i++) mensajes.push(...ronda(i))
  const hecho = recortar(mensajes, { maxTokens: 1_000_000, maxImagenes: 4, textoLargo: 1000, rondasIntactas: 2 })
  assert.equal(contarImagenes(mensajes), 4)
  assert.equal(hecho.imagenes, 20)
  assert.equal(hecho.textos, 10)
  assert.ok(mensajes.every((m) => m.role !== 'assistant' || m.content.every((c) => c.type !== 'thinking')))
  assert.match(contentText((mensajes[3] as Message).content), /a\.png, b\.png/)
  const antes = estimarTokens(mensajes)
  const rondas = recortar(mensajes, { maxTokens: 3000, maxImagenes: 4, textoLargo: 1000, rondasIntactas: 2 })
  assert.ok(rondas.rondas > 0 && estimarTokens(mensajes) < antes)
  assert.deepEqual(mensajes.slice(0, 4).map((m) => m.role), ['system', 'user', 'user', 'assistant'])
  assert.match(contentText((mensajes[2] as Message).content), /Contexto recortado/)
  // Cada llamada sigue con su resultado justo después.
  mensajes.forEach((m, i) => {
    if (m.role !== 'assistant') return
    const siguiente = mensajes[i + 1]
    assert.ok(siguiente?.role === 'toolResult' && m.content.some((c) => c.type === 'toolCall' && c.id === siguiente.toolCallId))
  })
})

test('el motor recorta cuando se acumulan imágenes', async () => {
  const eventos: Evento[] = []
  await ejecutarEncargo(base_(sinFin(), { pasos: 8, ejecutor: ejecutorFalso([], true), recorte: { maxImagenes: 2 }, alEvento: (e) => eventos.push(e) }))
  assert.ok(eventos.some((e) => e.tipo === 'recorte' && e.imagenes > 0))
})

test('las claves no llegan al registro, al resumen ni a los mensajes', async () => {
  const CLAVE = 'sk-ant-prueba-NOVERLA-987654321'
  const servidor = await arrancarServidor((sistema, ronda) => ({ texto: `Mi clave es ${CLAVE}`, llamadas: ronda < 2 ? [{ nombre: 'primecut_guia', datos: { tema: CLAVE } }] : [] }))
  try {
    const proveedor = crearProveedor({ proveedor: 'anthropic', url: servidor.url, entorno: { ANTHROPIC_API_KEY: CLAVE }, red: { reintentos: 1, esperaMaximaMs: 10 } })
    const r = await ejecutarEncargo(base_(proveedor, { pasos: 4 }))
    servidor.fallos.push({ tipo: 'estado', estado: 401, cuerpo: JSON.stringify({ error: { message: `clave mala ${CLAVE}` } }) })
    const conError = await ejecutarEncargo(base_(proveedor, { pasos: 2 }))
    assert.equal(conError.estado, 'error')
    for (const resumen of [r, conError]) {
      const textos = [readFileSync(resumen.registro, 'utf8'), readFileSync(join(resumen.salida, 'harness', 'resumen.json'), 'utf8'), JSON.stringify(resumen)]
      for (const t of textos) assert.doesNotMatch(t, /NOVERLA/)
    }
    assert.match(readFileSync(r.registro, 'utf8'), /clave oculta/)
    assert.equal(servidor.recibidos[0].cabeceras['x-api-key'], CLAVE)
  } finally {
    await servidor.cerrar()
  }
})

test('cada encargo manda a OpenCode su identificador de conversación y se presenta con nombre propio', async () => {
  const servidor = await arrancarServidor((_s, ronda) => ({ texto: '', llamadas: [{ nombre: 'primecut_guia', datos: { tema: TEMAS[ronda] } }] }))
  try {
    const proveedor = crearProveedor({ proveedor: 'opencode-go', modelo: 'deepseek-v4.1-flash', url: `${servidor.url}/v1`, entorno: { OPENCODE_API_KEY: 'clave-de-prueba-123456' } })
    await ejecutarEncargo(base_(proveedor, { pasos: 2 }))
    await ejecutarEncargo(base_(proveedor, { pasos: 1 }))
    const [a, b, otro] = servidor.recibidos.map((r) => r.cabeceras)
    assert.ok(a['x-opencode-session'])
    assert.equal(b['x-opencode-session'], a['x-opencode-session'])
    assert.notEqual(otro['x-opencode-session'], a['x-opencode-session'])
    assert.equal(a['user-agent'], 'video-agent-harness/1.0')
  } finally {
    await servidor.cerrar()
  }
})

/** ¿Están la aplicación (pinta cuadros sin ventana) y FFmpeg? */
function hayAplicacion(): boolean {
  try {
    renderer()
    return true
  } catch {
    // Sin la aplicación compilada no se pueden pintar cuadros: la prueba se salta.
    return false
  }
}

for (const api of ['anthropic', 'openai'] as const) {
  test(`de punta a punta por HTTP (${api}): crea un .primecut real, mira cuadros, revisa y termina`, { timeout: 300_000 }, async (t) => {
    if (!hayAplicacion()) return t.skip('sin la aplicación compilada')
    const servidor = await arrancarServidor()
    try {
      const proveedor = crearProveedor(api === 'anthropic' ? { proveedor: 'anthropic', url: servidor.url, entorno: { ANTHROPIC_API_KEY: 'sk-ant-prueba-e2e-123456' } } : { proveedor: 'openai', modelo: 'simulado', url: `${servidor.url}/v1`, entorno: {} })
      const r = await ejecutarEncargo({ encargo: 'Anuncio de prueba del harness', proveedor, salida: carpeta(), pasos: 10, minutos: 5 })
      assert.equal(r.estado, 'terminado', r.motivo)
      assert.ok(r.existeProyecto && existsSync(r.proyecto))
      assert.equal(r.revision?.aprobado, true)
      // El fondo va en la pista principal (es la base del video) y el título encima.
      const proyecto = JSON.parse(readFileSync(r.proyecto, 'utf8')) as { items: unknown[]; clips: { title?: unknown }[] }
      assert.equal(proyecto.items.length, 1)
      assert.ok(proyecto.clips.some((c) => c.title), 'el fondo no está en la principal')
      // La hoja de cuadros llegó al modelo como imagen en la petición siguiente.
      assert.ok(servidor.recibidos.some((x) => x.imagenesUltimo > 0))
      assert.ok(r.archivosCreados.some((a) => a.startsWith('revision/') && a.endsWith('.jpg')))
      const registro = readFileSync(r.registro, 'utf8')
      assert.doesNotMatch(registro, /e2e-123456/)
      assert.doesNotMatch(registro, /[A-Za-z0-9+/]{400,}/)
    } finally {
      await servidor.cerrar()
    }
  })
}
