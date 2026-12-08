/**
 * El estado de la pantalla «Agente» y lo que hacen sus botones. El agente (agent/harness) corre
 * aparte, en la aplicación de escritorio; aquí llegan sus eventos y desde aquí se le habla.
 *
 * Como en un gestor de agentes: a la izquierda los proyectos y, en cada uno, sus conversaciones.
 * Cada conversación es de un proyecto o de un video nuevo:
 * - Video nuevo: monta un video en su carpeta; el proyecto abierto no se toca. «Abrir en el
 *   editor» lo pasa a «Tus proyectos» y la conversación queda dentro de ese proyecto.
 * - De un proyecto: trabaja sobre una copia y, al terminar, lo suyo entra como un solo paso de
 *   deshacer. Si el proyecto no está abierto, se abre antes. Si la persona lo cambió mientras
 *   tanto, se le pregunta.
 * Solo trabaja un encargo a la vez (un proceso del harness); las conversaciones se guardan en este
 * equipo para volver a ellas.
 */
import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { isBlank } from './model/background'
import { bitacora, frase, leerEvento, type EventoAgente, type Registro, type ResumenAgente } from './model/agente'
import type { ProjectFile } from './model/project'
import { platform, type AgentSettings } from './platform'
import { dropDiscarded, leaveProject, loadProject, notify, openStored, projectData, refreshProjects, replaceProject, useStore } from './store'

export interface Turno {
  encargo: string
  /** Lo que la persona mandó con este encargo (logo, fotos, música), para enseñarlo en su burbuja. */
  adjuntos?: string[]
  /** El video de referencia que mandó con este encargo. */
  referencia?: string
  inicio: number
  registros: Registro[]
  resumen?: ResumenAgente
}

export type Modo = 'nuevo' | 'proyecto'

export interface Conversacion {
  id: string
  titulo: string
  /** El proyecto de «Tus proyectos» al que pertenece; null mientras es un video nuevo sin abrir. */
  proyectoId: string | null
  turnos: Turno[]
  /** El proyecto que entregó el último encargo, en la carpeta del agente. */
  resultado: string | null
  /** Cómo estaba el proyecto antes de lo del agente, para deshacerlo (solo en esta sesión). */
  antes: ProjectFile | null
  aplicado: boolean
  /** La persona cambió el proyecto mientras el agente trabajaba: hay que preguntar. */
  conflicto: boolean
  firmaAlEmpezar: string | null
  /** Lo último que se sabe del proyecto que monta (para su timeline, el del editor; solo en esta sesión). */
  datos: unknown
  creada: number
  actualizada: number
}

interface EstadoAgente {
  abierta: boolean
  conversaciones: Conversacion[]
  /** La que se ve; null es una conversación nueva aún sin empezar. */
  activa: string | null
  /** Para la nueva: de qué proyecto será (null, un video nuevo). */
  destino: string | null
  /** La que está trabajando ahora (solo una a la vez). */
  enMarcha: string | null
  busqueda: string
  referencia: string | null
  archivos: string[]
  ajustes: AgentSettings | null
  /** El modelo y su clave a la vista (desde la barra lateral, el menú o el botón del modelo). */
  ajustando: boolean
  /** Las conversaciones por las que se pasó, para «atrás» y «adelante» (null: una nueva). */
  atras: (string | null)[]
  adelante: (string | null)[]
}

export const useAgente = create<EstadoAgente>(() => ({
  abierta: false,
  conversaciones: [],
  activa: null,
  destino: null,
  enMarcha: null,
  busqueda: '',
  referencia: null,
  archivos: [],
  ajustes: null,
  ajustando: false,
  atras: [],
  adelante: [],
}))

const get = () => useAgente.getState()
const set = useAgente.setState

/** Lo que enseña la columna del centro: la conversación activa (o la nueva) ya resuelta. */
export interface Vista {
  conversacion: Conversacion | null
  modo: Modo
  proyectoId: string | null
  turnos: Turno[]
  resultado: string | null
  aplicado: boolean
  conflicto: boolean
  datos: unknown
  /** Esta conversación está trabajando. */
  trabajando: boolean
  /** Alguna está trabajando: no se puede empezar otra. */
  ocupado: boolean
  puedeDeshacer: boolean
}

const SIN_TURNOS: Turno[] = []

export function vista(s: EstadoAgente): Vista {
  const c = s.conversaciones.find((x) => x.id === s.activa) ?? null
  const proyectoId = c ? c.proyectoId : s.destino
  return {
    conversacion: c,
    modo: proyectoId ? 'proyecto' : 'nuevo',
    proyectoId,
    turnos: c?.turnos ?? SIN_TURNOS,
    resultado: c?.resultado ?? null,
    aplicado: c?.aplicado ?? false,
    conflicto: c?.conflicto ?? false,
    datos: c ? c.datos : null,
    trabajando: Boolean(c) && s.enMarcha === c!.id,
    ocupado: s.enMarcha !== null,
    puedeDeshacer: Boolean(c?.aplicado && c.antes),
  }
}

export const useVista = () => useAgente(useShallow(vista))

/** Cambia una conversación (y la sube en su lista). */
function cambiar(id: string, cambio: Partial<Conversacion> | ((c: Conversacion) => Partial<Conversacion>)): void {
  set((s) => ({
    conversaciones: s.conversaciones.map((c) => (c.id === id ? { ...c, ...(typeof cambio === 'function' ? cambio(c) : cambio), actualizada: Date.now() } : c)),
  }))
}

const conversacion = (id: string | null) => get().conversaciones.find((c) => c.id === id) ?? null

/** Para saber si el proyecto del editor cambió mientras el agente trabajaba. */
function firma(): string {
  const text = JSON.stringify(projectData())
  let hash = 5381
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0
  return `${text.length}.${hash >>> 0}`
}

const proyectoConAlgo = () => {
  const s = useStore.getState()
  return s.projectId && !isBlank(s.clips, s.items) ? s.projectId : null
}

/** Abre en el editor el proyecto de la conversación si no es el abierto. */
async function abrirProyecto(id: string): Promise<boolean> {
  if (useStore.getState().projectId === id) return true
  if (!useStore.getState().projects.some((p) => p.id === id)) await refreshProjects()
  if (!useStore.getState().projects.some((p) => p.id === id)) {
    notify('Ese proyecto ya no está en «Tus proyectos».', { kind: 'error' })
    return false
  }
  if (!(await leaveProject())) return false
  await dropDiscarded()
  await openStored(id)
  return useStore.getState().projectId === id
}

// ——— Guardado en este equipo ———

const CLAVE = 'primecut.agente.conversaciones'
const MAXIMO = 120

function guardar(): void {
  const limpias = get().conversaciones.slice(0, MAXIMO).map((c) => ({
    ...c,
    antes: null,
    datos: null,
    // Las imágenes las sirve la aplicación solo mientras está abierta.
    turnos: c.turnos.map((t) => ({ ...t, registros: t.registros.map((r) => (r.evento.tipo === 'resultado' && r.evento.urls.length ? { ...r, evento: { ...r.evento, urls: [] } } : r)) })),
  }))
  try {
    localStorage.setItem(CLAVE, JSON.stringify(limpias))
  } catch (e) {
    // Sin sitio: se sigue en memoria y se avisa una vez.
    notify(`No se pudieron guardar las conversaciones del agente: ${(e as Error).message}`, { key: 'agente-guardar', kind: 'error' })
  }
}

/** Lee las conversaciones guardadas; lo que no se entiende se deja fuera. */
export function leerGuardadas(texto: string | null): Conversacion[] {
  if (!texto) return []
  let crudo: unknown
  try {
    crudo = JSON.parse(texto)
  } catch {
    return [] // roto: se empieza sin historial
  }
  if (!Array.isArray(crudo)) return []
  const texto_ = (v: unknown) => (typeof v === 'string' ? v : null)
  const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
  return crudo.flatMap((v): Conversacion[] => {
    if (typeof v !== 'object' || v === null) return []
    const o = v as Record<string, unknown>
    const id = texto_(o.id)
    if (!id || !Array.isArray(o.turnos)) return []
    const turnos = o.turnos.flatMap((t): Turno[] => {
      if (typeof t !== 'object' || t === null) return []
      const x = t as Record<string, unknown>
      const encargo = texto_(x.encargo)
      if (!encargo) return []
      const registros = (Array.isArray(x.registros) ? x.registros : []).flatMap((r): Registro[] => {
        const ev = typeof r === 'object' && r !== null ? leerEvento((r as Record<string, unknown>).evento) : null
        return ev ? [{ evento: ev, en: numero((r as Record<string, unknown>).en) }] : []
      })
      const fin = registros.find((r) => r.evento.tipo === 'fin')?.evento
      const adjuntos = (Array.isArray(x.adjuntos) ? (x.adjuntos as unknown[]) : []).filter((a): a is string => typeof a === 'string')
      const referencia = texto_(x.referencia)
      return [
        {
          encargo,
          ...(adjuntos.length ? { adjuntos } : {}),
          ...(referencia ? { referencia } : {}),
          inicio: numero(x.inicio),
          registros,
          ...(fin?.tipo === 'fin' ? { resumen: fin.resumen } : {}),
        },
      ]
    })
    return [
      {
        id,
        titulo: texto_(o.titulo) ?? turnos[0]?.encargo ?? 'Conversación',
        proyectoId: texto_(o.proyectoId),
        turnos,
        resultado: texto_(o.resultado),
        antes: null,
        aplicado: o.aplicado === true,
        conflicto: o.conflicto === true,
        firmaAlEmpezar: null,
        datos: null,
        creada: numero(o.creada),
        actualizada: numero(o.actualizada),
      },
    ]
  })
}

// ——— Ajustes ———

export async function leerAjustes(): Promise<void> {
  try {
    set({ ajustes: await platform.agentSettings() })
  } catch (e) {
    notify(`No se pudieron leer los ajustes del agente: ${(e as Error).message}`, { kind: 'error' })
  }
}

export async function guardarAjustes(proveedor: string, modelo: string, clave?: string, nombre?: string): Promise<boolean> {
  try {
    set({ ajustes: await platform.agentSaveSettings(proveedor, modelo, clave, nombre) })
    return true
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
    return false
  }
}

// ——— La barra lateral ———

/** Abre la pantalla donde se dejó; si no había nada, una conversación nueva sobre lo abierto. */
export function abrirAgente(): void {
  const s = get()
  if (!s.activa || !conversacion(s.activa)) set({ activa: null, destino: proyectoConAlgo() })
  set({ abierta: true })
  if (!get().ajustes) void leerAjustes()
  void refreshProjects()
}

export const cerrarAgente = () => set({ abierta: false })

/** Enseña u oculta el modelo y su clave. */
export function verAjustes(ver = !get().ajustando): void {
  set({ ajustando: ver })
  if (ver && !get().ajustes) void leerAjustes()
}

/** Pasa a otra conversación (null: una nueva) y deja el rastro para «atrás». */
function ir(activa: string | null, cambio: Partial<EstadoAgente> = {}): void {
  const s = get()
  set({ ...(s.activa === activa ? {} : { atras: [...s.atras, s.activa].slice(-40), adelante: [] }), activa, ...cambio })
}

/** Las que se quitaron de la lista se saltan al ir atrás o adelante. */
const sigue = (id: string | null) => id === null || conversacion(id) !== null

export const puedeIr = (s: EstadoAgente, hacia: 'atras' | 'adelante') => s[hacia].some((id) => id === null || s.conversaciones.some((c) => c.id === id))

/** «Atrás» y «adelante» de la barra de arriba, como en un navegador. */
export function irA(hacia: 'atras' | 'adelante'): void {
  const s = get()
  const pila = s[hacia].filter(sigue)
  const otra = hacia === 'atras' ? pila.pop() : pila.shift()
  if (otra === undefined) return
  const vuelta = hacia === 'atras' ? { atras: pila, adelante: [s.activa, ...s.adelante] } : { adelante: pila, atras: [...s.atras, s.activa] }
  set({ ...vuelta, activa: otra, ...(otra === null ? { destino: proyectoConAlgo() } : {}) })
}

/** Una conversación nueva: de un proyecto o, sin él, un video nuevo. */
export function nuevaConversacion(proyectoId?: string | null): void {
  ir(null, { destino: proyectoId === undefined ? proyectoConAlgo() : proyectoId, referencia: null, archivos: [] })
}

/** Para la nueva, antes de empezar: de qué proyecto será. */
export function elegirDestino(proyectoId: string | null): void {
  if (get().activa === null) set({ destino: proyectoId })
}

export const elegirConversacion = (id: string) => ir(id)
export const buscar = (texto: string) => set({ busqueda: texto })

/** Quita una conversación de la lista (el proyecto y la carpeta del agente se quedan). */
export function quitarConversacion(id: string): void {
  if (get().enMarcha === id) return
  set((s) => ({ conversaciones: s.conversaciones.filter((c) => c.id !== id), activa: s.activa === id ? null : s.activa }))
}

export async function elegirMaterial(kind: 'referencia' | 'material'): Promise<void> {
  try {
    const elegidos = await platform.agentPick(kind)
    if (!elegidos.length) return
    if (kind === 'referencia') set({ referencia: elegidos[0] })
    else set((s) => ({ archivos: [...new Set([...s.archivos, ...elegidos])] }))
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

const ES_VIDEO = /\.(mp4|mov|m4v|webm|mkv)$/i

/**
 * Archivos soltados sobre la pantalla: como material (logo, fotos, música) o, si se sueltan en «Video de
 * referencia», el primer video como referencia y lo demás como material.
 */
export async function soltarMaterial(soltados: ArrayLike<File>, kind: 'referencia' | 'material'): Promise<void> {
  if (!soltados.length) return
  if (vista(get()).ocupado) {
    notify('Espera a que termine: lo que sueltes ahora irá con el próximo encargo.', { key: 'agente-soltar' })
    return
  }
  try {
    const rutas = await platform.agentDrop(soltados)
    if (!rutas.length) return
    const referencia = kind === 'referencia' ? rutas.find((r) => ES_VIDEO.test(r)) : undefined
    const material = rutas.filter((r) => r !== referencia)
    set((s) => ({ ...(referencia ? { referencia } : {}), archivos: [...new Set([...s.archivos, ...material])] }))
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

export const quitarAdjunto =(ruta: string) => set((s) => ({ referencia: s.referencia === ruta ? null : s.referencia, archivos: s.archivos.filter((a) => a !== ruta) }))

// ——— Trabajar ———

/** Lo que se escribe abajo: un encargo nuevo o, si esta conversación trabaja, una corrección. */
export async function enviar(texto: string): Promise<boolean> {
  const encargo = texto.trim()
  if (!encargo) return false
  const s = get()
  if (s.enMarcha) {
    if (s.enMarcha !== s.activa) {
      notify('Otra conversación está trabajando: espera a que termine o párala.', { key: 'agente' })
      return false
    }
    try {
      await platform.agentSay(encargo)
      return true
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
      return false
    }
  }
  let c = conversacion(s.activa)
  if (c?.conflicto) {
    notify('Antes decide qué hacer con lo último del agente.', { key: 'agente' })
    return false
  }
  const proyectoId = c ? c.proyectoId : s.destino
  // Sobre un proyecto: tiene que estar abierto en el editor (se abre si hace falta).
  if (proyectoId && !(await abrirProyecto(proyectoId))) return false
  if (!c) {
    const ahora = Date.now()
    c = { id: crypto.randomUUID(), titulo: frase(encargo, 70), proyectoId, turnos: [], resultado: null, antes: null, aplicado: false, conflicto: false, firmaAlEmpezar: null, datos: null, creada: ahora, actualizada: ahora }
    set((x) => ({ conversaciones: [c!, ...x.conversaciones], activa: c!.id }))
  }
  const historial = c.turnos.map((t) => ({
    encargo: t.encargo,
    ...(t.resumen?.resumenDelModelo ? { resumen: t.resumen.resumenDelModelo } : {}),
    // Lo que solo preguntó viaja marcado: así sabe que aún no montó nada.
    ...(t.resumen?.estado === 'pregunta' ? { pregunto: true } : {}),
  }))
  const antes = proyectoId ? projectData() : null
  // Un video nuevo que aún no se abrió sigue sobre lo que entregó el agente.
  const baseRuta = !proyectoId && c.resultado ? c.resultado : undefined
  const turno: Turno = {
    encargo,
    ...(s.archivos.length ? { adjuntos: [...s.archivos] } : {}),
    ...(s.referencia ? { referencia: s.referencia } : {}),
    inicio: Date.now(),
    registros: [],
  }
  // El material de los encargos anteriores de esta conversación sigue valiendo: un logo de antes no se pierde.
  const material = [...new Set([...c.turnos.flatMap((t) => t.adjuntos ?? []), ...s.archivos])]
  const referencia = s.referencia ?? c.turnos.findLast((t) => t.referencia)?.referencia
  const id = c.id
  cambiar(id, (x) => ({ turnos: [...x.turnos, turno], conflicto: false, aplicado: false, ...(antes ? { antes, firmaAlEmpezar: firma(), datos: antes } : {}) }))
  set({ enMarcha: id })
  try {
    await platform.agentStart({
      encargo,
      ...(material.length ? { archivos: material } : {}),
      ...(referencia ? { referencia } : {}),
      ...(antes ? { base: antes, nombre: useStore.getState().project ?? undefined } : {}),
      ...(baseRuta ? { baseRuta } : {}),
      ...(historial.length ? { historial } : {}),
    })
    // El material ya está copiado en la carpeta del agente: no se vuelve a mandar.
    set({ archivos: [], referencia: null })
    return true
  } catch (e) {
    set({ enMarcha: null })
    cambiar(id, (x) => ({ turnos: x.turnos.slice(0, -1) }))
    if (!conversacion(id)?.turnos.length) quitarConversacion(id)
    notify((e as Error).message, { kind: 'error' })
    return false
  }
}

export async function parar(): Promise<void> {
  try {
    await platform.agentStop()
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

function anotar(id: string, evento: EventoAgente): void {
  cambiar(id, (c) => {
    const turnos = [...c.turnos]
    const turno = turnos.at(-1)
    if (!turno) return {}
    turnos[turnos.length - 1] = { ...turno, registros: [...turno.registros, { evento, en: Date.now() - turno.inicio }] }
    return { turnos }
  })
}

/** Lo que llega de la aplicación mientras el agente trabaja. */
export function alEvento(crudo: unknown): void {
  const evento = leerEvento(crudo)
  const id = get().enMarcha
  if (!evento || !id || !conversacion(id)) return
  if (evento.tipo === 'cambio' && evento.datos !== undefined) cambiar(id, { datos: evento.datos })
  // Los pasos y los tokens no se enseñan uno a uno: solo se guardan los que cuentan algo.
  if (evento.tipo !== 'paso' && evento.tipo !== 'tokens' && evento.tipo !== 'cambio') anotar(id, evento)
  if (evento.tipo === 'fin') void acabar(id, evento.resumen)
  if (evento.tipo === 'salida') set({ enMarcha: null })
}

async function acabar(id: string, resumen: ResumenAgente): Promise<void> {
  // Si solo preguntó, no entregó nada: lo de antes (su resultado, el proyecto) se queda como estaba.
  const pregunto = resumen.estado === 'pregunta'
  cambiar(id, (c) => {
    const turnos = [...c.turnos]
    turnos[turnos.length - 1] = { ...turnos[turnos.length - 1], resumen }
    return { turnos, ...(resumen.existeProyecto && !pregunto ? { resultado: resumen.proyecto } : {}) }
  })
  set({ enMarcha: null })
  const aviso = (texto: string) => {
    if (!get().abierta || get().activa !== id) notify(texto, { key: 'agente', action: { label: 'Ver', run: () => verConversacion(id) } })
  }
  if (pregunto) return aviso('El agente te pregunta algo antes de montar.')
  if (!resumen.existeProyecto) return aviso('El agente se paró sin entregar nada.')
  try {
    cambiar(id, { datos: await platform.agentProject(resumen.proyecto) })
  } catch (e) {
    notify(`No se pudo leer lo que hizo el agente: ${(e as Error).message}`, { kind: 'error' })
    return
  }
  const c = conversacion(id)!
  if (!c.proyectoId) return aviso(resumen.estado === 'terminado' ? 'El agente terminó tu video.' : 'El agente se paró: mira lo que hizo.')
  // Sobre el proyecto: si nadie lo tocó y terminó bien, se pone solo; si no, se pregunta.
  const intacto = useStore.getState().projectId === c.proyectoId && firma() === c.firmaAlEmpezar
  if (intacto && resumen.estado === 'terminado') await aplicar(id)
  else cambiar(id, { conflicto: true })
  aviso('El agente terminó.')
}

function verConversacion(id: string): void {
  ir(id)
  abrirAgente()
}

/** Pone en el proyecto lo que hizo el agente: un solo paso de deshacer. */
export async function aplicar(id = get().activa): Promise<void> {
  const c = conversacion(id)
  if (!c?.resultado || !c.proyectoId) return
  if (!(await abrirProyecto(c.proyectoId))) return
  try {
    const antes = c.conflicto || !c.antes ? projectData() : c.antes
    const datos = await platform.agentProject(c.resultado)
    await replaceProject(datos)
    cambiar(c.id, { aplicado: true, conflicto: false, datos, antes })
  } catch (e) {
    notify(`No se pudo poner lo del agente: ${(e as Error).message}`, { kind: 'error' })
  }
}

/** Se queda lo de la persona: lo del agente no se pone (sigue en su carpeta). */
export function quedarmeConLoMio(): void {
  const id = get().activa
  if (id) cambiar(id, { conflicto: false, aplicado: false, datos: useStore.getState().projectId === conversacion(id)?.proyectoId ? projectData() : null })
}

/** Vuelve a como estaba antes del último encargo (también es un paso de deshacer). */
export async function deshacerAgente(): Promise<void> {
  const c = conversacion(get().activa)
  if (!c?.antes || !c.aplicado || !c.proyectoId) return
  if (!(await abrirProyecto(c.proyectoId))) return
  try {
    await replaceProject(c.antes)
    cambiar(c.id, { aplicado: false, datos: c.antes })
    notify('Se quitó lo último del agente.', { key: 'agente' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** «Abrir en el editor»: el video nuevo entra en «Tus proyectos» y la conversación queda en él. */
export async function abrirEnEditor(): Promise<void> {
  const c = conversacion(get().activa)
  if (!c?.resultado || get().enMarcha === c.id) return
  if (c.proyectoId) {
    if (await abrirProyecto(c.proyectoId)) set({ abierta: false })
    return
  }
  try {
    if (!(await leaveProject())) return
    const abierto = await platform.agentOpen(c.resultado)
    await dropDiscarded()
    const nombre = (abierto.project as { name?: unknown }).name
    await loadProject(abierto.project, abierto.id, typeof nombre === 'string' ? nombre : null)
    cambiar(c.id, { proyectoId: abierto.id, aplicado: false, antes: null, datos: abierto.project })
    set({ abierta: false })
    void refreshProjects()
  } catch (e) {
    notify(`No se pudo abrir: ${(e as Error).message}`, { kind: 'error' })
  }
}

/** «Descartar» un video nuevo: la conversación sale de la lista (el proyecto queda en la carpeta del agente). */
export function descartar(): void {
  const id = get().activa
  if (id && get().enMarcha !== id) quitarConversacion(id)
}

/** La bitácora de un encargo. */
export const lineasDe = (turno: Turno, ultimo: boolean, trabajando: boolean) => bitacora(turno.registros, ultimo && trabajando)

export function startAgente(): void {
  set({ conversaciones: leerGuardadas(localStorage.getItem(CLAVE)) })
  // Guarda un momento después de cada cambio de las conversaciones.
  let espera: ReturnType<typeof setTimeout> | undefined
  useAgente.subscribe((s, antes) => {
    if (s.conversaciones === antes.conversaciones) return
    clearTimeout(espera)
    espera = setTimeout(guardar, 600)
  })
  platform.onAgent(alEvento)
}
