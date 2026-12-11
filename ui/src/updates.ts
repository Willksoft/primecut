import { newerVersion, parseUpdateInfo, shouldCheck, type UpdateInfo } from './model/updates'
import { hosted, platform } from './platform'
import { usePrefs } from './preferences'
import { dismiss, notify } from './store'

const LAST_CHECK = 'primecut.updates.lastCheck'

function lastCheck(): number | null {
  const value = Number(localStorage.getItem(LAST_CHECK))
  return Number.isFinite(value) && value > 0 ? value : null
}

function download(url: string): void {
  platform.openUpdate(url).catch((e: unknown) => notify(e instanceof Error ? e.message : String(e), { kind: 'error' }))
}

/**
 * «Actualizar»: la aplicación baja el instalador y lo deja listo para instalarse al cerrar (tus proyectos y FFmpeg se
 * quedan). Una copia que no salió del instalador (compilada, de prueba) abre la descarga como antes.
 */
async function install(info: UpdateInfo): Promise<void> {
  if (!info.instalador) return download(info.descarga)
  notify(`Descargando la versión ${info.version}…`, { kind: 'busy', key: 'update' })
  const reply = await platform.installUpdate(info.instalador).catch((e: unknown) => {
    notify(`No se pudo descargar la versión nueva: ${e instanceof Error ? e.message : String(e)}`, {
      kind: 'error',
      key: 'update',
      action: { label: 'Descargar', run: () => download(info.descarga) },
    })
    return null
  })
  if (!reply) return
  if (!reply.ready) {
    dismiss('update')
    return download(info.descarga)
  }
  notify(`La ${info.version} está lista: se instala al cerrar Prime Cut Pro.`, {
    kind: 'success',
    key: 'update',
    action: { label: 'Reiniciar', run: () => void platform.restartToUpdate() },
  })
}

/**
 * Pregunta a la web si hay una versión más nueva y la avisa con un botón para instalarla.
 * `manual`: la pidió la persona, así que también se dice «estás al día» o por qué no se pudo mirar.
 */
export async function checkForUpdates(manual = false): Promise<void> {
  if (!hosted) {
    if (manual) notify('Las actualizaciones se buscan desde la aplicación instalada.', { kind: 'info' })
    return
  }
  const reply = await platform.updates().catch(() => null)
  localStorage.setItem(LAST_CHECK, String(Date.now()))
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
  if (nueva) {
    // Con acción no se va solo: se queda hasta que la persona lo cierre o actualice.
    notify(`Hay una versión nueva de Prime Cut Pro: la ${nueva.version} (tienes la ${reply.current}). Tus proyectos no se tocan al actualizar.`, {
      kind: 'info',
      key: 'update',
      action: { label: 'Actualizar', run: () => void install(nueva) },
    })
  } else if (manual) notify(`Tienes la última versión (${reply.current}).`, { kind: 'success' })
}

/** Al abrir: si está encendido y pasó un día desde la última vez, mira en segundo plano sin estorbar el arranque. */
export function checkForUpdatesLater(delayMs = 8000): () => void {
  if (!hosted || !usePrefs.getState().updateChecks || !shouldCheck(lastCheck(), Date.now())) return () => {}
  const timer = setTimeout(() => void checkForUpdates(false), delayMs)
  return () => clearTimeout(timer)
}
