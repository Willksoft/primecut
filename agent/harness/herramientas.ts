/**
 * Las herramientas que ve el modelo en el harness: las mismas órdenes de Prime Cut Pro (tools.ts),
 * con el perfil compacto del servidor MCP, filtradas por una política segura:
 * - solo las órdenes de la lista REGLAS (nada que descargue de internet, toque «Tus proyectos»,
 *   la biblioteca de la persona o exporte en lote);
 * - nunca el proyecto «abierto» en la aplicación; la ventana y exportar, solo con su opción;
 * - toda ruta, dentro de la carpeta de salida (o de solo lectura en los sonidos de la persona).
 * Ninguna orden ejecuta programas del sistema a petición del modelo.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { call, TOOLS, type Tool } from '../tools.ts'
import { COMPACT_NAMES, GATE, inputSchemaOf, lineOf } from '../mcp-compact.ts'
import { resolveTool, tidy } from '../lenient.ts'
import { referenceOf } from '../tool-guide.ts'
import { soundFolder, UsageError } from '../core.ts'
import { tool as herramientaVideo } from '../video.ts'
import { comprobarDatos, DATOS_ESCRITURA, RutaProhibida } from './rutas.ts'
import type { DefinicionHerramienta, Imagen } from './tipos.ts'

export const TERMINAR = 'harness_terminar'
/** Contestar a la persona sin montar nada: preguntas y sugerencias cuando el encargo no dice qué video hacer. */
export const PREGUNTAR = 'harness_preguntar'
/** Las dos órdenes propias del harness (no son de Prime Cut Pro). */
export const PROPIAS = [TERMINAR, PREGUNTAR]

export interface Politica {
  /** Carpeta de trabajo: todo lo que se escribe va aquí dentro. */
  salida: string
  /** Carpetas que se pueden leer además de la de salida. */
  lectura: string[]
  exportar: boolean
  ventana: boolean
  /** Ofrecer todas las permitidas en la lista, no solo las del perfil compacto. */
  todas: boolean
  /** Hay video de referencia: se ofrecen también comparar y fidelidad. */
  conReferencia: boolean
  /** La persona dio imágenes (quizá un logo con fondo): se ofrece también limpiar el logo. */
  conImagenes?: boolean
}

interface Regla {
  requiere?: 'exportar' | 'ventana'
  /** Un dato con valores permitidos (p. ej. accion: listar). */
  solo?: { clave: string; valores: string[] }
  /** Datos que no se aceptan en el harness. */
  prohibidos?: string[]
  /** Datos que escriben además de los de siempre, según los datos. */
  escribe?: (datos: Record<string, unknown>) => string[]
  /** Datos que se ponen si el modelo no los da (p. ej. dónde guardar, dentro de la carpeta de trabajo). */
  porDefecto?: (politica: Politica) => Record<string, unknown>
}

/** Lo permitido. Lo que no está aquí no se puede usar desde el harness. */
const REGLAS: Record<string, Regla> = {
  primecut_guia: {},
  primecut_diagnostico: {},
  primecut_catalogo: {},
  primecut_pieza: {},
  primecut_plantillas: {},
  primecut_muestrario: {},
  primecut_estimar: {},
  primecut_analizar_video: {},
  primecut_cuadros_video: {},
  primecut_cadencia: {},
  primecut_ajustar: {},
  primecut_medir: {},
  primecut_seguir: {},
  primecut_color: {},
  primecut_estudiar: {},
  primecut_referencia: { prohibidos: ['guardar'] },
  primecut_audio_del_video: { escribe: () => ['destino'] },
  primecut_nuevo: {},
  primecut_capas: {},
  primecut_ajustes: {},
  primecut_ver_cuadros: {},
  primecut_comparar: {},
  primecut_ver: {},
  primecut_agregar_pieza: {},
  primecut_agregar_texto: {},
  primecut_agregar_medio: {},
  primecut_cambiar: {},
  primecut_crear_pieza: { prohibidos: ['guardarComo'] },
  primecut_quitar: {},
  primecut_logo: {},
  // Escribe el PNG en «salida» o, sin ella, al lado del logo: las dos tienen que estar en la carpeta de trabajo.
  primecut_logo_sin_fondo: { escribe: (d) => (d.salida ? ['salida'] : ['archivo']) },
  // Recuerda el estilo usado en la carpeta de proyectos (un JSON pequeño) para no repetirlo en la siguiente intro.
  primecut_intro_logo: {},
  primecut_duracion: {},
  primecut_revisar: {},
  primecut_fidelidad: {},
  primecut_versiones: {},
  primecut_desde_plantilla: {},
  primecut_variantes: {},
  primecut_interfaz: {},
  primecut_svg: {},
  primecut_borrador: {},
  primecut_escenas: {},
  primecut_unir: {},
  primecut_organizar: {},
  primecut_estados: {},
  primecut_lottie: { escribe: (d) => (d.orden === 'exportar' ? ['archivo'] : []) },
  primecut_marca: { solo: { clave: 'accion', valores: ['listar', 'ver', 'aplicar'] } },
  primecut_biblioteca: { solo: { clave: 'accion', valores: ['listar', 'listarSonidos'] } },
  // Crear o quitar escribe en la biblioteca propia (fuera de la carpeta de trabajo): desde el harness solo se miran y se usan.
  primecut_plugins: { solo: { clave: 'accion', valores: ['listar', 'ver', 'probar'] } },
  // Los espacios de la persona: se miran y se llevan al día; quitar un video lo hace ella.
  primecut_espacios: { solo: { clave: 'accion', valores: ['listar', 'ver', 'crear', 'video', 'carpeta', 'comentar', 'estado'] } },
  primecut_acciones: {},
  primecut_quitar_fondo: {},
  // Internet para documentarse y encontrar letras: solo lee (las letras las baja la aplicación al usarlas).
  primecut_web: {},
  // Bajar una foto, video, sonido o letra de una dirección directa: siempre a «Recursos» de la carpeta de trabajo.
  primecut_traer: { escribe: () => ['carpeta'], porDefecto: (p) => ({ carpeta: join(p.salida, 'Recursos') }) },
  primecut_exportar: { requiere: 'exportar' },
  primecut_en_vivo: { requiere: 'ventana', solo: { clave: 'orden', valores: ['estado', 'captura', 'controles', 'ir', 'reproducir', 'pausar', 'abrirArchivo'] } },
  primecut_abrir: { requiere: 'ventana' },
}

/** Las que se enseñan siempre además del perfil compacto: sin las dos primeras no se puede terminar, y la intro de logo es lo que más se pide. */
const SIEMPRE = ['primecut_revisar', 'primecut_ver_cuadros', 'primecut_intro_logo']
const CON_REFERENCIA = ['primecut_comparar', 'primecut_fidelidad', 'primecut_cuadros_video', 'primecut_cadencia', 'primecut_ajustar']

const MAX_TEXTO = 40_000
const MAX_IMAGENES = 4
const MAX_BYTES_IMAGEN = 3_500_000

export function permitida(nombre: string, politica: Politica): boolean {
  const regla = REGLAS[nombre]
  if (!regla) return false
  if (regla.requiere === 'exportar' && !politica.exportar) return false
  if (regla.requiere === 'ventana' && !politica.ventana) return false
  return true
}

const permitidas = (politica: Politica): Tool[] => TOOLS.filter((t) => permitida(t.name, politica))

// El mismo esquema que publica el servidor MCP: sin «aliases» ni «required» vacío.
const definicion = (t: Tool): DefinicionHerramienta => ({ nombre: t.name, descripcion: t.description, esquema: inputSchemaOf(t) })

/** Las herramientas que se ofrecen al modelo, en un orden fijo (para no romper la caché). */
export function definiciones(politica: Politica): DefinicionHerramienta[] {
  // El perfil compacto del MCP ya trae comparar, cadencia y cuadros del original; sin video de referencia no sirven
  // de nada y solo gastan contexto, así que en una sesión sin referencia se quitan.
  const compacto = COMPACT_NAMES.filter((n) => politica.conReferencia || !CON_REFERENCIA.includes(n))
  const visibles = new Set([...(politica.todas ? permitidas(politica).map((t) => t.name) : compacto), ...SIEMPRE, ...(politica.conReferencia ? CON_REFERENCIA : []), ...(politica.conImagenes ? ['primecut_logo_sin_fondo'] : [])])
  const propias = permitidas(politica).filter((t) => visibles.has(t.name)).map(definicion)
  const puerta: DefinicionHerramienta = {
    nombre: GATE,
    descripcion:
      'La puerta a las demás órdenes de Prime Cut Pro permitidas en esta sesión. Sin datos: una línea por orden. Con «orden» y sin «datos»: su detalle (datos y tipos). Con «orden» y «datos»: la ejecuta, igual que llamarla por su nombre.',
    esquema: {
      type: 'object',
      properties: {
        orden: { type: 'string', description: 'Nombre de la orden (p. ej. primecut_acciones). Sin ella, lista todas.' },
        datos: { type: 'object', description: 'Datos de esa orden, como si la llamaras directamente.' },
        detalle: { type: 'boolean', description: 'true para ver el detalle aunque mandes «datos» (no ejecuta).' },
      },
      additionalProperties: false,
    },
  }
  const terminar: DefinicionHerramienta = {
    nombre: TERMINAR,
    descripcion:
      'Da el encargo por terminado. Solo se acepta si, después del último cambio del proyecto, miraste cuadros (primecut_ver_cuadros) y primecut_revisar aprobó (con la referencia, si la hay, y tras compararla con primecut_comparar). Si falta algo, te dice qué y sigues.',
    esquema: {
      type: 'object',
      properties: { resumen: { type: 'string', description: 'Qué hiciste, qué quedó distinto de lo pedido y qué no pudiste comprobar (por ejemplo, el sonido).' } },
      required: ['resumen'],
      additionalProperties: false,
    },
  }
  const preguntar: DefinicionHerramienta = {
    nombre: PREGUNTAR,
    descripcion:
      'Contesta a la persona sin montar nada y deja la conversación esperando su respuesta. Úsala cuando el encargo es un saludo, una pregunta o no dice qué video hacer (de qué trata, para qué red o formato, qué textos o material): pregunta lo justo y propón ideas concretas que pueda elegir con un clic. Solo vale antes de cambiar el proyecto.',
    esquema: {
      type: 'object',
      properties: {
        mensaje: { type: 'string', description: 'Lo que le dices: corto, cercano y en su idioma, con una a tres preguntas.' },
        sugerencias: { type: 'array', items: { type: 'string' }, description: 'De dos a cuatro encargos concretos que podría pedir, cada uno en una frase (p. ej. «Un reel vertical de 15 s para presentar tu cafetería»).' },
      },
      required: ['mensaje'],
      additionalProperties: false,
    },
  }
  return [...propias, puerta, terminar, preguntar]
}

export interface Ejecucion {
  herramienta: string
  /** Los datos ya comprobados con los que se llamó (para seguir el progreso). */
  datos: Record<string, unknown>
  resultado: unknown
  texto: string
  imagenes: Imagen[]
  /** Rutas de imágenes que el modelo no verá (no las ve, o sobraban). */
  imagenesSinVer: string[]
  error: boolean
}

const textoDe = (valor: unknown): string => {
  const texto = typeof valor === 'string' ? valor : (JSON.stringify(valor) ?? String(valor))
  return texto.length > MAX_TEXTO ? `${texto.slice(0, MAX_TEXTO)}… [recortado: ${texto.length} caracteres en total; pide menos de una vez]` : texto
}

/** Lee una imagen; si es muy grande, la reduce con FFmpeg a una copia temporal. */
function leerImagen(ruta: string): Imagen | undefined {
  if (!existsSync(ruta) || !statSync(ruta).isFile()) return undefined
  const ext = extname(ruta).toLowerCase()
  let datos = readFileSync(ruta)
  let mime: Imagen['mime'] = ext === '.png' ? 'image/png' : 'image/jpeg'
  if (datos.length > MAX_BYTES_IMAGEN || !['.png', '.jpg', '.jpeg'].includes(ext)) {
    const carpeta = mkdtempSync(join(tmpdir(), 'primecut-harness-img-'))
    try {
      const destino = join(carpeta, 'reducida.jpg')
      const hecho = spawnSync(herramientaVideo('ffmpeg'), ['-hide_banner', '-nostdin', '-y', '-i', ruta, '-vf', "scale='min(1568,iw)':-2", '-q:v', '4', destino], { stdio: 'ignore', timeout: 60_000 })
      if (hecho.status !== 0 || !existsSync(destino)) return undefined
      datos = readFileSync(destino)
      mime = 'image/jpeg'
    } finally {
      rmSync(carpeta, { recursive: true, force: true })
    }
    if (datos.length > MAX_BYTES_IMAGEN) return undefined
  }
  return { mime, base64: datos.toString('base64'), ruta, bytes: datos.length }
}

const rutasDeImagenes = (resultado: unknown): string[] => {
  if (typeof resultado !== 'object' || resultado === null) return []
  const lista = (resultado as Record<string, unknown>).imagenes
  return Array.isArray(lista) ? lista.filter((r): r is string => typeof r === 'string') : []
}

export interface Contexto {
  politica: Politica
  /** Minutos que le quedan a la sesión: topa las órdenes largas. */
  minutosRestantes: number
  veImagenes: boolean
}

const fallo = (herramienta: string, datos: Record<string, unknown>, texto: string): Ejecucion => ({ herramienta, datos, resultado: undefined, texto, imagenes: [], imagenesSinVer: [], error: true })

/** Comprueba la política de una orden y sus datos; devuelve los datos listos o lanza UsageError. */
export function prepararDatos(nombre: string, crudo: unknown, politica: Politica): Record<string, unknown> {
  const tool = TOOLS.find((t) => t.name === nombre)
  if (!tool) throw new UsageError(`No existe la orden «${nombre}».`)
  const regla = REGLAS[nombre]
  if (!regla || !permitida(nombre, politica)) {
    const porque = regla?.requiere === 'exportar' ? 'exportar no está permitido en esta sesión (la persona no lo pidió)' : regla?.requiere === 'ventana' ? 'manejar la aplicación abierta no está permitido en esta sesión' : 'no está disponible en el harness'
    throw new UsageError(`«${nombre}»: ${porque}. Mira las permitidas con ${GATE} sin datos.`)
  }
  const datos = { ...regla.porDefecto?.(politica), ...tidy(tool, crudo) }
  for (const clave of regla.prohibidos ?? []) if (datos[clave] !== undefined) throw new UsageError(`«${nombre}»: «${clave}» no está permitido en el harness (escribe fuera de la carpeta de trabajo).`)
  if (regla.solo) {
    const valor = datos[regla.solo.clave]
    if (valor === undefined || !regla.solo.valores.includes(String(valor))) throw new UsageError(`«${nombre}»: en el harness «${regla.solo.clave}» solo puede ser ${regla.solo.valores.join(', ')}.`)
  }
  if (typeof datos.proyecto === 'string' && datos.proyecto.trim().toLowerCase() === 'abierto') {
    throw new UsageError('El harness no trabaja sobre el proyecto abierto en la aplicación: usa la ruta del proyecto de esta sesión.')
  }
  if (nombre === 'primecut_acciones' && Array.isArray(datos.acciones)) {
    for (const accion of datos.acciones) {
      const que = typeof accion === 'object' && accion !== null ? String((accion as Record<string, unknown>).accion ?? '') : ''
      if (que === 'exportar' && !politica.exportar) throw new UsageError('«primecut_acciones»: exportar no está permitido en esta sesión.')
    }
  }
  const extra = new Set(regla.escribe?.(datos) ?? [])
  if (nombre === 'primecut_acciones') extra.add('archivo')
  try {
    return comprobarDatos(datos, { salida: politica.salida, lectura: politica.lectura, escribe: (clave) => DATOS_ESCRITURA.has(clave) || extra.has(clave) }) as Record<string, unknown>
  } catch (e) {
    if (e instanceof RutaProhibida) throw new UsageError(e.message)
    throw e
  }
}

const objeto = (v: unknown): Record<string, unknown> | undefined => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)

/**
 * Los datos tal como llegan del modelo, corregidos antes de que Pi los compruebe contra el
 * esquema: así valen los mismos descuidos que en el servidor MCP (otras mayúsculas, un número
 * escrito como texto, un JSON dentro de un texto) y, si algo no se entiende, el modelo recibe el
 * mensaje de Prime Cut Pro. Lanza si no se puede corregir.
 */
export function ajustar(nombre: string, crudo: unknown): Record<string, unknown> {
  const dado = objeto(crudo)
  // Sin datos puede ser que el JSON llegara roto: lo explica la comprobación de Pi.
  if (dado && !Object.keys(dado).length) return dado
  if (nombre === TERMINAR) return { resumen: typeof dado?.resumen === 'string' ? dado.resumen : '' }
  if (nombre === PREGUNTAR) return { mensaje: typeof dado?.mensaje === 'string' ? dado.mensaje : '', sugerencias: (Array.isArray(dado?.sugerencias) ? (dado.sugerencias as unknown[]) : []).filter((s): s is string => typeof s === 'string') }
  if (nombre === GATE) {
    if (typeof dado?.datos !== 'string') return dado ?? {}
    try {
      return { ...dado, datos: JSON.parse(dado.datos) as unknown }
    } catch {
      throw new UsageError('«datos» tiene que ser un objeto JSON.')
    }
  }
  const tool = TOOLS.find((t) => t.name === nombre)
  return tool ? tidy(tool, crudo) : (dado ?? {})
}

/** La orden puerta, con la lista recortada a lo permitido. */
function puerta(crudo: unknown, contexto: Contexto): Ejecucion {
  const d = typeof crudo === 'object' && crudo !== null && !Array.isArray(crudo) ? (crudo as Record<string, unknown>) : {}
  const lista = permitidas(contexto.politica)
  if (d.orden === undefined || d.orden === '') {
    const ordenes = lista.map((t) => ({ nombre: t.name, linea: lineOf(t) }))
    return { herramienta: GATE, datos: d, resultado: { total: ordenes.length, ordenes }, texto: textoDe({ total: ordenes.length, ordenes }), imagenes: [], imagenesSinVer: [], error: false }
  }
  if (typeof d.orden !== 'string') return fallo(GATE, d, '«orden» tiene que ser el nombre de una orden.')
  let nombre: string
  try {
    nombre = resolveTool(d.orden, TOOLS.map((t) => t.name))
  } catch (e) {
    return fallo(GATE, d, (e as Error).message)
  }
  if (nombre === GATE) return fallo(GATE, d, 'La puerta no se llama a sí misma: di el nombre de otra orden.')
  if (!permitida(nombre, contexto.politica)) return fallo(GATE, d, `«${nombre}» no está disponible en esta sesión del harness.`)
  // Quien pide el detalle a veces lo mete dentro de «datos» ({detalle: true}): se entiende igual.
  const datos = typeof d.datos === 'object' && d.datos !== null && !Array.isArray(d.datos) ? (d.datos as Record<string, unknown>) : undefined
  const soloDetalle = datos !== undefined && Object.keys(datos).length === 1 && datos.detalle === true
  if (d.datos === undefined || d.detalle === true || soloDetalle) {
    const detalle = referenceOf(lista, nombre)
    return { herramienta: GATE, datos: d, resultado: { orden: nombre }, texto: textoDe({ orden: nombre, detalle }), imagenes: [], imagenesSinVer: [], error: false }
  }
  return ejecutar(nombre, d.datos, contexto, false)
}

/** Ejecuta una orden pedida por el modelo. Nunca lanza: los fallos vuelven como texto para que corrija. */
export function ejecutar(nombrePedido: string, crudo: unknown, contexto: Contexto, conPuerta = true): Ejecucion {
  let nombre: string
  try {
    nombre = resolveTool(nombrePedido, [...TOOLS.map((t) => t.name), ...PROPIAS])
  } catch (e) {
    return fallo(nombrePedido, {}, (e as Error).message)
  }
  if (nombre === GATE) return conPuerta ? puerta(crudo, contexto) : fallo(GATE, {}, 'La puerta no se llama a sí misma.')
  let datos: Record<string, unknown>
  try {
    datos = prepararDatos(nombre, crudo, contexto.politica)
  } catch (e) {
    return fallo(nombre, {}, e instanceof UsageError ? e.message : `Error: ${(e as Error).message}`)
  }
  // Las órdenes largas no pasan del tiempo que le queda a la sesión.
  const tool = TOOLS.find((t) => t.name === nombre)
  if (tool && 'minutos' in tool.properties) {
    const pedido = typeof datos.minutos === 'number' ? datos.minutos : 60
    datos.minutos = Math.max(1, Math.min(pedido, Math.ceil(contexto.minutosRestantes)))
  }
  let resultado: unknown
  try {
    resultado = call(nombre, datos)
  } catch (e) {
    return fallo(nombre, datos, e instanceof UsageError ? e.message : `Error: ${(e as Error).message}`)
  }
  const rutas = rutasDeImagenes(resultado)
  const imagenes: Imagen[] = []
  const sinVer: string[] = []
  for (const ruta of rutas) {
    const leida = contexto.veImagenes && imagenes.length < MAX_IMAGENES ? leerImagen(ruta) : undefined
    if (leida) imagenes.push(leida)
    else sinVer.push(ruta)
  }
  let texto = textoDe(resultado)
  if (sinVer.length) {
    texto += contexto.veImagenes
      ? `\n[${sinVer.length} imagen(es) no se adjuntan (máximo ${MAX_IMAGENES} por resultado o no se pudieron leer): ${sinVer.join(', ')}]`
      : `\n[Este modelo no recibe imágenes: ${sinVer.length} imagen(es) quedaron en ${sinVer.join(', ')}. No puedes verlas; dilo en el resumen.]`
  }
  return { herramienta: nombre, datos, resultado, texto, imagenes, imagenesSinVer: sinVer, error: false }
}

/** El nombre de la orden aunque venga con otras mayúsculas o sin «primecut_»; si no se reconoce, tal cual. */
export function resolverNombre(nombre: string): string {
  try {
    return resolveTool(nombre, [...TOOLS.map((t) => t.name), ...PROPIAS])
  } catch {
    // Un nombre desconocido se queda como vino: ejecutar() le explicará al modelo qué hay.
    return nombre
  }
}

/** La carpeta de sonidos de la persona: se puede leer (para poner un sonido suyo), no escribir. */
export const carpetasDeLectura = (): string[] => [soundFolder()]
