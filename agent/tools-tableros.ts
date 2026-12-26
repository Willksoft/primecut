/**
 * Los tableros de la persona desde fuera de la aplicación: mirar en qué está cada video o cliente, y crear, mover y comentar
 * tarjetas. Son los mismos archivos que lee la aplicación (Tableros/<id>.json); si están compartidos, ella sube el cambio.
 * Con quién se comparten y qué se manda a un cliente lo decide la persona: aquí no se puede.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { leerDocumento, nombreDe, type Documento, type Persona } from '../ui/src/model/nube.ts'
import {
  atrasadas,
  cambiarEstado,
  cambiarTarjeta,
  comentar,
  comentariosDe,
  contar,
  crearEstado,
  crearTarjeta,
  estadosDe,
  moverTarjeta,
  PLANTILLAS,
  quitarEstado,
  quitarTarjeta,
  tableroNuevo,
  type Campos,
  type Estado,
  type Tarjeta,
} from '../ui/src/model/tablero.ts'
import { projectFolder, userProjects } from './core.ts'
import { fail, list, optOneOf, optStr, optStrings, str, string, type Args, type Tool } from './toolkit.ts'

const YO: Persona = { id: 'agente', nombre: 'Agente', correo: '' }
const ACCIONES = ['listar', 'ver', 'crear', 'tarjeta', 'comentar', 'estado', 'quitar'] as const

interface Guardado {
  doc: Documento
  /** Lo que la aplicación guarda junto al tablero (con quién va en Drive): se deja como está. */
  enlace: Record<string, unknown> | null
}

const carpeta = () => join(projectFolder(), 'Tableros')
const llano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
const hoy = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10)

function leer(archivo: string): Guardado | null {
  try {
    const dato: unknown = JSON.parse(readFileSync(archivo, 'utf8').replace(/^\uFEFF/, ''))
    if (typeof dato !== 'object' || dato === null || !('doc' in dato)) return null
    const doc = leerDocumento(dato.doc)
    const enlace = 'enlace' in dato && typeof dato.enlace === 'object' ? (dato.enlace as Record<string, unknown> | null) : null
    return doc?.clase === 'tablero' ? { doc, enlace } : null
  } catch {
    return null // Un archivo dañado no impide ver los demás.
  }
}

const todos = (): Guardado[] =>
  existsSync(carpeta())
    ? readdirSync(carpeta())
        .filter((f) => f.endsWith('.json'))
        .flatMap((f) => leer(join(carpeta(), f)) ?? [])
    : []

function guardar({ doc, enlace }: Guardado): void {
  mkdirSync(carpeta(), { recursive: true })
  const archivo = join(carpeta(), `${doc.id}.json`)
  const nuevo = `${archivo}.${process.pid}.tmp`
  writeFileSync(nuevo, JSON.stringify({ doc, enlace: enlace && { ...enlace, pendiente: true } }))
  renameSync(nuevo, archivo)
}

/** Lo que se llama así, por su id o por su nombre; si no hay o hay varios, dice cuáles. */
function elegir<T>(que: string, pedido: string, lista: T[], id: (x: T) => string, nombre: (x: T) => string): T {
  const uno = lista.find((x) => id(x) === pedido)
  if (uno) return uno
  const iguales = lista.filter((x) => llano(nombre(x)) === llano(pedido))
  if (iguales.length === 1) return iguales[0]
  if (iguales.length) return fail(`Hay ${iguales.length} que se llaman «${pedido}». Usa su id: ${iguales.map(id).join(', ')}.`)
  return fail(`No hay ${que} «${pedido}».${lista.length ? ` Hay: ${lista.slice(0, 20).map((x) => `«${nombre(x)}»`).join(', ')}.` : ''}`)
}

const elTablero = (a: Args): Guardado => elegir('un tablero', str(a.tablero, 'tablero'), todos(), (t) => t.doc.id, (t) => nombreDe(t.doc))
const elEstado = (doc: Documento, pedido: string): Estado => elegir('un estado', pedido, estadosDe(doc), (e) => e.id, (e) => e.nombre)
const laTarjeta = (doc: Documento, a: Args): Tarjeta => elegir('una tarjeta', str(a.tarjeta, 'tarjeta'), estadosDe(doc).flatMap((e) => e.tarjetas), (t) => t.id, (t) => t.titulo)

const resumen = ({ doc, enlace }: Guardado) => ({
  tablero: doc.id,
  nombre: nombreDe(doc),
  compartido: Boolean(enlace),
  estados: Object.fromEntries(estadosDe(doc).map((e) => [e.nombre, e.tarjetas.length])),
  atrasadas: atrasadas(doc, hoy()),
})

const REVISION = { aprobada: 'aprobado', cambios: 'pide cambios' } as const

const ficha = (doc: Documento, t: Tarjeta) => {
  const datos = {
    tarjeta: t.id,
    titulo: t.titulo,
    cliente: t.cliente,
    contacto: t.contacto,
    persona: t.persona,
    fecha: t.fecha,
    nota: t.nota,
    proyecto: t.proyecto?.nombre,
    conElCliente: t.revision ? `${REVISION[t.revision.es]} (${t.revision.nombre})` : t.video ? 'esperando respuesta' : undefined,
    comentarios: comentariosDe(doc, t.id).map((c) => `${c.nombre}: ${c.texto}`),
  }
  return Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))
}

const entero = (g: Guardado) => ({
  ...resumen(g),
  estados: estadosDe(g.doc).map((e) => ({ estado: e.nombre, tarjetas: e.tarjetas.map((t) => ficha(g.doc, t)) })),
  cambios: g.doc.historial.slice(0, 10).map((c) => `${new Date(c.en).toISOString().slice(0, 16)} ${c.nombre} ${contar(c)}`),
})

function camposDe(a: Args): Campos {
  const campos: Campos = {}
  for (const campo of ['titulo', 'cliente', 'contacto', 'persona', 'nota'] as const) {
    const valor = optStr(a[campo], campo)
    if (valor !== undefined) campos[campo] = valor.trim()
  }
  if (campos.titulo === '') fail('«titulo» no puede quedar vacío.')
  const fecha = optStr(a.fecha, 'fecha')
  if (fecha !== undefined) {
    const dia = new Date(`${fecha}T00:00:00Z`)
    if (fecha && (!/^\d{4}-\d\d-\d\d$/.test(fecha) || Number.isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== fecha)) fail('«fecha» va como 2026-12-31 (o vacía para quitarla).')
    campos.fecha = fecha
  }
  const proyecto = optStr(a.proyecto, 'proyecto')
  if (proyecto === '') campos.proyecto = null
  else if (proyecto) {
    const p = elegir('un proyecto', proyecto, userProjects('', 1000).proyectos, (x) => x.archivo, (x) => x.nombre)
    campos.proyecto = { id: basename(p.archivo, '.primecut'), nombre: p.nombre }
  }
  return campos
}

/** Cambia un tablero y lo guarda; uno que solo se puede mirar no se toca. */
function cambiar(a: Args, cambio: (doc: Documento, ahora: number) => Documento): Guardado {
  const g = elTablero(a)
  if (g.enlace && g.enlace.edita !== true) fail(`«${nombreDe(g.doc)}» es de otra persona y aquí solo se puede mirar.`)
  const doc = cambio(g.doc, Date.now())
  if (doc !== g.doc) guardar({ ...g, doc })
  return { ...g, doc }
}

function run(a: Args): unknown {
  const accion = optOneOf(a.accion, ACCIONES, 'accion') ?? 'listar'
  if (accion === 'listar') return { carpeta: carpeta(), tableros: todos().map(resumen), plantillas: PLANTILLAS.map((p) => p.id) }
  if (accion === 'ver') return entero(elTablero(a))
  if (accion === 'crear') {
    const plantilla = optOneOf(a.plantilla, PLANTILLAS.map((p) => p.id), 'plantilla') ?? 'vacio'
    const estados = optStrings(a.estados, 'estados')?.map((e) => e.trim()).filter(Boolean)
    let doc = tableroNuevo(str(a.nombre, 'nombre').trim() || fail('Falta «nombre».'), plantilla, YO, Date.now())
    if (estados?.length) {
      const deFabrica = estadosDe(doc).map((e) => e.id)
      for (const nombre of estados) doc = crearEstado(doc, nombre, YO, Date.now())
      for (const id of deFabrica) doc = quitarEstado(doc, id, YO, Date.now())
    }
    guardar({ doc, enlace: null })
    return entero({ doc, enlace: null })
  }
  if (accion === 'tarjeta') {
    let id = ''
    const { doc } = cambiar(a, (de, ahora) => {
      const campos = camposDe(a)
      const estado = optStr(a.estado, 'estado')
      if (a.tarjeta === undefined) {
        const nueva = crearTarjeta(de, (estado ? elEstado(de, estado) : estadosDe(de)[0]).id, campos.titulo ?? fail('Falta «titulo» (o «tarjeta», para cambiar una que ya está).'), YO, ahora)
        id = nueva.id
        return cambiarTarjeta(nueva.doc, id, campos, YO, ahora)
      }
      id = laTarjeta(de, a).id
      const con = cambiarTarjeta(de, id, campos, YO, ahora)
      return estado ? moverTarjeta(con, id, elEstado(con, estado).id, null, YO, ahora) : con
    })
    const donde = estadosDe(doc).find((e) => e.tarjetas.some((t) => t.id === id))!
    return { estado: donde.nombre, ...ficha(doc, donde.tarjetas.find((t) => t.id === id)!) }
  }
  if (accion === 'comentar') {
    let id = ''
    const { doc } = cambiar(a, (de, ahora) => {
      id = laTarjeta(de, a).id
      return comentar(de, id, str(a.texto, 'texto').trim() || fail('Falta «texto».'), YO, ahora)
    })
    return { comentarios: comentariosDe(doc, id).map((c) => `${c.nombre}: ${c.texto}`) }
  }
  if (accion === 'estado') {
    const nombre = str(a.nombre, 'nombre').trim() || fail('Falta «nombre».')
    const estado = optStr(a.estado, 'estado')
    return resumen(cambiar(a, (de, ahora) => (estado ? cambiarEstado(de, elEstado(de, estado).id, { nombre }, YO, ahora) : crearEstado(de, nombre, YO, ahora))))
  }
  return resumen(cambiar(a, (de, ahora) => quitarTarjeta(de, laTarjeta(de, a).id, YO, ahora)))
}

export const TOOLS_TABLEROS: Tool[] = [
  {
    name: 'primecut_tableros',
    description:
      'Los tableros de la persona: en qué está cada video o cliente (tarjetas que pasan de un estado a otro, con cliente, contacto, responsable, fecha, notas, proyecto y comentarios). accion: listar; ver {tablero} (todo, con los últimos cambios y quién los hizo); crear {nombre, plantilla: videos, clientes o vacio, o tus estados}; tarjeta {tablero, titulo, estado?, cliente?, contacto?, persona?, fecha?, nota?, proyecto?} (con «tarjeta» cambia o mueve una que ya está); comentar {tablero, tarjeta, texto}; estado {tablero, nombre} (añade uno; con «estado» le cambia el nombre); quitar {tablero, tarjeta} (solo si te lo piden). Tableros, tarjetas y estados van por su nombre o su id. Tus cambios quedan firmados como «Agente» y, si el tablero está compartido, la aplicación los sube. Compartir, invitar y mandar un video al cliente lo hace la persona en la aplicación.',
    properties: {
      accion: { type: 'string', enum: [...ACCIONES], description: 'Qué hacer (por defecto, listar)' },
      tablero: string('Nombre o id del tablero'),
      tarjeta: string('Título o id de una tarjeta que ya está'),
      nombre: string('Con crear, el del tablero; con estado, el del estado'),
      plantilla: { type: 'string', enum: PLANTILLAS.map((p) => p.id), description: 'Con crear: con qué estados empieza' },
      estados: list('Con crear: tus propios estados, en orden'),
      titulo: string('Título de la tarjeta'),
      estado: string('Nombre o id del estado: dónde va la tarjeta o cuál se renombra'),
      cliente: string('Cliente'),
      contacto: string('Correo, teléfono o usuario del cliente'),
      persona: string('Responsable'),
      fecha: string('Fecha de entrega, como 2026-12-31'),
      nota: string('Notas'),
      proyecto: string('Nombre o ruta del proyecto con el que va (primecut_proyectos)'),
      texto: string('Con comentar: el comentario'),
    },
    run,
  },
]
