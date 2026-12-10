/**
 * Lo que se pega a algo que se mueve en el video: tapar una cara o una zona (desenfocada o pixelada), la máscara que sigue
 * un objeto y la imagen pegada a una superficie (una pantalla, un cartel). Se marca qué seguir y lo mide el motor: no se
 * reconoce a nadie.
 */
import { addAdjustment } from './commands'
import { ADJUSTMENT } from './model/fx'
import { maskAt as maskAtTime } from './model/fxanim'
import { toCanvas, toSource } from './model/follow'
import { poseAt, tidyKeys, simplify } from './model/keyframes'
import { tidyMask, type Mask } from './model/mask'
import { duration, length, place, sourceAt, speedOf, type Clip } from './model/timeline'
import { cornerPoints, maskTracks, surfaceKeys, type MaskStop, type Surface, type TrackPoint } from './model/tracked'
import { platform } from './platform'
import { changeClips, currentComposition, dismiss, get, notify, player, projectCanvas, set } from './store'

/** Con qué se tapa una zona. */
export type Cover = 'blur' | 'pixelate'

/** Con esta fuerza no se reconoce una cara que ocupe buena parte del cuadro. */
const COVER_AMOUNT: Record<Cover, number> = { blur: 1, pixelate: 0.6 }
const COVER_NAME: Record<Cover, string> = { blur: 'Zona desenfocada', pixelate: 'Zona pixelada' }
/** Parte de los instantes con mal parecido a partir de la cual se avisa de que se perdió. */
const LOST = 0.35

const find = (id: number): Clip | undefined => get().clips.find((c) => c.id === id) ?? get().items.find((i) => i.id === id)

/** El video de la pista principal que se ve en ese instante y cómo está colocado. */
function videoAt(time: number) {
  const main = place(get().clips).find((p) => time >= p.start - 0.002 && time < p.end)
  const info = main && get().media[main.clip.mediaId]?.info
  if (!main || !info || info.image || info.audioOnly) return null
  const layer = currentComposition()
    .tracks[0]?.filter((l) => l.clipId === main.clip.id && l.at <= time + 0.002)
    .at(-1)
  if (!layer) return null
  const geometryAt = (t: number) => (layer.keyed ? layer.keyed(Math.max(0, t - layer.at)).geometry : layer.geometry)
  const timeOf = (source: number) => main.start + (source - main.clip.from) / speedOf(main.clip)
  return { main, geometryAt, timeOf }
}

/** Cuánto del recorrido se perdió, de 0 a 1. */
const lostIn = (points: TrackPoint[]) => points.filter((p) => p[3] < LOST).length / Math.max(1, points.length)

function report(lost: number, done: string): void {
  notify(lost > 0.2 ? `${done} Se perdió en algunos momentos: revísalos y corrige sus claves.` : `${done} Ctrl+Z lo deshace.`, { kind: lost > 0.2 ? 'info' : 'success' })
}

/** Pone en el cursor una zona tapada, desde ahí hasta el final del clip, y el recuadro para decir qué tapar. */
export function coverZone(cover: Cover): void {
  const time = player.time
  const found = videoAt(time)
  if (!found) return notify('Pon el cursor sobre un video de la pista principal.')
  const mask = tidyMask({ shape: 'ellipse', x: 0.5, y: 0.4, width: 0.18, height: 0.32, turn: 0, feather: 12, round: 0 })!
  const before = new Set(get().items.map((i) => i.id))
  addAdjustment({ effects: [{ id: cover, amount: COVER_AMOUNT[cover] }], name: COVER_NAME[cover], mask }, time, undefined, Math.max(0.5, Math.min(found.main.end, duration(get().clips)) - time))
  const added = get().items.find((i) => !before.has(i.id))
  if (!added) return
  set({ trackBox: { id: added.id, x: mask.x, y: mask.y, width: mask.width, height: mask.height }, inspectorTab: 'video' })
  notify('Mueve el recuadro sobre lo que quieres tapar y pulsa «Seguir».')
}

/** El recuadro de una zona tapada manda sobre su máscara. */
export function boxToMask(): void {
  const box = get().trackBox
  const clip = box && find(box.id)
  if (!box || clip?.mediaId !== ADJUSTMENT || !clip.mask) return
  const mask = tidyMask({ ...clip.mask, x: box.x, y: box.y, width: box.width, height: box.height })
  changeClips(new Set([clip.id]), (c) => ({ ...c, mask, maskKeys: undefined }))
}

/** Si la máscara de ese clip puede seguir algo: una zona tapada o un video. */
export function canFollowMask(clip: Clip): boolean {
  const info = get().media[clip.mediaId]?.info
  return Boolean(clip.mask) && !clip.title && !clip.inner && (clip.mediaId === ADJUSTMENT || Boolean(info && !info.image && !info.audioOnly))
}

/** Lo que mide el recuadro que se sigue: las formas sin ancho o sin alto propios usan uno normal. */
const sides = (mask: Mask): [number, number] => [
  mask.shape === 'half' || mask.shape === 'band' ? 0.3 : Math.min(0.6, mask.width),
  mask.shape === 'half' ? 0.3 : Math.min(0.6, mask.height),
]

/** Desde el cursor, la máscara va con lo que tiene dentro. */
export async function followMask(id: number): Promise<void> {
  const clip = find(id)
  if (!clip?.mask || !canFollowMask(clip)) return notify('La máscara sigue cosas en videos y en zonas tapadas.')
  if (clip.curve) return notify('Quita la curva de velocidad antes de seguir.')
  player.pause()
  const time = player.time
  notify('Siguiendo el movimiento…', { key: 'track', kind: 'busy' })
  try {
    const found = clip.mediaId === ADJUSTMENT ? await overVideo(clip, time) : await onVideo(clip, time)
    dismiss('track')
    if (typeof found === 'string') return notify(found)
    const { stops, lost } = found
    if (!stops.length) return notify('No hay nada que seguir desde aquí.')
    const mask = now(clip, stops[0].at)
    const done = changeClips(new Set([id]), (c) => ({ ...c, maskKeys: maskTracks(mask, c.maskKeys, stops) }))
    if (!done) return
    set({ trackBox: null })
    report(lost, clip.mediaId === ADJUSTMENT ? 'La zona tapada ya sigue el movimiento.' : 'La máscara ya sigue el movimiento.')
  } catch (e) {
    dismiss('track')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** La máscara tal como está en ese instante (segundos del original). */
const now = (clip: Clip, at: number): Mask => (clip.maskKeys ? maskAtTime(clip.mask!, clip.maskKeys, at) : clip.mask!)

type Found = { stops: MaskStop[]; lost: number } | string

/** Una máscara puesta en un video sigue lo que hay en ese mismo video. */
async function onVideo(clip: Clip, time: number): Promise<Found> {
  const start = place(get().clips).find((p) => p.clip.id === clip.id)?.start ?? get().items.find((i) => i.id === clip.id)?.at
  if (start === undefined) return 'El clip ya no está en el timeline.'
  if (time < start - 0.002 || time >= start + length(clip)) return 'Pon el cursor donde se ve lo que quieres seguir.'
  const from = sourceAt(clip, time - start)
  const mask = now(clip, from)
  const [left, top, right, bottom] = clip.look?.crop ?? [0, 0, 0, 0]
  const [wide, high] = [1 - left - right, 1 - top - bottom]
  const [w, h] = sides(mask)
  const points = await platform.track(clip.mediaId, from, sourceAt(clip, length(clip)), { x: left + mask.x * wide, y: top + mask.y * high, width: w * wide, height: h * high })
  return { stops: points.map(([at, x, y, , size = 1]) => ({ at, x: (x - left) / wide, y: (y - top) / high, size })), lost: lostIn(points) }
}

/** Una zona tapada sigue lo que hay en el video de debajo. */
async function overVideo(clip: Clip, time: number): Promise<Found> {
  const item = get().items.find((i) => i.id === clip.id)
  const found = videoAt(time)
  if (!item || !found) return 'Pon el cursor sobre un video de la pista principal.'
  const { main, geometryAt, timeOf } = found
  if (main.clip.curve) return 'Quita la curva de velocidad antes de seguir.'
  if (time < item.at - 0.002 || time >= item.at + length(item)) return 'Pon el cursor donde se ve la zona tapada.'
  const mask = now(item, sourceAt(item, time - item.at))
  const canvas = projectCanvas()
  const g = geometryAt(time)
  const [x, y] = toSource(g, canvas, mask.x, mask.y)
  const [left, top, right, bottom] = g.crop
  const until = Math.min(main.end, item.at + length(item))
  const [w, h] = sides(mask)
  const points = await platform.track(main.clip.mediaId, sourceAt(main.clip, time - main.start), sourceAt(main.clip, until - main.start), {
    x,
    y,
    width: (w / g.width) * (1 - left - right),
    height: (h / g.height) * (1 - top - bottom),
  })
  const stops = points.map(([at, px, py, , size = 1]): MaskStop => {
    const when = timeOf(at)
    const seen = geometryAt(when)
    const [cx, cy] = toCanvas(seen, canvas, px, py)
    return { at: sourceAt(item, when - item.at), x: cx, y: cy, size: (size * seen.width) / g.width }
  })
  return { stops, lost: lostIn(points) }
}

/** Una imagen o un video de una pista de arriba se queda pegado a la superficie que marcan sus cuatro esquinas. */
export async function followSurface(id: number): Promise<void> {
  const item = get().items.find((i) => i.id === id)
  if (!item || item.title || item.mediaId === ADJUSTMENT) return notify('Pegar a una superficie es para imágenes y videos puestos encima del principal.')
  const time = player.time
  const found = videoAt(time)
  if (!found) return notify('Pon el cursor sobre un video de la pista principal.')
  const { main, geometryAt, timeOf } = found
  if (main.clip.curve || item.curve) return notify('Quita la curva de velocidad antes de seguir.')
  if (time < item.at - 0.002 || time >= item.at + length(item)) return notify('Pon el cursor donde se ve lo que vas a pegar.')
  const over = currentComposition()
    .tracks.flat()
    .filter((l) => l.clipId === id && l.at <= time + 0.002)
    .sort((a, b) => b.at - a.at)[0]
  if (!over) return notify('Pon el cursor donde se ve lo que vas a pegar.')
  player.pause()
  const canvas = projectCanvas()
  const base = over.keyed ? over.keyed(Math.max(0, time - over.at)).geometry : over.geometry
  const marks = cornerPoints(base, canvas, item.corners)
  const g = geometryAt(time)
  const until = Math.min(main.end, item.at + length(item))
  const [from, to] = [sourceAt(main.clip, time - main.start), sourceAt(main.clip, until - main.start)]
  notify('Siguiendo la superficie…', { key: 'track', kind: 'busy' })
  try {
    const found = await platform.plane(main.clip.mediaId, from, to, marks.flatMap(([x, y]) => toSource(g, canvas, x, y)))
    dismiss('track')
    if (!found.length) return notify('No hay nada que seguir desde aquí.')
    const stops: Surface[] = found.map(([at, spots]) => {
      const when = timeOf(at)
      const seen = geometryAt(when)
      return { at: sourceAt(item, when - item.at), points: [0, 2, 4, 6].map((i) => toCanvas(seen, canvas, spots[i], spots[i + 1])) }
    })
    const pose = item.keys?.length
      ? poseAt(item.keys, sourceAt(item, time - item.at), item.keyEase)
      : { x: item.look?.x ?? 0, y: item.look?.y ?? 0, zoom: item.look?.zoom ?? 1, rotate: item.look?.rotate ?? 0, opacity: item.opacity ?? 1 }
    const { keys, corners } = surfaceKeys(stops, base, { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity }, canvas)
    // Los dos van con los mismos instantes: si uno saltara claves y el otro no, la imagen temblaría entre medias.
    const kept = new Set(simplify(keys, 0.0008).map((k) => k.at))
    const sparse = corners.filter(([at], i) => kept.has(at) || i % 2 === 0)
    const times = new Set(sparse.map(([at]) => at))
    if (!changeClips(new Set([id]), (c) => ({ ...c, channels: undefined, keys: tidyKeys(keys.filter((k) => times.has(k.at))), keyEase: 'linear', cornerKeys: sparse }))) return
    set({ cornerEdit: null })
    report(found.filter(([, , score]) => score < LOST).length / found.length, 'La imagen ya va pegada a la superficie.')
  } catch (e) {
    dismiss('track')
    notify((e as Error).message, { kind: 'error' })
  }
}
