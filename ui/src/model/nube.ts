/**
 * El documento que comparten varias personas por Google Drive (un tablero, o los datos de un proyecto: turno, versión y
 * medios). No hay servidor que ordene los cambios, así que se juntan aquí: cada campo lleva cuándo y quién lo puso y gana
 * el último. Juntar dos copias da lo mismo en cualquier orden y las veces que sea: si dos personas escriben a la vez, la
 * que se pisó vuelve a poner lo suyo en la siguiente vuelta y no se pierde nada.
 */

export type Valor = string | number | boolean | null | Valor[] | { [clave: string]: Valor }
/** Lo que vale un campo, cuándo se puso (ms) y quién. */
export type Sello = [valor: Valor, marca: number, quien: string]
export type Fila = Record<string, Sello>

export interface Persona {
  id: string
  nombre: string
  correo: string
  foto?: string | null
}

/** Una línea del historial: quién hizo qué y cuándo. El texto se escribe al enseñarlo, en el idioma de quien mira. */
export interface Cambio {
  id: string
  en: number
  quien: string
  nombre: string
  que: string
  sobre?: string
  de?: string
  a?: string
  /** Capas añadidas, quitadas y cambiadas de un proyecto. */
  cuenta?: [number, number, number]
}

export interface Documento {
  v: 1
  id: string
  clase: 'tablero' | 'proyecto' | 'espacio'
  filas: Record<string, Fila>
  historial: Cambio[]
}

const HISTORIAL = 400

export const nuevoId = (): string => crypto.randomUUID().replace(/-/g, '').slice(0, 16)

export const documentoNuevo = (clase: Documento['clase'], id = nuevoId()): Documento => ({ v: 1, id, clase, filas: {}, historial: [] })

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Lee un documento que llega de fuera; null si no es uno. Lo que no se entiende se deja fuera. */
export function leerDocumento(dato: unknown): Documento | null {
  if (!esObjeto(dato) || dato.v !== 1 || typeof dato.id !== 'string' || !esObjeto(dato.filas)) return null
  if (dato.clase !== 'tablero' && dato.clase !== 'proyecto' && dato.clase !== 'espacio') return null
  const filas: Record<string, Fila> = {}
  for (const [id, fila] of Object.entries(dato.filas)) {
    if (!esObjeto(fila)) continue
    const buenos = Object.entries(fila).filter((c): c is [string, Sello] => Array.isArray(c[1]) && c[1].length === 3 && typeof c[1][1] === 'number' && Number.isFinite(c[1][1]) && typeof c[1][2] === 'string')
    if (buenos.length) filas[id] = Object.fromEntries(buenos)
  }
  const historial = (Array.isArray(dato.historial) ? dato.historial : []).filter(
    (c: unknown): c is Cambio => esObjeto(c) && typeof c.id === 'string' && typeof c.en === 'number' && typeof c.quien === 'string' && typeof c.nombre === 'string' && typeof c.que === 'string',
  )
  return { v: 1, id: dato.id, clase: dato.clase, filas, historial }
}

/** El más nuevo de dos; a igual momento, siempre el mismo en los dos equipos. */
function gana(a: Sello, b: Sello): Sello {
  if (a[1] !== b[1]) return a[1] > b[1] ? a : b
  if (a[2] !== b[2]) return a[2] > b[2] ? a : b
  return JSON.stringify(a[0]) >= JSON.stringify(b[0]) ? a : b
}

function juntarHistorial(a: Cambio[], b: Cambio[]): Cambio[] {
  const todos = new Map(a.map((c) => [c.id, c]))
  for (const c of b) {
    const mio = todos.get(c.id)
    if (!mio || c.en > mio.en || (c.en === mio.en && JSON.stringify(c) > JSON.stringify(mio))) todos.set(c.id, c)
  }
  return [...todos.values()].sort((x, y) => y.en - x.en || (x.id < y.id ? 1 : -1)).slice(0, HISTORIAL)
}

/** Junta dos copias del mismo documento. */
export function fusionar(a: Documento, b: Documento): Documento {
  const filas: Record<string, Fila> = { ...a.filas }
  for (const [id, fila] of Object.entries(b.filas)) {
    const mia = filas[id]
    if (!mia) {
      filas[id] = fila
      continue
    }
    const junta: Fila = { ...mia }
    for (const [campo, sello] of Object.entries(fila)) junta[campo] = junta[campo] ? gana(junta[campo], sello) : sello
    filas[id] = junta
  }
  return { ...a, filas, historial: juntarHistorial(a.historial, b.historial) }
}

const ordenado = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(ordenado) : esObjeto(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenado(v[k])])) : v

/** Si dos copias dicen lo mismo (sin mirar el orden en que se escribieron). */
export const iguales = (a: Documento, b: Documento): boolean => JSON.stringify(ordenado([a.filas, a.historial])) === JSON.stringify(ordenado([b.filas, b.historial]))

/** Pone unos campos de una fila. La marca nunca va hacia atrás aunque el reloj de este equipo vaya retrasado. */
export function poner(doc: Documento, fila: string, campos: Record<string, Valor>, quien: string, ahora: number): Documento {
  const antes = doc.filas[fila] ?? {}
  const nueva: Fila = { ...antes }
  for (const [campo, valor] of Object.entries(campos)) nueva[campo] = [valor, Math.max(ahora, (antes[campo]?.[1] ?? 0) + 1), quien]
  return { ...doc, filas: { ...doc.filas, [fila]: nueva } }
}

export const valorDe = (doc: Documento, fila: string, campo: string): Valor | undefined => doc.filas[fila]?.[campo]?.[0]
export const textoDe = (doc: Documento, fila: string, campo: string): string => {
  const v = valorDe(doc, fila, campo)
  return typeof v === 'string' ? v : ''
}

/** Las filas de una clase («tarjeta:…») que no se han quitado, sin su prefijo. */
export const filasDe = (doc: Documento, clase: string): [id: string, fila: Fila][] =>
  Object.entries(doc.filas).flatMap(([id, fila]) => (id.startsWith(`${clase}:`) && fila.fuera?.[0] !== true ? [[id.slice(clase.length + 1), fila] as [string, Fila]] : []))

/** Seguidos y de la misma persona sobre lo mismo, los cambios se cuentan en una sola línea. */
export const SEGUIDOS = 10 * 60_000

export function apuntar(doc: Documento, persona: Persona, cambio: Omit<Cambio, 'id' | 'en' | 'quien' | 'nombre'>, ahora: number): Documento {
  const ultimo = doc.historial[0]
  const sigue = ultimo && ultimo.quien === persona.id && ultimo.que === cambio.que && ultimo.sobre === cambio.sobre && ahora - ultimo.en < SEGUIDOS
  const linea: Cambio = {
    ...cambio,
    id: sigue ? ultimo.id : nuevoId(),
    en: Math.max(ahora, (ultimo?.en ?? 0) + 1),
    quien: persona.id,
    nombre: persona.nombre,
    ...(sigue && ultimo.de !== undefined ? { de: ultimo.de } : {}),
    ...(sigue && ultimo.cuenta && cambio.cuenta ? { cuenta: ultimo.cuenta.map((n, i) => n + cambio.cuenta![i]) as [number, number, number] } : {}),
  }
  return { ...doc, historial: [linea, ...(sigue ? doc.historial.slice(1) : doc.historial)].slice(0, HISTORIAL) }
}

export const nombreDe = (doc: Documento): string => textoDe(doc, 'doc', 'nombre')

// ---------- Turnos ----------

/** Lo que dura un turno sin renovarse: si a la persona se le apaga el equipo, queda libre solo. */
export const TURNO = 3 * 60_000
/** Sin tocar nada este tiempo, se deja el turno aunque el proyecto siga abierto. */
export const QUIETO = 8 * 60_000

export interface Turno {
  quien: string
  nombre: string
  hasta: number
}

/** Quién tiene el turno ahora mismo; null si está libre. */
export function turnoDe(doc: Documento, ahora: number): Turno | null {
  const v = valorDe(doc, 'turno', 'de')
  if (!esObjeto(v) || typeof v.quien !== 'string' || typeof v.nombre !== 'string' || typeof v.hasta !== 'number') return null
  return v.hasta > ahora ? { quien: v.quien, nombre: v.nombre, hasta: v.hasta } : null
}

/** Coge o renueva el turno; null si lo tiene otra persona. */
export function tomarTurno(doc: Documento, persona: Persona, ahora: number): Documento | null {
  const turno = turnoDe(doc, ahora)
  if (turno && turno.quien !== persona.id) return null
  return poner(doc, 'turno', { de: { quien: persona.id, nombre: persona.nombre, hasta: ahora + TURNO }, pide: null }, persona.id, ahora)
}

export function soltarTurno(doc: Documento, persona: Persona, ahora: number): Documento {
  return turnoDe(doc, ahora)?.quien === persona.id ? poner(doc, 'turno', { de: null }, persona.id, ahora) : doc
}

/** «Pedir el turno»: a quien edita le sale el aviso. */
export const pedirTurno = (doc: Documento, persona: Persona, ahora: number): Documento =>
  poner(doc, 'turno', { pide: { quien: persona.id, nombre: persona.nombre, en: ahora } }, persona.id, ahora)

export function quienPide(doc: Documento, ahora: number): { quien: string; nombre: string; en: number } | null {
  const v = valorDe(doc, 'turno', 'pide')
  if (!esObjeto(v) || typeof v.quien !== 'string' || typeof v.nombre !== 'string' || typeof v.en !== 'number' || ahora - v.en > TURNO) return null
  return { quien: v.quien, nombre: v.nombre, en: v.en }
}

// ---------- Versiones del proyecto ----------

export interface Version {
  id: string
  numero: number
  /** Las versiones de las que sale, de la más nueva a la más vieja. */
  cadena: string[]
  quien: string
  nombre: string
  en: number
}

export function versionDe(doc: Documento): Version | null {
  const v = valorDe(doc, 'version', 'es')
  if (!esObjeto(v) || typeof v.id !== 'string' || typeof v.numero !== 'number' || typeof v.quien !== 'string' || typeof v.nombre !== 'string' || typeof v.en !== 'number') return null
  return { id: v.id, numero: v.numero, quien: v.quien, nombre: v.nombre, en: v.en, cadena: Array.isArray(v.cadena) ? v.cadena.filter((c): c is string => typeof c === 'string') : [] }
}

export function ponerVersion(doc: Documento, persona: Persona, ahora: number): { doc: Documento; version: Version } {
  const antes = versionDe(doc)
  const version: Version = {
    id: nuevoId(),
    numero: (antes?.numero ?? 0) + 1,
    cadena: antes ? [antes.id, ...antes.cadena].slice(0, 60) : [],
    quien: persona.id,
    nombre: persona.nombre,
    en: ahora,
  }
  return { version, doc: poner(doc, 'version', { es: { ...version } }, persona.id, ahora) }
}

/**
 * Qué toca hacer con el proyecto: nada, subir lo mío, traer lo de los demás, o guardar lo mío aparte antes de traer lo suyo
 * (se tocó a la vez o sin conexión: se quedan las dos versiones).
 */
export function queToca(version: Version | null, base: string | null, pendiente: boolean): 'nada' | 'subir' | 'traer' | 'separar' {
  if (!version || version.id === base) return pendiente ? 'subir' : 'nada'
  if (pendiente) return 'separar'
  // Lo que yo había subido no está entre lo que se usó para hacer la nueva: alguien subió encima a la vez.
  if (base && version.cadena.length < 60 && !version.cadena.includes(base)) return 'separar'
  return 'traer'
}

// ---------- Medios ----------

export interface Medio {
  id: string
  nombre: string
  archivo: string
}

export const mediosDe = (doc: Documento): Medio[] =>
  filasDe(doc, 'medio').flatMap(([id, fila]) => {
    const nombre = fila.nombre?.[0]
    const archivo = fila.archivo?.[0]
    return typeof nombre === 'string' && typeof archivo === 'string' ? [{ id, nombre, archivo }] : []
  })

const nombreDeRuta = (ruta: string) => ruta.split(/[\\/]/).pop() || 'archivo'

/** Cómo se llama en la carpeta compartida cada archivo del proyecto: los que ya tienen nombre lo conservan y los demás no repiten. */
export function repartirMedios(rutas: string[], conocidos: Record<string, string>, usados: string[]): Record<string, string> {
  const todos = { ...conocidos }
  const ocupados = new Set([...usados, ...Object.values(conocidos)].map((n) => n.toLowerCase()))
  for (const ruta of rutas) {
    if (!ruta || todos[ruta]) continue
    const nombre = nombreDeRuta(ruta)
    const punto = nombre.lastIndexOf('.')
    const [cuerpo, extension] = punto > 0 ? [nombre.slice(0, punto), nombre.slice(punto)] : [nombre, '']
    let elegido = nombre
    for (let n = 2; ocupados.has(elegido.toLowerCase()); n++) elegido = `${cuerpo} (${n})${extension}`
    ocupados.add(elegido.toLowerCase())
    todos[ruta] = elegido
  }
  return todos
}

/** En la carpeta compartida los archivos se nombran «Medios/…», no con la ruta del equipo de cada quien. */
const DENTRO = 'Medios/'
export const haciaFuera = (media: string[], nombres: Record<string, string>): string[] => media.map((ruta) => (nombres[ruta] ? DENTRO + nombres[ruta] : ruta))
export function haciaDentro(media: string[], nombres: Record<string, string>): string[] {
  const rutas = new Map(Object.entries(nombres).map(([ruta, nombre]) => [nombre, ruta]))
  return media.map((m) => (m.startsWith(DENTRO) ? (rutas.get(m.slice(DENTRO.length)) ?? m) : m))
}

/** Cuántas capas se añadieron, quitaron y cambiaron entre dos versiones. */
export function contarCambios(antes: { clips?: unknown[]; items?: unknown[] } | null, ahora: { clips?: unknown[]; items?: unknown[] }): [number, number, number] {
  const lista = (p: { clips?: unknown[]; items?: unknown[] } | null) => [...(p?.clips ?? []), ...(p?.items ?? [])].map((c) => JSON.stringify(ordenado(c)))
  const viejas = lista(antes)
  const quedan = new Map<string, number>()
  for (const c of viejas) quedan.set(c, (quedan.get(c) ?? 0) + 1)
  let nuevas = 0
  for (const c of lista(ahora)) {
    const hay = quedan.get(c) ?? 0
    if (hay) quedan.set(c, hay - 1)
    else nuevas++
  }
  const perdidas = [...quedan.values()].reduce((a, b) => a + b, 0)
  const cambiadas = Math.min(nuevas, perdidas)
  return [nuevas - cambiadas, perdidas - cambiadas, cambiadas]
}

// ---------- Invitaciones ----------

const DRIVE = /^[\w-]{10,120}$/

/** Lo que se manda a quien se invita: con esto su aplicación encuentra la carpeta. No da permiso: eso lo da Google a su correo. */
export const codigoDe = (carpeta: string, archivo: string): string => `primecut:${carpeta}.${archivo}`

export function leerCodigo(texto: string): { carpeta: string; archivo: string } | null {
  const encontrado = /primecut:([\w-]+)\.([\w-]+)/.exec(texto)
  if (!encontrado || !DRIVE.test(encontrado[1]) || !DRIVE.test(encontrado[2])) return null
  return { carpeta: encontrado[1], archivo: encontrado[2] }
}
