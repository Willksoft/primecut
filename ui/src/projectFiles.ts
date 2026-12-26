/** Los proyectos: guardar solo, recuperar tras un cierre brusco, abrir, crear y guardar copias. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { base, isBlank, isLegacyBase } from './model/background'
import { adoptProjectFonts, embeddedFonts } from './media/ownfonts'
import { missingSystemFonts, systemFonts } from './media/systemfonts'
import { usePrefs } from './preferences'
import { parse, restore, serialize, type ProjectFile } from './model/project'
import { parseTema } from './model/interfaz'
import { duration, type Clip } from './model/timeline'
import { exportMark, fallen } from './crash'
import { hosted, platform, type MediaDto } from './platform'
import { vigilante } from './vigilante'
import { type Snapshot, appended, askMore, discardVoiceover, dismiss, emptyTimeline, leaveAllCompounds, loading, notify, player, proxyRequested, register, setMarks, snapshot, wholeTimeline, get, set } from './store'

export const currentProject = (): ProjectFile => {
  const { order, media, format, fps, resolution, tema, blur, master, sequences, sequence } = get()
  const { clips, items, markers, tracks } = wholeTimeline()
  // El negro que se hace solo para exportar no es del proyecto: no se guarda.
  const own = (id: string) => {
    const path = media[id]?.info.path
    return path && !isLegacyBase(path) ? path : undefined
  }
  // Las otras líneas de tiempo van aparte; la que se edita es la de siempre.
  const at = sequences.findIndex((s) => s.id === sequence)
  const more = sequences.length > 1 && at >= 0 ? { sequences: sequences.filter((s) => s.id !== sequence), sequence: { name: sequences[at].name, at } } : {}
  const file = { ...serialize(order, clips, items, own, tracks, format, markers, (id) => media[id]?.marks, { fps, resolution, blur, master }, more), interfaz: { tema } }
  // Las letras propias usadas viajan dentro del proyecto, para abrirlo en otro equipo.
  const fonts = embeddedFonts(file)
  return fonts.length ? { ...file, fonts } : file
}

/** El tema que trae un proyecto guardado; sin él, el claro. */
const themeOf = (file: ProjectFile) => parseTema(file.interfaz?.tema)

/** El proyecto abierto tal como se guardaría. */
export const projectData = (): ProjectFile => currentProject()

/** Mientras se carga un proyecto no se escribe: se perdería lo que aún no ha llegado. */
let restoring = false
export const isRestoring = (): boolean => restoring
let autosaveTimer = 0
/** Cancela el guardado que esté esperando. */
function stopAutosave(): void {
  clearTimeout(autosaveTimer)
  autosaveTimer = 0
}

/** El proyecto tal como está en el disco, para saber si hay cambios. */
let saved = ''
/** Proyecto recién creado que aún no se ha guardado, y el que no se quiso guardar. */
let fresh: string | null = null
let dropped: string | null = null

const recoveryKey = (id: string) => `recovery:${id}`
const projectText = () => JSON.stringify(currentProject())
export const hasChanges = (): boolean => Boolean(get().projectId) && !restoring && projectText() !== saved

/** Preguntando antes de guardar, queda una copia por si la aplicación se cierra de golpe. */
function keepRecovery(): void {
  const id = get().projectId
  if (!id || restoring) return
  const changed = hasChanges()
  if (changed !== get().unsaved) set({ unsaved: changed })
  try {
    if (changed) localStorage.setItem(recoveryKey(id), projectText())
    else localStorage.removeItem(recoveryKey(id))
  } catch {
    // Sin sitio para la copia: se sigue igual.
  }
}

export function scheduleAutosave(): void {
  if (!get().projectId || restoring) return
  const { saveMode, autosaveSeconds } = usePrefs.getState()
  const asking = saveMode === 'ask'
  // La copia de recuperación es barata y va siempre enseguida; el guardado en disco, cada cuánto se haya elegido.
  if (asking || autosaveSeconds === 0) {
    stopAutosave()
    autosaveTimer = window.setTimeout(() => (asking ? keepRecovery() : void saveNow()), 600)
  } else if (!autosaveTimer) {
    // Cada N segundos como mucho: lo que cambie mientras tanto entra en el mismo guardado.
    autosaveTimer = window.setTimeout(() => {
      autosaveTimer = 0
      void saveNow()
    }, autosaveSeconds * 1000)
  }
}

/** Antes de dejar el proyecto: guarda o pregunta. Falso si hay que quedarse. */
export async function leaveProject(): Promise<boolean> {
  const id = get().projectId
  dropped = null
  if (!id || restoring) return true
  if (usePrefs.getState().saveMode === 'auto') return saveNow()
  stopAutosave()
  if (!hasChanges()) return true
  player.pause()
  const answer = await askMore({
    title: `¿Guardar los cambios de «${get().project}»?`,
    text: 'Si no los guardas, se pierden.',
    action: 'Guardar',
    other: 'No guardar',
  })
  if (answer === true) return saveNow()
  if (answer !== 'other') {
    keepRecovery()
    return false
  }
  localStorage.removeItem(recoveryKey(id))
  if (fresh === id) dropped = id
  return true
}

/** Un proyecto nuevo que no se quiso guardar va a la papelera, una vez fuera de él. */
export async function dropDiscarded(): Promise<void> {
  const id = dropped
  dropped = null
  if (id) await platform.deleteProject(id).catch(() => {})
}

/**
 * Miniatura del proyecto: lo que se ve ahora en el visor, entero y con su forma. Es la
 * portada grande del inicio, así que va a 1280 px por el lado largo.
 */
function poster(): string | null {
  const source = document.querySelector<HTMLCanvasElement>('.stage canvas')
  if (!source?.width || isBlank(get().clips, get().items)) return null
  const small = document.createElement('canvas')
  const scale = Math.min(1, 1280 / Math.max(source.width, source.height))
  small.width = Math.round(source.width * scale)
  small.height = Math.round(source.height * scale)
  const g = small.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  g.drawImage(source, 0, 0, small.width, small.height)
  return small.toDataURL('image/jpeg', 0.92)
}

export async function saveNow(): Promise<boolean> {
  stopAutosave()
  const id = get().projectId
  if (!id || restoring) return true
  try {
    const now = projectText()
    // Dentro de un compuesto el visor no enseña el proyecto: la portada se deja como estaba.
    await platform.autosave(currentProject(), duration(wholeTimeline().clips), get().nest.length ? null : poster())
    saved = now
    fresh = dropped = null
    localStorage.removeItem(recoveryKey(id))
    if (get().unsaved) set({ unsaved: false })
    vigilante.guardado(id)
    return true
  } catch (e) {
    notify(`No se pudo guardar el video: ${(e as Error).message}`, { kind: 'error' })
    return false
  }
}

function reset(projectId: string | null, project: string | null): void {
  stopAutosave()
  discardVoiceover()
  player.pause()
  appended.clear()
  proxyRequested.clear()
  set({ ...emptyTimeline, clips: [base()], media: {}, order: [], activeMedia: null, projectId, project, notice: null, toasts: [], unsaved: false })
  fresh = null
}

/**
 * Cambia lo montado por lo que trae `data` (lo que devuelve un agente) como un solo paso de
 * deshacer: los archivos que ya estaban se reutilizan y los nuevos se abren.
 */
export async function replaceProject(data: unknown): Promise<void> {
  notify('Cargando el video', { kind: 'busy', key: 'abriendo' })
  try {
    await replaceNow(data)
  } finally {
    dismiss('abriendo')
  }
}

async function replaceNow(data: unknown): Promise<void> {
  const file = parse(data)
  await warnMissingFonts(await adoptProjectFonts(file.fonts, file))
  leaveAllCompounds()
  const byPath = new Map(get().order.flatMap((id) => (get().media[id]?.info.path ? [[get().media[id].info.path.toLowerCase(), id] as const] : [])))
  // El «Base 16x9.png» de los proyectos antiguos ya no hace falta: el fondo viene con el proyecto.
  const unknown = file.media.filter((path) => !isLegacyBase(path) && !byPath.has(path.toLowerCase()))
  const found = unknown.length ? await platform.resolve(unknown) : []
  const opened = new Map(unknown.map((path, i) => [path.toLowerCase(), found[i]]))
  const ids = file.media.map((path, i) => byPath.get(path.toLowerCase()) ?? opened.get(path.toLowerCase())?.id ?? `missing:ia:${Date.now()}:${i}`)
  file.media.forEach((path, i) => {
    if (isLegacyBase(path) || get().order.includes(ids[i])) return
    const info = opened.get(path.toLowerCase())
    if (info) {
      appended.add(info.id) // los clips vienen puestos, no se añaden solos
      register(info)
    } else set((s) => ({ media: { ...s.media, [ids[i]]: { info: missingMedia(ids[i], path) } }, order: [...s.order, ids[i]] }))
  })
  await loading
  // Quien lo trae puede no saber de las otras líneas de tiempo: entonces se quedan las que había.
  const { sequences, sequence, ...montage } = restore(file, ids)
  const next = file.sequences ? { ...montage, sequences, sequence } : montage
  const before = snapshot()
  const time = player.time
  player.pause()
  set((s) => ({ ...next, tema: themeOf(file), selection: [], past: [...s.past, before], future: [], markIn: null, markOut: null }))
  player.seek(Math.min(time, duration(next.clips)))
  warnMissingSystemFonts(file)
}

export async function loadProject(data: unknown, id: string | null, name: string | null): Promise<void> {
  // Mientras se buscan sus archivos y letras, se dice qué se está abriendo (y se quita al acabar, salga bien o no).
  const shown = name ?? (typeof (data as { name?: unknown } | null)?.name === 'string' ? (data as { name: string }).name : null)
  notify(shown ? `Abriendo «${shown}»` : 'Abriendo el video', { kind: 'busy', key: 'abriendo' })
  restoring = true
  try {
    const file = parse(data)
    const missingFonts = await adoptProjectFonts(file.fonts, file)
    const found = await platform.resolve(file.media)
    reset(id, name)
    set({ screen: 'editor' })
    // Lo que no se encontró se queda como ausente: así no se pierde al guardar.
    const lost = found.flatMap((info, i) => (info || isLegacyBase(file.media[i]) ? [] : [missingMedia(`missing:${i}`, file.media[i])]))
    const ids = found.map((info, i) => info?.id ?? `missing:${i}`)
    set((s) => ({
      media: { ...s.media, ...Object.fromEntries(lost.map((info) => [info.id, { info }])) },
      order: [...s.order, ...lost.map((info) => info.id)],
    }))
    for (const [i, info] of found.entries()) {
      if (!info || isLegacyBase(file.media[i]) || get().order.includes(info.id)) continue
      appended.add(info.id) // los clips vienen del proyecto, no se añaden solos
      register(info)
    }
    await loading
    set({ ...restore(file, ids), tema: themeOf(file), past: [] })
    for (const [index, marks] of Object.entries(file.marks ?? {})) setMarks(ids[Number(index)], marks)
    saved = projectText()
    player.seek(0)
    if (lost.length)
      notify(
        `${lost.length === 1 ? 'Falta 1 archivo' : `Faltan ${lost.length} archivos`}. Sus clips se conservan: pulsa «Localizar» en la biblioteca.`,
        { kind: 'error' },
      )
    dismiss('abriendo')
    await warnMissingFonts(missingFonts)
    warnMissingSystemFonts(file)
  } finally {
    restoring = false
    dismiss('abriendo')
  }
}

/** Avisa de las letras instaladas en otro equipo y ofrece cambiarlas en todas las capas. */
function warnMissingSystemFonts(file: ProjectFile): void {
  void systemFonts().then((list) => {
    const missing = missingSystemFonts(file, list)
    if (!missing.length) return
    notify(
      `${missing.length === 1 ? 'Falta 1 letra instalada' : `Faltan ${missing.length} letras instaladas`}: ${missing.join(', ')}. Los textos se ven con otra.`,
      { kind: 'error', key: 'missing-fonts', action: { label: 'Cambiar letra', run: () => set({ dialog: 'fonts' }) } },
    )
  })
}

/** Avisa de las letras propias que no están: su texto se dibuja con otra. */
async function warnMissingFonts(names: string[]): Promise<void> {
  if (!names.length) return
  notify(
    `${names.length === 1 ? 'Falta 1 letra' : `Faltan ${names.length} letras`}: ${[...new Set(names)].join(', ')}. Esos textos se ven con otra; importa la letra para recuperarlos.`,
    { kind: 'error' },
  )
}

function missingMedia(id: string, path: string): MediaDto {
  return {
    id,
    name: path.split(/[\\/]/).pop() ?? path,
    path,
    size: 0,
    duration: 0,
    width: 0,
    height: 0,
    codec: '',
    fps: 0,
    hasAudio: false,
    videoStart: 0,
    audioOnly: /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(path),
    previewUrl: null,
    previewSize: 0,
    preparing: null,
    peaksUrl: null,
    exportProblem: null,
    signature: null,
    error: null,
    missing: true,
  }
}

/** Registra un archivo que ha creado o encontrado la aplicación, sin añadirlo al timeline. */
export async function adopt(info: MediaDto): Promise<void> {
  if (!get().order.includes(info.id)) {
    appended.add(info.id)
    register(info)
  }
  await loading
}

/** Vuelve a enlazar un original que se movió: sus clips pasan al archivo encontrado. */
export async function relocate(id: string): Promise<void> {
  const lost = get().media[id]?.info
  if (!lost) return
  try {
    const found = await platform.locate(lost.path)
    if (!found) return
    await adopt(found)
    const swap = <T extends Clip>(list: T[]): T[] =>
      list.map((c) => {
        const inner = c.inner && { clips: swap(c.inner.clips), items: swap(c.inner.items) }
        return c.mediaId === id || inner ? { ...c, ...(c.mediaId === id ? { mediaId: found.id } : {}), ...(inner ? { inner } : {}) } : c
      })
    const history = (s: Snapshot): Snapshot => ({ ...s, clips: swap(s.clips), items: swap(s.items) })
    set((s) => {
      const { [id]: _, ...media } = s.media
      return {
        media,
        order: s.order.filter((m) => m !== id),
        clips: swap(s.clips),
        items: swap(s.items),
        past: s.past.map(history),
        future: s.future.map(history),
        sequences: s.sequences.map((q) => ({ ...q, clips: swap(q.clips), items: swap(q.items), view: q.view && { ...q.view, past: q.view.past.map(history), future: q.view.future.map(history) } })),
        nest: s.nest.map((n) => ({ ...n, clips: swap(n.clips), items: swap(n.items), past: n.past.map(history), future: n.future.map(history) })),
      }
    })
    player.refresh()
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

export async function refreshProjects(): Promise<void> {
  try {
    set({ projects: await platform.projects() })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Crea un proyecto vacío y entra al editor. */
export async function createProject(name: string): Promise<boolean> {
  if (!(await leaveProject())) {
    set({ dialog: null })
    return false
  }
  const id = await platform.createProject(name)
  await dropDiscarded()
  reset(id, name)
  set({ screen: 'editor', dialog: null })
  saved = projectText()
  fresh = id
  return true
}

/** La ventana se cayó y la aplicación la ha vuelto a abrir: se vuelve a donde se estaba y se dice qué pasó. */
async function reopenFallen(): Promise<void> {
  const exporting = exportMark.take()
  const left = await platform.recoverProject()
  if (left.id) await openStored(left.id)
  // Acabó de exportar mientras la ventana volvía: lo que importa es cómo acabó.
  if (exporting && left.finished) return notify(left.finished, { kind: left.failed ? 'error' : 'success' })
  notify(
    left.exporting
      ? 'La ventana se cerró sola y se ha vuelto a abrir. El video se sigue exportando: se avisará al terminar.'
      : exporting
        ? 'La ventana se quedó sin memoria al exportar y se ha vuelto a abrir. Cierra otros programas o exporta a menos tamaño.'
        : 'La ventana se cerró sola y se ha vuelto a abrir con tu video.',
    { kind: left.exporting ? 'success' : 'error' },
  )
}

/** El .primecut con el que se abrió la aplicación (consola, agentes o «Abrir con»). */
export async function openStartup(): Promise<void> {
  try {
    if (fallen()) return await reopenFallen()
    const opened = await platform.startupProject()
    if (opened) return await loadProject(opened.project, opened.id, (opened.project as { name?: string }).name ?? null)
    if (usePrefs.getState().startup !== 'last' || get().screen !== 'home') return
    const [latest] = [...get().projects].sort((a, b) => b.modified - a.modified)
    if (latest) await openStored(latest.id)
  } catch (e) {
    notify(`No se pudo abrir el video: ${(e as Error).message}`, { kind: 'error' })
  }
}

export async function openStored(id: string): Promise<void> {
  const summary = get().projects.find((p) => p.id === id)
  notify(summary ? `Abriendo «${summary.name}»` : 'Abriendo el video', { kind: 'busy', key: 'abriendo' })
  try {
    await loadProject(await platform.openProject(id), id, summary?.name ?? null)
    await offerRecovery(id)
  } catch (e) {
    dismiss('abriendo')
    notify(`No se pudo abrir el video: ${(e as Error).message}`, { kind: 'error' })
  }
}

/** Cambios que quedaron sin guardar porque la aplicación se cerró sin preguntar. */
async function offerRecovery(id: string): Promise<void> {
  const kept = localStorage.getItem(recoveryKey(id))
  if (!kept || kept === projectText()) return localStorage.removeItem(recoveryKey(id))
  const answer = await askMore({
    title: '¿Recuperar los cambios sin guardar?',
    text: 'La última vez quedaron cambios sin guardar en este video.',
    action: 'Recuperar',
    other: 'Descartar',
  })
  if (answer === 'other') return localStorage.removeItem(recoveryKey(id))
  if (answer !== true) return
  const disk = saved
  await loadProject(JSON.parse(kept), id, get().project)
  saved = disk
  if (usePrefs.getState().saveMode === 'ask') keepRecovery()
  else await saveNow()
}

/** Guarda o pregunta y vuelve a la pantalla de inicio. */
export async function goHome(): Promise<void> {
  player.pause()
  if (!(await leaveProject())) return
  void vigilante.salir() // sigue por detrás: no hace falta esperar para volver al inicio
  await platform.closeProject()
  await dropDiscarded()
  reset(null, null)
  set({ screen: 'home', dialog: null })
  await refreshProjects()
}

export async function renameProject(id: string, name: string): Promise<void> {
  set({ dialog: null, renaming: null })
  await platform.renameProject(id, name)
  if (get().projectId === id) set({ project: name })
  await refreshProjects()
}

/** Devuelve el identificador de la copia. */
export async function duplicateProject(id: string): Promise<string> {
  // Si es el que está abierto, la copia lleva también lo último que se hizo.
  if (get().projectId === id && usePrefs.getState().saveMode === 'auto') await saveNow()
  const copy = await platform.duplicateProject(id)
  await refreshProjects()
  return copy
}

export async function deleteProject(id: string): Promise<void> {
  await platform.deleteProject(id)
  await refreshProjects()
}

export async function renameOpenProject(name: string): Promise<void> {
  const id = get().projectId
  if (!id || !name.trim() || name.trim() === get().project) return
  await platform.renameProject(id, name.trim())
  set({ project: name.trim() })
  await refreshProjects()
}

/** Ctrl+S: guarda si se pregunta antes de guardar; si ya se guarda solo, saca una copia. */
export async function saveProject(): Promise<void> {
  if (usePrefs.getState().saveMode !== 'ask' || !get().projectId) return saveCopy()
  if (await saveNow()) notify('Video guardado.', { kind: 'success' })
}

export async function saveCopy(): Promise<void> {
  if (!hosted) return notify('Guardar necesita la aplicación de escritorio.')
  try {
    if (usePrefs.getState().saveMode === 'auto') await saveNow()
    const name = await platform.saveCopy(currentProject(), get().project ?? 'Video')
    if (name) notify(`Copia guardada: ${name}`)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

export async function openProject(): Promise<void> {
  if (!hosted) return notify('Abrir archivos .primecut necesita la aplicación de escritorio.')
  try {
    if (!(await leaveProject())) return
    const opened = await platform.importProject()
    if (!opened) return
    await dropDiscarded()
    const name = (opened.project as { name?: string }).name ?? null
    await loadProject(opened.project, opened.id, name)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Vacía el editor sin guardar en ningún proyecto (lo usa la autoprueba). */
export async function newProject(): Promise<void> {
  await platform.closeProject()
  reset(null, null)
}

// ---------- Exportación ----------

/** Primera pista de video libre por encima de todo lo que haya en ese tramo. */
