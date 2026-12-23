import { newerVersion, parseUpdateInfo, shouldCheck, type UpdateInfo } from './model/updates'
import { hosted, platform } from './platform'
import { setPref, usePrefs } from './preferences'
import { dismiss, notify } from './store'

const LAST_CHECK = 'primecut.updates.lastCheck'
/** Hay una versión nueva que todavía no se instaló: al abrir se sigue con ella sin esperar al día siguiente. */
const PENDING = 'primecut.updates.pending'
/** Quien deja la aplicación abierta varios días también se entera. */
const LOOK_AGAIN_MS = 60 * 60 * 1000

function lastCheck(): number | null {
  const value = Number(localStorage.getItem(LAST_CHECK))
  return Number.isFinite(value) && value > 0 ? value : null
}

function download(url: string): void {
  platform.openUpdate(url).catch((e: unknown) => notify(e instanceof Error ? e.message : String(e), { kind: 'error' }))
}

/** Baja la versión nueva en segundo plano. Si no se puede sola, se ofrece con el botón de siempre. */
async function installAlone(info: UpdateInfo, current: string): Promise<void> {
  if (!info.instalador) return offer(info, current)
  localStorage.setItem(PENDING, info.version)
  // El motivo no se enseña aquí: nadie lo pidió, y «Actualizar» lo vuelve a intentar y lo dice.
  const reply = await platform.installUpdate(info.instalador, info.version, true).catch(() => null)
  // Mientras bajaba se pudo apagar «Actualizar sola».
  if (reply?.state === 'ready' && !usePrefs.getState().autoUpdate) return void platform.holdUpdate()
  if (reply?.state === 'ready') return ready(info)
  if (reply) localStorage.removeItem(PENDING)
  offer(info, current)
}

/**
 * «Actualizar»: la aplicación baja el instalador y lo deja listo para instalarse al cerrar (tus proyectos y FFmpeg se
 * quedan). Una copia que no salió del instalador (compilada, de prueba) abre la descarga como antes.
 */
async function install(info: UpdateInfo): Promise<void> {
  if (!info.instalador) return download(info.descarga)
  notify(`Descargando la versión ${info.version}…`, { kind: 'busy', key: 'update' })
  const reply = await platform.installUpdate(info.instalador, info.version, false).catch((e: unknown) => {
    notify(`No se pudo descargar la versión nueva: ${e instanceof Error ? e.message : String(e)}`, {
      kind: 'error',
      key: 'update',
      action: { label: 'Descargar', run: () => download(info.descarga) },
    })
    return null
  })
  if (!reply) return
  if (reply.state !== 'ready') {
    dismiss('update')
    return download(info.descarga)
  }
  ready(info)
}

function ready(info: UpdateInfo): void {
  notify(`La ${info.version} está lista: se instala al cerrar Prime Cut Pro.`, {
    kind: 'success',
    key: 'update',
    action: { label: 'Reiniciar', run: () => void platform.restartToUpdate() },
  })
}

function offer(info: UpdateInfo, current: string): void {
  // Con acción no se va solo: se queda hasta que la persona lo cierre o actualice.
  notify(`Hay una versión nueva de Prime Cut Pro: la ${info.version} (tienes la ${current}). Tus proyectos no se tocan al actualizar.`, {
    kind: 'info',
    key: 'update',
    action: { label: 'Actualizar', run: () => void install(info) },
  })
}

/**
 * Los dos interruptores de Configuración: «Actualizar sola» y «Avisar de versiones nuevas». Al apagar cualquiera, lo que ya
 * estaba listo tampoco se instala al cerrar.
 */
export function setUpdates(which: 'autoUpdate' | 'updateChecks', on: boolean): void {
  setPref(which, on)
  if (on || !hosted) return
  localStorage.removeItem(PENDING)
  dismiss('update')
  void platform.holdUpdate()
}

/**
 * Pregunta a la web si hay una versión más nueva: la baja sola o, si eso está apagado, la avisa con un botón.
 * `manual`: la pidió la persona, así que también se dice «estás al día» o por qué no se pudo mirar.
 */
export async function checkForUpdates(manual = false): Promise<void> {
  if (!hosted) {
    if (manual) notify('Las actualizaciones se buscan desde la aplicación instalada.', { kind: 'info' })
    return
  }
  const reply = await platform.updates().catch(() => null)
  // Sin conexión no cuenta como mirado: se vuelve a probar más tarde.
  if (reply?.store || reply?.text) localStorage.setItem(LAST_CHECK, String(Date.now()))
  if (!reply) {
    if (manual) notify('No se pudo buscar una versión nueva.', { kind: 'error' })
    return
  }
  if (reply.store) {
    if (manual) notify(`Tienes la ${reply.current} de la Microsoft Store: se actualiza sola desde la Store.`, { kind: 'info' })
    return
  }
  const info = reply.text ? parseUpdateInfo(reply.text) : null
  if (!info) {
    if (manual) notify('No se pudo leer la última versión. Revisa la conexión a internet y vuelve a probar.', { kind: 'error' })
    return
  }
  const nueva = newerVersion(reply.current, info)
  if (!nueva) {
    localStorage.removeItem(PENDING)
    if (manual) notify(`Tienes la última versión (${reply.current}).`, { kind: 'success' })
    return
  }
  if (!usePrefs.getState().autoUpdate) return offer(nueva, reply.current)
  if (manual) notify(`Descargando la versión ${nueva.version}…`, { kind: 'busy', key: 'update' })
  await installAlone(nueva, reply.current)
}

/** Al abrir y después cada hora: si está encendido y toca (una vez al día), mira en segundo plano sin estorbar. */
export function checkForUpdatesLater(delayMs = 8000): () => void {
  if (!hosted) return () => {}
  const look = (pending: boolean) => {
    if (usePrefs.getState().updateChecks && shouldCheck(lastCheck(), Date.now(), pending)) void checkForUpdates(false)
  }
  const first = setTimeout(() => look(localStorage.getItem(PENDING) !== null), delayMs)
  const again = setInterval(() => look(false), LOOK_AGAIN_MS)
  return () => {
    clearTimeout(first)
    clearInterval(again)
  }
}
