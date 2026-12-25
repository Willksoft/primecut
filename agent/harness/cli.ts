#!/usr/bin/env node
/**
 * Consola del harness de Prime Cut Pro: recibe un encargo de video en lenguaje natural, pone a un
 * modelo a trabajar con las herramientas de la aplicación y entrega un proyecto revisado.
 *
 *   node agent/harness/cli.ts "haz un anuncio de 15 s de esta app" --proveedor anthropic
 *
 * Solo escribe en la consola; el trabajo lo hace motor.ts.
 */
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { listarModelos } from './lista-modelos.ts'
import { ejecutarEncargo } from './motor.ts'
import { crearProveedor, esProveedor, MODELO_ANTHROPIC, NOMBRES, type NombreProveedor } from './modelos.ts'
import { ocultar } from './secretos.ts'
import { proveedorSimulado } from './simulado.ts'
import { guionTraductor, leerEncargo, traducir } from './traducir.ts'
import type { Evento, Resumen, TurnoAnterior } from './tipos.ts'

export const AYUDA = `Harness de Prime Cut Pro: un encargo de video en lenguaje natural → un proyecto .primecut revisado.

  node agent/harness/cli.ts "<encargo>" [opciones]

El encargo puede ir en español o en inglés. El modelo trabaja con las mismas herramientas que
usan Claude Code, Codex u OpenCode por MCP, siempre en un proyecto NUEVO dentro de su carpeta.

Modelo:
  --proveedor NOMBRE     anthropic, openai, deepseek, openrouter, opencode, opencode-go, google, groq,
                         mistral, xai o simulado (un guion fijo sin red ni clave, para comprobar).
        La clave, en su variable de entorno: ANTHROPIC_API_KEY, OPENAI_API_KEY, DEEPSEEK_API_KEY,
        OPENROUTER_API_KEY, OPENCODE_API_KEY, GEMINI_API_KEY, GROQ_API_KEY, MISTRAL_API_KEY o XAI_API_KEY.
        Con «openai» y --url vale cualquier servidor compatible con chat completions (Ollama, LM
        Studio, un intermediario…); uno local no pide clave.
        Por defecto: anthropic si existe ANTHROPIC_API_KEY; si no, openai si existe OPENAI_API_KEY.
  --modelo NOMBRE        (anthropic: ${MODELO_ANTHROPIC} por defecto; en los demás, obligatorio)
  --url URL              otra dirección base (p. ej. http://localhost:11434/v1)
  --clave-env VARIABLE   la variable de entorno que tiene la clave (nunca se pasa la clave en la orden)
  --esfuerzo NIVEL       cuánto razona: minimal, low, medium, high, xhigh o max
  --param-tokens max_tokens|max_completion_tokens   con --url: cómo se llama el tope de la respuesta
  --sin-imagenes         el modelo no ve imágenes (modelos solo de texto)

Trabajo:
  --referencia VIDEO     video de referencia que recrear (se copia a la carpeta de trabajo)
  --archivo RUTA         material de la persona: logo, fotos, audio… (repetible; se copia)
  --salida CARPETA       dónde dejar el trabajo (si ya tiene cosas, se crea una subcarpeta nueva).
                         Por defecto: Documentos\\Prime Cut Pro\\Harness\\<fecha>-<encargo>
  --nombre NOMBRE        nombre del proyecto
  --base PROYECTO        trabaja sobre un .primecut que ya existe (se copia; el original no se toca)
  --historial ARCHIVO    JSON con los encargos anteriores de la conversación: [{"encargo", "resumen", "pregunto"}]
                         («pregunto»: true si en ese turno solo contestó con preguntas)
  --exportar             permite (y pide) exportar el video al final
  --ventana              permite mirar la aplicación abierta y abrir en ella el proyecto terminado
  --todas                ofrece al modelo todas las órdenes permitidas, no solo el perfil compacto

Frenos:
  --pasos N              peticiones al modelo como mucho (60; 100 con --referencia)
  --minutos N            tiempo máximo (30)
  --tokens N             tope de tokens: entrada, salida y caché; lo leído de caché cuenta 1/10 (2000000)
  --max-salida N         tokens de cada respuesta (16000)
  --contexto N           tokens de contexto a partir de los cuales se recorta lo antiguo (120000)
  --reintentos N         reintentos ante errores de red, 429 y 5xx (4)
  Ctrl+C cancela limpiamente (la orden en marcha termina primero); dos veces, sale ya.

Salida:
  --json                 cada evento como una línea JSON (para otros programas)
  --modelos              solo escribe (en JSON) los modelos de --proveedor: los que da para la clave o,
                         si no contesta, los del catálogo
  --traducir ARCHIVO     solo traduce: del JSON {"idioma": "es", "lineas": ["…"]} escribe {"lineas": ["…"]}
                         con --proveedor y --modelo
  --escuchar             lee de la entrada una línea JSON por mensaje: {"tipo":"correccion","texto":"…"}
                         le llega al modelo entre ronda y ronda; {"tipo":"cancelar"} cancela
  --ayuda                esta ayuda

Al terminar quedan en la carpeta de trabajo el proyecto, harness/registro.jsonl (sin claves ni
imágenes) y harness/resumen.json. Sale con 0 si el encargo quedó terminado y revisado.`

interface Opciones {
  encargo: string
  valores: Map<string, string>
  archivos: string[]
  banderas: Set<string>
}

const CON_VALOR = new Set(['proveedor', 'modelo', 'url', 'clave-env', 'esfuerzo', 'param-tokens', 'referencia', 'salida', 'nombre', 'base', 'historial', 'pasos', 'minutos', 'tokens', 'max-salida', 'contexto', 'reintentos', 'archivo', 'traducir'])
const BANDERAS = new Set(['sin-imagenes', 'exportar', 'ventana', 'todas', 'json', 'escuchar', 'modelos', 'ayuda', 'help', 'h'])

export class ErrorDeUso extends Error {}

export function leerArgumentos(argumentos: readonly string[]): Opciones {
  const valores = new Map<string, string>()
  const archivos: string[] = []
  const banderas = new Set<string>()
  const sueltos: string[] = []
  for (let i = 0; i < argumentos.length; i++) {
    const a = argumentos[i]
    if (!a.startsWith('-') || a === '-') {
      sueltos.push(a)
      continue
    }
    const [crudo, pegado] = a.replace(/^-+/, '').split(/=(.*)/s, 2)
    const nombre = crudo.toLowerCase()
    if (BANDERAS.has(nombre)) {
      banderas.add(nombre)
      continue
    }
    if (!CON_VALOR.has(nombre)) throw new ErrorDeUso(`No conozco la opción «${a}». Mira --ayuda.`)
    const valor = pegado ?? argumentos[++i]
    if (valor === undefined) throw new ErrorDeUso(`Falta el valor de «--${nombre}».`)
    if (nombre === 'archivo') archivos.push(valor)
    else valores.set(nombre, valor)
  }
  return { encargo: sueltos.join(' ').trim(), valores, archivos, banderas }
}

const numero = (o: Opciones, nombre: string): number | undefined => {
  const v = o.valores.get(nombre)
  if (v === undefined) return undefined
  const n = Number(v.replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) throw new ErrorDeUso(`«--${nombre}» tiene que ser un número mayor que 0.`)
  return n
}

/** Los encargos anteriores, de un archivo JSON: [{ encargo, resumen }]. */
export function leerHistorial(ruta: string): TurnoAnterior[] {
  let datos: unknown
  try {
    datos = JSON.parse(readFileSync(ruta, 'utf8').replace(/^\uFEFF/, ''))
  } catch (e) {
    throw new ErrorDeUso(`No pude leer «--historial» (${ruta}): ${(e as Error).message}`)
  }
  if (!Array.isArray(datos)) throw new ErrorDeUso('«--historial» tiene que ser una lista JSON de {"encargo", "resumen"}.')
  return datos.flatMap((t): TurnoAnterior[] => {
    if (typeof t !== 'object' || t === null) return []
    const { encargo, resumen, pregunto } = t as Record<string, unknown>
    if (typeof encargo !== 'string' || !encargo.trim()) return []
    return [{ encargo, ...(typeof resumen === 'string' && resumen.trim() ? { resumen } : {}), ...(pregunto === true ? { pregunto: true } : {}) }]
  })
}

/** Lo que llega por la entrada con --escuchar: una corrección para el modelo o cancelar. */
export function leerMensaje(linea: string): { tipo: 'correccion'; texto: string } | { tipo: 'cancelar' } | undefined {
  let datos: unknown
  try {
    datos = JSON.parse(linea)
  } catch {
    // Una línea que no es JSON se toma como una corrección escrita a mano.
    return linea.trim() ? { tipo: 'correccion', texto: linea.trim() } : undefined
  }
  if (typeof datos !== 'object' || datos === null) return undefined
  const { tipo, texto } = datos as Record<string, unknown>
  if (tipo === 'cancelar') return { tipo: 'cancelar' }
  if (tipo === 'correccion' && typeof texto === 'string' && texto.trim()) return { tipo: 'correccion', texto: texto.trim() }
  return undefined
}

const segundos = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`
const miles = (n: number) => n.toLocaleString('es-ES')

/** Una línea legible por evento (o nada). */
export function lineaDeEvento(e: Evento): string | undefined {
  switch (e.tipo) {
    case 'inicio':
      return `== Prime Cut Pro · harness · ${e.proveedor}/${e.modelo}\n   carpeta: ${e.salida}\n   proyecto: ${e.proyecto}\n   herramientas a la vista: ${e.herramientas}`
    case 'paso':
      return `\n[paso ${e.paso}/${e.maximo}]`
    case 'modelo':
      return `  modelo: ${e.texto.replace(/\s+/g, ' ').slice(0, 300)}`
    case 'correccion':
      return `  persona: ${e.texto.replace(/\s+/g, ' ').slice(0, 300)}`
    case 'llamada':
      return `  -> ${e.herramienta} ${e.datos.slice(0, 160)}`
    case 'resultado':
      return e.ok ? `     ok (${segundos(e.ms)}${e.imagenes ? `, ${e.imagenes} imagen(es)` : ''})` : `     ERROR: ${e.texto.replace(/\s+/g, ' ').slice(0, 240)}`
    case 'aviso':
      return `  ! ${e.texto.slice(0, 300)}`
    case 'reintento':
      return `  ~ reintento ${e.intento} en ${segundos(e.esperaMs)}: ${e.motivo.slice(0, 200)}`
    case 'tokens':
      return `  tokens: ${miles(e.total)} en total (contexto ${miles(e.contexto)})`
    case 'recorte':
      return `  ~ contexto recortado: ${e.imagenes} imagen(es), ${e.textos} texto(s), ${e.rondas} ronda(s)`
    case 'cambio':
    case 'fin':
      return undefined
  }
}

export function textoDeResumen(r: Resumen): string {
  const estado = { terminado: 'TERMINADO', pregunta: 'PREGUNTA', incompleto: 'INCOMPLETO', cancelado: 'CANCELADO', error: 'ERROR' }[r.estado]
  return [
    '',
    `== ${estado}: ${r.motivo}`,
    `   pasos: ${r.pasos} · llamadas: ${r.llamadas} · tiempo: ${r.segundos.toFixed(1).replace('.', ',')} s`,
    `   tokens: ${miles(r.tokens.total)} (entrada ${miles(r.tokens.entrada)}, salida ${miles(r.tokens.salida)}, caché leída ${miles(r.tokens.cacheLeida)}, caché escrita ${miles(r.tokens.cacheEscrita)})`,
    r.costeUsd ? `   coste aproximado: ${r.costeUsd.toFixed(4).replace('.', ',')} USD (según el catálogo de precios)` : '',
    `   proyecto: ${r.existeProyecto ? r.proyecto : `(no se creó) ${r.proyecto}`}`,
    r.revision ? `   revisión: ${r.revision.aprobado ? 'aprobada' : 'sin aprobar'}${r.revision.vuelta ? ` (vuelta ${r.revision.vuelta})` : ''}${r.revision.pendientes.length ? ` · pendiente: ${r.revision.pendientes.slice(0, 3).join(' · ')}` : ''}` : '   revisión: no se pasó',
    r.resumenDelModelo ? `   ${r.estado === 'pregunta' ? 'le dice' : 'resumen del modelo'}: ${r.resumenDelModelo.replace(/\s+/g, ' ').slice(0, 600)}` : '',
    r.sugerencias?.length ? `   sugerencias: ${r.sugerencias.map((s) => `«${s}»`).join(' · ')}` : '',
    `   archivos creados (${r.archivosCreados.length}): ${r.archivosCreados.slice(0, 20).join(', ')}${r.archivosCreados.length > 20 ? ', …' : ''}`,
    `   registro: ${r.registro}`,
  ]
    .filter(Boolean)
    .join('\n')
}

function proveedorPorDefecto(o: Opciones): NombreProveedor {
  const pedido = o.valores.get('proveedor')?.toLowerCase()
  if (pedido) {
    if (esProveedor(pedido)) return pedido
    throw new ErrorDeUso(`«--proveedor» es uno de: ${NOMBRES.join(', ')}.`)
  }
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic'
  if (process.env.OPENAI_API_KEY) return 'openai'
  throw new ErrorDeUso(`Di el proveedor con --proveedor (${NOMBRES.join(', ')}) y deja la clave en su variable de entorno.`)
}

export async function principal(argumentos: readonly string[]): Promise<number> {
  let o: Opciones
  try {
    o = leerArgumentos(argumentos)
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`)
    return 2
  }
  // Solo la lista de modelos del proveedor (la pantalla «Agente», al pegar una clave): una línea JSON.
  if (o.banderas.has('modelos')) {
    const pedido = o.valores.get('proveedor')?.toLowerCase() ?? ''
    if (!esProveedor(pedido)) {
      process.stderr.write(`«--proveedor» es uno de: ${NOMBRES.join(', ')}.\n`)
      return 2
    }
    const lista = await listarModelos(pedido, { url: o.valores.get('url') })
    process.stdout.write(`${ocultar(JSON.stringify(lista))}\n`)
    return 0
  }
  // Solo traducir unas frases (los subtítulos del proyecto): una línea JSON.
  const frases = o.valores.get('traducir')
  if (frases !== undefined) {
    try {
      const encargo = leerEncargo(JSON.parse(readFileSync(frases, 'utf8').replace(/^\uFEFF/, '')))
      const nombre = proveedorPorDefecto(o)
      const proveedor = nombre === 'simulado' ? proveedorSimulado(guionTraductor) : crearProveedor({ proveedor: nombre, modelo: o.valores.get('modelo'), url: o.valores.get('url'), claveEnv: o.valores.get('clave-env'), esfuerzo: o.valores.get('esfuerzo') })
      process.stdout.write(`${JSON.stringify({ lineas: await traducir(proveedor, encargo) })}\n`)
      return 0
    } catch (e) {
      process.stderr.write(`${ocultar((e as Error).message)}\n`)
      return e instanceof ErrorDeUso ? 2 : 1
    }
  }
  if (o.banderas.has('ayuda') || o.banderas.has('help') || o.banderas.has('h') || !o.encargo) {
    process.stdout.write(`${AYUDA}\n`)
    return o.encargo || o.banderas.size ? 0 : 2
  }
  const json = o.banderas.has('json')
  const escribir = (texto: string) => process.stdout.write(`${ocultar(texto)}\n`)
  const control = new AbortController()
  let pulsaciones = 0
  const alInterrumpir = () => {
    pulsaciones++
    if (pulsaciones > 1) process.exit(130)
    control.abort()
    process.stderr.write('\nCancelando… (la orden en marcha termina primero; Ctrl+C otra vez para salir ya)\n')
  }
  process.on('SIGINT', alInterrumpir)
  // Con --escuchar, quien lanzó el harness (la aplicación) le habla por la entrada.
  const dichas: string[] = []
  const entrada = o.banderas.has('escuchar') ? createInterface({ input: process.stdin }) : undefined
  entrada?.on('line', (linea) => {
    const mensaje = leerMensaje(linea)
    if (mensaje?.tipo === 'cancelar') control.abort()
    else if (mensaje) dichas.push(mensaje.texto)
  })
  try {
    const param = o.valores.get('param-tokens')
    if (param !== undefined && param !== 'max_tokens' && param !== 'max_completion_tokens') throw new ErrorDeUso('«--param-tokens» es max_tokens o max_completion_tokens.')
    const reintentos = numero(o, 'reintentos')
    const proveedor = crearProveedor({
      proveedor: proveedorPorDefecto(o),
      modelo: o.valores.get('modelo'),
      url: o.valores.get('url'),
      claveEnv: o.valores.get('clave-env'),
      imagenes: !o.banderas.has('sin-imagenes'),
      esfuerzo: o.valores.get('esfuerzo'),
      parametroTokens: param,
      red: reintentos !== undefined ? { reintentos: Math.round(reintentos) } : undefined,
    })
    const contexto = numero(o, 'contexto')
    const resumen = await ejecutarEncargo({
      encargo: o.encargo,
      proveedor,
      salida: o.valores.get('salida'),
      nombre: o.valores.get('nombre'),
      referencia: o.valores.get('referencia'),
      archivos: o.archivos,
      base: o.valores.get('base'),
      historial: o.valores.has('historial') ? leerHistorial(o.valores.get('historial')!) : undefined,
      correcciones: entrada ? () => dichas.splice(0) : undefined,
      pasos: numero(o, 'pasos'),
      minutos: numero(o, 'minutos'),
      tokens: numero(o, 'tokens'),
      maxSalida: numero(o, 'max-salida'),
      recorte: contexto ? { maxTokens: contexto } : undefined,
      exportar: o.banderas.has('exportar'),
      ventana: o.banderas.has('ventana'),
      todas: o.banderas.has('todas'),
      senal: control.signal,
      alEvento: (e) => {
        if (json) escribir(JSON.stringify(e))
        else {
          const linea = lineaDeEvento(e)
          if (linea) escribir(linea)
        }
      },
    })
    if (!json) escribir(textoDeResumen(resumen))
    // Preguntar antes de montar también es acabar bien: la conversación sigue con la respuesta de la persona.
    return resumen.estado === 'terminado' || resumen.estado === 'pregunta' ? 0 : resumen.estado === 'cancelado' ? 130 : 1
  } catch (e) {
    process.stderr.write(`${ocultar((e as Error).message)}\n`)
    return e instanceof ErrorDeUso ? 2 : 1
  } finally {
    entrada?.close()
    process.off('SIGINT', alInterrumpir)
  }
}

if (import.meta.main) process.exitCode = await principal(process.argv.slice(2))
