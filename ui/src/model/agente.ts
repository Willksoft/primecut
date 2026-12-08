/**
 * La pantalla «Agente», sin navegador: lee los eventos del harness (agent/harness) que llegan de la
 * aplicación, los convierte en la bitácora que ve la persona (frases cortas, no órdenes) y prepara el
 * proyecto que se va montando para dibujarlo como el timeline del editor.
 */
import { parse, restore } from './project.ts'
import { duration, length } from './timeline.ts'

export interface ResumenAgente {
  /** «pregunta»: no montó nada; contestó con preguntas y sugerencias y espera a la persona. */
  estado: 'terminado' | 'pregunta' | 'incompleto' | 'cancelado' | 'error'
  motivo: string
  proyecto: string
  existeProyecto: boolean
  segundos: number
  costeUsd: number
  resumenDelModelo?: string
  /** Con «pregunta»: encargos que se eligen con un clic. */
  sugerencias?: string[]
  revision: { aprobado: boolean; pendientes: string[] } | null
}

export type EventoAgente =
  | { tipo: 'inicio'; proyecto: string; modelo: string }
  | { tipo: 'paso'; paso: number; maximo: number }
  | { tipo: 'modelo'; texto: string }
  | { tipo: 'correccion'; texto: string }
  /** Lo que pide una orden (datos en JSON, recortados): para decir en la bitácora qué hace en concreto. */
  | { tipo: 'llamada'; id: string; herramienta: string; datos: string }
  | { tipo: 'resultado'; id?: string; herramienta: string; ok: boolean; texto: string; urls: string[] }
  | { tipo: 'cambio'; proyecto: string; datos?: unknown }
  | { tipo: 'aviso'; texto: string }
  | { tipo: 'reintento'; motivo: string }
  | { tipo: 'tokens'; total: number }
  | { tipo: 'fin'; resumen: ResumenAgente }
  /** El proceso se cerró sin entregar (lo añade la aplicación). */
  | { tipo: 'salida'; codigo: number; error: string }

const objeto = (v: unknown): Record<string, unknown> | undefined => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)
const texto = (v: unknown): string => (typeof v === 'string' ? v : '')
const numero = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const textos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

function leerResumen(v: unknown): ResumenAgente | null {
  const r = objeto(v)
  if (!r) return null
  const estado = r.estado
  if (estado !== 'terminado' && estado !== 'pregunta' && estado !== 'incompleto' && estado !== 'cancelado' && estado !== 'error') return null
  const revision = objeto(r.revision)
  const sugerencias = textos(r.sugerencias).filter((s) => s.trim())
  return {
    estado,
    motivo: texto(r.motivo),
    proyecto: texto(r.proyecto),
    existeProyecto: r.existeProyecto === true,
    segundos: numero(r.segundos),
    costeUsd: numero(r.costeUsd),
    ...(typeof r.resumenDelModelo === 'string' && r.resumenDelModelo ? { resumenDelModelo: r.resumenDelModelo } : {}),
    ...(sugerencias.length ? { sugerencias } : {}),
    revision: revision ? { aprobado: revision.aprobado === true, pendientes: textos(revision.pendientes) } : null,
  }
}

/** Lo que llega de la aplicación, comprobado; null si no es un evento que se entienda. */
export function leerEvento(v: unknown): EventoAgente | null {
  const e = objeto(v)
  switch (e?.tipo) {
    case 'inicio':
      return { tipo: 'inicio', proyecto: texto(e.proyecto), modelo: texto(e.modelo) }
    case 'paso':
      return { tipo: 'paso', paso: numero(e.paso), maximo: numero(e.maximo) }
    case 'modelo':
    case 'correccion':
    case 'aviso':
      return { tipo: e.tipo, texto: texto(e.texto) }
    case 'llamada':
      // Lo breve (un JSON entero con lo que sirve para la frase) si viene; si no, los datos, que pueden ir recortados.
      return { tipo: 'llamada', id: texto(e.id), herramienta: texto(e.herramienta), datos: (texto(e.breve) || texto(e.datos)).slice(0, 2000) }
    case 'resultado':
      return {
        tipo: 'resultado',
        ...(typeof e.id === 'string' && e.id ? { id: e.id } : {}),
        herramienta: texto(e.herramienta),
        ok: e.ok === true,
        texto: texto(e.texto),
        urls: textos(e.urls),
      }
    case 'cambio':
      return { tipo: 'cambio', proyecto: texto(e.proyecto), ...(e.datos !== undefined ? { datos: e.datos } : {}) }
    case 'reintento':
      return { tipo: 'reintento', motivo: texto(e.motivo) }
    case 'tokens':
      return { tipo: 'tokens', total: numero(e.total) }
    case 'fin': {
      const resumen = leerResumen(e.resumen)
      return resumen ? { tipo: 'fin', resumen } : null
    }
    case 'salida':
      return { tipo: 'salida', codigo: numero(e.codigo), error: texto(e.error) }
    default:
      return null
  }
}

/** Lo que hizo cada orden, dicho para la persona. Las que no están aquí no se enseñan. */
const FRASES: Record<string, string> = {
  primecut_guia: 'Leyó la guía',
  primecut_diagnostico: 'Comprobó la aplicación',
  primecut_catalogo: 'Buscó en el catálogo',
  primecut_muestrario: 'Miró el muestrario',
  primecut_plantillas: 'Miró las plantillas',
  primecut_pieza: 'Miró cómo es una pieza',
  primecut_desde_plantilla: 'Partió de una plantilla',
  primecut_borrador: 'Hizo un borrador',
  primecut_nuevo: 'Creó el proyecto',
  primecut_capas: 'Montó capas',
  primecut_agregar_texto: 'Puso un texto',
  primecut_agregar_pieza: 'Puso una pieza',
  primecut_agregar_medio: 'Puso tu material',
  primecut_crear_pieza: 'Creó una pieza nueva',
  primecut_cambiar: 'Ajustó capas',
  primecut_quitar: 'Quitó capas',
  primecut_duracion: 'Ajustó la duración',
  primecut_logo: 'Puso el logo',
  primecut_marca: 'Aplicó la marca',
  primecut_escenas: 'Ordenó las escenas',
  primecut_organizar: 'Ordenó las capas',
  primecut_variantes: 'Probó variantes',
  primecut_ver: 'Leyó el proyecto',
  primecut_ver_cuadros: 'Miró cómo queda',
  primecut_comparar: 'Lo comparó con la referencia',
  primecut_fidelidad: 'Midió el parecido con la referencia',
  primecut_analizar_video: 'Estudió la referencia',
  primecut_cuadros_video: 'Miró la referencia',
  primecut_referencia: 'Estudió la referencia',
  primecut_estudiar: 'Estudió la referencia',
  primecut_audio_del_video: 'Sacó el audio de la referencia',
  primecut_acciones: 'Usó una acción de la aplicación',
  primecut_biblioteca: 'Buscó sonidos',
  primecut_quitar_fondo: 'Quitó un fondo',
  primecut_logo_sin_fondo: 'Limpió el fondo del logo',
  primecut_exportar: 'Exportó el video',
}

/** Lo que está haciendo mientras una orden corre, en gerundio. */
const HACIENDO: Record<string, string> = {
  primecut_guia: 'Leyendo la guía',
  primecut_catalogo: 'Buscando en el catálogo',
  primecut_muestrario: 'Mirando el muestrario',
  primecut_nuevo: 'Creando el proyecto',
  primecut_capas: 'Montando capas',
  primecut_agregar_texto: 'Poniendo un texto',
  primecut_agregar_pieza: 'Poniendo una pieza',
  primecut_agregar_medio: 'Poniendo tu material',
  primecut_crear_pieza: 'Creando una pieza nueva',
  primecut_ver: 'Leyendo el proyecto',
  primecut_ver_cuadros: 'Mirando cómo queda',
  primecut_revisar: 'Revisando el video',
  primecut_comparar: 'Comparando con la referencia',
  primecut_logo_sin_fondo: 'Quitando el fondo del logo',
  primecut_quitar_fondo: 'Quitando un fondo',
  primecut_exportar: 'Exportando',
}

const objetoDe = (json: string): Record<string, unknown> | undefined => {
  try {
    return objeto(JSON.parse(json))
  } catch {
    // Los datos llegan recortados: si el JSON quedó a medias, la frase va sin detalle.
    return undefined
  }
}

/** «primecut_mas» con «orden» es esa orden con sus «datos». */
function ordenReal(herramienta: string, datos: Record<string, unknown> | undefined): { nombre: string; datos: Record<string, unknown> | undefined } {
  if (herramienta !== 'primecut_mas' || typeof datos?.orden !== 'string') return { nombre: herramienta, datos }
  return { nombre: datos.orden.startsWith('primecut_') ? datos.orden : `primecut_${datos.orden}`, datos: objeto(datos.datos) }
}

const comillas = (t: string, largo = 32) => `«${frase(t, largo).replace(/[.!?]$/, '')}»`

/** Una capa de primecut_capas dicha en pocas palabras: «el texto «Hola»», «la pieza pn-logo», «un fondo». */
function capaDicha(c: Record<string, unknown>): string | undefined {
  if (typeof c.texto === 'string' && c.texto.trim()) return comillas(c.texto)
  if (typeof c.pieza === 'string') return `la pieza ${c.pieza}`
  if (c.pista === 'principal') return 'el fondo'
  if (c.tipo === 'forma') return typeof c.forma === 'string' && c.forma.startsWith('icon-') ? 'un icono' : 'una forma'
  if (c.tipo === 'foto' || c.tipo === 'video') return 'tu material'
  if (c.tipo === 'sonido') return 'un sonido'
  if (c.tipo === 'ajuste') return 'un ajuste de color o efecto'
  return undefined
}

/** El detalle de lo que hizo una orden con sus datos, o undefined si no hay nada que añadir. */
export function detalle(herramienta: string, json: string): string | undefined {
  const { nombre, datos: d } = ordenReal(herramienta, objetoDe(json))
  if (!d) return undefined
  switch (nombre) {
    case 'primecut_guia':
      return typeof d.tema === 'string' ? `Leyó la guía de ${d.tema}` : undefined
    case 'primecut_catalogo':
    case 'primecut_muestrario': {
      const que = typeof d.que === 'string' ? d.que : ''
      const busca = typeof d.buscar === 'string' ? d.buscar : ''
      if (busca) return `Buscó ${comillas(busca, 28)}${que ? ` en ${que}` : ''}`
      return que ? `${nombre === 'primecut_muestrario' ? 'Miró el muestrario de' : 'Miró en el catálogo'} ${que}` : undefined
    }
    case 'primecut_capas': {
      const capas = Array.isArray(d.capas) ? (d.capas as unknown[]).map(objeto).filter((c): c is Record<string, unknown> => Boolean(c)) : []
      if (!capas.length) return undefined
      const nuevas = capas.filter((c) => c.editar === undefined && c.principal === undefined && c.capa === undefined)
      const dichas = [...new Set(nuevas.map(capaDicha).filter((t): t is string => Boolean(t)))]
      if (!nuevas.length) return capas.length === 1 ? 'Ajustó una capa' : `Ajustó ${capas.length} capas`
      const lista = dichas.slice(0, 2).join(' y ')
      return nuevas.length === 1 ? `Puso ${lista || 'una capa'}` : `Montó ${nuevas.length} capas${lista ? `: ${lista}${dichas.length > 2 ? '…' : ''}` : ''}`
    }
    case 'primecut_agregar_texto':
      return typeof d.texto === 'string' ? `Puso el texto ${comillas(d.texto)}` : undefined
    case 'primecut_agregar_pieza':
      return typeof d.tipo === 'string' ? `Puso la pieza ${d.tipo}` : typeof d.pieza === 'string' ? `Puso la pieza ${d.pieza}` : undefined
    case 'primecut_nuevo':
      return typeof d.formato === 'string' ? `Creó el proyecto en ${d.formato}` : undefined
    case 'primecut_ver_cuadros': {
      const s = Array.isArray(d.segundos) ? (d.segundos as unknown[]).filter((x): x is number => typeof x === 'number') : []
      return s.length ? `Miró cómo queda en ${s.slice(0, 4).map((x) => `${Math.round(x * 10) / 10} s`).join(', ')}` : undefined
    }
    case 'primecut_duracion':
      return typeof d.segundos === 'number' ? `Dejó el video en ${d.segundos} s` : undefined
    default:
      return undefined
  }
}

export type TipoLinea = 'hecho' | 'aviso' | 'bien' | 'tu' | 'ahora' | 'error'

export interface Linea {
  /** Milisegundos desde que empezó el encargo. */
  en: number
  texto: string
  tipo: TipoLinea
  /** Las imágenes que miró, si las hay. */
  imagenes?: string[]
  veces?: number
}

export interface Registro {
  evento: EventoAgente
  /** Milisegundos desde que empezó el encargo. */
  en: number
}

/** La primera frase de un texto, corta. */
export function frase(t: string, largo = 90): string {
  const limpio = t.replace(/\s+/g, ' ').trim()
  const primera = /^(.+?[.!?])(\s|$)/.exec(limpio)?.[1] ?? limpio
  return primera.length > largo ? `${primera.slice(0, largo - 1).trimEnd()}…` : primera
}

/** Lo primero que pide arreglar una revisión (de su resultado, que llega como JSON recortado). */
function primerHallazgo(t: string): string | undefined {
  const que = /"que":"((?:[^"\\]|\\.)*)"/.exec(t)?.[1]
  return que ? frase(que.replace(/\\"/g, '"'), 80) : undefined
}

type Pedidos = Map<string, { herramienta: string; datos: string }>

function lineaDe(r: Registro, pedidos: Pedidos): Linea | undefined {
  const e = r.evento
  switch (e.tipo) {
    case 'correccion':
      return { en: r.en, texto: `Tú: ${frase(e.texto, 140)}`, tipo: 'tu' }
    case 'resultado': {
      if (!e.ok) return undefined
      if (e.herramienta === 'primecut_revisar') {
        if (/"aprobado":\s*true/.test(e.texto)) return { en: r.en, texto: 'Revisión aprobada', tipo: 'bien' }
        const que = primerHallazgo(e.texto)
        return { en: r.en, texto: que ? `Revisión: ${que}` : 'La revisión pide cambios', tipo: 'aviso' }
      }
      // Con lo que pidió la orden, la frase dice qué hizo en concreto; sin eso, la frase de siempre.
      const pedido = e.id ? pedidos.get(e.id) : undefined
      const dicho = (pedido && FRASES[e.herramienta] ? detalle(pedido.herramienta, pedido.datos) : undefined) ?? FRASES[e.herramienta]
      if (!dicho) return undefined
      return { en: r.en, texto: dicho, tipo: 'hecho', ...(e.urls.length ? { imagenes: e.urls } : {}) }
    }
    case 'aviso':
      if (/^Queda poco/.test(e.texto)) return { en: r.en, texto: 'Queda poco tiempo: va cerrando', tipo: 'aviso' }
      if (/ya tenía/.test(e.texto)) return { en: r.en, texto: frase(e.texto, 120), tipo: 'hecho' }
      return undefined
    case 'reintento':
      return { en: r.en, texto: 'La conexión falló: reintentando', tipo: 'aviso' }
    case 'fin': {
      const s = e.resumen
      // Lo que pregunta sale como su mensaje, en la conversación: no es un paso de la bitácora.
      if (s.estado === 'pregunta') return undefined
      if (s.estado === 'terminado') return { en: r.en, texto: 'Listo y revisado', tipo: 'bien' }
      if (s.estado === 'cancelado') return { en: r.en, texto: 'Parado', tipo: 'aviso' }
      return { en: r.en, texto: `${s.estado === 'error' ? 'Error' : 'Se paró sin terminar'}: ${frase(s.motivo, 140)}`, tipo: s.estado === 'error' ? 'error' : 'aviso' }
    }
    case 'salida':
      return { en: r.en, texto: `El agente se cerró: ${frase(e.error, 160)}`, tipo: 'error' }
    default:
      return undefined
  }
}

/**
 * La bitácora de un encargo: una línea por cosa hecha (las repetidas seguidas se juntan) y, si
 * sigue trabajando, al final lo que dice que va a hacer ahora.
 */
export function bitacora(registros: readonly Registro[], trabajando: boolean): Linea[] {
  const lineas: Linea[] = []
  const pedidos: Pedidos = new Map()
  for (const r of registros) {
    if (r.evento.tipo === 'llamada') pedidos.set(r.evento.id, { herramienta: r.evento.herramienta, datos: r.evento.datos })
    const linea = lineaDe(r, pedidos)
    if (!linea) continue
    const ultima = lineas.at(-1)
    if (ultima && ultima.texto === linea.texto && ultima.tipo === linea.tipo && linea.tipo !== 'tu') {
      ultima.veces = (ultima.veces ?? 1) + 1
      if (linea.imagenes) ultima.imagenes = linea.imagenes
      continue
    }
    lineas.push(linea)
  }
  if (trabajando) lineas.push({ en: registros.at(-1)?.en ?? 0, texto: ahora(registros, lineas.at(-1)?.texto), tipo: 'ahora' })
  return lineas
}

/**
 * Lo que hace en este momento: la orden que está corriendo (en gerundio) o, si está pensando, lo que dijo que
 * iba a hacer, pero solo si lo dijo después de lo último hecho (si no, repetiría la línea de encima).
 */
function ahora(registros: readonly Registro[], ultimaLinea: string | undefined): string {
  const corriendo = new Map<string, string>()
  let dicho: string | undefined
  for (const r of registros) {
    const e = r.evento
    if (e.tipo === 'llamada') corriendo.set(e.id, ordenReal(e.herramienta, objetoDe(e.datos)).nombre)
    else if (e.tipo === 'resultado') {
      if (e.id) corriendo.delete(e.id)
      else corriendo.clear()
      dicho = undefined
    } else if (e.tipo === 'modelo' && e.texto.trim()) dicho = frase(e.texto)
  }
  const orden = [...corriendo.values()].at(-1)
  if (orden) return HACIENDO[orden] ?? 'Trabajando'
  const limpio = dicho?.replace(/[.…]+$/, '')
  if (limpio && limpio.toLowerCase() !== ultimaLinea?.toLowerCase()) return dicho!
  return registros.some((r) => r.evento.tipo === 'resultado') ? 'Pensando el siguiente paso' : 'Pensando'
}

/** Las imágenes más recientes que miró el agente. */
export function ultimasImagenes(registros: readonly Registro[]): string[] {
  for (let i = registros.length - 1; i >= 0; i--) {
    const e = registros[i].evento
    if (e.tipo === 'resultado' && e.urls.length) return e.urls
  }
  return []
}

/** «3:10». */
export function reloj(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// ---------- El timeline del agente ----------

const SONIDO = /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i

/** Es un sonido, por su extensión: del proyecto del agente solo se sabe la ruta de lo que no está abierto. */
export const esSonido = (ruta: string): boolean => SONIDO.test(ruta)

/**
 * El proyecto que va montando el agente, listo para dibujarlo como el timeline del editor (AgentTimeline.tsx); null
 * si no se puede leer. `idDe` cambia la ruta de cada archivo por el del que ya está abierto, para enseñar sus imágenes
 * y sus ondas; sin él, cada archivo se queda con su ruta.
 */
export function montaje(datos: unknown, idDe: (ruta: string) => string = (ruta) => ruta): (ReturnType<typeof restore> & { total: number }) | null {
  try {
    const file = parse(datos)
    const hecho = restore(file, file.media.map(idDe))
    // Lo que dura: la principal o, si algo conectado acaba después, hasta ahí.
    const total = Math.max(duration(hecho.clips), ...hecho.items.map((it) => it.at + length(it)), 1)
    return { ...hecho, total }
  } catch {
    // Un proyecto a medio escribir o de otra versión: el timeline del agente se queda vacío.
    return null
  }
}