/** Entrar y salir de los clips compuestos. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { closed, hasMain, opened, putCompound } from './model/compound'
import { follow, type Item, type Tracks } from './model/connected'
import { isGap } from './model/gaps'
import { type Marker } from './model/project'
import { duration, type Clip } from './model/timeline'
import { tail } from './model/background'
import { get, notify, player, projectCanvas, set, type Level } from './store'

/** El timeline entero, con lo que se esté cambiando dentro de un compuesto ya puesto en su sitio. */
export function wholeTimeline(): { clips: Clip[]; items: Item[]; markers: Marker[]; tracks: Tracks } {
  const state = get()
  let { clips, items, markers, tracks } = state
  for (let i = state.nest.length - 1; i >= 0; i--) {
    const level = state.nest[i]
    const compound = [...level.clips, ...level.items].find((c) => c.id === level.compound)
    const back = compound ? putCompound(level.clips, level.items, closed(compound, clips, items)) : level
    markers = back.clips === level.clips ? level.markers : follow(level.clips, back.clips, level.markers)
    ;({ clips, items } = back)
    tracks = level.tracks
  }
  return { clips, items, markers, tracks }
}

/** Entra en un clip compuesto para editar lo de dentro como un timeline normal. */
export async function enterCompound(id: number): Promise<void> {
  const start = get()
  const compound = [...start.clips, ...start.items].find((c) => c.id === id)
  if (!compound?.inner || start.progress !== null) return
  player.pause()
  // Un compuesto hecho solo de capas necesita algo debajo: una cola negra que no se guarda al volver.
  const blank: Clip | undefined = hasMain(compound.inner) ? undefined : tail(1)
  const now = get()
  const target = [...now.clips, ...now.items].find((c) => c.id === id)
  if (!target?.inner) return
  const level: Level = {
    compound: id,
    canvas: projectCanvas(),
    clips: now.clips,
    items: now.items,
    markers: now.markers,
    tracks: now.tracks,
    selection: now.selection,
    past: now.past,
    future: now.future,
    markIn: now.markIn,
    markOut: now.markOut,
    time: player.time,
  }
  const inside = opened(target, blank)
  set({ nest: [...now.nest, level], clips: inside.clips, items: inside.items, markers: [], tracks: {}, selection: [], past: [], future: [], markIn: null, markOut: null, cornerEdit: null, maskEdit: null, penEdit: null, trackBox: null })
  player.seek(0)
}

/** Vuelve un nivel afuera con los cambios puestos; allí es un solo paso de deshacer. */
export function leaveCompound(): void {
  const state = get()
  const level = state.nest.at(-1)
  if (!level) return
  player.pause()
  const compound = [...level.clips, ...level.items].find((c) => c.id === level.compound)
  const next = compound ? closed(compound, state.clips, state.items) : undefined
  const changed = Boolean(compound && next !== compound)
  const back = changed ? putCompound(level.clips, level.items, next!) : level
  if (compound && next === compound && !state.items.length && !state.clips.some((c) => c.canvas === undefined && !isGap(c)))
    notify('El compuesto se quedaría vacío: se dejó como estaba. Para quitarlo, bórralo aquí fuera.')
  set({
    nest: state.nest.slice(0, -1),
    clips: back.clips,
    items: back.items,
    markers: changed ? follow(level.clips, back.clips, level.markers) : level.markers,
    tracks: level.tracks,
    selection: level.selection,
    past: changed ? [...level.past, { clips: level.clips, items: level.items, tracks: level.tracks, markers: level.markers, selection: level.selection }] : level.past,
    future: changed ? [] : level.future,
    markIn: changed ? null : level.markIn,
    markOut: changed ? null : level.markOut,
    cornerEdit: null,
    maskEdit: null,
    penEdit: null,
    trackBox: null,
  })
  player.seek(Math.min(level.time, duration(back.clips)))
}

/** Sale de todos los compuestos (antes de exportar: se exporta el proyecto entero). */
export function leaveAllCompounds(): void {
  while (get().nest.length) leaveCompound()
}
