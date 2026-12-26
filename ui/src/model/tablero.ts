/**
 * Un proyecto de un espacio por dentro (aquí, un «tablero»): sus carpetas, sus estados (las columnas) y sus videos
 * («tarjetas»), que pasan de un estado a otro con cliente, contacto, fecha, responsable y notas. Se guarda en un documento que
 * se puede compartir (nube.ts). Aquí no se dibuja ni se guarda nada.
 */
import { SEGUIDOS, apuntar, documentoNuevo, filasDe, nuevoId, poner, textoDe, valorDe, type Cambio, type Documento, type Fila, type Persona, type Valor } from './nube.ts'

export const COLORES = ['#8a8f9c', '#35a9ea', '#8f74ff', '#e66bb2', '#e2a832', '#2cc196', '#e5604d'] as const

export interface Tarjeta {
  id: string
  titulo: string
  estado: string
  /** La carpeta en la que está, o vacío si va suelta en el proyecto. */
  carpeta: string
  orden: number
  cliente: string
  contacto: string
  fecha: string
  persona: string
  nota: string
  /** El archivo .primecut que se abre con ella: su nombre y, si está compartido, su código. */
  proyecto: { id: string; nombre: string; codigo?: string } | null
  comentarios: number
  /** El video que se le mandó al cliente (su archivo de Drive) y cuándo. */
  video: { archivo: string; en: number } | null
  /** Lo que dijo quien la revisa (el cliente). */
  revision: { es: Revision; nombre: string } | null
}

export type Revision = 'aprobada' | 'cambios'

export interface Estado {
  id: string
  nombre: string
  color: string
  orden: number
  tarjetas: Tarjeta[]
}

export interface Carpeta {
  id: string
  nombre: string
  orden: number
  /** Cuántos videos tiene. */
  cuantas: number
}

export interface Comentario {
  id: string
  texto: string
  nombre: string
  en: number
}

/** Con qué estados empieza un proyecto. Todo se puede cambiar después. */
export const PLANTILLAS = [
  { id: 'videos', nombre: 'Videos', estados: ['Ideas', 'En edición', 'En revisión', 'Entregado'] },
  { id: 'clientes', nombre: 'Clientes', estados: ['Contacto nuevo', 'Propuesta enviada', 'En proceso', 'Cobrado'] },
  { id: 'vacio', nombre: 'En blanco', estados: ['Por hacer', 'Haciendo', 'Hecho'] },
] as const

const COLOR_DE = ['#8a8f9c', '#35a9ea', '#e2a832', '#2cc196']

/** `idioma`: pone los estados en el idioma de quien la crea. */
export function tableroNuevo(nombre: string, plantilla: string, persona: Persona, ahora: number, idioma = (texto: string) => texto): Documento {
  const { estados } = PLANTILLAS.find((p) => p.id === plantilla) ?? PLANTILLAS[2]
  let doc = poner(documentoNuevo('tablero'), 'doc', { nombre }, persona.id, ahora)
  estados.forEach((e, i) => {
    doc = poner(doc, `estado:${nuevoId()}`, { nombre: idioma(e), color: i === estados.length - 1 ? '#2cc196' : COLOR_DE[i], orden: i + 1 }, persona.id, ahora)
  })
  return apuntar(doc, persona, { que: 'tablero', sobre: nombre }, ahora)
}

/** Al compartir, lo que se hizo sin cuenta pasa a llevar el nombre de quien comparte. */
export function firmar(doc: Documento, persona: Persona): Documento {
  const filas = Object.fromEntries(
    Object.entries(doc.filas).map(([id, fila]) => [
      id,
      id.startsWith('comentario:') && fila.nombre?.[2] === 'local' ? { ...fila, nombre: [persona.nombre, fila.nombre[1], persona.id] as Fila[string] } : fila,
    ]),
  )
  return { ...doc, filas, historial: doc.historial.map((c) => (c.quien === 'local' ? { ...c, quien: persona.id, nombre: persona.nombre } : c)) }
}

const numero = (v: Valor | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const texto = (v: Valor | undefined) => (typeof v === 'string' ? v : '')

function proyectoDe(v: Valor | undefined): Tarjeta['proyecto'] {
  if (typeof v !== 'object' || v === null || Array.isArray(v) || typeof v.id !== 'string' || typeof v.nombre !== 'string') return null
  return { id: v.id, nombre: v.nombre, ...(typeof v.codigo === 'string' ? { codigo: v.codigo } : {}) }
}

const enOrden = (a: { orden: number; id: string }, b: { orden: number; id: string }) => a.orden - b.orden || (a.id < b.id ? -1 : 1)

export function estadosDe(doc: Documento): Estado[] {
  const estados: Estado[] = filasDe(doc, 'estado')
    .map(([id, f]) => ({ id, nombre: texto(f.nombre?.[0]), color: texto(f.color?.[0]) || COLORES[0], orden: numero(f.orden?.[0]), tarjetas: [] as Tarjeta[] }))
    .sort(enOrden)
  const comentarios = new Map<string, number>()
  for (const [, f] of filasDe(doc, 'comentario')) comentarios.set(texto(f.tarjeta?.[0]), (comentarios.get(texto(f.tarjeta?.[0])) ?? 0) + 1)
  const videoDe = (id: string): Tarjeta['video'] => {
    const archivo = textoDe(doc, `video:${id}`, 'archivo')
    return archivo ? { archivo, en: doc.filas[`video:${id}`].en?.[1] ?? 0 } : null
  }
  const revisionDe = (id: string): Tarjeta['revision'] => {
    const es = valorDe(doc, `revision:${id}`, 'es')
    return es === 'aprobada' || es === 'cambios' ? { es, nombre: textoDe(doc, `revision:${id}`, 'nombre') } : null
  }
  const carpetas = new Set(filasDe(doc, 'carpeta').map(([id]) => id))
  for (const [id, f] of filasDe(doc, 'tarjeta')) {
    // Su columna la pudo borrar otra persona a la vez: la tarjeta pasa a la primera, no se pierde.
    const donde = estados.find((e) => e.id === f.estado?.[0]) ?? estados[0]
    donde?.tarjetas.push({
      id,
      titulo: texto(f.titulo?.[0]),
      estado: donde.id,
      // Si se quitó su carpeta, se queda suelta en el proyecto.
      carpeta: carpetas.has(texto(f.carpeta?.[0])) ? texto(f.carpeta?.[0]) : '',
      orden: numero(f.orden?.[0]),
      cliente: texto(f.cliente?.[0]),
      contacto: texto(f.contacto?.[0]),
      fecha: texto(f.fecha?.[0]),
      persona: texto(f.persona?.[0]),
      nota: texto(f.nota?.[0]),
      proyecto: proyectoDe(f.proyecto?.[0]),
      comentarios: comentarios.get(id) ?? 0,
      video: videoDe(id),
      revision: revisionDe(id),
    })
  }
  for (const e of estados) e.tarjetas.sort(enOrden)
  return estados
}

export const comentariosDe = (doc: Documento, tarjeta: string): Comentario[] =>
  filasDe(doc, 'comentario')
    .filter(([, f]) => f.tarjeta?.[0] === tarjeta)
    .map(([id, f]) => ({ id, texto: texto(f.texto?.[0]), nombre: texto(f.nombre?.[0]), en: f.texto?.[1] ?? 0 }))
    .sort((a, b) => a.en - b.en)

const tituloDe = (doc: Documento, tarjeta: string) => textoDe(doc, `tarjeta:${tarjeta}`, 'titulo')

export function crearTarjeta(doc: Documento, estado: string, titulo: string, persona: Persona, ahora: number, carpeta = ''): { doc: Documento; id: string } {
  const id = nuevoId()
  const ultima = estadosDe(doc).find((e) => e.id === estado)?.tarjetas.at(-1)?.orden ?? 0
  const con = poner(doc, `tarjeta:${id}`, { titulo, estado, orden: ultima + 1, ...(carpeta ? { carpeta } : {}) }, persona.id, ahora)
  return { id, doc: apuntar(con, persona, { que: 'crear', sobre: titulo, a: textoDe(doc, `estado:${estado}`, 'nombre') }, ahora) }
}

export function carpetasDe(doc: Documento): Carpeta[] {
  const dentro = estadosDe(doc).flatMap((e) => e.tarjetas.map((t) => t.carpeta))
  return filasDe(doc, 'carpeta')
    .map(([id, f]) => ({ id, nombre: texto(f.nombre?.[0]), orden: numero(f.orden?.[0]), cuantas: dentro.filter((c) => c === id).length }))
    .sort(enOrden)
}

export function crearCarpeta(doc: Documento, nombre: string, persona: Persona, ahora: number): { doc: Documento; id: string } {
  const id = nuevoId()
  const con = poner(doc, `carpeta:${id}`, { nombre, orden: (carpetasDe(doc).at(-1)?.orden ?? 0) + 1 }, persona.id, ahora)
  return { id, doc: apuntar(con, persona, { que: 'carpeta', sobre: nombre }, ahora) }
}

export function renombrarCarpeta(doc: Documento, id: string, nombre: string, persona: Persona, ahora: number): Documento {
  const antes = textoDe(doc, `carpeta:${id}`, 'nombre')
  return antes === nombre ? doc : apuntar(poner(doc, `carpeta:${id}`, { nombre }, persona.id, ahora), persona, { que: 'renombrarCarpeta', sobre: nombre, de: antes }, ahora)
}

/** Quita una carpeta; sus videos se quedan en el proyecto. */
export const quitarCarpeta = (doc: Documento, id: string, persona: Persona, ahora: number): Documento =>
  apuntar(poner(doc, `carpeta:${id}`, { fuera: true }, persona.id, ahora), persona, { que: 'quitarCarpeta', sobre: textoDe(doc, `carpeta:${id}`, 'nombre') }, ahora)

/** Mete una tarjeta en una carpeta; con vacío la saca de la que tenga. */
export function guardarEn(doc: Documento, id: string, carpeta: string, persona: Persona, ahora: number): Documento {
  if (textoDe(doc, `tarjeta:${id}`, 'carpeta') === carpeta) return doc
  const con = poner(doc, `tarjeta:${id}`, { carpeta }, persona.id, ahora)
  return carpeta ? apuntar(con, persona, { que: 'guardar', sobre: tituloDe(doc, id), a: textoDe(doc, `carpeta:${carpeta}`, 'nombre') }, ahora) : con
}

export type Campos = Partial<Pick<Tarjeta, 'titulo' | 'cliente' | 'contacto' | 'fecha' | 'persona' | 'nota' | 'proyecto'>>

/** Cambia una tarjeta. Solo se escriben los campos que de verdad cambian: así dos personas pueden tocar la misma. */
export function cambiarTarjeta(doc: Documento, id: string, campos: Campos, persona: Persona, ahora: number): Documento {
  const fila = `tarjeta:${id}`
  const distintos: Record<string, Valor> = {}
  for (const [campo, valor] of Object.entries(campos)) {
    const puesto = valor === null || valor === undefined ? null : typeof valor === 'string' ? valor : { ...valor }
    if (JSON.stringify(valorDe(doc, fila, campo) ?? (typeof puesto === 'string' ? '' : null)) !== JSON.stringify(puesto)) distintos[campo] = puesto
  }
  if (!Object.keys(distintos).length) return doc
  const con = poner(doc, fila, distintos, persona.id, ahora)
  // Rellenar la tarjeta que se acaba de crear o de cambiar no es otra noticia.
  const titulo = tituloDe(doc, id)
  if (!distintos.titulo && doc.historial.some((c) => c.quien === persona.id && c.sobre === titulo && (c.que === 'crear' || c.que === 'editar') && ahora - c.en < SEGUIDOS)) return con
  return apuntar(con, persona, { que: 'editar', sobre: typeof distintos.titulo === 'string' ? distintos.titulo : tituloDe(doc, id) }, ahora)
}

/** Lleva una tarjeta a una columna, delante de otra (o al final). */
export function moverTarjeta(doc: Documento, id: string, estado: string, delante: string | null, persona: Persona, ahora: number): Documento {
  const estados = estadosDe(doc)
  const de = estados.find((e) => e.tarjetas.some((t) => t.id === id))
  const a = estados.find((e) => e.id === estado)
  if (!de || !a || delante === id) return doc
  const otras = a.tarjetas.filter((t) => t.id !== id)
  const sitio = delante ? otras.findIndex((t) => t.id === delante) : -1
  const en = sitio < 0 ? otras.length : sitio
  if (de.id === a.id && a.tarjetas.findIndex((t) => t.id === id) === en) return doc
  const antes = otras[en - 1]?.orden
  const despues = otras[en]?.orden
  const orden = antes === undefined ? (despues ?? 1) - 1 : despues === undefined ? antes + 1 : (antes + despues) / 2
  const movida = poner(doc, `tarjeta:${id}`, de.id === a.id ? { orden } : { orden, estado }, persona.id, ahora)
  // Cambiar el orden dentro de la columna no es noticia.
  return de.id === a.id ? movida : apuntar(movida, persona, { que: 'mover', sobre: tituloDe(doc, id), de: de.nombre, a: a.nombre }, ahora)
}

export const quitarTarjeta = (doc: Documento, id: string, persona: Persona, ahora: number): Documento =>
  apuntar(poner(doc, `tarjeta:${id}`, { fuera: true }, persona.id, ahora), persona, { que: 'quitar', sobre: tituloDe(doc, id) }, ahora)

export const comentar = (doc: Documento, tarjeta: string, dicho: string, persona: Persona, ahora: number): Documento =>
  apuntar(poner(doc, `comentario:${nuevoId()}`, { tarjeta, texto: dicho, nombre: persona.nombre }, persona.id, ahora), persona, { que: 'comentar', sobre: tituloDe(doc, tarjeta) }, ahora)

/** Aprobar una tarjeta o pedir cambios; null lo quita. */
export function revisar(doc: Documento, tarjeta: string, es: Revision | null, persona: Persona, ahora: number): Documento {
  const con = poner(doc, `revision:${tarjeta}`, { es, nombre: persona.nombre }, persona.id, ahora)
  return es ? apuntar(con, persona, { que: es === 'aprobada' ? 'aprobar' : 'pedirCambios', sobre: tituloDe(doc, tarjeta) }, ahora) : con
}

/** Se le mandó el video al cliente. Una versión nueva empieza la revisión de cero. */
export const enviarVideo = (doc: Documento, tarjeta: string, archivo: string, persona: Persona, ahora: number): Documento =>
  apuntar(poner(revisar(doc, tarjeta, null, persona, ahora), `video:${tarjeta}`, { archivo, en: ahora }, persona.id, ahora), persona, { que: 'enviar', sobre: tituloDe(doc, tarjeta) }, ahora)

const APROBADO = /^\W*(aprobad[oa]|approved)\W*$/i

export interface Dicho {
  id: string
  texto: string
  nombre: string
  en: number
}

/** Mete en la tarjeta lo que se comentó en Drive. `mio`: quien mira, que si contesta no está pidiendo cambios. */
export function recibirComentarios(doc: Documento, tarjeta: string, dichos: Dicho[], mio: string): { doc: Documento; nuevos: Dicho[] } {
  const nuevos = dichos.filter((d) => d.id && d.texto.trim() && !doc.filas[`comentario:drive-${d.id}`]).sort((a, b) => a.en - b.en)
  const enviado = doc.filas[`video:${tarjeta}`]?.en?.[1] ?? 0
  let con = doc
  for (const d of nuevos) {
    const persona: Persona = { id: `drive:${d.nombre}`, nombre: d.nombre, correo: '' }
    con = poner(con, `comentario:drive-${d.id}`, { tarjeta, texto: d.texto.trim(), nombre: d.nombre }, persona.id, d.en)
    if (d.en > enviado && d.nombre !== mio) con = revisar(con, tarjeta, APROBADO.test(d.texto) ? 'aprobada' : 'cambios', persona, d.en)
    else con = apuntar(con, persona, { que: 'comentar', sobre: tituloDe(doc, tarjeta) }, d.en)
  }
  return { doc: con, nuevos }
}

const llano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export interface Filtro {
  texto?: string
  persona?: string
  carpeta?: string
  /** Solo las que vencían antes de este día. */
  antesDe?: string
}

/** Las columnas con solo las tarjetas que cumplen; sin filtro, las mismas. */
export function filtrar(estados: Estado[], { texto, persona, carpeta, antesDe }: Filtro): Estado[] {
  const busca = llano(texto?.trim() ?? '')
  if (!busca && !persona && !carpeta && !antesDe) return estados
  const hecho = estados.at(-1)?.id
  return estados.map((e) => ({
    ...e,
    tarjetas: e.tarjetas.filter(
      (t) =>
        (!busca || llano([t.titulo, t.cliente, t.contacto, t.persona, t.nota].join(' ')).includes(busca)) &&
        (!persona || t.persona === persona) &&
        (!carpeta || t.carpeta === carpeta) &&
        (!antesDe || (e.id !== hecho && cuando(t.fecha, antesDe) === 'pasada')),
    ),
  }))
}

/** Cuántas van atrasadas. Las del último estado ya están hechas. */
export const atrasadas = (doc: Documento, hoy: string): number => filtrar(estadosDe(doc), { antesDe: hoy }).reduce((n, e) => n + e.tarjetas.length, 0)

export function crearEstado(doc: Documento, nombre: string, persona: Persona, ahora: number): Documento {
  const estados = estadosDe(doc)
  const id = nuevoId()
  const con = poner(doc, `estado:${id}`, { nombre, color: COLORES[estados.length % COLORES.length], orden: (estados.at(-1)?.orden ?? 0) + 1 }, persona.id, ahora)
  return apuntar(con, persona, { que: 'estado', sobre: nombre }, ahora)
}

export const cambiarEstado = (doc: Documento, id: string, campos: { nombre?: string; color?: string }, persona: Persona, ahora: number): Documento => {
  const antes = textoDe(doc, `estado:${id}`, 'nombre')
  const con = poner(doc, `estado:${id}`, campos, persona.id, ahora)
  return campos.nombre !== undefined && campos.nombre !== antes ? apuntar(con, persona, { que: 'renombrar', sobre: campos.nombre, de: antes }, ahora) : con
}

/** Mueve una columna un sitio a la izquierda (-1) o a la derecha (1). */
export function moverEstado(doc: Documento, id: string, hacia: -1 | 1, persona: Persona, ahora: number): Documento {
  const estados = estadosDe(doc)
  const i = estados.findIndex((e) => e.id === id)
  const otra = estados[i + hacia]
  if (i < 0 || !otra) return doc
  const mas = estados[i + 2 * hacia]
  return poner(doc, `estado:${id}`, { orden: mas ? (otra.orden + mas.orden) / 2 : otra.orden + hacia }, persona.id, ahora)
}

/** Quita una columna; sus tarjetas pasan a la de al lado. La última no se puede quitar. */
export function quitarEstado(doc: Documento, id: string, persona: Persona, ahora: number): Documento {
  const estados = estadosDe(doc)
  const i = estados.findIndex((e) => e.id === id)
  if (i < 0 || estados.length < 2) return doc
  const destino = estados[i - 1] ?? estados[i + 1]
  let con = doc
  let orden = destino.tarjetas.at(-1)?.orden ?? 0
  for (const t of estados[i].tarjetas) con = poner(con, `tarjeta:${t.id}`, { estado: destino.id, orden: ++orden }, persona.id, ahora)
  return apuntar(poner(con, `estado:${id}`, { fuera: true }, persona.id, ahora), persona, { que: 'quitarEstado', sobre: estados[i].nombre }, ahora)
}

export const renombrar = (doc: Documento, nombre: string, persona: Persona, ahora: number): Documento => poner(doc, 'doc', { nombre }, persona.id, ahora)

const capas = (n: number) => (n === 1 ? '1 capa' : `${n} capas`)

/** Una línea del historial en palabras, sin el nombre de quien lo hizo. */
export function contar(c: Cambio): string {
  switch (c.que) {
    case 'tablero':
      return 'creó el proyecto'
    case 'carpeta':
      return `creó la carpeta «${c.sobre}»`
    case 'renombrarCarpeta':
      return `cambió la carpeta «${c.de}» por «${c.sobre}»`
    case 'quitarCarpeta':
      return `quitó la carpeta «${c.sobre}»`
    case 'guardar':
      return `pasó «${c.sobre}» a la carpeta «${c.a}»`
    case 'crear':
      return `añadió «${c.sobre}» a «${c.a}»`
    case 'mover':
      return `movió «${c.sobre}» de «${c.de}» a «${c.a}»`
    case 'editar':
      return `cambió «${c.sobre}»`
    case 'quitar':
      return `quitó «${c.sobre}»`
    case 'comentar':
      return `comentó en «${c.sobre}»`
    case 'enviar':
      return `envió «${c.sobre}» al cliente`
    case 'aprobar':
      return `aprobó «${c.sobre}»`
    case 'pedirCambios':
      return `pidió cambios en «${c.sobre}»`
    case 'espacio':
      return 'creó el espacio'
    case 'meter':
      return `añadió «${c.sobre}»`
    case 'sacar':
      return `quitó «${c.sobre}»`
    case 'estado':
      return `añadió el estado «${c.sobre}»`
    case 'renombrar':
      return `cambió el estado «${c.de}» por «${c.sobre}»`
    case 'quitarEstado':
      return `quitó el estado «${c.sobre}»`
    case 'compartir':
      return 'compartió el proyecto'
    case 'capas': {
      const [mas, menos, otras] = c.cuenta ?? [0, 0, 0]
      if (mas && !menos && !otras) return `añadió ${capas(mas)}`
      if (menos && !mas && !otras) return `quitó ${capas(menos)}`
      if (mas + menos + otras === 0) return 'cambió los ajustes del proyecto'
      return `cambió ${capas(mas + menos + otras)}`
    }
    default:
      return 'hizo un cambio'
  }
}

/** Vencida, hoy o más adelante, para el color de la fecha. */
export function cuando(fecha: string, hoy: string): 'pasada' | 'hoy' | 'despues' | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null
  return fecha < hoy ? 'pasada' : fecha === hoy ? 'hoy' : 'despues'
}
