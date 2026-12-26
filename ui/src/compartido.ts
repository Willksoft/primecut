/**
 * El proyecto compartido por Google Drive, por turnos: edita una persona cada vez y a las demás se les pone al día solo.
 * Lo que se guarda en el equipo sube unos segundos después de dejar de tocar; los medios, una sola vez. Si dos personas
 * llegan a tocar a la vez (o sin conexión), se quedan las dos versiones. Las reglas están en model/nube.ts.
 */
import { create } from 'zustand'
import {
  codigoDe,
  apuntar,
  contarCambios,
  documentoNuevo,
  fusionar,
  haciaDentro,
  haciaFuera,
  iguales,
  mediosDe,
  nombreDe,
  pedirTurno,
  poner,
  ponerVersion,
  queToca,
  quienPide,
  QUIETO,
  repartirMedios,
  soltarTurno,
  textoDe,
  tomarTurno,
  TURNO,
  turnoDe,
  versionDe,
  type Cambio,
  type Documento,
} from './model/nube'
import type { ProjectFile } from './model/project'
import { parse } from './model/project'
import { mirarClientes } from './cliente'
import { meter, ponerProyecto } from './espacios'
import { ahora, avisar, cargarTableros, crearCompartido, elegirEnGoogle, entrar, leerCuenta, mensaje, ponerAlDia, SinAcceso, useNube, yo } from './nube'
import { nubeApi, type Enlace, type Vinculo } from './nubeApi'
import { platform } from './platform'
import { currentProject, hasChanges, isRestoring, leaveProject, loadProject, openStored, refreshProjects, saveNow } from './projectFiles'
import { dismiss, notify, player, useStore } from './store'
import { vigilante } from './vigilante'

const EQUIPO = 'equipo.json'
const PROYECTO = 'proyecto.primecut'

/** Tras dejar de tocar, lo que se espera para subir; y lo más que se tarda si no se para. */
const CALMA = 5000
const TOPE = 30_000
/** Cada cuánto se mira qué han hecho los demás. */
const VUELTA = 12_000

interface EstadoCompartido {
  /** Los proyectos de este equipo que van con Drive. */
  vinculos: Record<string, Vinculo>
  /** El que está abierto. */
  id: string | null
  subiendo: boolean
  problema: string | null
  /** La hora de la última vuelta: con ella se vuelve a mirar quién tiene el turno. */
  visto: number
}

export const useCompartido = create<EstadoCompartido>(() => ({ vinculos: {}, id: null, subiendo: false, problema: null, visto: 0 }))
const get = useCompartido.getState
const set = useCompartido.setState

const vinculoDe = (id: string): Vinculo | undefined => get().vinculos[id]

const guardando = new Map<string, Promise<unknown>>()
function guardar(id: string, vinculo: Vinculo): void {
  set((s) => ({ vinculos: { ...s.vinculos, [id]: vinculo }, visto: ahora() }))
  // Una escritura detrás de otra: la última es la que queda.
  const antes = guardando.get(id) ?? Promise.resolve()
  guardando.set(id, antes.then(() => nubeApi.vincular(id, vinculo)).catch((e: unknown) => console.warn('No se guardó el vínculo', e)))
}
const cambiar = (id: string, cambio: Partial<Vinculo>): void => {
  const v = vinculoDe(id)
  if (v) guardar(id, { ...v, ...cambio })
}

/** Quién edita ahora en el proyecto abierto y qué puede hacer esta persona. */
export function situacion(v: Vinculo | undefined): { turno: string | null; mio: boolean; puede: boolean } {
  if (!v) return { turno: null, mio: false, puede: true }
  const turno = turnoDe(v.doc, ahora())
  const mio = turno?.quien === yo().id
  return { turno: turno?.nombre ?? null, mio, puede: v.enlace.edita && (!turno || mio) }
}

// ---------- Una cosa cada vez ----------

let cola: Promise<unknown> = Promise.resolve()
/** Las idas a Drive van de una en una: dos a la vez se pisarían. */
function enCola<T>(hacer: () => Promise<T>): Promise<T> {
  const turno = cola.then(hacer, hacer)
  cola = turno.catch(() => {})
  return turno
}

/** Lo último que se subió o bajó, para saber si lo guardado trae algo nuevo y contar qué cambió. */
let limpio: { id: string; texto: string } | null = null
/** El proyecto compartido tal como se guardó la última vez: lo que sube, aunque mientras tanto se abra otro. */
let ultimo: { id: string; texto: string; nombre: string } | null = null
let ultimoToque = 0
let desde = 0
let subida = 0
let pedido = false
let avisado = 0

const textoAhora = () => JSON.stringify(currentProject())
const recordar = (id: string): string => {
  const texto = textoAhora()
  ultimo = { id, texto, nombre: useStore.getState().project ?? '' }
  return texto
}
const abierto = (id: string) => useStore.getState().projectId === id && !isRestoring()

async function documentoAlDia(id: string): Promise<Vinculo> {
  const antes = vinculoDe(id)!
  const listo = await ponerAlDia(antes.doc, antes.enlace, EQUIPO)
  const hoy = vinculoDe(id) ?? antes
  const doc = fusionar(hoy.doc, listo.doc)
  const v = { ...hoy, doc, enlace: { ...listo.enlace, pendiente: !iguales(doc, listo.doc) } }
  if (!iguales(doc, hoy.doc) || JSON.stringify(v.enlace) !== JSON.stringify(hoy.enlace)) guardar(id, v)
  else set({ visto: ahora() })
  return v
}

const tocarDoc = (id: string, cambio: (doc: Documento) => Documento): void => {
  const v = vinculoDe(id)
  if (!v) return
  const doc = cambio(v.doc)
  if (doc !== v.doc) guardar(id, { ...v, doc, enlace: { ...v.enlace, pendiente: true } })
}

// ---------- Subir ----------

/** Sube el proyecto: primero los archivos que falten, después el montaje y al final la versión. */
async function subir(id: string): Promise<void> {
  if (ultimo?.id !== id) return
  const { texto, nombre } = ultimo
  set({ subiendo: true })
  try {
    const project = JSON.parse(texto) as ProjectFile
    let v = vinculoDe(id)!
    const medios = repartirMedios(project.media, v.medios, mediosDe(v.doc).map((m) => m.nombre))
    const subidos = new Set(mediosDe(v.doc).map((m) => m.nombre))
    for (const ruta of project.media) {
      if (!ruta || !medios[ruta] || subidos.has(medios[ruta])) continue
      try {
        const archivo = await nubeApi.subir(ruta, medios[ruta], { carpeta: v.enlace.carpeta })
        subidos.add(medios[ruta])
        tocarDoc(id, (doc) => poner(doc, `medio:${archivo}`, { nombre: medios[ruta], archivo }, yo().id, ahora()))
        cambiar(id, { medios: { ...vinculoDe(id)!.medios, [ruta]: medios[ruta] } })
      } catch (e) {
        // Uno que falta en este equipo no para lo demás: se dice y el montaje sube igual.
        delete medios[ruta]
        notify(mensaje(e), { kind: 'error', key: `medio:${ruta}` })
      }
    }
    // Con un archivo pesado pudo pasar un rato: se mira otra vez que siga siendo el turno de aquí.
    v = await documentoAlDia(id)
    if (queToca(versionDe(v.doc), v.base, true) !== 'subir') return
    await nubeApi.escribir({ archivo: v.proyecto }, PROYECTO, JSON.stringify({ ...project, name: nombre, media: haciaFuera(project.media, medios) }))
    const cuando = ahora()
    const antes = limpio?.id === id ? (JSON.parse(limpio.texto) as ProjectFile) : null
    const llamado = nombre && nombre !== nombreDe(v.doc) ? poner(v.doc, 'doc', { nombre }, yo().id, cuando) : v.doc
    const { doc, version } = ponerVersion(llamado, yo(), cuando)
    const contado = antes ? apuntar(doc, yo(), { que: 'capas', cuenta: contarCambios(antes, project) }, cuando) : doc
    limpio = { id, texto }
    guardar(id, { ...vinculoDe(id)!, doc: contado, base: version.id, pendiente: ultimo.id === id && ultimo.texto !== texto, medios: { ...vinculoDe(id)!.medios, ...medios }, enlace: { ...v.enlace, pendiente: true } })
    await documentoAlDia(id)
  } finally {
    set({ subiendo: false })
    useNube.setState({ progreso: null })
  }
}

// ---------- Traer ----------

/** Baja lo que hayan hecho los demás y lo pone en el proyecto de este equipo. */
async function traer(id: string): Promise<void> {
  const v = vinculoDe(id)!
  const version = versionDe(v.doc)
  const { texto } = await nubeApi.leer(v.proyecto)
  if (texto === null) throw new SinAcceso('No se ve el proyecto compartido.')
  const file = parse(JSON.parse(texto))
  const conocidos = new Set(Object.values(v.medios))
  const medios = { ...v.medios }
  const cerrados: string[] = []
  for (const medio of mediosDe(v.doc)) {
    if (conocidos.has(medio.nombre) || !file.media.includes(`Medios/${medio.nombre}`)) continue
    const ruta = await nubeApi.bajar(medio.archivo, medio.nombre, v.enlace.carpeta)
    if (ruta) medios[ruta] = medio.nombre
    else cerrados.push(medio.archivo)
  }
  useNube.setState({ progreso: null })
  // Mientras se bajaba, la persona pudo cerrar el proyecto: la próxima vez que lo abra se pone al día.
  if (!abierto(id)) return
  const donde = player.time
  const nombre = nombreDe(v.doc) || useStore.getState().project
  if (nombre && nombre !== useStore.getState().project) await platform.renameProject(id, nombre)
  await loadProject({ ...file, media: haciaDentro(file.media, medios) }, id, nombre)
  player.seek(donde)
  limpio = { id, texto: recordar(id) }
  cambiar(id, { base: version?.id ?? null, pendiente: false, medios })
  await saveNow()
  if (cerrados.length)
    notify(cerrados.length === 1 ? 'Hay 1 archivo nuevo de otra persona.' : `Hay ${cerrados.length} archivos nuevos de otra persona.`, {
      key: 'nube-archivos',
      action: { label: 'Traer', run: () => void traerCerrados(id, cerrados) },
    })
}

async function traerCerrados(id: string, archivos: string[]): Promise<void> {
  try {
    await elegirEnGoogle(archivos)
    await enCola(() => traer(id))
  } catch (e) {
    avisar(e)
  }
}

/** Se tocó en dos sitios: lo de aquí se queda como otro proyecto y entra lo de Drive. */
async function separar(id: string): Promise<void> {
  const v = vinculoDe(id)!
  if (abierto(id)) await saveNow()
  if (ultimo?.id !== id) return
  const otra = versionDe(v.doc)?.nombre ?? 'Otra persona'
  const nombre = `${useStore.getState().project ?? nombreDe(v.doc)} (mi versión)`
  const copia = await nubeApi.proyecto(nombre, JSON.parse(ultimo.texto) as ProjectFile)
  await traer(id)
  await refreshProjects()
  notify(`${otra} subió cambios a la vez. Lo tuyo está en «${nombre}».`, { key: 'nube-choque', action: { label: 'Abrir', run: () => void openStored(copia) } })
}

// ---------- La vuelta ----------

/** Pone al día el proyecto abierto: turno, subir lo de aquí o traer lo de los demás. */
async function vuelta(id: string, ya = false): Promise<void> {
  if (get().id !== id || !useNube.getState().cuenta || isRestoring()) return
  try {
    let v = await documentoAlDia(id)
    const hora = ahora()
    const { mio } = situacion(v)
    const quieto = Date.now() - ultimoToque > QUIETO
    if (mio && !quieto && (turnoDe(v.doc, hora)?.hasta ?? 0) - hora < TURNO / 2) tocarDoc(id, (doc) => tomarTurno(doc, yo(), hora) ?? doc)
    // Con «preguntar antes de guardar» puede haber cambios que aún no están en el disco: también son suyos.
    const toca = queToca(versionDe(v.doc), v.base, v.pendiente || (versionDe(v.doc)?.id !== v.base && abierto(id) && hasChanges()))
    if (toca === 'separar') await separar(id)
    else if (toca === 'traer') await traer(id)
    else if (toca === 'subir' && situacion(v).puede && (ya || Date.now() - ultimoToque > CALMA || Date.now() - desde > TOPE)) await subir(id)
    if (mio && quieto && !vinculoDe(id)!.pendiente) tocarDoc(id, (doc) => soltarTurno(doc, yo(), ahora()))
    v = vinculoDe(id)!
    if (v.enlace.pendiente) v = await documentoAlDia(id)
    atenderTurno(id, v)
    set({ problema: null })
  } catch (e) {
    if (e instanceof SinAcceso) {
      set({ problema: 'Ya no tienes acceso a este proyecto en Drive.' })
      return
    }
    console.warn('No se pudo sincronizar el proyecto', e)
    set({ problema: 'Sin conexión con Drive. Tus cambios están guardados aquí.' })
  }
}

/** Avisa a quien edita de que alguien le pide el turno, y a quien lo pidió de que ya lo tiene. */
function atenderTurno(id: string, v: Vinculo): void {
  const { mio, turno, puede } = situacion(v)
  if (pedido && puede && !turno) {
    pedido = false
    void cogerTurno(id).then((si) => si && notify('Te toca editar.', { kind: 'success', key: 'nube-turno' }))
    return
  }
  const pide = quienPide(v.doc, ahora())
  if (mio && pide && pide.quien !== yo().id && pide.en > avisado) {
    avisado = pide.en
    notify(`${pide.nombre} pide el turno.`, { key: 'nube-turno', action: { label: 'Dárselo', run: () => void darTurno() } })
  }
}

// ---------- El turno ----------

let cogiendo: Promise<boolean> | null = null

/** Coge el turno y comprueba que de verdad quedó aquí: otra persona pudo hacerlo en el mismo momento. */
function cogerTurno(id: string): Promise<boolean> {
  cogiendo ??= enCola(async () => {
    const con = tomarTurno(vinculoDe(id)!.doc, yo(), ahora())
    if (!con) return false
    tocarDoc(id, () => con)
    try {
      await documentoAlDia(id)
      await new Promise((r) => setTimeout(r, 1500))
      return situacion(await documentoAlDia(id)).mio
    } catch (e) {
      // Sin conexión se puede seguir: al volver se ve si alguien más tocó y se guardan las dos versiones.
      console.warn('Sin conexión al coger el turno', e)
      return true
    }
  }).finally(() => {
    cogiendo = null
  })
  return cogiendo
}

export async function darTurno(): Promise<void> {
  const { id } = get()
  if (!id) return
  dismiss('nube-turno')
  await saveNow()
  await enCola(async () => {
    await vuelta(id, true)
    tocarDoc(id, (doc) => soltarTurno(doc, yo(), ahora()))
    await documentoAlDia(id)
  }).catch(avisar)
}

export async function pedir(): Promise<void> {
  const { id } = get()
  if (!id) return
  const v = vinculoDe(id)
  if (!v?.enlace.edita) return
  if (!situacion(v).turno) {
    if (await cogerTurno(id)) notify('Te toca editar.', { kind: 'success', key: 'nube-turno' })
    return
  }
  pedido = true
  tocarDoc(id, (doc) => pedirTurno(doc, yo(), ahora()))
  notify('Turno pedido. Te avisamos cuando te toque.', { key: 'nube-turno' })
  await enCola(() => documentoAlDia(id)).catch(avisar)
}

export async function sincronizarAhora(): Promise<void> {
  const { id } = get()
  if (!id) return
  await saveNow()
  await enCola(() => vuelta(id, true))
  if (!get().problema) notify('Al día.', { kind: 'success', key: 'nube' })
}

// ---------- Abrir y cerrar ----------

let reloj = 0

function activar(id: string): void {
  window.clearInterval(reloj)
  set({ id, problema: null })
  ultimoToque = Date.now()
  pedido = false
  avisado = 0
  reloj = window.setInterval(() => {
    if (!document.hidden || vinculoDe(id)?.pendiente) void enCola(() => vuelta(id))
  }, VUELTA)
  void enCola(async () => {
    // El proyecto acaba de cambiar en el almacén: se espera a que termine de cargarse.
    while (isRestoring()) await new Promise((r) => setTimeout(r, 100))
    if (get().id !== id) return
    const texto = recordar(id)
    if (!vinculoDe(id)?.pendiente) limpio = { id, texto }
    if (!useNube.getState().cuenta) return set({ problema: 'Entra con Google para seguir al día.' })
    await vuelta(id, true)
  })
}

async function cerrar(): Promise<void> {
  const { id } = get()
  window.clearInterval(reloj)
  window.clearTimeout(subida)
  if (!id) return
  const v = vinculoDe(id)
  const cuenta = useNube.getState().cuenta
  set({ id: null })
  if (!v || !cuenta) return
  await enCola(async () => {
    const hoy = await documentoAlDia(id)
    if (hoy.pendiente && queToca(versionDe(hoy.doc), hoy.base, true) === 'subir' && situacion(hoy).puede) await subir(id)
    tocarDoc(id, (doc) => soltarTurno(doc, yo(), ahora()))
    if (vinculoDe(id)!.enlace.pendiente) await documentoAlDia(id)
  }).catch((e: unknown) => console.warn('Quedó por subir; seguirá al volver a abrirlo', e))
}

/** Engancha todo esto al editor. Se llama una vez, al arrancar. */
export async function empezarNube(): Promise<void> {
  let deshaciendo = false
  vigilante.frena = (state, previous) => {
    const { id } = get()
    if (deshaciendo) return true
    if (!id || state.projectId !== id || previous.projectId !== id || isRestoring()) return false
    const v = vinculoDe(id)
    const { mio, puede, turno } = situacion(v)
    if (puede) {
      if (!v?.pendiente && Date.now() - ultimoToque > CALMA) desde = Date.now()
      ultimoToque = Date.now()
      if (!mio && useNube.getState().cuenta) void cogerTurno(id)
      return false
    }
    deshaciendo = true
    try {
      useStore.setState(previous)
    } finally {
      deshaciendo = false
    }
    notify(turno ? `Ahora edita ${turno}. Pide el turno para cambiar algo.` : 'Este proyecto es solo para mirar.', { key: 'nube-turno' })
    return true
  }
  vigilante.guardado = (id) => {
    if (get().id !== id) return
    const texto = recordar(id)
    if (limpio?.id === id && texto === limpio.texto) return
    if (!vinculoDe(id)?.pendiente) cambiar(id, { pendiente: true })
    window.clearTimeout(subida)
    subida = window.setTimeout(() => void enCola(() => vuelta(id)), CALMA + 200)
  }
  vigilante.salir = cerrar
  vigilante.progreso = (valor) => useNube.setState({ progreso: valor < 1 ? valor : null })

  const seguir = (id: string | null) => {
    if (id === get().id) return
    if (get().id) void cerrar()
    if (id && vinculoDe(id)) activar(id)
  }
  useStore.subscribe((s, antes) => {
    if (s.projectId !== antes.projectId) seguir(s.projectId)
  })
  try {
    const [, vinculos] = await Promise.all([leerCuenta(), nubeApi.vinculos()])
    set({ vinculos })
    seguir(useStore.getState().projectId)
    // Los tableros dicen desde el inicio qué va atrasado y si un cliente contestó, aunque no se abran.
    await cargarTableros()
    const clientes = () => void mirarClientes(60_000)
    clientes()
    window.setInterval(clientes, 180_000)
  } catch (e) {
    console.warn('No se leyó lo compartido', e)
  }
}

// ---------- Compartir y unirse ----------

/** Sube el proyecto abierto al Drive de la persona. Con `donde` (un tablero o un espacio compartidos) entra en ellos. */
export async function compartirProyecto(donde?: string): Promise<void> {
  const { projectId: id, project } = useStore.getState()
  if (!id || vinculoDe(id) || !(await entrar())) return
  if (!(await saveNow())) return
  const nombre = project ?? 'Proyecto'
  const persona = yo()
  const sitio = donde ? useNube.getState().tableros[donde] : undefined
  const espacio = sitio?.doc.clase === 'espacio' ? donde : sitio?.enlace?.espacio
  let doc = poner(documentoNuevo('proyecto'), 'doc', { nombre }, persona.id, ahora())
  doc = tomarTurno(apuntar(doc, persona, { que: 'compartir' }, ahora()), persona, ahora()) ?? doc
  const carpeta = await nubeApi.carpeta(`Prime Cut Pro · ${nombre}`, sitio?.enlace?.carpeta)
  const enlace = { ...(await crearCompartido(doc, EQUIPO, carpeta)), ...(espacio ? { espacio } : {}) }
  const texto = recordar(id)
  const { id: archivo } = await nubeApi.escribir({ carpeta: enlace.carpeta }, PROYECTO, texto)
  doc = poner(doc, 'doc', { proyecto: archivo }, persona.id, ahora())
  guardar(id, { doc, enlace: { ...enlace, pendiente: true }, proyecto: archivo, base: null, pendiente: true, medios: {} })
  limpio = null
  if (espacio) meter(espacio, { id: doc.id, clase: 'proyecto', nombre, carpeta, archivo: enlace.archivo })
  ponerProyecto(sitio?.doc.clase === 'tablero' ? donde! : null, { id, nombre, codigo: codigoDe(carpeta, enlace.archivo) })
  if (abierto(id)) activar(id)
}

/** Deja de ir con Drive: el proyecto se queda en este equipo y la carpeta, en el Drive de quien la creó. */
export async function dejarDeCompartir(id: string): Promise<void> {
  if (get().id === id) await cerrar()
  set((s) => {
    const { [id]: _, ...vinculos } = s.vinculos
    return { vinculos }
  })
  await guardando.get(id)
  await nubeApi.vincular(id, null)
}

/** Un proyecto que comparte otra persona: se crea aquí y al abrirlo se trae. */
export async function unirmeAlProyecto(doc: Documento, enlace: Enlace): Promise<void> {
  const ya = Object.entries(get().vinculos).find(([, v]) => v.enlace.archivo === enlace.archivo)
  if (!(await leaveProject())) return
  if (ya) return openStored(ya[0])
  const proyecto = textoDe(doc, 'doc', 'proyecto')
  if (!proyecto) throw new Error('Quien lo comparte aún lo está subiendo. Prueba en un rato.')
  const archivos = [proyecto, ...mediosDe(doc).map((m) => m.archivo)]
  const { archivos: vistos } = await nubeApi.meta(archivos)
  const cerrados = archivos.filter((_, i) => !vistos[i])
  if (cerrados.length) await elegirEnGoogle(cerrados)
  const id = await nubeApi.proyecto(nombreDe(doc) || 'Proyecto', { version: 1, media: [], clips: [] })
  guardar(id, { doc, enlace, proyecto, base: null, pendiente: false, medios: {} })
  await guardando.get(id)
  await refreshProjects()
  await openStored(id)
}

export const historialDe = (v: Vinculo | undefined): Cambio[] => v?.doc.historial ?? []
