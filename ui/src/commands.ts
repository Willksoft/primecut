import { tidyPuppet } from './model/puppet'
import { withPart, type LayerStyle, type StylePart } from './model/layerstyle'
import { findMaterial, projectLibrary } from './model/library'
import { FX_START } from './model/layerfx'
import { addStack, type MyEffect } from './model/myeffects'
import type { KeyEase } from './model/keyframes'
/** Todo lo que se puede hacer al editar: lo usan el teclado y los botones. */
import { baseOf, isOwn, rhythmOf } from './model/ktrans'
import { backdrop, CHROMA, type Chroma } from './model/chroma'
import type { Cutout } from './model/cutout'
import { keyNear, removeKey, SAME, setKey, type Bezier, type Pose } from './model/keyframes'
import { byLink, freshLink, placementAt, tidyMatte, wouldLoop, type Matte } from './model/links'
import { group as groupCompound, ungroup as ungroupCompound } from './model/compound'
import { maskAt, MASK, MAX_MORE, startOf, tidyCorners, tidyMask, withMask, type Mask, type MaskMode, type MaskShape } from './model/mask'
import { valueAt, withPan, withPoint } from './model/audio'
import { isNeutral, type Color } from './model/color'
import { cellLook, isDefault, windows, type Ratio, type SplitLayout } from './model/compose'
import { tidyCurve, type Curve } from './model/ramp'
import { ADJUSTMENT, defaultAmount, DEFAULT_TRANSITION, recipe, type Applied } from './model/fx'
import { type Look } from './myPresets'
import { hasMotion, type Move, type Slot } from './model/motion'
import { MOST_LAYER_BLUR } from './model/blur'
import { restyled, type Title } from './model/title'
import { ATTRIBUTE_NAMES, crossfade, withAttributes, type AttributeKind } from './model/attributes'
import { detach, duplicateItems, follow, liftToLane, moveItem, pasteItems, setItemEdge, splitItem, tidyPan, type Item, connect, MAX_LANES } from './model/connected'
import { fullPose, hasChannels } from './model/channels'
import type { SpatialPath } from './model/keyframes'
import { freed, onEveryKey, pathAt, pathKeyIndex, penOf, setPathKey, type Pen } from './model/pen'
import { blankAnimator, fromPreset, remapAnimatorKeys, withAnimator, type Animator } from './model/animators'
import { expressLoop, expressMotion } from './model/animexpress'
import { dressed, undressed, materialLayer } from './model/material-presets'
import { onPose, PATH_PRESETS } from './model/path-presets'
import { cameraPreset, MOVE_SECONDS, newCamera, still, type CameraPreset } from './model/camera-presets'
import { clashes, nextCameraName } from './model/cameras'
import { shapedPath, smoothPaths, withPath, type PathShape } from './model/paths'
import { setFxKey } from './model/fxanim'
import { changeProp, curveProp, togglePropKey, trackOf, withExpression, withTrack, type Prop } from './model/props'
import { avoiding } from './model/locks'
import { isBase, isGap, keepPositions, lift, liftRange } from './model/gaps'
import { isBlank } from './model/background'
import { tagId } from './model/tags'
import { ensureCanvas } from './additions'
import * as edit from './model/timeline'
import { postcards, type Postcards } from './model/template'
import { platform } from './platform'
import { timelineView } from './timelineView'
import { thumbnails } from './media/shared'
import { addMarker, matchLoudness, reduceNoise, startVoiceover, stopVoiceover, addTitle, makeRoom, group, replaceSelected, selectAngle, syncByAudio, syncClips, adopt, appendMedia, ask, beginChange, commit, connectMedia, deleteProject, dismiss, goHome, importAndConnect, mediaSize, notify, projectCanvas, openProject, player, redo, removeMedia, saveProject, setPreference, snap, snapTime, undo, useStore, dropText } from './store'
import { showPart } from './textPlayback'
import { watched } from './orders'

const state = () => useStore.getState()

/** Clips sobre los que actuar: la selección o, si no hay, el principal bajo el cursor. */
function targets(): Set<number> {
  const { selection, clips } = state()
  if (selection.length) return new Set(selection)
  const under = edit.clipAt(clips, player.time)
  return new Set(under ? [under.clip.id] : [])
}

/** El conectado elegido que está bajo el cursor: las teclas de corte actúan sobre él. */
function selectedItem(): Item | undefined {
  const { selection, items } = state()
  return items.find(
    (i) => selection.includes(i.id) && player.time > i.at + 0.001 && player.time < i.at + edit.length(i) - 0.001,
  )
}

const mediaDuration = (id: string) => state().media[id]?.asset?.media.duration ?? Infinity

/** Cómo está puesta la capa a mitad de su duración: el sitio, el tamaño y el giro desde los que se anima. */
function restingPose(c: edit.Clip): Pose {
  const { x, y, zoom, rotate, opacity } = fullPose(c, (c.from + c.to) / 2)
  return { x, y, zoom, rotate, opacity }
}

function trim(edge: 'from' | 'to'): boolean {
  const item = selectedItem()
  if (!item) return false
  const { clips, items } = state()
  const source = snap(item.mediaId, edit.sourceAt(item, player.time - item.at))
  commit(clips, { items: setItemEdge(items, item.id, edge, source, mediaDuration(item.mediaId)), time: player.time })
  return true
}

function marked(): [number, number] | null {
  const { markIn, markOut, clips } = state()
  if (markIn === null && markOut === null) return null
  return [markIn ?? 0, markOut ?? edit.duration(clips)]
}

/** Los clips que se ven: los elegidos o, si no hay, el que está bajo el cursor. */
export function visualTargets(): Set<number> {
  const { clips, items, selection, media } = state()
  const visual = (c: edit.Clip) => !c.title && !isGap(c) && !media[c.mediaId]?.info.audioOnly
  const chosen = [...clips, ...items.filter((i) => i.lane > 0)].filter((c) => selection.includes(c.id) && visual(c))
  if (chosen.length) return new Set(chosen.map((c) => c.id))
  const under = edit.clipAt(clips, player.time)?.clip
  return new Set(under && visual(under) ? [under.id] : [])
}

/** A quién se le pone un efecto: lo elegido que se vea. Sin nada elegido, nadie. */
export function effectTargets(): Set<number> {
  const { clips, items, selection, media } = state()
  const seen = (c: edit.Clip) => !isGap(c) && !media[c.mediaId]?.info.audioOnly
  return new Set([...clips, ...items.filter((i) => i.lane > 0)].filter((c) => selection.includes(c.id) && seen(c)).map((c) => c.id))
}

/** «Brillo» no es un efecto aparte: es la propiedad de la capa, que se puede ajustar y animar. */
export const SHINE = 'shine'

/** En textos, formas y piezas, estos tres son propiedades suyas: la luz sale fuera de las letras. */
const AS_PROPERTY: Record<string, 'glow' | 'blur' | 'brightness'> = { glow: 'glow', blur: 'blur', [SHINE]: 'brightness' }

/** Pone el efecto a esas capas, o lo quita si ya lo llevan todas. */
export function applyEffect(id: string, ids: Set<number>): void {
  const { clips, items } = state()
  const chosen = [...clips, ...items].filter((c) => ids.has(c.id))
  if (!chosen.length) return
  const drawn = new Set(chosen.filter((c) => c.title).map((c) => c.id))
  const media = new Set(chosen.filter((c) => !c.title).map((c) => c.id))
  const property = AS_PROPERTY[id]
  if (property && drawn.size) {
    const had = chosen.filter((c) => c.title).every((c) => c.title!.fx?.[property] !== undefined)
    change(drawn, (c) => {
      const fx = { ...c.title!.fx, [property]: had ? undefined : FX_START[property] }
      return { ...c, title: { ...c.title!, fx: Object.values(fx).some((v) => v !== undefined) ? fx : undefined } }
    })
    if (!had) useStore.setState({ inspectorTab: 'style' })
  } else if (drawn.size) commands.toggleEffect(id, drawn)
  if (!media.size) return
  if (id === SHINE) {
    const had = chosen.filter((c) => !c.title).every((c) => c.fx?.brightness !== undefined)
    change(media, (c) => {
      const fx = { ...c.fx, brightness: had ? undefined : FX_START.brightness }
      return { ...c, fx: Object.values(fx).some((v) => v !== undefined) ? fx : undefined }
    })
    if (!had) useStore.setState({ inspectorTab: 'color' })
  } else commands.toggleEffect(id, media)
}

/** Pone uno de «Mis efectos» (varios efectos ya ajustados) a esas capas, o crea una capa de ajuste. */
export function applyMyEffect(mine: MyEffect, ids: Set<number>): void {
  if (!ids.size) return addAdjustment({ effects: addStack(undefined, mine) })
  change(ids, (c) => ({ ...c, effects: addStack(c.effects, mine) }))
}

/** Las partes de un efecto. El glow de «Luz fija» no se mueve aunque los clásicos vayan en movimiento. */
const partsOf = (id: string): string[] => (id === 'glow' ? ['glow'] : recipe(id, state().liveFx))

/** Lo que lleva una capa de ajuste al crearla con ese efecto. */
export const layerOfEffect = (id: string): Pick<edit.Clip, 'effects' | 'filter' | 'fx'> =>
  id === SHINE ? { fx: { brightness: FX_START.brightness } } : { effects: partsOf(id).map((part) => ({ id: part, amount: defaultAmount(part) })) }

export type FxKind = 'transition' | 'effect' | 'filter' | 'camera'

/** A qué clip iría algo soltado en ese instante y pista; null si ahí no hay imagen. */
export function dropTarget(kind: FxKind, time: number, lane: number): { clip: edit.Clip; start: number } | null {
  const { clips, items, media } = state()
  const placed = edit.place(clips).filter((p) => !isGap(p.clip))
  // Una cámara soltada sobre otra cámara la cambia; en un hueco de arriba crea una nueva.
  if (kind === 'camera') {
    const camera = lane > 0 ? items.find((i) => i.lane === lane && i.cam && time >= i.at && time < i.at + edit.length(i)) : undefined
    return camera ? { clip: camera, start: camera.at } : null
  }
  if (kind === 'transition') {
    // El corte más cercano; el principio del video solo si se suelta casi encima.
    const nearest = placed.reduce<edit.Placed | undefined>(
      (best, p) => (!best || Math.abs(p.start - time) < Math.abs(best.start - time) ? p : best),
      undefined,
    )
    return nearest ? { clip: nearest.clip, start: nearest.start } : null
  }
  if (lane > 0) {
    // Un efecto vale para cualquier cosa que haya ahí; un LUT, para video y fotos.
    const item = items.find((i) => i.lane === lane && (kind === 'effect' || !i.title) && time >= i.at && time < i.at + edit.length(i))
    return item ? { clip: item, start: item.at } : null
  }
  if (lane < 0) return null
  const under = placed.find((p) => time >= p.start && time < p.end)
  return under && !media[under.clip.mediaId]?.info.audioOnly ? { clip: under.clip, start: under.start } : null
}

/** Segundos con los que entra una capa de efectos. */
export const LAYER_SECONDS = 3

/** Una capa de efectos sobre todo lo que tenga debajo, en una pista de arriba. */
export function addAdjustment(extra: Pick<edit.Clip, 'effects' | 'filter' | 'fx' | 'cam' | 'name' | 'look' | 'channels' | 'mask'>, time = player.time, lane?: number, span?: number): void {
  // Sin videos se pone antes el lienzo: la capa de efectos también se puede poner.
  const empty = !state().clips.length
  if (empty) ensureCanvas()
  const { clips, items, tracks } = state()
  player.pause()
  const total = edit.duration(clips)
  const at = snapTime(Math.min(empty ? 0 : time, Math.max(0, total - 0.1)))
  const seconds = Math.max(0.5, span ?? Math.min(LAYER_SECONDS, total - at))
  // Encima de todo lo que haya en ese rato, para que le afecte; soltada en una pista libre, ahí.
  const busy = items.filter((i) => i.lane > 0 && i.at < at + seconds - 0.001 && i.at + edit.length(i) > at + 0.001).map((i) => i.lane)
  const wanted = lane && lane > 0 && !busy.includes(lane) ? lane : Math.max(0, ...busy) + 1
  // Nunca debajo ni encima de otra en la misma pista: ahí no se vería.
  if (wanted > MAX_LANES) return notify('No quedan pistas libres por encima en ese momento.')
  const placed = avoiding(tracks, items, (list) => {
    const result = connect(list, ADJUSTMENT, seconds, at, false, wanted)
    const added: Item = { ...result.added, ...extra, muted: true }
    return { items: result.items.map((i) => (i.id === added.id ? added : i)), added }
  })
  commit(clips, { items: placed.items, selection: [placed.added.id], time: player.time })
}

/** Las cámaras elegidas en el timeline. */
export const chosenCameras = (): Item[] => {
  const { items, selection } = state()
  return items.filter((i) => i.cam && selection.includes(i.id))
}

const aspectOf = () => {
  const canvas = projectCanvas()
  return canvas.width / canvas.height
}

/**
 * Una cámara nueva, con la receta puesta si se da una. Sin tramo dicho, un movimiento dura unos
 * segundos desde el cursor y lo demás (tipo, lente, profundidad de campo) vale para todo el proyecto.
 * Con marcas de entrada y salida puestas, la cámara ocupa ese tramo.
 */
export function addCamera(preset?: CameraPreset, time?: number, lane?: number): void {
  if (!state().clips.length) ensureCanvas()
  const { clips, items, markIn, markOut } = state()
  const total = edit.duration(clips)
  const marked = markIn !== null && markOut !== null && markOut - markIn >= 0.5 ? ([markIn, markOut - markIn] as const) : null
  const [start, span] =
    time === undefined && marked
      ? marked
      : preset?.moves
        ? [time ?? player.time, MOVE_SECONDS]
        : time === undefined
          ? [0, total]
          : [time, Math.max(0.5, total - time)]
  const name = nextCameraName(items)
  const made = newCamera(name, Math.max(0.5, Math.min(span, Math.max(0.5, total - start))), preset, aspectOf())
  addAdjustment({ cam: true, name, look: made.look, channels: made.channels }, start, lane, Math.max(0.5, Math.min(span, Math.max(0.5, total - start))))
  const added = state().items.length > items.length ? chosenCameras()[0] : undefined
  if (added) {
    const rival = clashes(state().items).find((c) => c.upper.id === added.id)
    if (rival) notify(`Ahora manda «${added.name}»: es la de la pista más alta. «${rival.lower.name ?? 'La otra cámara'}» queda debajo; apágala si quieres.`, { key: 'camera-rule' })
  }
}

/** Pone una receta a las cámaras elegidas (o a esas). Sin ninguna elegida, crea una cámara nueva. */
export function applyCameraPreset(preset: CameraPreset, ids?: Set<number>): void {
  const wanted = ids ?? new Set(chosenCameras().map((c) => c.id))
  if (!wanted.size) return addCamera(preset)
  const aspect = aspectOf()
  const { clips, items } = state()
  commit(clips, { items: items.map((i) => (wanted.has(i.id) && i.cam ? ({ ...preset.apply(i, aspect), id: i.id } as Item) : i)), time: player.time })
}

/** Deja quietas las cámaras elegidas: quita sus movimientos y conserva lo que tengan fijo. */
export function stillCameras(ids?: Set<number>): void {
  const wanted = ids ?? new Set(chosenCameras().map((c) => c.id))
  const { clips, items } = state()
  commit(clips, { items: items.map((i) => (wanted.has(i.id) && i.cam ? (still(i) as Item) : i)), time: player.time })
}

/** Enciende o apaga cámaras. Una apagada se queda en el timeline pero no cuenta: manda otra o ninguna. */
export function setCameraOn(ids: Set<number>, on: boolean): void {
  const { clips, items } = state()
  if (!items.some((i) => ids.has(i.id) && i.cam)) return
  commit(clips, { items: items.map((i) => (ids.has(i.id) && i.cam ? { ...i, hidden: on ? undefined : true } : i)), time: player.time })
}

/** Suelta en el timeline una transición, un efecto o un filtro arrastrado del panel. */
export function dropFx(kind: FxKind, id: string, time: number, lane: number): void {
  const target = dropTarget(kind, time, lane)
  if (kind === 'camera') {
    const preset = cameraPreset(id)
    if (!preset) return
    if (lane <= 0) return notify('Suelta la cámara en una pista libre de arriba, o sobre otra cámara para cambiarla.')
    if (!target) return addCamera(preset, time, lane)
    useStore.setState({ selection: [target.clip.id] })
    return applyCameraPreset(preset, new Set([target.clip.id]))
  }
  // Soltado en una pista de arriba donde no hay nada: se crea una capa de efectos.
  if (!target && kind !== 'transition' && lane > 0)
    return addAdjustment(kind === 'filter' ? { filter: { id, amount: 1 } } : layerOfEffect(id), time, lane)
  if (!target) return notify(kind === 'transition' ? 'Suéltala sobre un corte de la pista principal.' : 'Suéltalo sobre un video o una foto.')
  const ids = new Set([target.clip.id])
  if (kind === 'transition') {
    useStore.setState({ selection: [target.clip.id] })
    commands.setTransition(id)
  } else if (kind === 'filter') {
    change(ids, (c) => ({ ...c, filter: { id, amount: c.filter?.id === id ? c.filter.amount : 1 } }))
  } else {
    useStore.setState({ selection: [target.clip.id] })
    const layer = target.clip
    const has = AS_PROPERTY[id] && layer.title ? layer.title.fx?.[AS_PROPERTY[id]] !== undefined : id === SHINE ? layer.fx?.brightness !== undefined : false
    // Soltar encima solo pone: quitar se hace en el panel.
    if (AS_PROPERTY[id] && (layer.title || id === SHINE)) {
      if (!has) applyEffect(id, ids)
    } else
      change(ids, (c) => {
        const missing = partsOf(id).filter((part) => !c.effects?.some((e) => e.id === part))
        return missing.length ? { ...c, effects: [...(c.effects ?? []), ...missing.map((part) => ({ id: part, amount: defaultAmount(part) }))] } : c
      })
  }
}

/** Los textos elegidos o, si no hay, el que está bajo el cursor. */
export function textTargets(): Set<number> {
  const { items, selection } = state()
  const texts = items.filter((i) => i.title && !i.title.shape && !i.title.graphic)
  const chosen = texts.filter((i) => selection.includes(i.id))
  const under = texts.filter((i) => player.time >= i.at - 0.002 && player.time < i.at + edit.length(i))
  return new Set((chosen.length ? chosen : under.slice(0, 1)).map((i) => i.id))
}

/** El clip al que se entra: el elegido o el del corte más cercano al cursor. */
export function transitionTarget(): edit.Placed | undefined {
  const { clips, selection } = state()
  const placed = edit.place(clips).filter((p) => !isGap(p.clip))
  const chosen = placed.filter((p) => selection.includes(p.clip.id))
  if (chosen.length === 1) return chosen[0]
  // El principio del video solo gana si no hay ningún corte.
  const cuts = placed.length > 1 ? placed.filter((p) => p.start > 0) : placed
  return cuts.reduce<edit.Placed | undefined>(
    (best, p) => (!best || Math.abs(p.start - player.time) < Math.abs(best.start - player.time) ? p : best),
    undefined,
  )
}

type Edit = <T extends edit.Clip>(clip: T) => T

/** Cambia lo que duran esos clips y recoloca lo que depende de ellos. */
function retime(ids: Set<number>, apply: Edit): void {
  const { clips, items, media, tracks } = state()
  const change = <T extends edit.Clip>(c: T): T =>
    !ids.has(c.id) || !c.mediaId || c.title || media[c.mediaId]?.info.image ? c : apply(c)
  const changed = clips.map(change)
  const next = changed.some((c, i) => c !== clips[i]) ? changed : clips
  let moved = follow(clips, next, items)
  // Si al alargarse pisa a otro de su pista, pasa a la siguiente libre.
  for (const item of moved.filter((i) => ids.has(i.id))) {
    const faster = change(item)
    if (faster === item) continue
    moved = moved.map((i) => (i.id === item.id ? faster : i))
    moved = avoiding(tracks, moved, (list) => ({ items: moveItem(list, item.id, item.at, item.lane) })).items
  }
  commit(next, { items: moved, time: player.time })
}

/** Cambia esos clips como un paso de deshacer. */
function change(ids: Set<number>, apply: Edit): void {
  if (!ids.size) return notify('Elige un clip de video o una foto.')
  const { clips, items } = state()
  const each = <T extends edit.Clip>(list: T[]) =>
    list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? apply(c) : c)) : list
  commit(each(clips), { items: each(items), selection: [...ids], time: player.time })
}

/** Igual, sin historial: para deslizadores. */
function adjustAll(ids: Set<number>, apply: Edit): void {
  const each = <T extends edit.Clip>(list: T[]) =>
    list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? apply(c) : c)) : list
  useStore.setState((s) => ({ clips: each(s.clips), items: each(s.items) }))
}

const findClip = (id: number) => {
  const { clips, items } = state()
  return clips.find((c) => c.id === id) ?? items.find((i) => i.id === id)
}

/** El instante del original que hay bajo el cursor en ese clip; null si el cursor está fuera. */
export function keyMoment(id: number, time = player.time): number | null {
  const { clips, items } = state()
  const item = items.find((i) => i.id === id)
  const placed = item ? undefined : edit.place(clips).find((p) => p.clip.id === id)
  const clip = item ?? placed?.clip
  if (!clip) return null
  const start = item ? item.at : placed!.start
  const local = time - start
  const length = edit.length(clip)
  if (local < -0.001 || local > length + 0.001) return null
  return edit.sourceAt(clip, Math.max(0, Math.min(length, local)))
}

/** Cómo está el clip ahora, con sus claves o sin ellas. */
export function poseNow(clip: edit.Clip): Pose {
  const still = { x: clip.look?.x ?? 0, y: clip.look?.y ?? 0, zoom: clip.look?.zoom ?? 1, rotate: clip.look?.rotate ?? 0, opacity: 1 }
  const at = keyMoment(clip.id)
  if (at === null || (!clip.keys?.length && !hasChannels(clip))) return still
  const { x, y, zoom, rotate, opacity } = fullPose(clip, at)
  return { x, y, zoom, rotate, opacity }
}

/** Prepara un cambio en varios clips; lo que devuelve lo apunta en el historial. */
function adjustSome(ids: Set<number>, change: <T extends edit.Clip>(clip: T) => T): () => void {
  const { clips, items } = state()
  const apply = <T extends edit.Clip>(list: T[]) => (list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? change(c) : c)) : list)
  const next = { clips: apply(clips), items: apply(items) }
  return () => commit(next.clips, { items: next.items, time: player.time })
}

/** Cambia campos de un clip sin añadir pasos al historial (ver beginChange). */
function patch(id: number, change: Partial<edit.Clip>): void {
  const apply = <T extends edit.Clip>(list: T[]) => (list.some((c) => c.id === id) ? list.map((c) => (c.id === id ? { ...c, ...change } : c)) : list)
  useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
}

/** Lo mismo como un paso de deshacer. */
function step(id: number, change: Partial<edit.Clip>): void {
  const { clips, items } = state()
  const apply = <T extends edit.Clip>(list: T[]) => (list.some((c) => c.id === id) ? list.map((c) => (c.id === id ? { ...c, ...change } : c)) : list)
  commit(apply(clips), { items: apply(items), time: player.time })
}

/** Cambia una letra en todas las capas que la usan (también dentro de compuestos). Devuelve cuántas. */
export function replaceFontEverywhere(from: string, to: string): number {
  const key = from.trim().toLowerCase()
  if (!key || !to.trim()) return 0
  let changed = 0
  const swapTitle = (title: Title | undefined): Title | undefined => {
    if (!title) return title
    const plain = title.font?.trim().toLowerCase() === key
    const piece = title.graphic?.font?.trim().toLowerCase() === key
    if (!plain && !piece) return title
    changed++
    return {
      ...title,
      ...(plain ? { font: to } : {}),
      ...(piece && title.graphic ? { graphic: { ...title.graphic, font: to } } : {}),
    }
  }
  const swapClip = <T extends edit.Clip>(clip: T): T => {
    const title = swapTitle(clip.title)
    const mask = clip.mask?.font?.trim().toLowerCase() === key ? { ...clip.mask, font: to } : clip.mask
    const inner = clip.inner ? { clips: clip.inner.clips.map(swapClip), items: clip.inner.items.map(swapClip) } : undefined
    if (title === clip.title && mask === clip.mask && !inner) return clip
    if (mask !== clip.mask) changed++
    return { ...clip, ...(title ? { title } : {}), ...(mask !== clip.mask ? { mask } : {}), ...(inner ? { inner } : {}) }
  }
  const { clips, items } = state()
  const nextClips = clips.map(swapClip)
  const nextItems = items.map(swapClip)
  if (!changed) return 0
  commit(nextClips, { items: nextItems, time: player.time })
  return changed
}

export const commands = watched({
  /** Cambia posición, tamaño… en el cursor; si no había clave ahí, la crea. */
  setKeyValue: (id: number, change: Partial<Pose>) => {
    const clip = findClip(id)
    const at = keyMoment(id)
    if (!clip || at === null) return
    // Lo que tiene pista propia se anota en ella; lo demás, en los fotogramas clave.
    let channels = clip.channels
    const rest: Partial<Pose> = {}
    for (const [name, value] of Object.entries(change) as [keyof Pose, number][]) {
      const track = clip.channels?.[name]
      if (track?.keys.length) channels = { ...channels, [name]: setFxKey(track, at, value) }
      else rest[name] = value
    }
    if (!Object.keys(rest).length) return patch(id, { channels })
    if (!clip.keys?.length && hasChannels(clip)) {
      const { opacity, ...placed } = rest
      return patch(id, { channels, look: { ...clip.look, ...placed }, ...(opacity === undefined ? {} : { opacity }) })
    }
    patch(id, { channels, keys: setKey(clip.keys ?? [], at, rest, poseNow(clip), clip.keyEase) })
  },
  /** Una propiedad (ver props.ts): su valor aquí, su clave aquí o la curva de un tramo. */
  setProp: (id: number, prop: Prop, value: number) => {
    const clip = findClip(id)
    const at = keyMoment(id)
    if (clip && (at !== null || !trackOf(clip, prop))) patch(id, changeProp(clip, prop, value, at ?? clip.from))
  },
  togglePropKey: (id: number, prop: Prop) => {
    const clip = findClip(id)
    const at = keyMoment(id)
    if (!clip || at === null) return notify('Pon el cursor dentro del clip.')
    step(id, togglePropKey(clip, prop, at))
  },
  /** Pone (o quita, con texto vacío) la expresión de una propiedad: «wiggle(2, 0.05)», «loopOut()»… */
  setPropExpression: (id: number, prop: Prop, expr: string) => {
    const clip = findClip(id)
    if (!clip) return
    try {
      step(id, withExpression(clip, prop, expr))
    } catch (e) {
      notify(e instanceof Error ? e.message : String(e), { kind: 'error' })
    }
  },
  setPropCurve: (id: number, prop: Prop, index: number, curve: Bezier | undefined, live = false) => {
    const clip = findClip(id)
    if (clip) (live ? patch : step)(id, curveProp(clip, prop, index, curve))
  },
  clearProp: (id: number, prop: Prop) => {
    const clip = findClip(id)
    if (clip) step(id, withTrack(clip, prop, undefined))
  },
  jumpPropKey: (id: number, prop: Prop, direction: 1 | -1) => {
    const { clips, items } = state()
    const item = items.find((i) => i.id === id)
    const placed = item ? undefined : edit.place(clips).find((p) => p.clip.id === id)
    const clip = item ?? placed?.clip
    const track = clip && trackOf(clip, prop)
    if (!clip || !track) return
    const start = item ? item.at : placed!.start
    const times = track.keys.filter(([at]) => at >= clip.from - SAME && at <= clip.to + SAME).map(([at]) => start + edit.offsetOf(clip, at))
    const next = direction > 0 ? times.find((t) => t > player.time + SAME) : times.findLast((t) => t < player.time - SAME)
    if (next !== undefined) player.seek(next)
  },
  toggleKey: (id: number) => {
    const clip = findClip(id)
    const at = keyMoment(id)
    if (!clip || at === null) return notify('Pon el cursor dentro del clip.')
    const keys = clip.keys ?? []
    const next = keyNear(keys, at) >= 0 ? removeKey(keys, at) : setKey(keys, at, {}, poseNow(clip), clip.keyEase)
    step(id, { keys: next.length ? next : undefined })
  },
  jumpKey: (id: number, direction: 1 | -1) => {
    const { clips, items } = state()
    const item = items.find((i) => i.id === id)
    const placed = item ? undefined : edit.place(clips).find((p) => p.clip.id === id)
    const clip = item ?? placed?.clip
    if (!clip?.keys?.length) return
    const start = item ? item.at : placed!.start
    const times = clip.keys.filter((k) => k.at >= clip.from - SAME && k.at <= clip.to + SAME).map((k) => start + edit.offsetOf(clip, k.at))
    const next = direction > 0 ? times.find((t) => t > player.time + SAME) : times.findLast((t) => t < player.time - SAME)
    if (next !== undefined) player.seek(next)
  },
  /** Ajusta el borde del recorte (contraer, suavizar, plumado, halo) sin pasar por el análisis: se ve al instante. */
  setCutout: (id: number, change: Partial<Omit<Cutout, 'matte' | 'of'>>) => {
    const cutout = findClip(id)?.cutout
    if (cutout) patch(id, { cutout: { ...cutout, ...change } })
  },
  /** Quita o vuelve a poner el fondo sin repetir el análisis. */
  toggleCutout: (id: number) => {
    const cutout = findClip(id)?.cutout
    if (cutout) step(id, { cutout: { ...cutout, on: !cutout.on } })
  },
  /** Descarta el análisis: el clip vuelve a ser un video normal. */
  dropCutout: (id: number) => step(id, { cutout: undefined }),
  setChroma: (id: number, change: Partial<Chroma>) => patch(id, { chroma: { ...(findClip(id)?.chroma ?? CHROMA), ...change } }),
  /** Detecta el verde o azul del borde de lo que se ve de ese clip. */
  pickChroma: async (id: number) => {
    const clip = findClip(id)
    const media = clip && useStore.getState().media[clip.mediaId]
    if (!clip || !media?.asset) return
    const at = keyMoment(id) ?? clip.from
    let bitmap = thumbnails.get(media.asset, at)
    for (let i = 0; i < 100 && !bitmap; i++) {
      await new Promise((resolve) => setTimeout(resolve, 40))
      bitmap = thumbnails.get(media.asset, at)
    }
    if (!bitmap) return notify('No se pudo leer la imagen del clip.', { kind: 'error' })
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const g = canvas.getContext('2d')!
    g.drawImage(bitmap, 0, 0)
    const color = backdrop(g.getImageData(0, 0, bitmap.width, bitmap.height).data, bitmap.width, bitmap.height)
    if (!color) return notify('No encuentro un fondo verde o azul en los bordes. Elige el color a mano.')
    commands.setChroma(id, { color })
  },
  /** Sombra, resplandor o contorno de un video o una foto; con null se quita. */
  setLayerStyle: <P extends StylePart>(ids: Set<number>, part: P, change: Partial<Required<LayerStyle>[P]> | null) =>
    adjustAll(ids, (c) => ({ ...c, layerStyle: withPart(c.layerStyle, part, change) })),
  toggleChroma: async (id: number) => {
    const clip = findClip(id)
    if (!clip) return
    if (clip.chroma) return step(id, { chroma: undefined })
    step(id, { chroma: CHROMA })
    await commands.pickChroma(id)
  },
  /** Cambia la forma de la máscara número `index`. */
  pickMask: (id: number, shape: MaskShape, index = 0) => {
    const mask = findClip(id)?.mask
    // Al pasar a texto o a libre, o en las máscaras de más, se pone lo que esa forma necesita.
    if (mask && (index > 0 || mask.more?.length || shape === 'text' || shape === 'free')) {
      const extra = maskAt(mask, index)?.shape === shape ? {} : startOf(shape)
      return step(id, { mask: tidyMask(withMask(mask, index, { ...extra, shape })) })
    }
    if (!mask && (shape === 'text' || shape === 'free')) return step(id, { mask: tidyMask({ ...MASK, ...startOf(shape), shape }) })
    // La franja empieza más fina y la mitad en el centro; el resto, como estaba.
    step(id, { mask: mask ? { ...mask, shape } : { ...MASK, shape, ...(shape === 'band' ? { height: 0.4 } : {}) } })
  },
  clearMask: (id: number) => step(id, { mask: undefined, maskKeys: undefined }),
  setMask: (id: number, change: Partial<Mask> & { mode?: MaskMode }, index = 0) => patch(id, { mask: tidyMask(withMask(findClip(id)?.mask ?? MASK, index, change)) }),
  addMask: (id: number) => {
    const mask = findClip(id)?.mask
    if (!mask || (mask.more?.length ?? 0) >= MAX_MORE) return
    step(id, { mask: tidyMask({ ...mask, more: [...(mask.more ?? []), { ...MASK, width: 0.4, height: 0.4, feather: 0, mode: 'add' }] }) })
  },
  /** Quita una máscara; si es la primera, la siguiente ocupa su sitio. */
  removeMask: (id: number, index: number) => {
    const mask = findClip(id)?.mask
    if (!mask) return
    if (index > 0) return step(id, { mask: tidyMask({ ...mask, more: mask.more?.filter((_, i) => i !== index - 1) }) })
    const [next, ...rest] = mask.more ?? []
    if (!next) return step(id, { mask: undefined })
    const { mode: _, ...first } = next
    step(id, { mask: tidyMask({ ...first, more: rest.length ? rest : undefined }) })
  },
  setCorners: (id: number, corners: number[]) => patch(id, { corners: tidyCorners(corners), cornerKeys: undefined }),
  setPuppet: (id: number, puppet: edit.Clip['puppet']) => patch(id, { puppet: tidyPuppet(puppet) }),
  setKeyEase: (id: number, keyEase: KeyEase) => step(id, { keyEase }),
  /** La curva propia del tramo que empieza en esa clave. `live`: un paso de un arrastre ya agrupado. */
  setKeyCurve: (id: number, index: number, curve: Bezier | undefined, live = false) => {
    const clip = findClip(id)
    if (!clip?.keys?.[index]) return
    const keys = clip.keys.map((k, i) => {
      if (i !== index) return k
      const { curve: _, ...rest } = k
      return curve ? { ...rest, curve } : rest
    })
    ;(live ? patch : step)(id, { keys })
  },
  /** Un material hecho para textos y formas; sin nombre, quita el que haya. */
  applyMaterialPreset: (ids: Set<number>, preset: string) => {
    const found = findMaterial(preset)
    const { clips, items } = state()
    commit(clips, {
      items: items.map((i) => (ids.has(i.id) && i.title && !i.title.graphic ? { ...i, title: found ? dressed(i.title, found) : undressed(i.title) } : i)),
      time: player.time,
    })
  },
  /**
   * Un material soltado: sobre un texto o una forma (`target`) lo viste; en un hueco crea una capa
   * con él en ese instante y esa pista.
   */
  dropMaterial: (preset: string, target: number | null, time: number, lane: number) => {
    const found = findMaterial(preset)
    if (!found) return
    if (target === null) return dropText({ shape: materialLayer(found) }, time, Math.max(0, lane))
    const { clips, items } = state()
    const layer = items.find((i) => i.id === target)
    if (!layer?.title || layer.title.graphic)
      return notify([...clips, ...items].some((c) => c.id === target) ? 'Los materiales van en textos y formas.' : 'Suéltalo sobre un texto o una forma.')
    useStore.setState({ selection: [target], inspectorTab: 'style' })
    commands.applyMaterialPreset(new Set([target]), preset)
  },
  /** Un movimiento sacado de un proyecto: sus claves, desde que empieza cada capa. */
  applyProjectMove: (ids: Set<number>, move: string) => {
    const found = projectLibrary().moves.find((m) => m.id === move)
    if (!found) return
    const keyed = <T extends edit.Clip>(c: T): T =>
      ids.has(c.id) ? { ...c, channels: undefined, keyEase: undefined, motionBlur: true, keys: onPose(found.keys, restingPose(c)).map((k) => ({ ...k, at: c.from + k.at * edit.speedOf(c) })) } : c
    const { clips, items } = state()
    commit(clips.map(keyed), { items: items.map(keyed), time: player.time })
  },
  /** Un recorrido hecho: sus claves sustituyen a las que hubiera. */
  applyPath: (ids: Set<number>, preset: string) => {
    const found = PATH_PRESETS.find((p) => p.id === preset)
    if (!found) return
    const keyed = <T extends edit.Clip>(c: T): T =>
      ids.has(c.id)
        ? { ...c, channels: undefined, keyEase: undefined, motionBlur: true, keys: onPose(found.keys(edit.length(c)), restingPose(c)).map((k) => ({ ...k, at: c.from + k.at * edit.speedOf(c) })) }
        : c
    const { clips, items } = state()
    commit(clips.map(keyed), { items: items.map(keyed), time: player.time })
  },
  setShapeMove: (ids: Set<number>, anim: string) => {
    const { clips, items } = state()
    commit(clips, {
      items: items.map((i) => (ids.has(i.id) && i.title?.shape ? { ...i, title: { ...i.title, shape: { ...i.title.shape, anim } } } : i)),
      time: player.time,
    })
  },
  /** Un animador hecho; si recorre el texto, sus claves empiezan donde empieza la capa. */
  addAnimator: (id: number, preset: string, mode: 'in' | 'out' = 'in') => {
    const clip = findClip(id)
    const title = clip?.title
    const made = clip && fromPreset(preset, clip.from, edit.length(clip), mode)
    if (!title || !made) return
    step(id, { title: withAnimator(title, made) })
  },
  /** Un animador vacío de la unidad elegida, para ir poniéndole lo que cambia. */
  addBlankAnimator: (id: number, unit: Animator['unit'] = 'char') => {
    const title = findClip(id)?.title
    if (!title) return
    step(id, { title: { ...title, animators: [...(title.animators ?? []), blankAnimator(unit)] } })
  },
  /** Una copia del animador, justo detrás, con las mismas claves. */
  duplicateAnimator: (id: number, index: number) => {
    const title = findClip(id)?.title
    const found = title?.animators?.[index]
    if (!title?.animators || !found) return
    const animators = [...title.animators.slice(0, index + 1), { ...found, cycle: found.cycle && { ...found.cycle }, curves: found.curves && { ...found.curves } }, ...title.animators.slice(index + 1)]
    const propKeys = remapAnimatorKeys(title.propKeys, index, 'copy')
    step(id, { title: { ...title, animators, ...(propKeys ? { propKeys } : {}) } })
  },
  /** Sube o baja un animador en la lista (es el orden en que se aplican). */
  moveAnimator: (id: number, index: number, by: -1 | 1) => {
    const title = findClip(id)?.title
    const to = index + by
    if (!title?.animators || to < 0 || to >= title.animators.length) return
    const animators = [...title.animators]
    ;[animators[index], animators[to]] = [animators[to], animators[index]]
    step(id, { title: { ...title, animators, ...(title.propKeys ? { propKeys: remapAnimatorKeys(title.propKeys, index, 'swap', to) } : {}) } })
  },
  /**
   * La entrada, la salida o el bucle de la lista dicho con los números de un animador: así se puede cambiar
   * cada uno. Si esa animación es de las que no se pueden decir, no cambia nada y devuelve false.
   */
  expandAnimation: (id: number, kind: 'animIn' | 'animOut' | 'animLoop'): boolean => {
    const title = findClip(id)?.title
    if (!title?.[kind]) return false
    const made = kind === 'animLoop' ? expressLoop(title.animLoop) : expressMotion(title[kind], kind === 'animIn' ? 'in' : 'out')
    if (!made) return false
    const { [kind]: _gone, ...rest } = title
    step(id, { title: { ...rest, animators: [...(title.animators ?? []), ...made.animators.map((a) => ({ ...a, cycle: a.cycle && { ...a.cycle } }))] } as Title })
    return true
  },
  setAnimator: (id: number, index: number, change: Partial<Animator>) => {
    const title = findClip(id)?.title
    if (title?.animators?.[index]) patch(id, { title: { ...title, animators: title.animators.map((a, i) => (i === index ? { ...a, ...change } : a)) } })
  },
  removeAnimator: (id: number, index: number) => {
    const title = findClip(id)?.title
    if (!title?.animators) return
    const animators = title.animators.filter((_, i) => i !== index)
    // Las claves de los que venían detrás cambian de número.
    step(id, { title: { ...title, animators: animators.length ? animators : undefined, propKeys: remapAnimatorKeys(title.propKeys, index, 'remove') } })
  },
  /** Los puntos de una figura: con la figura animada, en la clave del cursor. */
  setPen: (id: number, pen: Pen) => {
    const clip = findClip(id)
    const title = clip?.title
    if (!clip || !title?.shape) return
    if (title.pathKeys?.length) {
      const at = keyMoment(id)
      if (at !== null) patch(id, { title: { ...title, pathKeys: setPathKey(title.pathKeys, at, pen) } })
    } else patch(id, { title: { ...title, shape: { ...title.shape, points: pen.points, handles: pen.handles.some(Boolean) ? pen.handles : undefined, smooth: false } } })
  },
  /** Añadir o quitar un punto: con la figura animada, en todas sus claves a la vez. */
  repoint: (id: number, change: (pen: Pen) => Pen) => {
    const title = findClip(id)?.title
    if (!title?.shape) return
    const pen = change(penOf(title.shape))
    step(id, {
      title: {
        ...title,
        shape: { ...title.shape, points: pen.points, handles: pen.handles.some(Boolean) ? pen.handles : undefined, smooth: false },
        ...(title.pathKeys ? { pathKeys: onEveryKey(title.pathKeys, change) } : {}),
      },
    })
  },
  togglePathKey: (id: number) => {
    const clip = findClip(id)
    const title = clip?.title
    const at = keyMoment(id)
    if (!clip || !title?.shape || at === null) return notify('Pon el cursor dentro de la capa.')
    const keys = title.pathKeys ?? []
    const found = pathKeyIndex(keys, at)
    const pen = keys.length ? pathAt(keys, at) : penOf(title.shape)
    const next = found >= 0 ? keys.filter((_, i) => i !== found) : setPathKey(keys, at, pen)
    // Al quitar la última, la figura se queda como estaba.
    step(id, { title: next.length ? { ...title, pathKeys: next } : { ...title, pathKeys: undefined, shape: { ...title.shape, points: pen.points, handles: pen.handles } } })
  },
  freeShape: (id: number) => {
    const title = findClip(id)?.title
    const shape = title?.shape && freed(title.shape)
    if (title && shape) step(id, { title: { ...title, shape } })
  },
  /** Los tiradores del recorrido en el tramo que empieza en esa clave. */
  setKeyPath: (id: number, index: number, path: SpatialPath | undefined, live = false) => {
    const clip = findClip(id)
    if (!clip?.keys?.[index]) return
    const keys = clip.keys.map((k, i) => (i === index ? withPath(k, path) : k))
    ;(live ? patch : step)(id, { keys })
  },
  /** Una forma hecha para el recorrido de ese tramo; `smooth` suaviza el recorrido entero. */
  shapeKeyPath: (id: number, index: number, shape: PathShape | 'smooth') => {
    const clip = findClip(id)
    if (!clip?.keys?.[index + 1]) return
    if (shape === 'smooth') return step(id, { keys: smoothPaths(clip.keys) })
    const canvas = projectCanvas()
    commands.setKeyPath(id, index, shapedPath(clip.keys[index], clip.keys[index + 1], shape, canvas.width / canvas.height))
  },
  setOrient: (id: number, on: boolean) => step(id, { orient: on || undefined }),
  setKeyBlur: (id: number, on: boolean) => step(id, { motionBlur: on || undefined }),
  /** La estela de una capa: el control único del desenfoque de movimiento. */
  setEstela: (ids: Set<number>, value: number | undefined) =>
    change(ids, (c) => {
      const { estela: _, ...rest } = c
      return (value === undefined ? rest : { ...rest, estela: Math.max(0, Math.min(MOST_LAYER_BLUR, value)) }) as typeof c
    }),
  /** Que una capa siga a otra desde como está ahora, o que deje de hacerlo. */
  setFollow: (id: number, targetId: number | null) => {
    const { items } = state()
    const item = items.find((i) => i.id === id)
    if (!item) return
    if (targetId === null) return step(id, { follow: undefined })
    const target = items.find((i) => i.id === targetId)
    if (!target || wouldLoop(item, target, byLink(items))) return
    const link = target.link ?? freshLink(items)
    const linked = items.map((i) => (i.id === target.id ? { ...i, link } : i))
    // Se mide cómo está ahora la otra capa: así esta no pega un salto al enlazarla.
    const time = Math.max(target.at, Math.min(target.at + edit.length(target), player.time))
    const at = placementAt(target, target.at, time, byLink(linked), projectCanvas())
    const follow = { link, x: at.x, y: at.y, zoom: at.zoom, rotate: at.rotate }
    const { clips } = state()
    commit(clips, { items: linked.map((i) => (i.id === id ? { ...i, follow } : i)), time: player.time })
  },
  /**
   * Hacer que esta capa pase por detrás de la persona recortada de lo que tiene debajo: `'all'` (toda la que haya) o
   * una capa concreta; `null` lo quita.
   */
  setBehind: (id: number, target: number | 'all' | null) => {
    const { items, clips } = state()
    if (target === null) return step(id, { behind: undefined })
    if (target === 'all') return step(id, { behind: {} })
    const other = items.find((i) => i.id === target)
    if (!other || target === id) return
    const link = other.link ?? freshLink(items)
    commit(clips, {
      items: items.map((i) => (i.id === other.id ? { ...i, link } : i.id === id ? { ...i, behind: { link } } : i)),
      time: player.time,
    })
  },
  /** Usar otra capa como recorte de esta, o quitarlo. */
  setMatte: (id: number, sourceId: number | null, invert?: boolean, extra: Pick<Matte, 'mode' | 'luma'> = {}) => {
    const { items, clips } = state()
    if (sourceId === null) return step(id, { matte: undefined })
    const source = items.find((i) => i.id === sourceId)
    if (!source?.title || sourceId === id) return
    const link = source.link ?? freshLink(items)
    commit(clips, {
      items: items.map((i) => (i.id === source.id ? { ...i, link } : i.id === id ? { ...i, matte: tidyMatte({ link, invert, ...extra }) } : i)),
      time: player.time,
    })
  },
  clearKeys: (id: number) => step(id, { keys: undefined, keyEase: undefined }),
  importVideos: () => void platform.import(),
  showExport: () => {
    const { clips, items, progress } = state()
    if (isBlank(clips, items) || progress !== null) return
    player.pause()
    useStore.setState({ dialog: 'export' })
  },
  showSilence: () => {
    if (isBlank(state().clips, state().items)) return
    player.pause()
    useStore.setState({ dialog: 'silence' })
  },
  saveProject: () => void saveProject(),
  openProject: () => void openProject(),
  newProject: () => {
    player.pause()
    useStore.setState({ dialog: 'newProject' })
  },
  goHome: () => void goHome(),
  renameProject: (id: string) => useStore.setState({ dialog: 'renameProject', renaming: id }),
  deleteProject: (id: string, name: string) =>
    void ask({
      title: `¿Borrar «${name}»?`,
      text: 'Va a la papelera. Los archivos que usaste no se tocan.',
      action: 'Borrar video',
      danger: true,
    }).then((yes) => yes && void deleteProject(id)),
  /** Quitar de la biblioteca; pregunta si también se van clips. */
  removeMedia: (id: string) => {
    const { clips, items, media } = state()
    const used = [...clips, ...items].filter((c) => c.mediaId === id).length
    if (!used) return removeMedia(id)
    void ask({
      title: `¿Quitar ${media[id].info.name}?`,
      text: `También se quitarán sus ${used} clips del timeline. Puedes recuperarlos con Deshacer.`,
      action: 'Quitar',
      danger: true,
    }).then((yes) => yes && removeMedia(id))
  },
  /** Al poner el imán se cierran los huecos que hubiera (se puede deshacer). */
  toggleMagnet: () => {
    const { magnet, clips, items } = state()
    setPreference('magnet', !magnet)
    if (magnet || !clips.some((c) => isGap(c) && !isBase(c))) return
    // El fondo por defecto no es un hueco: se queda.
    const next = clips.filter((c) => !isGap(c) || isBase(c))
    commit(next, { items: follow(clips, next, items), selection: [] })
    notify('Huecos cerrados. Ctrl+Z los recupera.')
  },
  toggleSnapping: () => setPreference('snapping', !state().snapping),
  selectTool: () => useStore.setState({ tool: 'select' }),
  bladeTool: () => useStore.setState({ tool: 'blade' }),
  trimTool: () => useStore.setState({ tool: 'trim' }),
  replace: () => replaceSelected(),
  addMarker: () => addMarker(),
  previousMarker: () => {
    const marker = state().markers.findLast((m) => m.at < player.time - 0.02)
    if (marker) player.seek(marker.at)
  },
  nextMarker: () => {
    const marker = state().markers.find((m) => m.at > player.time + 0.02)
    if (marker) player.seek(marker.at)
  },
  /** Color; sin añadir pasos al historial (ver beginChange). */
  setColor: (ids: Set<number>, change: Partial<Color>) => {
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id))
        ? list.map((c) => {
            if (!ids.has(c.id)) return c
            const color = { ...c.color, ...change }
            return { ...c, color: isNeutral(color) ? undefined : color }
          })
        : list
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
  },
  resetColor: (ids: Set<number>) => {
    const { clips, items } = state()
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? { ...c, color: undefined } : c)) : list
    commit(apply(clips), { items: apply(items), time: player.time })
  },
  matchLoudness: () => void matchLoudness(),
  reduceNoise: () => void reduceNoise(),
  voiceover: () => (state().recording ? stopVoiceover() : void startVoiceover()),
  /** Punto de volumen del clip elegido en el cursor, para poder bajarlo ahí. */
  addPoint: (id: number) => {
    const { clips, items } = state()
    const item = items.find((i) => i.id === id)
    const found = item ? { clip: item as edit.Clip, start: item.at } : edit.place(clips).find((p) => p.clip.id === id)
    if (!found) return
    const offset = player.time - found.start
    if (offset < 0 || offset > edit.length(found.clip)) return notify('Pon el cursor sobre ese clip.')
    const at = edit.sourceAt(found.clip, offset)
    const gain = found.clip.points?.length ? valueAt(found.clip.points, at) : 1
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => c.id === id) ? list.map((c) => (c.id === id ? { ...c, points: withPoint(c.points, at, gain) } : c)) : list
    commit(apply(clips), { items: apply(items), time: player.time })
  },
  clearPoints: (ids: Set<number>) => {
    const { clips, items } = state()
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? { ...c, points: undefined } : c)) : list
    commit(apply(clips), { items: apply(items), time: player.time })
  },
  /** Punto de balance en el cursor: entre punto y punto, el sonido pasa de un lado al otro. */
  addPan: (ids: Set<number>) => {
    let off = true
    const done = adjustSome(ids, (c) => {
      const at = keyMoment(c.id)
      if (at === null) return c
      off = false
      return { ...c, pans: withPan(c.pans, at, c.pans?.length ? valueAt(c.pans, at) : (c.pan ?? 0)) }
    })
    if (off) notify('Pon el cursor sobre ese clip.')
    else done()
  },
  clearPans: (ids: Set<number>) => adjustSome(ids, (c) => ({ ...c, pans: undefined }))(),
  /** Junta los clips elegidos en uno solo. */
  compound: () => {
    const { clips, items, selection, tracks } = state()
    const ids = new Set(selection)
    if ([...clips, ...items].some((c) => ids.has(c.id) && tracks[(c as Partial<Item>).lane ?? 0]?.locked)) return notify('Hay una pista bloqueada.')
    const made = groupCompound(clips, items, ids)
    if (!made) return notify('Elige dos o más clips; los de la principal tienen que ir seguidos.')
    commit(made.clips, { items: made.items, selection: [made.made], time: player.time })
    notify('Clip compuesto creado. Con clic derecho puedes deshacerlo.', { kind: 'success' })
  },
  uncompound: () => {
    const { clips, items, selection } = state()
    const target = [...clips, ...items].find((c) => selection.includes(c.id) && c.inner)
    const made = target && ungroupCompound(clips, items, target.id)
    if (made) commit(made.clips, { items: made.items, selection: made.made, time: player.time })
  },
  group: () => group(true),
  ungroup: () => group(false),
  sync: () => syncByAudio(),
  /** Sincroniza por el sonido los dos clips elegidos del timeline. */
  syncClips: () => syncClips(),
  angle: (n: number) => selectAngle(n),
  review: (mediaId: string) => {
    player.pause()
    useStore.setState({ dialog: 'source', source: mediaId, activeMedia: mediaId })
  },
  /** Corta en un punto concreto (herramienta cuchilla). */
  splitAt: (time: number, itemId?: number) => {
    const { clips, items } = state()
    if (itemId !== undefined) commit(clips, { items: splitItem(items, itemId, snapTime(time)), time: player.time })
    else commit(edit.split(clips, time, snap), { selection: [], time: player.time })
  },
  /** El sonido del clip pasa a una pista de audio. */
  detachAudio: () => {
    const { clips, items, media } = state()
    const ids = targets()
    const clip = clips.find((c) => ids.has(c.id) && !isGap(c))
    if (!clip || !media[clip.mediaId]?.info.hasAudio) return notify('Elige un clip con sonido.')
    if (clip.muted) return notify('Ese clip ya está en silencio.')
    const result = avoiding(state().tracks, items, (list) => detach(clips, list, clip.id)!)
    commit(result.clips, { items: result.items, selection: [result.added.id], time: player.time })
  },
  /** Guarda como imagen el cuadro que se está viendo. */
  snapshot: () => {
    const found = edit.clipAt(state().clips, player.time)
    if (!found || isGap(found.clip)) return notify('No hay ningún video bajo el cursor.')
    if (state().media[found.clip.mediaId]?.info.image) return notify('Bajo el cursor ya hay una foto.')
    const source = edit.sourceAt(found.clip, Math.min(player.time - found.start, found.end - found.start - 0.02))
    player.pause()
    platform
      .snapshot(found.clip.mediaId, snap(found.clip.mediaId, source))
      .then((path) =>
        notify(`Fotograma guardado: ${path.split(/[\\/]/).pop()}`, {
          kind: 'success',
          action: { label: 'Mostrar en carpeta', run: () => platform.reveal(path) },
        }),
      )
      .catch((e: Error) => notify(e.message, { kind: 'error' }))
  },
  togglePlay: () => player.toggle(),
  playForward: () => player.forward(),
  playBackward: () => player.backward(),
  stop: () => player.pause(),
  step: (frames: number) => player.step(frames),
  goStart: () => player.seek(0),
  goEnd: () => player.seek(player.duration),
  previousCut: () => {
    const point = edit.boundaries(state().clips).findLast((t) => t < player.time - 0.02)
    if (point !== undefined) player.seek(point)
  },
  nextCut: () => {
    const point = edit.boundaries(state().clips).find((t) => t > player.time + 0.02)
    if (point !== undefined) player.seek(point)
  },
  fullScreen: () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.querySelector('.stage')?.requestFullscreen()
  },

  split: () => {
    const item = selectedItem()
    const { clips, items } = state()
    // Una edición no mueve el cursor.
    if (item) commit(clips, { items: splitItem(items, item.id, snapTime(player.time)), time: player.time })
    else commit(edit.split(clips, player.time, snap), { selection: [], time: player.time })
  },
  /** Supr: con marcas quita ese tramo; si no, lo elegido. Con el imán puesto se cierra el hueco. */
  deleteSelection: () => {
    const { clips, items, magnet } = state()
    const range = marked()
    if (range) {
      const [a, b] = range
      if (magnet) return commit(edit.removeRange(clips, a, b, snap), { time: a })
      return commit(liftRange(clips, a, b, snap), { items, time: a })
    }
    const ids = targets()
    // Supr sobre un espacio vacío lo cierra, esté el imán como esté.
    const under = edit.clipAt(clips, player.time)
    if (!state().selection.length && under && isGap(under.clip) && !isBase(under.clip)) {
      const next = edit.remove(clips, new Set([under.clip.id]))
      return commit(next, { items: follow(clips, next, items), selection: [], time: under.start })
    }
    const rest = items.filter((i) => !ids.has(i.id))
    const first = edit.place(clips).find((p) => ids.has(p.clip.id))
    if (first) {
      const next = magnet ? edit.remove(clips, ids) : lift(clips, ids)
      // Quitar solo el fondo por defecto no mueve nada de lo que lleva encima: vuelve el de siempre.
      const onlyBase = clips.filter((c) => ids.has(c.id)).every(isBase)
      // Sin imán nada se mueve, así que los conectados se quedan donde están.
      commit(next, { items: magnet && !onlyBase ? follow(clips, next, rest) : rest, selection: [], time: first.start })
    } else if (rest.length !== items.length) {
      commit(clips, { items: rest, selection: [], time: player.time })
    }
  },
  trimStart: () => {
    if (trim('from')) return
    const { clips, items, magnet } = state()
    const found = edit.clipAt(clips, player.time)
    if (!found) return
    const next = edit.trimStartTo(clips, player.time, snap)
    if (magnet) commit(next, { time: found.start })
    else commit(keepPositions(clips, next, found.clip.id), { items, time: player.time })
  },
  trimEnd: () => {
    if (trim('to')) return
    const { clips, items, magnet } = state()
    const found = edit.clipAt(clips, player.time)
    if (!found) return
    const next = edit.trimEndTo(clips, player.time, snap)
    if (magnet) commit(next, { time: player.time })
    else commit(keepPositions(clips, next, found.clip.id), { items, time: player.time })
  },

  markIn: () =>
    useStore.setState((s) => ({
      markIn: player.time,
      markOut: s.markOut !== null && s.markOut <= player.time ? null : s.markOut,
    })),
  markOut: () =>
    useStore.setState((s) => ({
      markOut: player.time,
      markIn: s.markIn !== null && s.markIn >= player.time ? null : s.markIn,
    })),
  clearMarks: () => useStore.setState({ markIn: null, markOut: null }),

  selectAll: () =>
    useStore.setState((s) => ({
      selection: [
        ...(s.tracks[0]?.locked ? [] : s.clips.filter((c) => !isGap(c))),
        ...s.items.filter((i) => !s.tracks[i.lane]?.locked),
      ].map((c) => c.id),
    })),
  deselect: () => useStore.setState({ selection: [], markIn: null, markOut: null }),

  /** Copia lo elegido, esté en la pista que esté. */
  copy: () => {
    const ids = targets()
    const { clips, items } = state()
    const copied = { clips: clips.filter((c) => ids.has(c.id) && !isGap(c)), items: items.filter((i) => ids.has(i.id)) }
    if (copied.clips.length || copied.items.length) useStore.setState({ clipboard: copied })
  },
  cut: () => {
    commands.copy()
    commands.deleteSelection()
  },
  /** Lo de la principal entra en el corte más cercano; lo conectado, en el cursor. */
  paste: () => {
    if (!state().clips.length) ensureCanvas()
    const { clips, items, clipboard, tracks } = state()
    if (!clipboard.clips.length && !clipboard.items.length) return
    const index = edit.insertionIndex(clips, player.time)
    const added = edit.copies(clipboard.clips)
    const next = added.length ? edit.insert(clips, added, index) : clips
    const placed = edit.place(next)
    const at = added.length
      ? placed[index].start
      : snapTime(Math.min(player.time, Math.max(0, edit.duration(next) - 0.1)))
    const pasted = avoiding(tracks, follow(clips, next, items), (list) => pasteItems(list, clipboard.items, at))
    const time = added.length
      ? placed[index + added.length - 1].end
      : Math.max(...pasted.added.map((i) => i.at + edit.length(i)))
    if (commit(next, { items: pasted.items, selection: [...added, ...pasted.added].map((c) => c.id), time })) void makeRoom(items)
  },
  /** Le pone a lo elegido el aspecto o el sonido del primer clip copiado (como «Pegar atributos» de Premiere). */
  pasteAttributes: (kind: AttributeKind) => {
    const { clips, items, clipboard } = state()
    const source = clipboard.clips[0] ?? clipboard.items[0]
    if (!source) return notify('Copia primero un clip del que tomar los atributos.')
    const ids = targets()
    const apply = <T extends edit.Clip>(list: T[]) => list.map((c) => (ids.has(c.id) && !c.title ? withAttributes(c, source, kind) : c))
    const changed = [...clips, ...items].filter((c) => ids.has(c.id) && !c.title).length
    if (!changed) return notify('Elige los clips a los que pegar los atributos.')
    if (commit(apply(clips), { items: apply(items), time: player.time })) notify(`Pegado: ${ATTRIBUTE_NAMES[kind]} en ${changed} ${changed === 1 ? 'clip' : 'clips'}.`, { kind: 'success' })
  },
  /** Funde en un solo paso los sonidos conectados que se pisan: el que acaba baja y el que empieza sube durante el solape. */
  crossfadeAudio: () => {
    const ids = targets()
    const { clips, items } = state()
    const chosen = items.filter((i) => ids.has(i.id) && !i.title).sort((a, b) => a.at - b.at)
    const next = new Map<number, Item>()
    let made = 0
    for (let n = 0; n < chosen.length - 1; n++) {
      const pair = crossfade(next.get(chosen[n].id) ?? chosen[n], chosen[n + 1])
      if (!pair) continue
      next.set(pair[0].id, pair[0])
      next.set(pair[1].id, pair[1])
      made++
    }
    if (!made) return notify('Elige dos sonidos de pistas conectadas que se pisen para fundirlos.')
    if (commit(clips, { items: items.map((i) => next.get(i.id) ?? i), time: player.time })) notify(`Fundido cruzado en ${made} ${made === 1 ? 'cruce' : 'cruces'}.`, { kind: 'success' })
  },
  addBroll: () => void importAndConnect('broll'),
  addMusic: () => void importAndConnect('music'),
  /** Duplica justo detrás, en la pista principal o en la suya. */
  duplicate: () => {
    const ids = targets()
    const { clips, items, tracks } = state()
    const next = edit.duplicate(clips, ids)
    const result = avoiding(tracks, follow(clips, next, items), (list) => duplicateItems(list, ids))
    const added = [...next.filter((c) => !clips.includes(c)), ...result.added]
    if (!commit(next, { items: result.items, selection: added.map((c) => c.id), time: player.time })) return
    void makeRoom(items)
    if (result.added.some((i) => i.lane < 0 && i.at >= edit.duration(state().clips)))
      notify('La copia del sonido queda después del final del video: ahí no se oirá.')
  },

  toggleMute: () => {
    const ids = targets()
    const { clips, items } = state()
    const chosen = [...clips, ...items].filter((c) => ids.has(c.id))
    if (!chosen.length) return
    const muted = chosen.some((c) => !c.muted)
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? { ...c, muted } : c)) : list
    commit(apply(clips), { items: apply(items), time: player.time })
  },
  /** Cambio de volumen sin añadir pasos al historial (ver beginChange). */
  setVolume: (ids: Set<number>, volume: number) => {
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? { ...c, volume, muted: false } : c)) : list
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
  },
  /** Balance de -1 (izquierda) a 1 (derecha) de los clips elegidos; sin pasos sueltos de historial, como el volumen. */
  setPan: (ids: Set<number>, pan: number) => {
    const value = tidyPan(pan)
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id))
        ? list.map((c) => {
            if (!ids.has(c.id)) return c
            const at = c.pans?.length ? keyMoment(c.id) : null
            // Con puntos de balance, moverlo cambia el del cursor (o pone uno ahí).
            if (c.pans?.length) return at === null ? c : { ...c, pans: withPan(c.pans, at, value) }
            const { pan: _, ...rest } = c
            return (value ? { ...rest, pan: value } : rest) as T
          })
        : list
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
  },
  /** Fundidos y música que baja; igual que el volumen, sin pasos sueltos de historial. */
  adjust: (ids: Set<number>, change: Partial<Item>) => {
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? { ...c, ...change } : c)) : list
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
  },

  /** Las propiedades de los videos y fotos elegidos, y las que cambian con el tiempo. */
  setClipFx: (ids: Set<number>, fx: edit.Clip['fx'], fxKeys: edit.Clip['fxKeys']) => {
    const put = <T extends edit.Clip>(c: T): T => (ids.has(c.id) && !c.title ? { ...c, fx, fxKeys } : c)
    useStore.setState({ clips: state().clips.map(put), items: state().items.map(put) })
  },
  /** El nombre con el que la capa sale en el timeline; vacío, el de siempre. */
  setName: (id: number, name: string) => {
    const clean = name.trim()
    const named = <T extends edit.Clip>(c: T): T => (c.id === id ? { ...c, name: clean || undefined } : c)
    useStore.setState({ clips: state().clips.map(named), items: state().items.map(named) })
  },
  /** Cambia el nombre como un solo paso de deshacer (el campo del inspector ya agrupa los suyos). */
  renameClip: (id: number, name: string) => {
    const current = [...state().clips, ...state().items].find((c) => c.id === id)
    if ((current?.name ?? '') === name.trim()) return
    const done = beginChange()
    commands.setName(id, name)
    done()
  },
  /** Color de la tarjeta de los elementos elegidos; no toca el video. */
  setTag: (ids: Set<number>, tag: string | undefined) => {
    const clean = tagId(tag)
    if ([...state().clips, ...state().items].every((c) => !ids.has(c.id) || c.tag === clean)) return
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id))
        ? list.map((c) => (ids.has(c.id) ? { ...c, tag: clean } : c))
        : list
    const done = beginChange()
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
    done()
  },
  setFormat: (format: Ratio) => useStore.setState({ format }),

  /** Pone una transición en el clip elegido o en el corte más cercano al cursor. */
  setTransition: (id: string) => {
    if (!state().clips.length) ensureCanvas()
    const { clips } = state()
    const target = transitionTarget()
    if (!target) return notify('Pon el cursor sobre un corte de la pista principal.')
    player.pause()
    const duration = target.clip.transition?.duration ?? DEFAULT_TRANSITION
    // El ritmo elegido se conserva al probar otra.
    const rhythm = rhythmOf(target.clip.transition?.id ?? '')
    const made = rhythm && isOwn(id) && !id.includes('~') ? `${id}~${rhythm}` : id
    const next = clips.map((c) => (c.id === target.clip.id ? { ...c, transition: { id: made, duration } } : c))
    if (!commit(next, { selection: [target.clip.id], time: player.time })) return
    // Se enseña a medio camino.
    const shown = windows(next).find((w) => w.to.clip.id === target.clip.id)
    if (shown) player.seek(shown.at + shown.duration / 2)
  },
  /** La misma entrada en todos los cortes. */
  transitionEverywhere: (id: string) => {
    const { clips } = state()
    const duration = transitionTarget()?.clip.transition?.duration ?? DEFAULT_TRANSITION
    const next = clips.map((c, i) => (i > 0 && !isGap(c) && !isGap(clips[i - 1]) ? { ...c, transition: { id, duration } } : c))
    if (!next.some((c, i) => i > 0 && c.transition)) return notify('Hacen falta al menos dos clips seguidos.')
    commit(next, { time: player.time })
  },
  /** Cómo reparte el tiempo (solo las propias): entra rápido y frena, al revés, con rebote… */
  setTransitionRhythm: (rhythm: string) => {
    const target = transitionTarget()
    const chosen = target?.clip.transition
    if (!chosen || !isOwn(chosen.id)) return
    commands.setTransition(rhythm ? `${baseOf(chosen.id)}~${rhythm}` : `${baseOf(chosen.id)}~linear`)
  },
  removeTransition: (ids?: Set<number>) => {
    const { clips } = state()
    commit(clips.map((c) => (!ids || ids.has(c.id) ? edit.entering(c) : c)), { time: player.time })
  },
  /** Sin añadir pasos al historial (ver beginChange). */
  setTransitionDuration: (ids: Set<number>, duration: number) =>
    useStore.setState((s) => ({
      clips: s.clips.map((c) => (ids.has(c.id) && c.transition ? { ...c, transition: { ...c.transition, duration } } : c)),
    })),

  /** Pone o quita una animación de clip (entrada, salida o mientras dura). */
  setMotion: (ids: Set<number>, slot: Slot, move: Move | undefined) =>
    change(ids, (c) => {
      const motion = { ...c.motion, [slot]: move }
      if (!move) delete motion[slot]
      // Una animación recién puesta trae su desenfoque de movimiento; se puede apagar.
      if (move && motion.blur === undefined) motion.blur = true
      const { motion: _, ...rest } = c
      return (hasMotion(motion) ? { ...rest, motion } : rest) as typeof c
    }),
  setMotionBlur: (ids: Set<number>, blur: boolean) =>
    change(ids, (c) => {
      const { blur: _, ...motion } = c.motion ?? {}
      return { ...c, motion: blur ? { ...motion, blur } : motion }
    }),
  /** Sus deslizadores, sin añadir pasos al historial. */
  adjustMotion: (ids: Set<number>, slot: Slot, values: Partial<Move>) =>
    adjustAll(ids, (c) => (c.motion?.[slot] ? { ...c, motion: { ...c.motion, [slot]: { ...c.motion[slot]!, ...values } } } : c)),
  /**
   * Pone los videos y fotos elegidos a la vez en pantalla, cada uno en su trozo. Con
   * `step` entran de uno en uno, y todos acaban juntos.
   */
  splitScreen: (ids: Set<number>, layout: SplitLayout, step: number) => {
    const { clips, items, media, magnet, tracks } = state()
    const main = edit.place(clips).filter((p) => ids.has(p.clip.id) && !isGap(p.clip) && !p.clip.inner)
    const above = items.filter((i) => ids.has(i.id) && i.lane > 0 && !i.title && i.mediaId !== ADJUSTMENT && !i.inner)
    if (main.length + above.length < 2) return notify('Elige dos o más videos o fotos.')
    const start = main[0]?.start ?? Math.min(...above.map((i) => i.at))
    const order = [...main.map((p) => p.clip.id), ...[...above].sort((a, b) => a.lane - b.lane || a.at - b.at).map((i) => i.id)]
    let next = clips
    let others = items
    // En la principal van uno detrás de otro: menos el primero, suben a pistas.
    for (const { clip } of main.slice(1)) {
      const lifted = liftToLane(next, others, clip.id, start, 1, magnet)
      if (!lifted) return notify('No se pudo subir un video a las pistas de arriba.')
      next = lifted.clips
      others = lifted.items
    }
    const all = [...next, ...others]
    const moving = order.map((id, i) => {
      const c = all.find((x) => x.id === id)!
      return { c, at: start + i * step, photo: Boolean(media[c.mediaId]?.info.image) }
    })
    const ends = moving.filter((m) => !m.photo)
    const end = Math.min(...(ends.length ? ends : moving).map((m) => m.at + edit.length(m.c)))
    if (moving.some((m) => end - m.at < 0.2)) return notify('Son demasiado cortos para entrar de uno en uno.')
    const shaped = <T extends edit.Clip>(c: T): T => {
      const i = order.indexOf(c.id)
      if (i < 0) return c
      const { rotate: _, fill: __, ...look } = c.look ?? {}
      return {
        ...c,
        to: c.from + (end - moving[i].at) * edit.speedOf(c),
        look: { ...look, ...cellLook(mediaSize(c.mediaId), projectCanvas(), i, order.length, layout) },
      }
    }
    next = next.map(shaped)
    let placed = others.map(shaped)
    order.forEach((id, i) => {
      if (!placed.some((c) => c.id === id)) return
      const lane = main.length ? i : i + 1
      placed = avoiding(tracks, placed, (list) => ({ items: moveItem(list, id, moving[i].at, lane) })).items
    })
    commit(next, { items: placed, selection: order, time: start })
  },

  /** Deja todos los elegidos durando lo mismo: para cortes al ritmo. */
  sameLength: (ids: Set<number>, seconds: number) => {
    const { clips, items, media } = state()
    if (!ids.size || !(seconds > 0)) return
    const each = <T extends edit.Clip>(c: T): T => {
      if (!ids.has(c.id) || !c.mediaId) return c
      const info = media[c.mediaId]?.info
      const most = !info || info.image || c.title ? Infinity : info.duration
      return { ...c, to: Math.min(most, c.from + Math.max(edit.MIN_CLIP, seconds * edit.speedOf(c))) }
    }
    const next = clips.map(each)
    commit(next, { items: follow(clips, next, items.map(each)), selection: [...ids], time: player.time })
  },

  /** Monta una plantilla con esos materiales en el timeline (se puede deshacer). */
  applyTemplate: async (input: Postcards) => {
    const { clips, items, tracks, progress } = state()
    if (progress !== null) return
    if (Object.values(tracks).some((t) => t?.locked)) return notify('Quita los candados de las pistas antes de montar la plantilla.')
    if (
      !isBlank(clips, items) &&
      !(await ask({ title: '¿Montar la plantilla?', text: 'Sustituye lo que hay en el timeline. Con Deshacer vuelve.', action: 'Montar' }))
    )
      return
    player.pause()
    useStore.setState({ format: '16:9' })
    const built = postcards(input)
    commit(built.clips, { items: built.items, selection: [], time: 0 })
    timelineView.fit()
  },


  /** Apaga o enciende un apartado del inspector sin perder sus valores. */
  togglePart: (ids: Set<number>, part: edit.Part) => {
    const { clips, items } = state()
    const off = [...clips, ...items].some((c) => ids.has(c.id) && !c.off?.includes(part))
    change(ids, (c) => {
      const rest = (c.off ?? []).filter((p) => p !== part)
      return { ...c, off: off ? [...rest, part] : rest }
    })
  },
  /** Pone el aspecto de un preajuste (lo que no traiga, se quita). */
  applyPreset: (ids: Set<number>, values: Look) =>
    change(ids, (c) => {
      const { look: _, blend: __, opacity: ___, color: ____, filter: _____, effects: ______, ...rest } = c
      return { ...rest, ...JSON.parse(JSON.stringify(values)) } as typeof c
    }),

  /** Cómo se mezcla con lo de debajo; sin identificador, normal. */
  setBlend: (ids: Set<number>, id: string | undefined) =>
    change(ids, (c) => {
      const { blend: _, ...rest } = c
      return (id ? { ...rest, blend: id } : rest) as typeof c
    }),
  setOpacity: (ids: Set<number>, opacity: number) => adjustAll(ids, (c) => ({ ...c, opacity })),

  /** El filtro elegido sustituye al que hubiera; null lo quita. */
  setFilter: (id: string | null) =>
    change(visualTargets(), (c) => {
      if (!id) {
        const { filter: _, ...rest } = c
        return rest as typeof c
      }
      return { ...c, filter: { id, amount: c.filter?.id === id ? c.filter.amount : 1 } }
    }),
  /** Pone el efecto, o lo quita si ya lo tienen. */
  toggleEffect: (id: string, ids = visualTargets()) => {
    const { clips, items, liveFx } = state()
    const chosen = [...clips, ...items].filter((c) => ids.has(c.id))
    // Un fijo puede estar puesto quieto o con su movimiento: se quita como esté.
    const parts = id === 'glow' ? ['glow'] : recipe(id, true)
    const lively = parts.length > 1 || parts[0] !== id
    const wears = (c: (typeof chosen)[number], list: string[]) => list.every((part) => c.effects?.some((e) => e.id === part))
    const had = chosen.every((c) => wears(c, [id]) || (lively && wears(c, parts)))
    if (!had) {
      // El apartado se abre solo: lo recién puesto se ajusta enseguida.
      localStorage.setItem('inspector-fx', 'true')
      useStore.setState({ inspectorTab: chosen.some((c) => c.title) ? 'style' : 'video' })
    }
    const adding = id === 'glow' ? ['glow'] : recipe(id, liveFx)
    change(ids, (c) => {
      const gone = had ? (wears(c, parts) && lively ? parts : [id]) : adding
      const rest = (c.effects ?? []).filter((e) => !gone.includes(e.id))
      return { ...c, effects: had ? rest : [...rest, ...adding.map((part) => ({ id: part, amount: defaultAmount(part) }))] }
    })
  },
  /** Pone el efecto (a diferencia de `toggleEffect`, si ya lo tienen no hace nada). Es el «Añadir efecto» del inspector. */
  addEffect: (id: string, ids = visualTargets()) => {
    const { clips, items } = state()
    const chosen = [...clips, ...items].filter((c) => ids.has(c.id))
    if (chosen.length && chosen.every((c) => c.effects?.some((e) => e.id === id))) return
    commands.toggleEffect(id, ids)
  },
  /** Sube (-1) o baja (1) un efecto en la lista: el orden cambia lo que se ve, como en After Effects. */
  moveEffect: (ids: Set<number>, id: string, step: -1 | 1) =>
    change(ids, (c) => {
      const list = [...(c.effects ?? [])]
      const from = list.findIndex((e) => e.id === id)
      const to = from + step
      if (from < 0 || to < 0 || to >= list.length) return c
      ;[list[from], list[to]] = [list[to], list[from]]
      return { ...c, effects: list }
    }),
  /** El ojo de un efecto: lo apaga sin perder sus ajustes, o lo vuelve a encender. */
  toggleEffectOff: (ids: Set<number>, id: string) =>
    change(ids, (c) => ({
      ...c,
      effects: c.effects?.map((e) => {
        if (e.id !== id) return e
        const { off: wasOff, ...rest } = e
        return wasOff ? rest : { ...rest, off: true }
      }),
    })),
  /** Un control de un efecto con ajustes propios (ver model/aefx.ts), sin pasos sueltos de historial. */
  setEffectValue: (ids: Set<number>, id: string, control: string, value: number) =>
    adjustAll(ids, (c) => ({
      ...c,
      effects: c.effects?.map((e) => (e.id === id ? { ...e, values: { ...e.values, [control]: value } } : e)),
    })),
  /** Intensidades, sin pasos sueltos de historial. */
  setFilterAmount: (ids: Set<number>, amount: number) =>
    adjustAll(ids, (c) => (c.filter ? { ...c, filter: { ...c.filter, amount } } : c)),
  setEffectAmount: (ids: Set<number>, id: string, amount: number) =>
    adjustAll(ids, (c) => ({ ...c, effects: c.effects?.map((e) => (e.id === id ? { ...e, amount } : e)) })),
  /** Velocidad, color y pesos de un efecto, sin pasos sueltos de historial. */
  tuneEffect: (ids: Set<number>, id: string, change: Partial<Applied>, weight?: [string, number]) =>
    adjustAll(ids, (c) => ({
      ...c,
      effects: c.effects?.map((e) =>
        e.id === id ? { ...e, ...change, ...(weight ? { tune: { ...e.tune, [weight[0]]: weight[1] } } : {}) } : e,
      ),
    })),
  /** Deja el efecto como venía. */
  resetEffect: (ids: Set<number>, id: string) =>
    change(ids, (c) => ({
      ...c,
      effects: c.effects?.map((e) => (e.id === id ? { id, amount: defaultAmount(id) } : e)),
    })),

  /**
   * Pone (o quita, sin identificador) una animación en los textos elegidos o en el que
   * se ve; si no hay ninguno, crea uno. Después se reproduce para verla.
   */
  setAnimation: (kind: 'animIn' | 'animOut' | 'animLoop', id: string | undefined, clip?: number) => {
    // Con un clip dicho (desde su inspector) vale cualquier capa con título: texto, forma o pieza.
    let targets = clip === undefined ? textTargets() : new Set(state().items.filter((i) => i.id === clip && i.title).map((i) => i.id))
    if (!targets.size) {
      if (!id) return
      const before = new Set(state().items.map((i) => i.id))
      addTitle()
      targets = new Set(state().items.filter((i) => !before.has(i.id)).map((i) => i.id))
      if (!targets.size) return
    }
    player.pause()
    change(targets, (c) => (c.title ? { ...c, title: { ...c.title, [kind]: id } } : c))
    const item = state().items.find((i) => targets.has(i.id))
    if (id && item) showPart(item, item.at, kind === 'animIn' ? 'in' : kind === 'animOut' ? 'out' : 'loop')
  },
  /** Segundos de entrada y salida; sin añadir pasos al historial. */
  setAnimationTime: (ids: Set<number>, animTime: number) =>
    adjustAll(ids, (c) => (c.title ? { ...c, title: { ...c.title, animTime } } : c)),

  /** Un texto con ese estilo; si hay textos elegidos, cambia su aspecto. */
  applyStyle: (style: Omit<Title, 'text'>) => {
    const { clips, items, selection } = state()
    const chosen = new Set(items.filter((i) => i.title && !i.title.shape && !i.title.graphic && selection.includes(i.id)).map((i) => i.id))
    if (chosen.size) return change(chosen, (c) => (c.title ? { ...c, title: restyled(c.title, style) } : c))
    const before = new Set(items.map((i) => i.id))
    addTitle()
    const added = new Set(state().items.filter((i) => !before.has(i.id)).map((i) => i.id))
    if (!added.size || !clips.length) return
    adjustAll(added, (c) => (c.title ? { ...c, title: { ...style, text: c.title.text } } : c))
  },
  addTitle: () => addTitle(),
  showSubtitles: () => {
    player.pause()
    useStore.setState({ dialog: 'subtitles' })
  },
  /** Cambia el texto o su estilo; sin añadir pasos al historial (ver beginChange). */
  setTitle: (ids: Set<number>, change: Partial<Title>) => {
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id) && c.title)
        ? list.map((c) => (ids.has(c.id) && c.title ? { ...c, title: { ...c.title, ...change } } : c))
        : list
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
  },
  /** 2 = el doble de rápido. En la principal, lo de detrás se mueve solo. */
  setSpeed: (ids: Set<number>, speed: number) =>
    retime(ids, (c) => {
      if (!c.curve && edit.speedOf(c) === speed) return c
      const { speed: _, curve: __, ...rest } = c
      return (speed === 1 ? rest : { ...rest, speed }) as typeof c
    }),
  /** Curva de velocidad; sin definir, vuelve a la velocidad normal. */
  setCurve: (ids: Set<number>, curve: Curve | undefined) =>
    retime(ids, (c) => {
      const { speed: _, curve: __, ...rest } = c
      return (curve ? { ...rest, curve: tidyCurve(curve) } : rest) as typeof c
    }),
  /** Encuadre; sin añadir pasos al historial (ver beginChange). */
  setLook: (ids: Set<number>, change: Partial<edit.Look>) => {
    // Con fotogramas clave, mover o ampliar marca la clave del cursor.
    const keyed = [...ids].map(findClip).filter((c) => c?.keys?.length)
    const moved = Object.fromEntries((['x', 'y', 'zoom', 'rotate'] as const).filter((n) => change[n] !== undefined).map((n) => [n, change[n]]))
    if (keyed.length && Object.keys(moved).length) {
      for (const clip of keyed) commands.setKeyValue(clip!.id, moved)
      return
    }
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id))
        ? list.map((c) => {
            if (!ids.has(c.id)) return c
            const look = { ...c.look, ...change }
            return { ...c, look: isDefault(look) ? undefined : look }
          })
        : list
    useStore.setState((s) => ({ clips: apply(s.clips), items: apply(s.items) }))
  },
  /** Encuadre de una vez (botones), como un paso de deshacer. */
  replaceLook: (ids: Set<number>, look: edit.Look | undefined) => {
    const { clips, items } = state()
    const apply = <T extends edit.Clip>(list: T[]) =>
      list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? { ...c, look } : c)) : list
    commit(apply(clips), { items: apply(items), time: player.time })
  },
  /** Inserta una foto de 2 s con el cuadro que hay bajo el cursor. */
  freeze: async () => {
    const found = edit.clipAt(state().clips, player.time)
    if (!found || isGap(found.clip) || state().media[found.clip.mediaId]?.info.image)
      return notify('Pon el cursor sobre un video de la pista principal.')
    player.pause()
    const time = player.time
    const source = edit.sourceAt(found.clip, Math.min(time - found.start, found.end - found.start - 0.02))
    try {
      const photo = await platform.freeze(found.clip.mediaId, snap(found.clip.mediaId, source))
      await adopt(photo)
      const clips = edit.split(state().clips, time, snap)
      const placed = edit.place(clips)
      const index = placed.findIndex((p) => p.start >= snapTime(time) - 0.02)
      // Con el mismo encuadre que el video del que sale.
      const still = { ...edit.newClip(photo.id, 2), look: found.clip.look }
      const at = index < 0 ? clips.length : index
      commit(edit.insert(clips, [still], at), { selection: [still.id], time })
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
    }
  },
  /** Sustituye el clip elegido por un video nuevo que va al revés. */
  reverse: async () => {
    const ids = targets()
    const clip = [...state().clips, ...state().items].find((c) => ids.has(c.id) && !isGap(c))
    const info = clip && state().media[clip.mediaId]?.info
    if (!clip || !info || info.image || info.audioOnly) return notify('Elige un clip de video.')

    player.pause()
    notify('Dando la vuelta al clip. Puedes seguir editando.', { kind: 'busy', key: 'reverse' })
    try {
      const made = await platform.reverse(clip.mediaId, clip.from, clip.to)
      await adopt(made)
      const length = state().media[made.id]?.asset?.media.duration ?? made.duration
      const swap = <T extends edit.Clip>(list: T[]) =>
        list.some((c) => c.id === clip.id)
          ? list.map((c) =>
              c.id === clip.id ? { ...c, mediaId: made.id, from: 0, to: length, fadeIn: c.fadeOut, fadeOut: c.fadeIn } : c,
            )
          : list
      const { clips, items } = state()
      dismiss('reverse')
      if (!commit(swap(clips), { items: swap(items), time: player.time })) notify('El clip ya no está en el timeline.')
    } catch (e) {
      dismiss('reverse')
      notify((e as Error).message, { kind: 'error' })
    }
  },

  append: (mediaId: string) => appendMedia(mediaId),
  /** C: lo elegido en la biblioteca se conecta en el cursor. */
  connect: () => {
    const { activeMedia } = state()
    if (activeMedia) connectMedia(activeMedia)
    else notify('Elige primero un video o audio en la biblioteca.')
  },
  undo,
  redo,
})
