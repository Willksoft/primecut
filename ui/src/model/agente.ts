/**
 * La pantalla «Agente», sin navegador: lee los eventos del harness (agent/harness) que llegan de la
 * aplicación, los convierte en la bitácora que ve la persona (frases cortas, no órdenes) y saca del
 * proyecto que se va montando las filas del timeline pequeño.
 */
import { parse, restore } from './project.ts'
import { type Item } from './connected.ts'
import { duration, length, type Clip } from './timeline.ts'

export interface ResumenAgente {
  estado: 'terminado' | 'incompleto' | 'cancelado' | 'error'
  motivo: string
  proyecto: string
  existeProyecto: boolean
  segundos: number
  costeUsd: number
  resumenDelModelo?: string
  revision: { aprobado: boolean; pendientes: string[] } | null
}

export type EventoAgente =
  | { tipo: 'inicio'; proyecto: string; modelo: string }
  | { tipo: 'paso'; paso: number; maximo: number }
  | { tipo: 'modelo'; texto: string }
  | { tipo: 'correccion'; texto: string }
  | { tipo: 'resultado'; herramienta: string; ok: boolean; texto: string; urls: string[] }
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
  if (estado !== 'terminado' && estado !== 'incompleto' && estado !== 'cancelado' && estado !== 'error') return null
  const revision = objeto(r.revision)
  return {
    estado,
    motivo: texto(r.motivo),
    proyecto: texto(r.proyecto),
    existeProyecto: r.existeProyecto === true,
    segundos: numero(r.segundos),
    costeUsd: numero(r.costeUsd),
    ...(typeof r.resumenDelModelo === 'string' && r.resumenDelModelo ? { resumenDelModelo: r.resumenDelModelo } : {}),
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
    case 'resultado':
      return { tipo: 'resultado', herramienta: texto(e.herramienta), ok: e.ok === true, texto: texto(e.texto), urls: textos(e.urls) }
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
  primecut_exportar: 'Exportó el video',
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

function lineaDe(r: Registro): Linea | undefined {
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
      const dicho = FRASES[e.herramienta]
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
  for (const r of registros) {
    const linea = lineaDe(r)
    if (!linea) continue
    const ultima = lineas.at(-1)
    if (ultima && ultima.texto === linea.texto && ultima.tipo === linea.tipo && linea.tipo !== 'tu') {
      ultima.veces = (ultima.veces ?? 1) + 1
      if (linea.imagenes) ultima.imagenes = linea.imagenes
      continue
    }
    lineas.push(linea)
  }
  if (trabajando) {
    const dicho = [...registros].reverse().find((r) => r.evento.tipo === 'modelo' && r.evento.texto.trim())
    const ultimo = registros.at(-1)
    const ahora = dicho?.evento.tipo === 'modelo' ? frase(dicho.evento.texto) : 'Pensando'
    lineas.push({ en: ultimo?.en ?? 0, texto: ahora, tipo: 'ahora' })
  }
  return lineas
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

// ---------- El timeline pequeño ----------

export interface Caja {
  de: number
  a: number
  nombre: string
}

export interface Fila {
  nombre: 'Textos' | 'Elementos' | 'Video' | 'Sonido'
  cajas: Caja[]
}

const AUDIO = /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i
const IMAGEN = /\.(png|jpe?g|webp|gif|svg|bmp)$/i

/** Las filas del timeline pequeño a partir de un proyecto; null si no se puede leer. */
export function filas(datos: unknown): { filas: Fila[]; total: number } | null {
  let built: { clips: Clip[]; items: Item[] }
  let media: string[]
  try {
    const file = parse(datos)
    media = file.media
    built = restore(file, file.media)
  } catch {
    // Un proyecto a medio escribir o de otra versión: el timeline pequeño se queda como estaba.
    return null
  }
  const nombreDe = (c: Clip) => c.name?.trim() || c.title?.text?.trim().split('\n')[0] || (c.mediaId.split(/[\\/]/).pop() ?? '')
  const caja = (c: Clip, de: number): Caja => ({ de, a: de + length(c), nombre: nombreDe(c) })
  const out: Record<Fila['nombre'], Caja[]> = { Textos: [], Elementos: [], Video: [], Sonido: [] }
  let principal = 0
  for (const c of built.clips) {
    // El fondo por defecto (sin archivo) no es nada que enseñar.
    if (media.includes(c.mediaId)) out[AUDIO.test(c.mediaId) ? 'Sonido' : 'Video'].push(caja(c, principal))
    principal += length(c)
  }
  for (const it of built.items) {
    // Lo que no es texto ni archivo (cambios de escena, destellos, capas de ajuste) va con los elementos.
    const archivo = media.includes(it.mediaId)
    const fila: Fila['nombre'] = it.title ? (it.title.shape || it.title.graphic ? 'Elementos' : 'Textos') : !archivo || IMAGEN.test(it.mediaId) ? 'Elementos' : AUDIO.test(it.mediaId) ? 'Sonido' : 'Video'
    out[fila].push(caja(it, it.at))
  }
  const todas = Object.values(out).flat()
  const total = Math.max(duration(built.clips), ...todas.map((c) => c.a), 1)
  return { filas: (['Textos', 'Elementos', 'Video', 'Sonido'] as const).map((nombre) => ({ nombre, cajas: out[nombre].sort((a, b) => a.de - b.de) })), total }
}
