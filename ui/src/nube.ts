/**
 * La cuenta de Google y los tableros (las carpetas de cada espacio): entrar, guardar en el equipo y, si se comparten, tenerlos al día en Google Drive.
 * Sin entrar, los tableros funcionan igual y se quedan en este equipo. Los proyectos compartidos están en compartido.ts.
 */
import { create } from 'zustand'
import { language } from './i18n/lang'
import { codigoDe, fusionar, iguales, leerCodigo, leerDocumento, nombreDe, type Documento, type Persona } from './model/nube'
import { nubeApi, type Enlace, type TableroGuardado } from './nubeApi'
import { notify } from './store'

export interface Tablero {
  doc: Documento
  enlace: Enlace | null
}

/** Qué se está compartiendo en el diálogo. */
export type Compartiendo = { clase: Documento['clase']; id: string }

interface EstadoNube {
  disponible: boolean
  cuenta: Persona | null
  /** Se está esperando a que la persona termine en su navegador. */
  esperando: boolean
  /** La pantalla de los tableros. */
  abierta: boolean
  cargados: boolean
  tableros: Record<string, Tablero>
  activo: string | null
  /** El espacio en que se está: '' es el propio. */
  lugar: string
  dialogo: Compartiendo | 'unirme' | 'cuenta' | 'espacio' | null
  /** Por espacio, los archivos que Google aún no deja ver en este equipo. */
  cerrados: Record<string, string[]>
  /** Subiendo o bajando un archivo, de 0 a 1. */
  progreso: number | null
  sinConexion: boolean
}

const LUGAR = 'primecut.nube.lugar'

export const useNube = create<EstadoNube>(() => ({
  disponible: false,
  cuenta: null,
  esperando: false,
  abierta: false,
  cargados: false,
  tableros: {},
  activo: null,
  lugar: localStorage.getItem(LUGAR) ?? '',
  dialogo: null,
  cerrados: {},
  progreso: null,
  sinConexion: false,
}))

const get = useNube.getState
const set = useNube.setState

/** Lo que va el reloj de Google por delante del de este equipo: los turnos y el «último que cambia» se miden con el suyo. */
let desfase = 0
export const oir = (ahora: number): void => {
  desfase = ahora - Date.now()
}
export const ahora = (): number => Date.now() + desfase

/** Quién firma los cambios: quien entró o, sin cuenta, «Tú». */
export const yo = (): Persona => get().cuenta ?? { id: 'local', nombre: 'Tú', correo: '' }

export const mensaje = (e: unknown): string => (e instanceof Error ? e.message : String(e))
export const avisar = (e: unknown): void => notify(mensaje(e), { kind: 'error', key: 'nube' })

// ---------- La cuenta ----------

export async function leerCuenta(): Promise<void> {
  const { disponible, cuenta } = await nubeApi.estado()
  set({ disponible, cuenta })
}

/** Abre el navegador de la persona para entrar. Falso si no se terminó. */
export async function entrar(): Promise<boolean> {
  if (get().cuenta) return true
  if (!get().disponible) {
    notify('Esta copia no trae el acceso a Google.', { kind: 'error', key: 'nube' })
    return false
  }
  set({ esperando: true })
  try {
    set(await nubeApi.entrar())
    return Boolean(get().cuenta)
  } catch (e) {
    avisar(e)
    return false
  } finally {
    set({ esperando: false })
  }
}

export const cancelarEntrada = (): void => {
  void nubeApi.cancelar()
}

export async function salirDeLaCuenta(): Promise<void> {
  set(await nubeApi.salir())
}

/** Da acceso, en el navegador, a los archivos que la aplicación aún no ve. */
export async function elegirEnGoogle(archivos: string[]): Promise<void> {
  set({ esperando: true })
  try {
    await nubeApi.elegir(archivos)
  } finally {
    set({ esperando: false })
  }
}

// ---------- Un documento compartido ----------

export class SinAcceso extends Error {}

/**
 * Pone de acuerdo lo de aquí con lo de Drive: lee solo si cambió, junta las dos copias y escribe si a la de allí le falta
 * algo. `doc` es lo que había al empezar; quien llama lo vuelve a juntar con lo que se haya tocado mientras tanto.
 */
export async function ponerAlDia(doc: Documento, enlace: Enlace, nombre: string): Promise<{ doc: Documento; enlace: Enlace }> {
  const { ahora: hora, archivos } = await nubeApi.meta([enlace.archivo])
  oir(hora)
  const meta = archivos[0]
  if (!meta) throw new SinAcceso('Ya no tienes acceso a este archivo compartido.')
  let junto = doc
  let falta = enlace.pendiente
  let huella = enlace.huella
  if (meta.huella !== enlace.huella || !enlace.huella) {
    const { texto } = await nubeApi.leer(enlace.archivo)
    const suyo = texto === null ? null : leerDocumento(JSON.parse(texto))
    if (!suyo) throw new Error('El archivo compartido no se entiende.')
    junto = fusionar(doc, suyo)
    falta = !iguales(junto, suyo)
    huella = meta.huella
  }
  if (falta && meta.edita) {
    const escrito = await nubeApi.escribir({ archivo: enlace.archivo }, nombre, JSON.stringify(junto))
    oir(escrito.ahora)
    huella = escrito.huella
  }
  return { doc: junto, enlace: { ...enlace, edita: meta.edita, comparte: meta.comparte, huella, pendiente: false } }
}

/** Sube el documento a una carpeta de Drive. */
export async function crearCompartido(doc: Documento, nombre: string, carpeta: string): Promise<Enlace> {
  const escrito = await nubeApi.escribir({ carpeta }, nombre, JSON.stringify(doc))
  oir(escrito.ahora)
  return { carpeta, archivo: escrito.id, edita: true, comparte: true, huella: escrito.huella, pendiente: false }
}

// ---------- Los tableros (y los espacios, que se guardan y se juntan igual) ----------

const guardando = new Map<string, number>()
const borrados = new Set<string>()

/** Antes de escribir se junta con lo que haya en el archivo: pudo cambiarlo un agente desde fuera. */
async function guardar(id: string): Promise<void> {
  await cargarTableros()
  const tablero = get().tableros[id]
  if (tablero) await nubeApi.guardarTablero(id, tablero)
}

function guardarPronto(id: string): void {
  window.clearTimeout(guardando.get(id))
  guardando.set(
    id,
    window.setTimeout(() => {
      guardando.delete(id)
      guardar(id).catch(avisar)
    }, 400),
  )
}

export function ponerTablero(id: string, tablero: Tablero): void {
  borrados.delete(id)
  set((s) => ({ tableros: { ...s.tableros, [id]: tablero } }))
  guardarPronto(id)
}

function leerTablero(dato: TableroGuardado): Tablero | null {
  const doc = leerDocumento(dato.doc)
  return doc && doc.clase !== 'proyecto' ? { doc, enlace: dato.enlace ?? null } : null
}

const primero = (tableros: Record<string, Tablero>, lugar: string) =>
  Object.keys(tableros).find((id) => tableros[id].doc.clase === 'tablero' && (tableros[id].enlace?.espacio ?? '') === lugar) ?? null

/** Pasa a otro espacio, con su primer tablero a la vista (o el que se diga). */
export function elegirLugar(lugar: string, activo?: string): void {
  localStorage.setItem(LUGAR, lugar)
  set((s) => ({ lugar, activo: activo ?? primero(s.tableros, lugar) }))
}

export const verTablero = (id: string): void => elegirLugar(get().tableros[id]?.enlace?.espacio ?? '', id)

/** Lee los guardados y los junta con lo que hay: también entra lo que haya escrito un agente desde fuera. */
export async function cargarTableros(): Promise<void> {
  const leidos = await nubeApi.tableros()
  set((s) => {
    const tableros = { ...s.tableros }
    for (const dato of leidos) {
      const uno = leerTablero(dato)
      if (!uno || borrados.has(uno.doc.id)) continue
      const mio = tableros[uno.doc.id]
      if (!mio) tableros[uno.doc.id] = uno
      else {
        const doc = fusionar(mio.doc, uno.doc)
        if (iguales(doc, mio.doc)) continue
        tableros[uno.doc.id] = { doc, enlace: mio.enlace && { ...mio.enlace, pendiente: true } }
      }
    }
    const lugar = tableros[s.lugar] ? s.lugar : ''
    return { tableros, cargados: true, lugar, activo: s.activo && tableros[s.activo] ? s.activo : primero(tableros, lugar) }
  })
}

/** Cambia un tablero: se ve al momento, se guarda en el equipo y, si es compartido, sube enseguida. */
export function tocar(id: string, cambio: (doc: Documento, quien: Persona, cuando: number) => Documento): void {
  const tablero = get().tableros[id]
  if (!tablero || (tablero.enlace && !tablero.enlace.edita)) return
  const doc = cambio(tablero.doc, yo(), ahora())
  if (doc === tablero.doc) return
  ponerTablero(id, { doc, enlace: tablero.enlace && { ...tablero.enlace, pendiente: true } })
  if (tablero.enlace) subirPronto()
}

export async function borrarTablero(id: string): Promise<void> {
  borrados.add(id)
  window.clearTimeout(guardando.get(id))
  guardando.delete(id)
  await nubeApi.guardarTablero(id, null)
  set((s) => {
    const { [id]: _, ...tableros } = s.tableros
    const lugar = s.lugar === id ? '' : s.lugar
    return { tableros, lugar, activo: s.activo === id || lugar !== s.lugar ? primero(tableros, lugar) : s.activo }
  })
}

const enMarcha = new Map<string, { esta: Promise<void>; otra?: Promise<void> }>()

/** Quien lo pide con una vuelta en marcha espera a otra nueva: la de ahora pudo leer Drive antes del cambio. */
export function sincronizarTablero(id: string): Promise<void> {
  const va = enMarcha.get(id)
  if (va) return (va.otra ??= va.esta.then(() => sincronizarTablero(id)))
  const esta = unaVuelta(id).finally(() => enMarcha.delete(id))
  enMarcha.set(id, { esta })
  return esta
}

async function unaVuelta(id: string): Promise<void> {
  const antes = get().tableros[id]
  if (!antes?.enlace || !get().cuenta) return
  try {
    const listo = await ponerAlDia(antes.doc, antes.enlace, 'tablero.json')
    const hoy = get().tableros[id]
    if (!hoy) return
    // Lo que se tocó mientras se hablaba con Drive se conserva y sube en la siguiente vuelta.
    const doc = fusionar(hoy.doc, listo.doc)
    const pendiente = !iguales(doc, listo.doc)
    set({ sinConexion: false })
    if (!iguales(doc, hoy.doc) || JSON.stringify(hoy.enlace) !== JSON.stringify({ ...listo.enlace, pendiente })) ponerTablero(id, { doc, enlace: { ...listo.enlace, pendiente } })
    if (pendiente) subirPronto()
  } catch (e) {
    if (e instanceof SinAcceso && antes.doc.clase === 'espacio') {
      await borrarTablero(id)
      notify(`Ya no estás en el espacio «${nombreDe(antes.doc)}».`, { kind: 'error', key: 'nube' })
    } else if (e instanceof SinAcceso) {
      // Se dejó de compartir: lo que hay se queda aquí como tablero propio.
      ponerTablero(id, { ...antes, enlace: null })
      notify(`Ya no tienes acceso a «${nombreDe(antes.doc)}» en Drive. Queda una copia en este equipo.`, { kind: 'error', key: 'nube' })
    } else {
      console.warn('No se pudo sincronizar el tablero', e)
      set({ sinConexion: true })
    }
  }
}

let subida = 0
function subirPronto(): void {
  window.clearTimeout(subida)
  subida = window.setTimeout(() => {
    for (const [id, t] of Object.entries(get().tableros)) if (t.enlace?.pendiente) void sincronizarTablero(id)
  }, 1200)
}

// ---------- Invitar y unirse ----------

export function invitacion(titulo: string, enlace: Enlace): string {
  const codigo = codigoDe(enlace.carpeta, enlace.archivo)
  return language === 'es'
    ? `Te invito a «${titulo}» en Prime Cut Pro. Descárgala gratis en https://primecutpro.app, pulsa «Espacios» y «Tengo una invitación», y pega este código: ${codigo}`
    : `You're invited to “${titulo}” in Prime Cut Pro. Get it free at https://primecutpro.app, click “Spaces”, then “I have an invitation”, and paste this code: ${codigo}`
}

/** Abre lo que otra persona compartió. Devuelve el documento y cómo llegar a él. */
export async function abrirInvitacion(texto: string): Promise<{ doc: Documento; enlace: Enlace }> {
  const codigo = leerCodigo(texto)
  if (!codigo) throw new Error('Ese código no es de una invitación. Pega el mensaje entero que te mandaron.')
  const mirar = async () => (await nubeApi.meta([codigo.archivo])).archivos[0]
  let meta = await mirar()
  if (!meta) {
    await elegirEnGoogle([codigo.carpeta, codigo.archivo])
    meta = await mirar()
  }
  if (!meta) throw new Error(`No se pudo abrir con ${yo().correo}. Pide que inviten a ese correo.`)
  const { texto: contenido } = await nubeApi.leer(codigo.archivo)
  const doc = contenido === null ? null : leerDocumento(JSON.parse(contenido))
  if (!doc) throw new Error('El archivo compartido no se entiende.')
  return { doc, enlace: { ...codigo, edita: meta.edita, comparte: meta.comparte, huella: meta.huella, pendiente: false } }
}

export function ponerTableroCompartido(doc: Documento, enlace: Enlace): void {
  ponerTablero(doc.id, { doc, enlace })
  if (doc.clase === 'espacio') elegirLugar(doc.id)
  else verTablero(doc.id)
  set({ dialogo: null })
}
