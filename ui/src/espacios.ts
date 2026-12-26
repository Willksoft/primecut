/**
 * Los espacios: se invita una vez y se ve todo lo del equipo. Aquí se crean, se llenan y se mantienen al día junto
 * con sus carpetas (los «tableros»). Qué hay dentro lo dice el documento del espacio (model/espacio.ts).
 */
import { mirarClientes } from './cliente'
import { cosasDe, espacioNuevo, ponerCosa, quitarCosa, renombrarCosa, type Cosa } from './model/espacio'
import { leerDocumento, nombreDe } from './model/nube'
import { tr } from './i18n/lang'
import { cambiarTarjeta, crearTarjeta, estadosDe, firmar, renombrar, tableroNuevo, type Tarjeta } from './model/tablero'
import { ahora, avisar, borrarTablero, cargarTableros, crearCompartido, elegirEnGoogle, elegirLugar, entrar, ponerTablero, sincronizarTablero, tocar, useNube, yo, type Tablero } from './nube'
import { nubeApi, type Enlace } from './nubeApi'

const get = useNube.getState
const set = useNube.setState

export const espaciosDe = (tableros: Record<string, Tablero>): Tablero[] =>
  Object.values(tableros)
    .filter((t) => t.doc.clase === 'espacio')
    .sort((a, b) => nombreDe(a.doc).localeCompare(nombreDe(b.doc)))

const carpetaDe = (espacio: string): string => {
  const enlace = get().tableros[espacio]?.enlace
  if (!enlace) throw new Error('Ese espacio ya no está.')
  return enlace.carpeta
}

/** Un espacio nuevo en el Drive de quien lo crea. Falso si no se llegó a entrar con Google. */
export async function crearEspacio(nombre: string): Promise<string | null> {
  if (!(await entrar())) return null
  const doc = espacioNuevo(nombre, yo(), ahora())
  const enlace = await crearCompartido(doc, 'espacio.json', await nubeApi.carpeta(`Prime Cut Pro · ${nombre}`))
  ponerTablero(doc.id, { doc, enlace })
  elegirLugar(doc.id)
  return doc.id
}

export const meter = (espacio: string, cosa: Cosa): void => tocar(espacio, (doc, quien, en) => ponerCosa(doc, cosa, quien, en))

export async function compartirTablero(id: string, espacio?: string): Promise<void> {
  const tablero = get().tableros[id]
  if (!tablero || tablero.enlace) return
  const doc = firmar(tablero.doc, yo())
  const nombre = nombreDe(doc)
  const enlace = await crearCompartido(doc, espacio ? `${nombre}.json` : 'tablero.json', espacio ? carpetaDe(espacio) : await nubeApi.carpeta(`Prime Cut Pro · ${nombre}`))
  // Lo que se tocó mientras se subía se conserva y va en la siguiente vuelta.
  const hoy = get().tableros[id]
  if (espacio) meter(espacio, { id, clase: 'tablero', nombre, carpeta: enlace.carpeta, archivo: enlace.archivo })
  ponerTablero(id, { doc: firmar(hoy.doc, yo()), enlace: { ...enlace, pendiente: hoy.doc !== tablero.doc, ...(espacio ? { espacio } : {}) } })
  if (espacio && get().activo === id) elegirLugar(espacio, id)
}

export function crearTablero(nombre: string, plantilla: string, espacio?: string): string {
  const doc = tableroNuevo(nombre, plantilla, yo(), ahora(), tr)
  ponerTablero(doc.id, { doc, enlace: null })
  elegirLugar(espacio ?? '', doc.id)
  if (espacio) compartirTablero(doc.id, espacio).catch(avisar)
  return doc.id
}

/** Un .primecut entra en un tablero. Donde ya estaba se le apunta su código de Drive, que es con el que lo abren los demás. */
export function ponerProyecto(tablero: string | null, proyecto: NonNullable<Tarjeta['proyecto']>): void {
  let dentro = false
  for (const [id, { doc }] of Object.entries(get().tableros)) {
    if (doc.clase !== 'tablero') continue
    const suya = estadosDe(doc)
      .flatMap((e) => e.tarjetas)
      .find((t) => t.proyecto?.id === proyecto.id)
    if (!suya) continue
    dentro ||= id === tablero
    if (proyecto.codigo) tocar(id, (d, quien, en) => cambiarTarjeta(d, suya.id, { proyecto }, quien, en))
  }
  if (!tablero || dentro) return
  tocar(tablero, (doc, quien, en) => {
    const nueva = crearTarjeta(doc, estadosDe(doc)[0].id, proyecto.nombre, quien, en)
    return cambiarTarjeta(nueva.doc, nueva.id, { proyecto }, quien, en)
  })
}

export function renombrarTablero(id: string, nombre: string): void {
  tocar(id, (doc, quien, en) => renombrar(doc, nombre, quien, en))
  const espacio = get().tableros[id]?.enlace?.espacio
  if (espacio) tocar(espacio, (doc, quien, en) => renombrarCosa(doc, id, nombre, quien, en))
}

/** Lo quita de este equipo y, si va en un espacio, también para los demás. El archivo sigue en Drive. */
export async function quitarTablero(id: string): Promise<void> {
  const espacio = get().tableros[id]?.enlace?.espacio
  if (espacio) tocar(espacio, (doc, quien, en) => quitarCosa(doc, id, quien, en))
  await borrarTablero(id)
}

/** Deja de ver un espacio en este equipo, con sus tableros. En Drive no cambia nada. */
export async function salirDelEspacio(id: string): Promise<void> {
  for (const [otro, t] of Object.entries(get().tableros)) if (t.enlace?.espacio === id) await borrarTablero(otro)
  await borrarTablero(id)
}

// ---------- Al día ----------

/** Lo que Google aún no deja ver se vuelve a mirar cada minuto, no en cada vuelta. */
const mirado = new Map<string, { clave: string; en: number }>()

/** Trae los tableros que otros han metido en el espacio y quita los que han sacado. */
export async function traerEspacio(id: string, ya = false): Promise<void> {
  const espacio = get().tableros[id]
  if (!espacio?.enlace || !get().cuenta) return
  const cosas = cosasDe(espacio.doc)
  for (const [otro, t] of Object.entries(get().tableros)) if (t.enlace?.espacio === id && !cosas.some((c) => c.id === otro)) await borrarTablero(otro)
  const faltan = cosas.filter((c) => c.clase === 'tablero' && !get().tableros[c.id])
  const clave = faltan.map((c) => c.archivo).join()
  const antes = mirado.get(id)
  if (!ya && antes?.clave === clave && Date.now() - antes.en < 60_000) return
  mirado.set(id, { clave, en: Date.now() })
  const { archivos } = faltan.length ? await nubeApi.meta(faltan.map((c) => c.archivo)) : { archivos: [] }
  const cerrados: string[] = []
  for (const [i, cosa] of faltan.entries()) {
    const meta = archivos[i]
    const { texto } = meta ? await nubeApi.leer(cosa.archivo) : { texto: null }
    const doc = texto === null ? null : leerDocumento(JSON.parse(texto))
    if (!meta || !doc) {
      cerrados.push(cosa.archivo)
      continue
    }
    const enlace: Enlace = { carpeta: cosa.carpeta, archivo: cosa.archivo, edita: meta.edita, comparte: meta.comparte, huella: meta.huella, pendiente: false, espacio: id }
    ponerTablero(doc.id, { doc, enlace })
    if (get().lugar === id && !get().activo) elegirLugar(id)
  }
  set((s) => ({ cerrados: { ...s.cerrados, [id]: cerrados } }))
}

/** Google pide confirmar una vez los archivos que creó otra persona: se confirman todos juntos. */
export async function abrirCerrados(id: string): Promise<void> {
  try {
    await elegirEnGoogle([carpetaDe(id), ...(get().cerrados[id] ?? [])])
    await traerEspacio(id, true)
  } catch (e) {
    avisar(e)
  }
}

const VUELTA = 12_000
let reloj = 0

async function vuelta(): Promise<void> {
  if (document.hidden) return
  await cargarTableros()
  const compartidos = Object.entries(get().tableros).filter(([, t]) => t.enlace)
  await Promise.all(compartidos.map(([id]) => sincronizarTablero(id)))
  for (const [id, t] of compartidos) if (t.doc.clase === 'espacio') await traerEspacio(id)
  await mirarClientes(45_000)
}

export async function abrirTableros(): Promise<void> {
  set({ abierta: true })
  try {
    await cargarTableros()
  } catch (e) {
    avisar(e)
  }
  const dar = () => void vuelta().catch((e: unknown) => console.warn('No se pudo poner al día', e))
  window.clearInterval(reloj)
  reloj = window.setInterval(dar, VUELTA)
  dar()
}

export function cerrarTableros(): void {
  window.clearInterval(reloj)
  set({ abierta: false })
}
