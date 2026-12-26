/**
 * Qué se ve y dónde: el formato del proyecto, el encuadre de cada clip y las
 * capas apiladas (imagen sobre imagen). La vista previa y la exportación usan
 * estas mismas cuentas, así coinciden.
 */
import type { Puppet } from './puppet.ts'
import type { LayerStyle } from './layerstyle.ts'
import { LAYER_EFFECT } from './animfx.ts'
import type { Applied as LayerEffectApplied } from './fx.ts'
import type { Chroma } from './chroma.ts'
import { validFor, type Cutout } from './cutout.ts'
import type { Corners, Mask } from './mask.ts'
import { blendOf, mixes } from './blend.ts'
import { isNeutral, type Color } from './color.ts'
import { ADJUSTMENT, type Applied } from './fx.ts'
import { byLink, placementAt } from './links.ts'
import { baked, fullPose, heading, is3D, isPlaced } from './channels.ts'
import { cameraAt } from './cameras.ts'
import { NO_CAMERA, placeSolid, type Camera } from './solid3d.ts'
import { isKeyed } from './fxanim.ts'
import { hasMotion, type Motion } from './motion.ts'
import { keyBlur, moveBlur, ownBlur, pieceBlur, projectBlur as projectBlurAmount } from './blur.ts'
import { rampOf, type Ramp } from './ramp.ts'
import { type Item } from './connected.ts'
import { isGap } from './gaps.ts'
import { fadeAt } from './compound.ts'
import { duration, effective, length, place, sourceAt, speedOf, type Clip, type Look, type Placed } from './timeline.ts'
import { type Title } from './title.ts'
import type { CornerKeys } from './tracked.ts'

export type Ratio = 'auto' | '16:9' | '9:16' | '1:1' | '4:5'

export const RATIOS: { id: Ratio; label: string; width: number; height: number }[] = [
  { id: 'auto', label: 'Original', width: 0, height: 0 },
  { id: '16:9', label: '16:9', width: 1920, height: 1080 },
  { id: '9:16', label: '9:16', width: 1080, height: 1920 },
  { id: '1:1', label: '1:1', width: 1080, height: 1080 },
  { id: '4:5', label: '4:5', width: 1080, height: 1350 },
]

export interface Size {
  width: number
  height: number
  /** Tiene zonas transparentes: nunca tapa lo que haya debajo. */
  seeThrough?: boolean
  /** Segundos del archivo; hace falta para las transiciones al final de un video. */
  duration?: number
}

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2)

/** Tamaño del cuadro del proyecto. En automático manda el primer video. */
/** El mismo cuadro con ese lado corto: 1080 es «1080p», sea apaisado o vertical. */
export function atResolution(size: Size, short: number): Size {
  if (!short || !size.width || !size.height) return size
  const scale = short / Math.min(size.width, size.height)
  return { width: even(size.width * scale), height: even(size.height * scale) }
}

export function canvasSize(ratio: Ratio, first: Size | undefined, photo = false): Size {
  const chosen = RATIOS.find((r) => r.id === ratio)!
  if (chosen.width) return { width: chosen.width, height: chosen.height }
  if (!first?.width || !first.height) return { width: 1920, height: 1080 }
  // Una foto grande no obliga a exportar a su tamaño.
  const scale = photo ? Math.min(1, 1920 / Math.max(first.width, first.height)) : 1
  return { width: even(first.width * scale), height: even(first.height * scale) }
}

/** Rectángulo ya calculado, en fracciones del cuadro. */
export interface Geometry {
  /** Recorte del original: izquierda, arriba, derecha, abajo. */
  crop: [number, number, number, number]
  width: number
  height: number
  /** Centro. */
  x: number
  y: number
  rotate: number
}

export function geometry(source: Size, canvas: Size, look: Look = {}): Geometry {
  const crop = look.crop ?? [0, 0, 0, 0]
  const width = source.width * (1 - crop[0] - crop[2]) || canvas.width
  const height = source.height * (1 - crop[1] - crop[3]) || canvas.height
  const across = canvas.width / width
  const down = canvas.height / height
  const scale = (look.fill ? Math.max(across, down) : Math.min(across, down)) * (look.zoom ?? 1)
  return {
    crop,
    width: (width * scale) / canvas.width,
    height: (height * scale) / canvas.height,
    x: 0.5 + (look.x ?? 0),
    y: 0.5 + (look.y ?? 0),
    rotate: look.rotate ?? 0,
  }
}

export type SplitLayout = 'columns' | 'rows' | 'grid'

/** Encuadre del trozo `index` de `count` de una pantalla dividida: recortado para llenar su celda. */
export function cellLook(source: Size, canvas: Size, index: number, count: number, layout: SplitLayout): Look {
  const columns = layout === 'columns' ? count : layout === 'rows' ? 1 : Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / columns)
  const width = source.width || canvas.width
  const height = source.height || canvas.height
  const wanted = canvas.width / columns / (canvas.height / rows)
  const own = width / height
  const side = own > wanted ? (1 - wanted / own) / 2 : 0
  const edge = own > wanted ? 0 : (1 - own / wanted) / 2
  const cropped = { width: width * (1 - 2 * side), height: height * (1 - 2 * edge) }
  const fitted = Math.min(canvas.width / cropped.width, canvas.height / cropped.height)
  return {
    crop: [side, edge, side, edge],
    zoom: canvas.width / columns / cropped.width / fitted,
    x: ((index % columns) + 0.5) / columns - 0.5,
    y: (Math.floor(index / columns) + 0.5) / rows - 0.5,
  }
}

/** Entera, centrada y sin tocar. */
export function isDefault(look: Look | undefined): boolean {
  if (!look) return true
  return (
    !look.fill &&
    (look.zoom ?? 1) === 1 &&
    !look.x &&
    !look.y &&
    !look.rotate &&
    (look.scaleX ?? 1) === 1 &&
    (look.scaleY ?? 1) === 1 &&
    !look.anchorX &&
    !look.anchorY &&
    !look.crop?.some((c) => c > 0)
  )
}

const SLACK = 0.004

/** Tapa todo el cuadro: lo que haya debajo no hace falta ni decodificarlo. */
export function covers(g: Geometry): boolean {
  if (g.rotate % 180 !== 0) return false
  return (
    g.x - g.width / 2 <= SLACK &&
    g.x + g.width / 2 >= 1 - SLACK &&
    g.y - g.height / 2 <= SLACK &&
    g.y + g.height / 2 >= 1 - SLACK
  )
}

export interface Layer {
  clipId: number
  mediaId: string
  from: number
  to: number
  at: number
  speed?: number
  /** Con curva de velocidad: la tabla del clip y en qué instante del timeline empieza. */
  ramp?: Ramp & { start: number }
  geometry: Geometry
  /** Sin encuadre propio: se puede exportar por el camino rápido. */
  plain: boolean
  title?: Title
  /** En un texto: segundos del clip ya pasados al empezar la capa, y lo que dura entero. */
  titleAt?: number
  titleLength?: number
  color?: Color
  seeThrough?: boolean
  filter?: Applied
  effects?: Applied[]
  blend?: string
  opacity?: number
  /** Capa de efectos sobre todo lo de debajo. */
  adjust?: boolean
  /** Segundos del clip ya pasados al empezar la capa: el reloj de sus efectos animados. */
  fxAt?: number
  /** En 3D: los números del paso que la inclina, `offset` segundos después de empezar la capa. */
  solid?: (offset: number) => number[]
  /** Animaciones del clip, con los segundos ya pasados al empezar la capa y lo que dura. */
  move?: Motion
  moveAt?: number
  moveLength?: number
  chroma?: Chroma
  /** Quitar el fondo: el recorte analizado y cómo se ajusta su borde (ver cutout.ts). */
  cutout?: Cutout
  mask?: Mask
  /** Video o foto con la máscara animada: sus claves, en segundos del original (`shift` + `rate` × reloj de la capa). */
  maskMotion?: { keys: NonNullable<Clip['maskKeys']>; shift: number; rate: number }
  /** Marioneta; sus claves van en segundos del original (`shift` + `rate` × reloj de la capa). */
  puppet?: Puppet & { shift: number; rate: number }
  /** Sombra, resplandor y contorno (ver layerstyle.ts). */
  layerStyle?: LayerStyle
  corners?: Corners
  /** Esquinas que cambian con el tiempo, con el mismo reloj que la máscara animada. */
  cornerMotion?: { keys: CornerKeys; shift: number; rate: number }
  /** Lo que mueven las claves sale desenfocado según su velocidad. */
  smear?: boolean
  /** Cuánto desenfoque llevan esas claves (1 = el de siempre; sin poner, el de siempre). */
  smearAmount?: number
  /** Desenfoque que llevan sus animaciones de clip (1 = el de siempre). */
  moveBlur?: number
  /** Con fotogramas clave: cómo va colocada a `offset` segundos de empezar la capa. */
  keyed?: (offset: number) => { geometry: Geometry; opacity: number }
  /** Segundos con el primer cuadro quieto antes de empezar (una transición sin margen antes). */
  lead?: number
  /** Hasta cuándo se ve, si no coincide con lo que dura su trozo de archivo. */
  until?: number
  /**
   * De un compuesto que se funde entero: las capas con el mismo `id` se pintan juntas en una imagen aparte, que se funde
   * con `opacityAt` (a `offset` segundos de empezar esta capa).
   */
  group?: { id: number; opacityAt: (offset: number) => number }
}

/** Una transición en un corte de la principal. */
export interface Window {
  id: string
  at: number
  duration: number
  /** Dónde está el corte: antes manda el clip que sale; después, el que entra. */
  cut: number
}

/** El tramo de una transición tal como lo escribe el motor. */
export interface Mix {
  id: string
  duration: number
  /** Segundos de la transición que ya pasaron cuando empieza el tramo. */
  offset: number
  /** El que sale y el que entra, medidos desde el inicio de la transición; null = negro. */
  a: Layer | null
  b: Layer | null
}

export interface Segment {
  at: number
  duration: number
  /** De abajo arriba; vacío = negro. */
  layers: Layer[]
  /** En una transición, la principal va aquí y `layers` es lo que queda encima. */
  mix?: Mix
}

export interface Composition {
  /** Una lista por pista (principal primero), sin solapes dentro de cada una. */
  tracks: Layer[][]
  /** El timeline en tramos consecutivos con las mismas capas. */
  segments: Segment[]
  windows: Window[]
  /** Por cada transición, lo que se ve del otro clip: el que entra antes del corte y el que sale después. */
  partners: Layer[]
}

/** Las transiciones del timeline. Se reparten a los dos lados del corte sin cambiar la duración. */
export function windows(clips: Clip[]): (Window & { from: Placed | null; to: Placed })[] {
  const main = place(clips)
  return main.flatMap((entering, i) => {
    const chosen = entering.clip.transition
    if (!chosen || isGap(entering.clip)) return []
    const before = main[i - 1]
    const leaving = before && !isGap(before.clip) ? before : null
    // Cada lado del corte ocupa como mucho medio clip: así dos transiciones no se pisan.
    const duration = Math.min(
      chosen.duration,
      i === 0 ? length(entering.clip) / 2 : length(entering.clip),
      leaving ? length(leaving.clip) : Infinity,
      before ? length(before.clip) : Infinity,
    )
    if (duration < 0.05) return []
    // La primera entra desde negro al empezar.
    const at = i === 0 ? 0 : entering.start - duration / 2
    return [{ id: chosen.id, at, duration, cut: entering.start, from: leaving, to: entering }]
  })
}

const EPS = 0.0005

/**
 * `viewing`: una cámara de mirar (ver viewcam.ts) que manda sobre la del proyecto. Solo para el visor:
 * lo que se exporta se compone sin ella.
 */
export function compose(clips: Clip[], items: Item[], canvas: Size, sizeOf: (mediaId: string) => Size, viewing: Camera | null = null, blur = 1): Composition {
  const total = duration(clips)
  const amount = projectBlurAmount(blur)
  const main = place(clips)
  const links = byLink(items)
  // Las capas que sirven de recorte a otra visible no se ven por sí solas.
  const cutting = new Set(items.filter((i) => !i.hidden && i.title && i.matte && links.get(i.matte.link)?.title).map((i) => i.matte!.link))
  const overlays = items
    .filter((i) => i.lane > 0 && i.at < total - EPS && !i.hidden && !i.cam && !(i.link !== undefined && cutting.has(i.link)))
    .sort((a, b) => a.lane - b.lane || a.at - b.at)
  const lanes = [...new Set(overlays.map((i) => i.lane))]

  const transitions = windows(clips)
  /** El clip entero, aunque aquí solo esté un tramo suyo: con él se cuentan sus animaciones. */
  const entire = (clip: Clip) => clip.trimmed ?? { from: clip.from, rate: speedOf(clip), before: 0, whole: length(clip) }
  /** Las propiedades de un video o una foto, como un efecto animado más. Los textos las dibujan ellos. */
  const ownEffect = (clip: Clip): LayerEffectApplied | null =>
    clip.fx && !clip.title ? { id: LAYER_EFFECT, amount: 1, layer: { fx: clip.fx, keys: clip.fxKeys, shift: entire(clip).from, rate: entire(clip).rate } } : null
  /** Con otra capa de recorte, las dos y sus movimientos viajan juntas para dibujarse de una vez. */
  const matted = (clip: Clip, start: number): Clip => {
    const found = clip.title && clip.matte ? links.get(clip.matte.link) : undefined
    if (!clip.title || !found?.title || found.id === clip.id) return clip
    // El recorte solo entiende de claves: las pistas sueltas de las dos se convierten en ellas.
    const other = baked(found)
    clip = baked(clip)
    const cutout = {
      title: other.title!,
      keys: other.keys,
      ease: other.keyEase,
      offset: start - entire(clip).before - (other.at - entire(other).before) + entire(other).from - entire(clip).from,
      length: entire(other).whole,
      invert: clip.matte!.invert,
      ...(clip.matte!.mode ? { mode: clip.matte!.mode } : {}),
      ...(clip.matte!.luma ? { luma: true } : {}),
      ...(clip.keys?.length ? { own: { keys: clip.keys, ease: clip.keyEase } } : {}),
    }
    return { ...clip, title: { ...clip.title!, cutout }, keys: undefined }
  }
  /** La máscara animada de un texto, forma o pieza la dibuja la propia capa. */
  const animatedMask = (clip: Clip) => Boolean(clip.title && clip.mask && clip.maskKeys)
  /** De una capa colocada con claves, solo su opacidad: lo demás queda donde estaba (`still`). */
  const fading = (posed: (offset: number) => { geometry: Geometry; opacity: number }, still: Geometry) => (offset: number) => ({ geometry: still, opacity: posed(offset).opacity })
  /** La opacidad del compuesto que se funde, desde que empieza la capa (`before`: segundos del clip ya pasados). */
  const groupFade = (keys: [number, number][], before: number) => (offset: number) => fadeAt(keys, before + offset)
  const titled = (clip: Clip): Title => {
    let title = animatedMask(clip) ? { ...clip.title!, clipMask: { mask: clip.mask!, keys: clip.maskKeys } } : clip.title!
    // El control único de la capa manda sobre el obturador de la pieza. Sin tocarlo, queda igual que antes.
    if (title.graphic && (ownBlur(clip) !== undefined || amount !== 1)) {
      title = { ...title, graphic: { ...title.graphic, blur: undefined, shutter: pieceBlur(clip) * amount } }
    }
    // Con algo animado, el dibujo necesita saber cuánto se recortó del principio.
    return isKeyed(title) && entire(clip).from ? { ...title, fxShift: entire(clip).from } : title
  }
  /** Los efectos cuya fuerza cambia llevan el reloj de la capa. */
  const clocked = (clip: Clip) => (clip.effects ?? []).map((e) => (e.amountKeys ? { ...e, clock: { shift: entire(clip).from, rate: entire(clip).rate } } : e))
  const layerOf = (source: Clip, start: number, a: number, b: number): Layer => build(matted(effective(source), start), start, a, b)
  const build = (clip: Clip, start: number, a: number, b: number): Layer => {
    const { from: first, rate, before, whole } = entire(clip)
    /** Segundos del clip entero ya pasados al empezar la capa: el reloj de todo lo que se anima. */
    const passed = before + a - start
    return {
      clipId: clip.id,
      mediaId: clip.mediaId,
      from: sourceAt(clip, a - start),
      to: sourceAt(clip, b - start),
      at: a,
      ...(clip.curve
        ? { speed: speedOf(clip), ramp: { ...rampOf(clip.from, clip.to, clip.curve), start } }
        : speedOf(clip) === 1
          ? {}
          : { speed: clip.speed }),
      geometry: geometry(sizeOf(clip.mediaId), canvas, clip.look),
      plain: isDefault(clip.look) && isNeutral(clip.color) && !clip.filter && !clip.effects?.length && !clip.fx && !mixes(clip) && !clip.curve,
      ...(isNeutral(clip.color) ? {} : { color: clip.color }),
      // Con propiedades animadas, el dibujo necesita saber cuánto se recortó del principio.
      ...(clip.title ? { title: titled(clip), titleAt: passed, titleLength: whole } : {}),
      ...(clip.mediaId === ADJUSTMENT ? { adjust: true, plain: false, seeThrough: true } : {}),
      ...(clip.effects?.some((e) => e.id.startsWith('a-')) || ownEffect(clip) ? { fxAt: passed } : {}),
      ...(hasMotion(clip.motion) ? { move: clip.motion, moveAt: passed, moveLength: whole, plain: false, seeThrough: true } : {}),
      ...(hasMotion(clip.motion) && (ownBlur(clip) !== undefined || amount !== 1) ? { moveBlur: moveBlur(clip) * amount } : {}),
      // Lo que se mezcla o se transparenta nunca tapa lo de debajo.
      ...(sizeOf(clip.mediaId).seeThrough || mixes(clip) ? { seeThrough: true } : {}),
      ...(blendOf(clip.blend) ? { blend: clip.blend } : {}),
      ...(mixes(clip) && clip.opacity !== undefined ? { opacity: clip.opacity } : {}),
      ...(clip.filter ? { filter: clip.filter } : {}),
      ...(clip.effects?.length || ownEffect(clip) ? { effects: [...clocked(clip), ...(ownEffect(clip) ? [ownEffect(clip)!] : [])] } : {}),
      ...(clip.chroma ? { chroma: clip.chroma, plain: false, seeThrough: true } : {}),
      // El recorte vale mientras el clip use el mismo archivo que se analizó.
      ...(clip.cutout?.on && validFor(clip.cutout, clip.mediaId) ? { cutout: clip.cutout, plain: false, seeThrough: true } : {}),
      ...(clip.mask ? (animatedMask(clip) ? { plain: false, seeThrough: true } : { mask: clip.mask, plain: false, seeThrough: true }) : {}),
      // En un video o una foto la máscara animada la dibuja el visor con el reloj de la capa.
      ...(clip.mask && clip.maskKeys && !clip.title ? { maskMotion: { keys: clip.maskKeys, shift: first, rate }, fxAt: passed } : {}),
      ...(clip.corners ? { corners: clip.corners, plain: false, seeThrough: true } : {}),
      ...(clip.cornerKeys?.length && !clip.title
        ? { cornerMotion: { keys: clip.cornerKeys, shift: first, rate }, fxAt: passed, plain: false, seeThrough: true }
        : {}),
      ...(clip.puppet?.pins.length ? { puppet: { ...clip.puppet, shift: first, rate }, fxAt: passed, plain: false, seeThrough: true } : {}),
      ...(clip.layerStyle && !clip.title && clip.mediaId !== ADJUSTMENT ? { layerStyle: clip.layerStyle, plain: false, seeThrough: true } : {}),
      // Se mueve por el cuadro: no se sabe de antemano si tapa lo de debajo.
      ...((isPlaced(clip) || (clip.follow && links.has(clip.follow.link))) && clip.mediaId !== ADJUSTMENT
        ? {
            keyed: placing(clip, a - start, start),
            plain: false,
            seeThrough: true,
            // Con «mantener» salta de una clave a otra sin recorrido: no hay movimiento que emborronar.
            ...(keyBlur(clip) * amount > 0 && clip.keyEase !== 'hold' ? { smear: true, ...(ownBlur(clip) !== undefined || amount !== 1 ? { smearAmount: keyBlur(clip) * amount } : {}) } : {}),
          }
        : {}),
      // Una capa de efectos no se mueve ni crece, pero sí se funde: de sus claves solo cuenta la opacidad.
      ...(clip.mediaId === ADJUSTMENT && isPlaced(clip) ? { keyed: fading(placing(clip, a - start, start), geometry(sizeOf(clip.mediaId), canvas, clip.look)) } : {}),
      // En 3D se inclina con perspectiva después de colocarla.
      ...(is3D(clip) && clip.mediaId !== ADJUSTMENT ? { solid: solidOf(clip, a - start, start), plain: false, seeThrough: true } : {}),
      // Recortada: lo que tape depende de la otra capa.
      ...(clip.title?.cutout ? { plain: false, seeThrough: true } : {}),
      // De un compuesto que se funde entero: se pinta con las suyas en una imagen aparte (ver player.ts).
      ...(clip.fadeGroup ? { group: { id: clip.fadeGroup.id, opacityAt: groupFade(clip.fadeGroup.keys, a - start) }, plain: false, seeThrough: true } : {}),
    }
  }
  /** La cámara 3D que manda en ese instante: la encendida de la pista más alta que dure entonces (ver cameras.ts). */
  const cameras = items.filter((i) => i.cam)
  const cameraNow = (time: number): Camera => viewing ?? (cameras.length ? (cameraAt(cameras, time, canvas.width / canvas.height) ?? NO_CAMERA) : NO_CAMERA)
  /** Su centro en el cuadro (fracciones): el de un texto o una forma, o el del cuadro. */
  const centreOf = (clip: Clip, pose: { x: number; y: number }): [number, number] => {
    const own = clip.title && !clip.title.graphic ? clip.title : null
    return [(own ? own.x : 0.5) + pose.x, (own ? own.y : 0.5) + pose.y]
  }
  /** Cómo está colocada en ese instante (claves, pistas sueltas, a quién sigue y hacia dónde mira), sin lo de 3D. */
  const flatPose = (clip: Clip, before: number, offset: number, start: number) => {
    const own = fullPose(clip, sourceAt(clip, before + offset))
    const placedAs = clip.follow ? { ...own, ...followed(clip, start, start + before + offset) } : own
    return clip.orient ? { ...placedAs, rotate: placedAs.rotate + heading(clip, sourceAt(clip, before + offset), canvas) } : placedAs
  }
  /** Los números del paso que inclina una capa 3D. */
  const solidOf = (clip: Clip, before: number, start: number) => (offset: number) => {
    const flat = flatPose(clip, before, offset, start)
    return placeSolid(flat, centreOf(clip, flat), canvas.width / canvas.height, cameraNow(start + before + offset)).params
  }
  /** Dónde va una capa con claves en cada instante; `before`: segundos del clip ya pasados. */
  const placing = (clip: Clip, before: number, start: number) => (offset: number) => {
    const flat = flatPose(clip, before, offset, start)
    // En 3D, la perspectiva cambia dónde queda y cuánto mide.
    const near = is3D(clip) ? placeSolid(flat, centreOf(clip, flat), canvas.width / canvas.height, cameraNow(start + before + offset)) : null
    const pose = near ? { ...flat, x: flat.x + near.dx, y: flat.y + near.dy, zoom: flat.zoom * near.scale, opacity: near.visible ? flat.opacity : 0 } : flat
    const look: Look = { ...clip.look, x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate }
    // Se crece y se gira sobre un punto: el propio centro en un texto o una forma (no el del cuadro) o
    // el de anclaje. Se compensa lo que ese punto se desplazaría al transformar la lámina entera.
    const centred = clip.title && !clip.title.graphic ? clip.title : null
    const px = ((centred ? centred.x - 0.5 : 0) + pose.anchorX) * canvas.width
    const py = ((centred ? centred.y - 0.5 : 0) + pose.anchorY) * canvas.height
    if (px || py) {
      const angle = (pose.rotate * Math.PI) / 180
      const [sx, sy] = [pose.zoom * pose.scaleX * px, pose.zoom * pose.scaleY * py]
      look.x = pose.x + (px - (sx * Math.cos(angle) - sy * Math.sin(angle))) / canvas.width
      look.y = pose.y + (py - (sx * Math.sin(angle) + sy * Math.cos(angle))) / canvas.height
    }
    const placed = geometry(sizeOf(clip.mediaId), canvas, look)
    return {
      geometry: { ...placed, width: placed.width * pose.scaleX, height: placed.height * pose.scaleY },
      opacity: Math.max(0, Math.min(1, pose.opacity)) * (mixes(clip) ? (clip.opacity ?? 1) : 1),
    }
  }
  /** La postura de una capa que sigue a otra, como desplazamiento desde su sitio. */
  const followed = (clip: Clip, start: number, time: number) => {
    const at = placementAt(clip, start, time, links, canvas)
    const base = clip.title ? { x: clip.title.x, y: clip.title.y } : { x: 0.5, y: 0.5 }
    return { x: at.x - base.x, y: at.y - base.y, zoom: at.zoom, rotate: at.rotate, opacity: at.opacity }
  }
  /** Un lado de la transición durante toda ella, sin pasarse de lo que tiene el archivo. */
  const side = (placed: Placed | null, w: Window): Layer | null => {
    if (!placed) return null
    const layer = layerOf(placed.clip, placed.start, w.at, w.at + w.duration)
    if (layer.from >= 0) return layer
    const lead = -layer.from / speedOf(placed.clip)
    return { ...layer, from: 0, lead }
  }
  const partners: Layer[] = []
  for (const w of transitions) {
    const speed = (p: Placed) => speedOf(p.clip)
    if (w.cut > w.at) {
      // Antes del corte ya asoma el que entra, con lo que haya antes de su principio.
      const half = w.cut - w.at
      const clip = w.to.clip
      const from = Math.max(0, clip.from - half * speed(w.to))
      const lead = Math.max(0, half - (clip.from - from) / speed(w.to))
      const to = Math.max(from + 0.04, clip.from)
      partners.push({ ...layerOf(clip, w.to.start, w.at, w.cut), from, to, until: w.cut, ...(lead ? { lead } : {}) })
    }
    if (w.from) {
      // Después del corte el que sale sigue un poco; si el archivo se acaba, queda su último cuadro.
      const clip = w.from.clip
      const end = sizeOf(clip.mediaId).duration || Infinity
      const from = Math.min(clip.to, end - 0.05)
      const to = Math.max(from + 0.04, Math.min(clip.to + (w.at + w.duration - w.cut) * speed(w.from), end))
      partners.push({ ...layerOf(clip, w.from.start, w.cut, w.at + w.duration), from: Math.max(0, from), to, until: w.at + w.duration })
    }
  }

  const cuts = new Set<number>([0, total])
  for (const w of transitions) {
    cuts.add(w.at)
    cuts.add(w.cut)
    cuts.add(Math.min(total, w.at + w.duration))
  }
  for (const p of main) cuts.add(p.start)
  for (const i of overlays) {
    cuts.add(i.at)
    cuts.add(Math.min(total, i.at + length(i)))
  }
  const points = [...cuts].sort((a, b) => a - b)

  // Una capa «detrás de la persona» lleva justo encima una copia recortada de lo que tiene debajo: ocupa su
  // propia pista, que va después de la de la capa para que se pinte encima.
  const withBehind = new Set(overlays.filter((i) => i.behind).map((i) => i.lane))
  const trackOf = new Map<number, number>()
  const subjectOf = new Map<number, number>()
  let trackCount = 1
  for (const lane of lanes) {
    trackOf.set(lane, trackCount++)
    if (withBehind.has(lane)) subjectOf.set(lane, trackCount++)
  }
  const tracks: Layer[][] = Array.from({ length: trackCount }, () => [])
  const segments: Segment[] = []
  for (let n = 0; n + 1 < points.length; n++) {
    const a = points[n]
    const b = points[n + 1]
    if (b - a < EPS) continue
    const middle = (a + b) / 2

    const stack: { track: number; clip: Clip; start: number; subject?: boolean }[] = []
    const under = main.find((p) => middle < p.end) ?? main.at(-1)
    if (under && !isGap(under.clip)) stack.push({ track: 0, clip: under.clip, start: under.start })
    for (const item of overlays)
      if (item.at < middle && item.at + length(item) > middle) {
        const below = stack.filter((s) => !s.subject)
        stack.push({ track: trackOf.get(item.lane)!, clip: item, start: item.at })
        if (!item.behind) continue
        // La persona de lo que hay debajo, recortada, otra vez encima de esta capa y con sus mismas claves.
        for (const s of below) {
          const c = s.clip
          if (c.title || c.mediaId === ADJUSTMENT || !validFor(c.cutout, c.mediaId)) continue
          if (item.behind.link !== undefined && (c as Item).link !== item.behind.link) continue
          stack.push({ track: subjectOf.get(item.lane)!, clip: { ...c, cutout: { ...c.cutout!, on: true }, behind: undefined, transition: undefined }, start: s.start, subject: true })
        }
      }

    let layers = stack.map(({ track, clip, start }) => ({ track, layer: layerOf(clip, start, a, b) }))
    const bottom = layers.findLastIndex(({ layer }) => !layer.seeThrough && covers(layer.geometry))
    if (bottom > 0) layers = layers.slice(bottom)

    for (const { track, layer } of layers) {
      const list = tracks[track]
      const previous = list.at(-1)
      if (previous && previous.clipId === layer.clipId && Math.abs(previous.to - layer.from) < EPS) previous.to = layer.to
      else list.push({ ...layer })
    }

    // En una transición la principal se monta aparte, salvo que algo de encima la tape entera.
    const w = transitions.find((t) => middle > t.at && middle < t.at + t.duration)
    const hidden = layers.some(({ track, layer }) => track > 0 && !layer.seeThrough && covers(layer.geometry))
    const mix: Mix | undefined =
      w && !hidden
        ? { id: w.id, duration: w.duration, offset: a - w.at, a: side(w.from, w), b: side(w.to, w) }
        : undefined
    const shown = mix ? layers.filter(({ track }) => track > 0) : layers

    const last = segments.at(-1)
    const same =
      last &&
      Boolean(last.mix) === Boolean(mix) &&
      (!mix || (last.mix!.id === mix.id && Math.abs(last.mix!.offset + last.duration - mix.offset) < EPS)) &&
      last.layers.length === shown.length &&
      last.layers.every((l, i) => l.clipId === shown[i].layer.clipId && Math.abs(l.to - shown[i].layer.from) < EPS)
    if (same) {
      last.duration += b - a
      last.layers.forEach((l, i) => (l.to = shown[i].layer.to))
    } else segments.push({ at: a, duration: b - a, layers: shown.map(({ layer }) => ({ ...layer })), ...(mix ? { mix } : {}) })
  }
  return {
    tracks,
    segments,
    windows: transitions.map(({ id, at, duration, cut }) => ({ id, at, duration, cut })),
    partners,
  }
}
