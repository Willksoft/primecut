/** Plantillas propias, paquetes, marcadores de ritmo y color: lo que se guarda y se reutiliza. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { detectBeats, detectPeaks } from './model/beats'
import { matchColor, tonesOf } from './model/match'
import { frameAt } from './media/thumbnails'
import { keepTemplates, templatePictures, useMyTemplates } from './myTemplates'
import { usePrefs } from './preferences'
import { restore, type ProjectFile } from './model/project'
import { length, nextId, speedOf, type Clip } from './model/timeline'
import { isBlank } from './model/background'
import { hosted, platform } from './platform'
import { adopt, currentProject, saveNow } from './projectFiles'
import { ask, commit, dismiss, get, notify, player, set, snapshot } from './store'

/** Las fotos de la biblioteca, sin la base negra que pone la aplicación. */
export const libraryPhotos = (): string[] =>
  get().order.filter((id) => get().media[id].info.image && !get().media[id].info.name.startsWith('Base ')).slice(0, 12)

const sizeText = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`)

/** El proyecto y todos sus archivos en un solo paquete que se abre en cualquier equipo. */
export async function packProject(): Promise<void> {
  if (!hosted) return notify('Empaquetar el proyecto necesita la aplicación de escritorio.')
  try {
    if (usePrefs.getState().saveMode === 'auto') await saveNow()
    const project = currentProject()
    const info = await platform.packInfo(project)
    const lost = info.missing.length ? ` Faltan ${info.missing.length} archivos que no se pueden incluir (${info.missing.slice(0, 3).join(', ')}${info.missing.length > 3 ? '…' : ''}).` : ''
    const yes = await ask({
      title: '¿Empaquetar el proyecto?',
      text: `Se crea un solo archivo con el proyecto y sus ${info.files} videos, fotos y sonidos: ocupará unos ${sizeText(info.bytes)}.${lost}`,
      action: 'Empaquetar',
    })
    if (!yes) return
    notify('Empaquetando el proyecto…', { kind: 'busy', key: 'pack' })
    const done = await platform.pack(project, get().project ?? 'Proyecto')
    dismiss('pack')
    if (!done) return
    notify(`Paquete listo (${sizeText(done.bytes)}, ${done.copied} archivos): ${done.file}. En otro equipo, «Abrir archivo» lo abre.`, { kind: 'success' })
  } catch (e) {
    dismiss('pack')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Copia el proyecto y todos sus archivos a una carpeta. */
export async function collectProject(): Promise<void> {
  if (!hosted) return notify('Reunir el proyecto necesita la aplicación de escritorio.')
  try {
    if (usePrefs.getState().saveMode === 'auto') await saveNow()
    const done = await platform.collect(currentProject(), get().project ?? 'Proyecto')
    if (!done) return
    const lost = done.missing.length ? ` Faltan ${done.missing.length}: ${done.missing.join(', ')}.` : ''
    notify(`Proyecto reunido con ${done.copied} archivos en ${done.folder}.${lost}`, { kind: done.missing.length ? 'error' : 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Pone marcadores en los golpes de la música (la elegida o la más larga). */
export function markRhythm(every: number | 'peaks' = 1): void {
  const { clips, items, media, selection, markers } = get()
  const starts = clips.reduce<number[]>((list, c, i) => [...list, i ? list[i - 1] + length(clips[i - 1]) : 0], [])
  const sounding = [...items.map((i) => ({ c: i as Clip, at: i.at })), ...clips.map((c, i) => ({ c, at: starts[i] }))].filter(
    ({ c }) => media[c.mediaId]?.peaks && !c.muted,
  )
  const chosen =
    sounding.find(({ c }) => selection.includes(c.id)) ??
    sounding.filter(({ c }) => media[c.mediaId].info.audioOnly).sort((a, b) => length(b.c) - length(a.c))[0] ??
    sounding.sort((a, b) => length(b.c) - length(a.c))[0]
  if (!chosen) return notify('Hace falta una música en el timeline.', { kind: 'error' })
  const { c, at } = chosen
  const offset = media[c.mediaId].info.videoStart
  const find = every === 'peaks' ? detectPeaks : detectBeats
  const beats = find(media[c.mediaId].peaks!, c.from + offset, c.to + offset)
  if (!beats.length)
    return notify(every === 'peaks' ? 'Ese audio no tiene subidas claras.' : 'No encuentro un ritmo regular en ese audio: prueba «Picos».', { kind: 'error' })
  const name = every === 'peaks' ? 'Pico' : 'Golpe'
  const made = beats
    .filter((_, i) => every === 'peaks' || i % every === 0)
    .map((beat, i) => ({ id: nextId(), at: at + (beat - offset - c.from) / speedOf(c), name: `${name} ${i + 1}` }))
  const rest = markers.filter((m) => !/^(Golpe|Pico) /.test(m.name))
  set((s) => ({ markers: [...rest, ...made].sort((a, b) => a.at - b.at), past: [...s.past, snapshot()], future: [] }))
  notify(`${made.length} ${name === 'Pico' ? 'picos' : 'golpes'} marcados en la regla. Lo que muevas o recortes se pega a ellos.`, { kind: 'success' })
}

/** Pone un marcador en cada cambio de plano del video elegido (o del que está bajo el cursor). `sensitivity` de 0 a 1: más baja, más cambios. */
export async function markScenes(sensitivity = 0.3): Promise<void> {
  if (!hosted) return notify('Detectar escenas necesita la aplicación de escritorio.')
  const { clips, items, media, selection } = get()
  const starts = clips.reduce<number[]>((list, c, i) => [...list, i ? list[i - 1] + length(clips[i - 1]) : 0], [])
  const pictures = [...items.map((i) => ({ c: i as Clip, at: i.at })), ...clips.map((c, i) => ({ c, at: starts[i] }))].filter(({ c }) => {
    const info = media[c.mediaId]?.info
    return info && !info.image && !info.audioOnly && !c.title
  })
  const now = player.time
  const chosen = pictures.find(({ c }) => selection.includes(c.id)) ?? pictures.find(({ c, at }) => now >= at && now < at + length(c)) ?? pictures[0]
  if (!chosen) return notify('Hace falta un video en el timeline.', { kind: 'error' })
  const { c, at } = chosen
  notify('Buscando los cambios de plano…', { kind: 'busy', key: 'scenes' })
  try {
    const cuts = await platform.scenes(c.mediaId, c.from, c.to, sensitivity)
    dismiss('scenes')
    if (!cuts.length) return notify('No he encontrado cambios de plano: prueba con más sensibilidad.', { kind: 'error' })
    const made = cuts.map((cut, i) => ({ id: nextId(), at: at + cut / speedOf(c), name: `Escena ${i + 2}` }))
    const rest = get().markers.filter((m) => !/^Escena /.test(m.name))
    set((s) => ({ markers: [...rest, ...made].sort((a, b) => a.at - b.at), past: [...s.past, snapshot()], future: [] }))
    notify(`${made.length} cambios de plano marcados en la regla. Lo que muevas o recortes se pega a ellos.`, { kind: 'success' })
  } catch (e) {
    dismiss('scenes')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Quita las marcas puestas desde el audio; las que pusiste a mano se quedan. */
export function clearAudioMarks(): void {
  const { markers } = get()
  const rest = markers.filter((m) => !/^(Golpe|Pico|Escena) /.test(m.name))
  if (rest.length !== markers.length) set((s) => ({ markers: rest, past: [...s.past, snapshot()], future: [] }))
}

/** Iguala el color de esos clips al de otro. */
export async function matchColorTo(ids: ReadonlySet<number>, referenceId: number): Promise<void> {
  const { clips, items, media } = get()
  const all = [...clips, ...items]
  const tones = async (clip: Clip) => {
    const asset = media[clip.mediaId]?.asset
    const frame = asset && (await frameAt(asset, (clip.from + clip.to) / 2))
    if (!frame) return null
    const small = new OffscreenCanvas(96, 54).getContext('2d', { willReadFrequently: true })!
    small.drawImage(frame, 0, 0, 96, 54)
    if (!asset.image) frame.close()
    return tonesOf(small.getImageData(0, 0, 96, 54).data)
  }
  try {
    const reference = all.find((c) => c.id === referenceId)
    const wanted = reference && (await tones(reference))
    if (!wanted) return notify('No se pudo leer el clip de referencia.', { kind: 'error' })
    const found = new Map<number, NonNullable<Clip['color']>>()
    for (const clip of all.filter((c) => ids.has(c.id) && c.id !== referenceId)) {
      const now = await tones(clip)
      if (now) found.set(clip.id, { ...clip.color, ...matchColor(now, wanted) })
    }
    if (!found.size) return notify('Elige un video o una foto distinto del de referencia.')
    const apply = <T extends Clip>(list: T[]) => list.map((c) => (found.has(c.id) ? { ...c, color: found.get(c.id) } : c))
    commit(apply(get().clips), { items: apply(get().items), time: player.time })
    notify('Color igualado. Afínalo con los deslizadores si hace falta.', { kind: 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Guarda el montaje actual como plantilla propia. */
export function saveMyTemplate(wanted: string): void {
  const { list } = useMyTemplates.getState()
  let name = wanted.trim() || `Mi plantilla ${list.length + 1}`
  for (let n = 2; list.some((t) => t.name === name); n++) name = `${wanted.trim() || 'Mi plantilla'} (${n})`
  if (keepTemplates([...list, { name, file: currentProject() }])) notify(`Plantilla «${name}» guardada.`, { kind: 'success' })
  else notify('No queda sitio para guardar más plantillas: borra alguna.', { kind: 'error' })
}

/** Monta una plantilla propia con textos nuevos y, si se pide, los videos y fotos de la biblioteca. */
export async function applyMine(file: ProjectFile, texts: string[], swap: boolean): Promise<void> {
  if (!isBlank(get().clips, get().items) && !(await ask({ title: '¿Usar la plantilla?', text: 'Sustituye lo que hay en el timeline. Con Deshacer vuelve.', action: 'Usar' })))
    return
  player.pause()
  try {
    const pictures = templatePictures(file)
    const mine = get().order.filter((id) => {
      const info = get().media[id].info
      return !info.audioOnly && !info.missing && !info.name.startsWith('Base ')
    })
    const replaced = new Map(swap && mine.length ? pictures.map((index, i) => [index, mine[i % mine.length]] as const) : [])
    const needed = file.media.map((path, i) => (replaced.has(i) ? get().media[replaced.get(i)!].info.path : path))
    const found = await platform.resolve(needed)
    const ids: (string | null)[] = []
    for (const info of found) {
      if (info) await adopt(info)
      ids.push(info?.id ?? null)
    }
    // Los textos nuevos van en el mismo orden en que se listaron.
    let next = 0
    const retitle = <T extends { title?: Clip['title'] }>(list: T[]) =>
      list.map((c) => (c.title && !c.title.subtitle && c.title.text.trim() ? { ...c, title: { ...c.title, text: texts[next++] ?? c.title.text } } : c))
    const made = restore({ ...file, clips: retitle(file.clips), items: retitle(file.items ?? []) }, ids)
    // Un video más corto que el hueco empieza desde el principio.
    const fit = <T extends Clip>(c: T): T => {
      const asset = get().media[c.mediaId]?.asset
      if (!asset || asset.image || c.to <= asset.media.duration + 0.05) return c
      const long = Math.min(c.to - c.from, asset.media.duration)
      return { ...c, from: 0, to: long }
    }
    commit(made.clips.map(fit), { items: made.items.map(fit), selection: [], time: 0 })
    set({ markers: made.markers, tracks: made.tracks, format: made.format })
    const lost = found.filter((f) => !f).length
    notify(lost ? `Plantilla puesta, pero faltan ${lost} archivos.` : 'Plantilla puesta. Todo se puede retocar.', { kind: lost ? 'error' : 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}
