/** La exportación: preparar las capas, componer los cuadros, mandar el trabajo al motor y la cola. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { plainDetail } from './model/export-name'
import { loadFontsIn } from './media/webfonts'
import { loadModels } from './media/model3d'
import { loadMapsIn } from './media/geo'
import { loadPromoIn } from './media/promoassets'
import { loadSamples } from './media/samples'
import { frozenAt, isKeyed } from './model/fxanim'
import { keying } from './model/chroma'
import { edgeSteps } from './model/cutout'
import { everyClip, flatten } from './model/compound'
import { maskImage } from './media/mask'
import { Player } from './media/player'
import { tidy } from './media/tidy'
import { recordarExportado } from './cliente'
import { exportMark } from './crash'
import { compose, isDefault, type Layer, type Segment, type Size, windows } from './model/compose'
import { pictureTrack, type Speaker } from './model/connected'
import { isPlaced } from './model/channels'
import { anyHidden, shown } from './model/shown'
import { isBase, isGap } from './model/gaps'
import { canSurround, HDR_FORMATS, keepsAlpha, type ExportSettings } from './model/export'
import { duration, nextId, speedOf, type Clip } from './model/timeline'
import { cambiosDeGrafica, SinGrafica } from './media/grafica.ts'
import { ANTES_DEL_AVISO, parpadeos } from './model/dudosos'
import { drawFrost, drawTitle, titleFrames, titlePng, fontsReady } from './media/titles'
import { movesBetween } from './model/anim'
import { CHAPTER_FORMATS, chaptersFor } from './model/chapters'
import { withPaths, type ExportJob, type TitleShot } from './model/queue'
import { base64, isBasicNeutral, isNeutral, saturationMatrix, stages } from './model/color'
import { cropRange } from './model/range'
import { ADJUSTMENT, filterGrade } from './model/fx'
import { tableOf } from './model/luts'
import { COUNT, isAnimated, paramsAt } from './model/animfx'
import { isOwn, sidesAt } from './model/ktrans'
import { BLUR_SAMPLES, blurTimes, motionParams, SMEAR_SAMPLES, smearTimes } from './model/motion'
import { blurSamples } from './model/blur'
import { timeAt } from './model/ramp'
import { blendOf, mixes } from './model/blend'
import { TITLE } from './model/title'
import { filled, seeThrough } from './model/material'
import { backdropOf } from './model/glass'
import { frostOf, usesGlass } from './media/graphics'
import { fullAssets, proxyRequested } from './importing'
import { esperarAlSalto, saltarALaIsla } from './islandSpace'
import { hosted, platform, type ExportClip, type ExportSummary, type ExportLayer } from './platform'
import { type Media, type State, currentComposition, currentSound, firstPicture, generated, leaveAllCompounds, notify, player, projectCanvas, sizeOf, useStore, get, set } from './store'

export const exportPiece = (c: {
  mediaId: string
  from: number
  to: number
  volume: number
  at?: number
  speed?: number
  envelope?: [number, number][]
  pan?: number
  pans?: [number, number][]
  bass?: number
  treble?: number
  speaker?: Speaker
}): ExportClip => ({
  media: c.mediaId === TITLE ? '' : c.mediaId,
  from: c.from,
  to: c.to,
  volume: c.volume,
  at: c.at,
  speed: c.speed,
  envelope: c.envelope,
  pan: c.pan,
  pans: c.pans,
  bass: c.bass,
  treble: c.treble,
  speaker: c.speaker,
})

/** Motivo por el que no se puede exportar sin recodificar, o null. */
export function exportProblem(state: State): string | null {
  state = { ...state, ...flatten(state.clips, state.items, state.tracks, projectCanvas(state)) }
  // Solo cuenta lo que se ve: la principal y los conectados de video.
  const seen = [...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)]
  const used = [...new Set(seen.map((c) => c.mediaId))].map((id) => state.media[id]?.info).filter(Boolean)
  const broken = used.find((m) => m.exportProblem)
  if (broken) return broken.exportProblem
  if (state.clips.some(isBase)) return 'Hay fondo negro en la pista principal: hay que recodificar.'
  if (state.clips.some(isGap)) return 'Hay huecos en la pista principal: para exportarlos hay que recodificar.'
  if (seen.some((c) => c.title)) return 'Hay textos en pantalla: hay que recodificar.'
  if (used.some((m) => m.image)) return 'Hay fotos en el timeline: hay que recodificar.'
  if (seen.some((c) => c.curve || speedOf(c) !== 1)) return 'Hay clips con la velocidad cambiada: hay que recodificar.'
  if (seen.some((c) => !isDefault(c.look) || isPlaced(c))) return 'Hay clips con encuadre propio: hay que recodificar.'
  if (seen.some((c) => !isNeutral(c.color))) return 'Hay clips con corrección de color: hay que recodificar.'
  if (seen.some((c) => c.filter || c.effects?.length)) return 'Hay clips con LUTs o efectos: hay que recodificar.'
  if (seen.some((c) => c.fx && !c.title)) return 'Hay clips con propiedades añadidas: hay que recodificar.'
  if (seen.some((c) => c.mediaId === ADJUSTMENT)) return 'Hay capas de efectos: hay que recodificar.'
  if (seen.some((c) => c.mask || c.corners)) return 'Hay máscaras o esquinas movidas: hay que recodificar.'
  if (seen.some((c) => c.layerStyle)) return 'Hay clips con sombra, resplandor o contorno: hay que recodificar.'
  if (seen.some((c) => c.puppet)) return 'Hay clips con marioneta: hay que recodificar.'
  if (seen.some((c) => c.chroma)) return 'Hay clips con croma: hay que recodificar.'
  if (seen.some((c) => c.cutout?.on)) return 'Hay clips con el fondo quitado: hay que recodificar.'
  if (seen.some(mixes)) return 'Hay clips con modo de fusión u opacidad: hay que recodificar.'
  if (windows(state.clips).length) return 'Hay transiciones: hay que recodificar.'
  if (new Set(used.map((m) => m.signature).filter(Boolean)).size > 1)
    return 'Los videos del timeline tienen distinto tamaño u orientación: hay que recodificar.'
  const first = firstPicture(state)
  if (first && ((state.fps && Math.abs(state.fps - first.fps) > 0.05) || (state.resolution && Math.min(first.width, first.height) !== state.resolution)))
    return 'El video pide otra resolución u otros fotogramas: hay que recodificar.'
  if (first && state.format !== 'auto') {
    const canvas = projectCanvas(state)
    if (Math.abs(canvas.width / canvas.height - first.width / first.height) > 0.01)
      return 'El formato elegido cambia la forma del video: hay que recodificar.'
  }
  return null
}

/**
 * Lo que no puede conservar el fondo transparente: las transiciones y los modos de fusión
 * mezclan con el negro; el cristal y las capas de efectos trabajan sobre una copia opaca.
 */
export function transparencyProblem(state: State): string | null {
  const seen = [...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)]
  if (windows(state.clips).length) return 'Las transiciones no conservan el fondo transparente. Quítalas o exporta sin transparencia.'
  if (seen.some((c) => blendOf(c.blend))) return 'Los modos de fusión no conservan el fondo transparente. Cámbialos a normal o exporta sin transparencia.'
  if (seen.some((c) => c.mediaId === ADJUSTMENT)) return 'Las capas de efectos no conservan el fondo transparente. Quítalas o exporta sin transparencia.'
  if (seen.some((c) => c.title?.graphic && usesGlass(c.title))) return 'El cristal no conserva el fondo transparente. Cámbialo por un relleno normal o exporta sin transparencia.'
  return null
}

/** Cuánto desenfoca lo de debajo un texto o una pieza de cristal, en milésimas del alto; 0 = no es de cristal. */
function frostIn(title: NonNullable<Layer['title']>): number {
  if (title.graphic && usesGlass(title)) return frostOf(title.graphic)
  if (seeThrough(title.material)) return Math.round((filled(title.material!).frost ?? 0) * 1000)
  return Math.round(backdropOf(title) * 1000)
}

/** Un video HDR que el motor puede dejar en 10 bits: sin nada que lo redibuje (ver Renderer.Hdr.cs). */
const straightHdr = (l: Layer, media: Record<string, Media>): boolean =>
  Boolean(media[l.mediaId]?.info.hdr) && !l.title && !l.adjust && !l.keyed && !l.move && !l.solid && !l.effects?.length && !l.filter &&
  !tableOf(l.color, l.filter) && !l.chroma && !l.cutout && !l.mask && !l.maskMotion && !l.corners && !l.cornerMotion && !l.puppet && !l.layerStyle &&
  !blendOf(l.blend) && (l.opacity ?? 1) >= 0.999 && !l.group && l.geometry.rotate % 360 === 0

/** El tramo se queda en HDR: un video HDR debajo y, encima, cosas que no mezclan sus colores con los de él. */
function keepsHdr({ layers, mix }: Segment, media: Record<string, Media>): boolean {
  const over = mix ? layers : layers.slice(1)
  const side = (l: Layer | null) => !l || straightHdr(l, media) || (l.plain && !l.title && !media[l.mediaId]?.info.image)
  const under = mix ? !isOwn(mix.id) && side(mix.a) && side(mix.b) && [mix.a, mix.b].some((l) => l && media[l.mediaId]?.info.hdr) : Boolean(layers[0]) && straightHdr(layers[0], media)
  return under && over.every((l) => !l.adjust && !blendOf(l.blend) && !(l.title && frostIn(l.title) > 0))
}

/** Cuánto del montaje se queda en HDR: todo, solo algunos tramos, ninguno, o no hay videos HDR. */
export function hdrReach(state: State, segments: Segment[] = currentComposition().segments): 'todo' | 'parte' | 'nada' | 'sin' {
  const shows = (s: Segment) => [...s.layers, s.mix?.a, s.mix?.b].some((l) => l && state.media[l.mediaId]?.info.hdr)
  const some = segments.filter(shows)
  if (!some.length) return 'sin'
  const kept = some.filter((s) => keepsHdr(s, state.media)).length
  return kept === some.length ? 'todo' : kept ? 'parte' : 'nada'
}

/** Motivo por el que no se puede conservar el HDR, o null. */
export function hdrProblem(state: State, segments: Segment[] = currentComposition().segments): string | null {
  const reach = hdrReach(state, segments)
  if (reach === 'sin') return 'Este montaje no tiene videos HDR.'
  return reach === 'nada' ? 'Ningún tramo puede quedarse en HDR: los videos HDR llevan filtros, efectos, movimiento, máscaras, fusiones o cristal encima.' : null
}

/** Hace falta montar la imagen capa a capa (imagen sobre imagen, encuadres, fotos…). */
function needsComposing(segments: Segment[], media: Record<string, Media>): boolean {
  return segments.some(
    (s) => s.mix || s.layers.length > 1 || s.layers.some((l) => !l.plain || l.speed || l.ramp || l.title || media[l.mediaId]?.info.image),
  )
}

/** Un tramo del timeline tal como lo escribe el motor. */
function toExport(
  segment: Segment,
  media: Record<string, Media>,
  titles: Map<string, TitleShot>,
  luts: string[],
  fps: number,
): ExportClip {
  /** El número de una tabla de color; las repetidas van una sola vez. */
  const table = (color: Layer['color'], filter: Layer['filter']) => {
    const bytes = tableOf(color, filter)
    if (!bytes) return {}
    const data = base64(bytes)
    const known = luts.indexOf(data)
    return { lut: known >= 0 ? known : luts.push(data) - 1 }
  }
  const tint = (color: Layer['color']) => {
    if (!color || isBasicNeutral(color)) return {}
    const { gain, contrast, saturation } = stages(color)
    return { color: [...gain, contrast, ...saturationMatrix(saturation)] }
  }
  const blank = { media: '', from: 0, to: segment.duration, volume: 0 }
  /** Los números de los efectos animados de una capa, cuadro a cuadro desde donde empieza. */
  const animated = (effects: Layer['effects'], start: number, seconds: number) => {
    const list = (effects ?? []).filter((e) => isAnimated(e.id))
    if (!list.length) return {}
    const frames = Math.ceil(seconds * fps) + 1
    const values = new Float32Array(frames * list.length * COUNT)
    for (let n = 0; n < frames; n++)
      list.forEach((e, i) => values.set(paramsAt(e.id, start + n / fps, e.amount, e), (n * list.length + i) * COUNT))
    return { motion: { effects: list.length, data: base64(new Uint8Array(values.buffer)) } }
  }
  /** Una lista de números por cuadro, como bytes. */
  const track = (frames: number, at: (n: number) => number[]) => {
    const values = new Float32Array(frames * COUNT)
    for (let n = 0; n < frames; n++) values.set(at(n), n * COUNT)
    return { effects: 1, data: base64(new Uint8Array(values.buffer)) }
  }
  const moves = (l: Layer, seconds: number) => {
    // En 3D (sin animación de clip): una lista de números por cuadro, como cualquier otra.
    if (!l.move && l.solid) return { move: track(Math.ceil(seconds * fps) + 1, (n) => l.solid!(n / fps)) }
    if (!l.move) return {}
    // Se amplía y se gira sobre el centro de la capa, que con claves cambia en cada cuadro.
    const at = (t: number) => {
      const g = l.keyed ? l.keyed(Math.max(0, t - (l.moveAt ?? 0))).geometry : l.geometry
      return motionParams(l.move!, t, l.moveLength ?? 0, [g.x, g.y], [g.width, g.height])
    }
    const frames = Math.ceil(seconds * fps) + 1
    const amount = l.moveBlur ?? (l.move.blur ? 1 : 0)
    if (amount <= 0) return { move: track(frames, (n) => at((l.moveAt ?? 0) + n / fps)) }
    // Con desenfoque van varios instantes por cuadro, seguidos.
    const count = blurSamples(amount, BLUR_SAMPLES)
    const times = Array.from({ length: frames }, (_, n) => blurTimes((l.moveAt ?? 0) + n / fps, amount, count)).flat()
    return { move: { ...track(times.length, (n) => at(times[n])), samples: count } }
  }
  /** Dónde va en cada cuadro una capa con fotogramas clave. */
  const boxes = (l: Layer, seconds: number) => {
    if (!l.keyed) return {}
    const frames = Math.ceil(seconds * fps) + 1
    // Con desenfoque van varios instantes por cuadro, seguidos.
    const amount = l.smearAmount ?? 1
    const count = l.smear ? blurSamples(amount, SMEAR_SAMPLES) : 1
    const times = Array.from({ length: frames }, (_, n) => (l.smear ? smearTimes(n / fps, count, amount) : [n / fps])).flat()
    const values = new Float32Array(times.length * 6)
    times.forEach((t, i) => {
      const { geometry: g, opacity } = l.keyed!(t)
      values.set([g.x, g.y, g.width, g.height, (g.rotate * Math.PI) / 180, opacity], i * 6)
    })
    return { boxes: base64(new Uint8Array(values.buffer)), ...(l.smear && count > 1 ? { boxSamples: count } : {}) }
  }
  const chromaOf = (l: Layer) => {
    if (!l.chroma) return {}
    const { u, v, similarity, blend, spill, blue } = keying(l.chroma)
    return { key: { u, v, similarity, blend, spill, blue } }
  }
  /** Quitar el fondo: el video del recorte y cómo se ajusta su borde (ver cutout.ts). */
  const mattedBy = (l: Layer) => {
    if (!l.cutout) return {}
    const edge = edgeSteps(l.cutout)
    return { matte: { media: l.cutout.matte, ...(edge ? { sigma: edge.sigma, low: edge.low, high: edge.high } : {}), ...(l.cutout.halo > 0 ? { halo: l.cutout.halo / 100 } : {}) } }
  }
  const shapedBy = (l: Layer) => {
    const frame = projectCanvas()
    const aspect = (l.geometry.width * frame.width) / Math.max(1e-6, l.geometry.height * frame.height)
    return { ...(l.mask ? { mask: maskImage(l.mask, aspect) } : {}), ...(l.corners ? { corners: l.corners } : {}) }
  }
  const layer = (
    source: Layer,
    /** Cuánto dura lo que se monta con esta capa. */
    seconds = segment.duration,
  ): ExportLayer => {
    const { mediaId, from, to, speed, ramp, title, titleAt = 0, titleLength = 0, color, filter, effects, lead, blend, opacity, adjust, fxAt = 0, geometry: g } = source
    const fixed = effects?.filter((e) => !isAnimated(e.id))
    const mode = blendOf(blend)
    const mixed = {
      ...(mode ? { blend: mode.id, underFirst: mode.first === 'under' } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    }
    const box = [...g.crop, g.width, g.height, g.x, g.y, g.rotate]
    if (adjust) {
      const grade = filter && filterGrade(filter)
      return {
        media: '',
        from: 0,
        box,
        adjust: true,
        ...mixed,
        ...moves(source, seconds),
        // Fundida con claves: la opacidad de cada cuadro (no se mueve: va siempre a cuadro completo).
        ...boxes(source, seconds),
        ...tint(color),
        ...table(color, filter),
        ...(grade ? { grade: [...grade.matrix, grade.contrast, ...grade.lift] } : {}),
        ...(fixed?.length ? { effects: fixed } : {}),
        ...animated(effects, fxAt, seconds),
      }
    }
    if (!title) {
      const grade = filter && filterGrade(filter)
      // La curva viaja como unos cuantos puntos desde donde empieza la capa.
      const curve = ramp
        ? Array.from({ length: 33 }, (_, i): [number, number] => {
            const source = from + ((to - from) * i) / 32
            return [source - from, timeAt(ramp, source) - timeAt(ramp, from)]
          })
        : undefined
      return {
        ...mixed,
        ...moves(source, seconds),
        ...boxes(source, seconds),
        ...chromaOf(source),
        ...mattedBy(source),
        ...shapedBy(source),
        ...(curve ? { ramp: curve } : {}),
        media: mediaId,
        from: media[mediaId].info.image ? 0 : from,
        speed,
        box,
        ...tint(color),
        ...table(color, filter),
        ...(grade ? { grade: [...grade.matrix, grade.contrast, ...grade.lift] } : {}),
        ...(fixed?.length ? { effects: fixed } : {}),
        ...animated(effects, fxAt, seconds),
        ...(lead ? { lead } : {}),
      }
    }
    // Un texto repetido se dibuja una sola vez. Si en este tramo se mueve, va cuadro a cuadro.
    const shot: TitleShot = movesBetween(title, titleAt, titleAt + segment.duration, titleLength)
      ? { title, motion: { start: titleAt, seconds: segment.duration, length: titleLength } }
      : { title: isKeyed(title) ? frozenAt(title, titleAt + (title.fxShift ?? 0)) : title }
    const key = JSON.stringify(shot)
    titles.set(key, shot)
    const number = (wanted: string) => String([...titles.keys()].indexOf(wanted))
    // El cristal lleva además su silueta, para desenfocar lo de debajo.
    const frost = frostIn(title)
    const stencil: TitleShot = { ...shot, mask: true }
    if (frost > 0) titles.set(JSON.stringify(stencil), stencil)
    return {
      ...mixed,
      ...moves(source, seconds),
      ...boxes(source, seconds),
      ...shapedBy(source),
      ...(frost > 0 ? { glass: number(JSON.stringify(stencil)), frost: frost / 1000, ...(title.clearGlass ? { clearGlass: true } : {}) } : {}),
      ...(fixed?.length ? { effects: fixed } : {}),
      ...animated(effects, fxAt, seconds),
      media: '',
      title: number(key),
      from: 0,
      box,
    }
  }
  const { mix } = segment
  if (mix)
    return {
      ...blank,
      layers: segment.layers.map((l) => layer(l)),
      mix: {
        id: mix.id,
        duration: mix.duration,
        offset: mix.offset,
        a: mix.a && layer(mix.a, mix.duration),
        b: mix.b && layer(mix.b, mix.duration),
        ...(isOwn(mix.id)
          ? Object.fromEntries(
              (['a', 'b'] as const).map((side) => [
                side === 'a' ? 'moveA' : 'moveB',
                track(Math.ceil(mix.duration * fps) + 1, (n) => sidesAt(mix.id, n / (mix.duration * fps))[side]),
              ]),
            )
          : {}),
      },
    }
  const [only] = segment.layers
  if (!only) return blank
  if (segment.layers.length === 1 && only.plain && !only.title)
    return { media: only.mediaId, from: only.from, to: only.to, volume: 0, speed: only.speed }
  return { ...blank, layers: segment.layers.map((l) => layer(l)) }
}

/** Resuelve el timeline para exportarlo; avisa y devuelve null si no se puede. */
async function prepareExport(settings: ExportSettings): Promise<ExportJob | null> {
  let state = get()
  if (!state.clips.length) return null
  if (!hosted) {
    notify('Exportar necesita la aplicación de escritorio.')
    return null
  }
  const lost = everyClip([...state.clips, ...state.items]).find((c) => state.media[c.mediaId]?.info.missing)
  if (lost) {
    notify(`Falta ${state.media[lost.mediaId].info.name}. Localízalo o quita sus clips antes de exportar.`)
    return null
  }
  const analysing = everyClip([...state.clips, ...state.items]).some((c) => {
    const media = state.media[c.mediaId]
    return media?.info.hasAudio && !media.peaks
  })
  if (analysing && state.items.some((i) => i.duck)) {
    notify('Aún se está analizando el audio para bajar la música. Espera unos segundos.')
    return null
  }
  const begins = settings.range ? (state.markIn ?? 0) : 0
  const ends = settings.range ? (state.markOut ?? duration(state.clips)) : duration(state.clips)
  const chapters =
    settings.chapters !== false && CHAPTER_FORMATS.includes(settings.mode === 'full' ? settings.format : 'mp4')
      ? chaptersFor(state.markers, begins, ends)
      : []
  // La música que baja se calcula con el timeline entero; después se recorta el tramo.
  let sound = currentSound()
  let segments = currentComposition().segments
  // Con un tramo marcado, la composición es la del tramo (la usan los cuadros sacados del visor).
  let composition = currentComposition()
  // La imagen sale sin lo oculto; el sonido, entero.
  const hidden = anyHidden(state.tracks)
  const full = state
  const visible = shown(state.clips, state.items, state.tracks)
  state = { ...state, ...flatten(visible.clips, visible.items, state.tracks, projectCanvas(state)) }
  if (hidden && ![...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)].some((c) => state.media[c.mediaId] && !state.media[c.mediaId].info.audioOnly)) {
    notify('No queda ningún video ni foto a la vista. Pulsa el ojo de alguna pista antes de exportar.')
    return null
  }
  if (settings.range && (state.markIn !== null || state.markOut !== null)) {
    const part = cropRange(state.clips, state.items, state.markIn ?? 0, state.markOut ?? duration(state.clips))
    const heard = cropRange(full.clips, full.items, state.markIn ?? 0, state.markOut ?? duration(full.clips))
    if (!part.clips.length) {
      notify('El tramo marcado está vacío.')
      return null
    }
    state = { ...state, ...part }
    sound = currentSound(heard.clips, heard.items)
    const canvas = projectCanvas()
    composition = compose(part.clips, part.items, canvas, sizeOf(state.media, canvas), null, state.blur)
    segments = composition.segments
  }
  if (settings.transparent && settings.mode !== 'full') {
    notify('El fondo transparente necesita «Recodificar»: cambia el método.')
    return null
  }
  if (settings.transparent && !keepsAlpha(settings)) {
    notify('Ese formato no guarda transparencia. Usa ProRes 4444 (.mov), WebM VP9 o una secuencia de PNG.')
    return null
  }
  if (settings.transparent && transparencyProblem(state)) {
    notify(transparencyProblem(state)!)
    return null
  }
  if (settings.hdr) {
    const problem =
      settings.mode !== 'full' || !HDR_FORMATS.includes(settings.format) || settings.codec !== 'hevc'
        ? 'Conservar el HDR necesita recodificar en HEVC, en MP4, MOV o MKV.'
        : hdrProblem(state, segments)
    if (problem) {
      notify(problem)
      return null
    }
  }
  if (settings.mode !== 'full') {
    const problem = exportProblem(state)
    if (problem) {
      notify(problem)
      return null
    }
  }
  const gif = settings.mode === 'full' && settings.format === 'gif'
  const own = settings.mode === 'full' ? settings.fps : 0
  // Con gráficos animados, lo normal es 60: así se mueven fluidos.
  const smooth = settings.mode === 'full' && !gif && state.items.some((i) => i.title?.graphic)
  // Manda lo elegido al exportar; después, lo del proyecto.
  const wanted = gif ? 0 : state.fps
  const fps = own || wanted || (smooth ? 60 : Math.min(gif ? 15 : 60, firstPicture(state)?.fps || 30))
  const connected = state.items.length > 0
  const composing = needsComposing(segments, state.media)
  const mixing = connected || composing || hidden || sound.main.some((p) => p.envelope || p.speed || p.pan || p.pans || p.bass || p.treble)
  if (mixing && settings.mode === 'instant') {
    notify('El modo Instantáneo no admite pistas conectadas ni fundidos. Usa "Sin recodificar".')
    return null
  }
  // El cuadro del proyecto manda al recodificar; con tamaño "original" se exporta a su medida.
  const shaped = settings.mode === 'full' && (composing || state.format !== 'auto' || state.resolution > 0)
  const canvas = shaped ? projectCanvas() : undefined
  const sized = canvas && !settings.width ? { ...settings, ...canvas } : settings
  const output = settings.mode === 'full' && !own && (wanted || smooth) ? { ...sized, fps: wanted || 60 } : sized
  const titles = new Map<string, TitleShot>()
  const luts: string[] = []
  // Con pistas conectadas viaja la imagen ya resuelta y, aparte, lo que se mezcla.
  const picture =
    mixing || shaped
      ? segments.map((s) => toExport(s, state.media, titles, luts, fps))
      : state.clips.map((c, i) => exportPiece({ mediaId: c.mediaId, from: c.from, to: c.to, volume: sound.main[i].volume }))
  // El volumen del proyecto y la sonoridad objetivo solo valen si se recodifica el sonido (no en «Instantáneo»).
  const master = settings.mode === 'instant' ? 1 : state.master
  const loudness = settings.mode === 'instant' ? 0 : (settings.loudness ?? 0)
  const surround = Boolean(settings.surround) && settings.audio && canSurround(settings)
  const polished = master !== 1 || loudness !== 0 || surround
  const mix =
    mixing || shaped || polished
      ? { main: sound.main.map(exportPiece), extra: sound.extra.map(exportPiece), ...(master !== 1 ? { master } : {}), ...(loudness ? { loudness } : {}), ...(surround ? { surround } : {}) }
      : undefined
  // Los textos se dibujan al tamaño al que se montará la imagen.
  const size = canvas ?? projectCanvas()
  const scale = settings.width && canvas ? Math.max(settings.width, settings.height) / Math.max(size.width, size.height) : 1
  const drawn = { width: Math.round(size.width * scale), height: Math.round(size.height * scale) }
  const composed = composable(state, settings, size, luts.length, composition)
  // Lo que solo sabe dibujar el visor (una cara tapada, por ejemplo): si la salida no se puede componer aquí, se dice en
  // vez de exportar sin ello.
  const visor = [...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)].some(needsVisor) && !(settings.mode === 'full' && /^(mp3|m4a|wav|flac|opus)$/.test(settings.format))
  if (visor && !composed) {
    notify(settings.hdr ? 'Con zonas tapadas, máscaras que siguen, imágenes pegadas a una superficie, marionetas o sombras y contornos de capa no se puede conservar el HDR: desmárcalo para exportar.' : 'Este video tiene zonas tapadas, máscaras que siguen, imágenes pegadas a una superficie, marionetas o sombras y contornos de capa: expórtalo recodificando a video (MP4, MOV…), sin fondo transparente y con la forma del video.')
    return null
  }
  return { picture, settings: output, mix, canvas, titles: [...titles.values()], drawn, fps, chapters, luts, composed, ...(visor ? { visor } : {}) }
}

/**
 * Cada cuadro se puede componer aquí, de una vez, con el mismo código del visor, en lugar de montarlo el
 * motor capa a capa y animar cada una píxel a píxel (unos 4 cuadros por segundo y por capa): tarda de 10 a 30
 * veces menos. Vale sin videos (fotos, textos, gráficos, capas y huecos) y, con videos, cuando hay varias
 * capas de gráficos encima (las que hacen lento al motor): entonces se va cuadro a cuadro por los videos.
 */
const MANY_GRAPHICS = 3

/**
 * Una capa que el motor no sabe dibujar igual que el visor: marioneta, sombra o contorno de capa, video o foto con la máscara animada, imagen pegada a
 * una superficie, o capa de efectos que solo actúa en una zona.
 */
const needsVisor = (c: Clip): boolean =>
  Boolean(c.puppet?.pins.length || c.cornerKeys?.length || (c.layerStyle && !c.title)) || (!c.title && Boolean(c.mask && (c.maskKeys || c.mediaId === ADJUSTMENT)))

function composable(state: State, settings: ExportSettings, canvas: Size, luts = 0, composition = currentComposition()): ExportJob['composed'] {
  // Con transparencia manda el motor: él conserva el alfa de los textos y las formas.
  if (settings.transparent) return undefined
  // El lienzo no guarda HDR: los 10 bits los monta el motor.
  if (settings.hdr) return undefined
  if (settings.mode !== 'full' || /^(mp3|m4a|wav|flac|opus)$/.test(settings.format) || settings.format === 'gif' || settings.format === 'png') return undefined
  const used = [...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)]
  const stills = (c: Clip) => isGap(c) || c.title || c.mediaId === ADJUSTMENT || Boolean(state.media[c.mediaId]?.info.image)
  const moving = (c: Clip) => !stills(c) && Boolean(state.media[c.mediaId]) && !state.media[c.mediaId].info.audioOnly
  const video = used.some(moving)
  // Si de un video solo se puede leer una copia reducida, los cuadros los saca el motor del original.
  const reduced = used.some((c) => moving(c) && state.media[c.mediaId].info.light && (!state.media[c.mediaId].info.fullUrl || proxyRequested.has(c.mediaId)))
  // Lo que solo sabe dibujar el visor (la máscara animada de un video o una foto) se compone aquí siempre que se pueda.
  const visorOnly = used.some(needsVisor)
  if (reduced && !visorOnly) return undefined
  // Sin nada que se componga (una foto sola) no hay ganancia.
  if (!used.every((c) => stills(c) || moving(c)) || (!used.some((c) => c.title) && !visorOnly)) return undefined
  // Con videos solo compensa si hay varias capas de gráficos; y las tablas de color (.cube) las hace el motor.
  if (video && !visorOnly && (luts > 0 || state.items.filter((i) => i.title && !i.hidden).length < MANY_GRAPHICS)) return undefined
  const width = settings.width || canvas.width
  const height = settings.height || canvas.height
  // Con otra forma habría que encajar o recortar: eso lo hace el motor.
  if (Math.abs(width / height - canvas.width / canvas.height) > 0.01) return undefined
  const { tracks, windows, partners } = composition
  const seconds = duration(state.clips)
  const scene = { picture: pictureTrack(state.clips, state.items), tracks, windows, partners, sound: [], canvas, duration: seconds }
  return { scene, width: width - (width % 2), height: height - (height % 2), seconds, ...(video ? { video: true } : {}) }
}

/** `prepared`: segundos que pasó la interfaz dibujando antes de entregar al motor. */
const exported = (result: ExportSummary, prepared: number) => {
  recordarExportado(result.path)
  // El tiempo de verdad: lo de aquí más lo del motor (sin contar lo que se tarde en elegir dónde guardar).
  const total = prepared + result.seconds
  const took = total < 60 ? `${total.toFixed(1)} s` : `${Math.floor(Math.round(total) / 60)} min ${Math.round(total) % 60} s`
  notify(`«${result.name}» exportado en ${took} · ${plainDetail(result.detail)}`, {
    kind: 'success',
    gesto: 'celebra',
    action: { label: 'Ver en carpeta', run: () => platform.reveal(result.path) },
  })
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

/** Qué parte de la barra de avance se llevan los cuadros; el resto es del motor. */
const COMPOSING = 0.7
export let progressFrom = 0
let cancelled = false

/** Detiene la exportación, esté componiendo cuadros o codificando. */
export function cancelExport(): void {
  cancelled = true
  platform.cancelExport()
}

/** Compone todos los cuadros como los pinta el visor y los entrega uno a uno. */
async function composeFrames(composed: NonNullable<ExportJob['composed']>, fps: number): Promise<{ frames: string[]; order: number[]; fps: number } | null> {
  const { width, height, seconds } = composed
  await fontsReady
  await Promise.all([loadFontsIn(composed.scene), loadMapsIn(composed.scene), loadPromoIn(composed.scene), loadSamples(), loadModels()])
  // El visor puede estar leyendo copias ligeras: lo que se exporta sale del video a su tamaño.
  const full = await fullAssets()
  const maker = new Player((id) => full.get(id) ?? get().media[id]?.asset, true)
  maker.setTimeline(composed.scene as Parameters<Player['setTimeline']>[0])
  const canvas = new OffscreenCanvas(width, height)
  maker.attachOffline(canvas)
  const frames: string[] = []
  const order: number[] = []
  const count = Math.max(1, Math.round(seconds * fps))
  let last = ''
  // Mientras un cuadro se comprime y se guarda ya se pinta el siguiente: la foto del lienzo
  // se toma al pedirla. Unos pocos a la vez, para no llenar la memoria.
  const pending = new Set<Promise<void>>()
  /** Los que se guardaban cuando la gráfica se apagó: pueden haber salido negros y se repiten al final. */
  const dudosos = new Set<number>()
  /** De cada cuadro guardado, a qué número corresponde y cuánto ocupa. */
  const numeros: number[] = []
  const pesos: number[] = []
  /** Si no se puede leer el lienzo es que la gráfica se acaba de ir, aunque el aviso aún no haya llegado. */
  const comprimido = async (lienzo: OffscreenCanvas) => {
    const imagen = await lienzo.convertToBlob({ type: 'image/jpeg', quality: 0.97 }).catch(() => null)
    if (!imagen) throw new SinGrafica()
    return dataUrl(imagen)
  }
  const guardar = async (slot: number) => {
    const jpeg = await comprimido(canvas)
    pesos[slot] = jpeg.length
    frames[slot] = await platform.picture(jpeg, width, height)
  }
  let vistos = cambiosDeGrafica()
  /** Si la gráfica cambió desde la última vez, lo último que se guardó no es de fiar. */
  const repasar = () => {
    if (cambiosDeGrafica() === vistos) return
    vistos = cambiosDeGrafica()
    for (let slot = Math.max(0, frames.length - ANTES_DEL_AVISO); slot < frames.length; slot++) dudosos.add(slot)
  }
  /** Guarda el cuadro n si cambió respecto al anterior; si no, repite el de antes. */
  const take = async (n: number, signature: string) => {
    if (signature !== last || !frames.length) {
      repasar()
      const slot = frames.push('') - 1
      numeros[slot] = n
      const grafica = cambiosDeGrafica()
      const saving: Promise<void> = guardar(slot)
        .catch((error: unknown) => {
          if (!(error instanceof SinGrafica) && cambiosDeGrafica() === grafica && !maker.sinGrafica) throw error
          dudosos.add(slot)
        })
        .then(() => {
          if (cambiosDeGrafica() !== grafica || maker.sinGrafica) dudosos.add(slot)
        })
        .finally(() => pending.delete(saving))
      pending.add(saving)
      if (pending.size >= 4) await Promise.race(pending)
      last = signature
      await tidy()
    }
    order.push(frames.length - 1)
    if (n % 5 === 0) set((s) => (s.progress === null ? s : { progress: (COMPOSING * n) / count }))
  }
  try {
    // Cuadro a cuadro por la línea de tiempo, haya videos o no: también se espera a las capas HTML y a la gráfica.
    if (!(await maker.capture(fps, count, take, () => cancelled))) return null
    await Promise.all(pending)
    repasar()
    // Sin la gráfica de por medio: este lienzo se lee siempre, aunque ella acabe de caerse.
    const vacio = new OffscreenCanvas(width, height)
    vacio.getContext('2d', { willReadFrequently: true })!.fillRect(0, 0, width, height)
    for (const slot of parpadeos(pesos, (await comprimido(vacio)).length)) dudosos.add(slot)
    // En orden, para que las capas con guion avancen sin volver a empezar; si la gráfica se va otra vez, otra vuelta.
    for (let vuelta = 0; vuelta < 5 && dudosos.size; vuelta++) {
      for (const slot of [...dudosos].sort((a, b) => a - b)) {
        const antes = cambiosDeGrafica()
        let leido = true
        const repetir = () =>
          guardar(slot).catch(async (error: unknown) => {
            if (!(error instanceof SinGrafica)) throw error
            leido = false
            await new Promise((r) => setTimeout(r, 1000))
          })
        if (!(await maker.capture(fps, 1, repetir, () => cancelled, numeros[slot] / fps))) return null
        if (leido && cambiosDeGrafica() === antes) dudosos.delete(slot)
      }
    }
    // Mejor decirlo que entregar un video con cuadros en negro.
    if (dudosos.size) throw new SinGrafica()
  } finally {
    maker.dispose()
  }
  return { frames, order, fps }
}

/**
 * La imagen negra que el motor necesita cuando el timeline no trae ningún archivo (solo el fondo por
 * defecto, que no es un archivo): de ella saca la medida del cuadro. La hace la aplicación sola y
 * solo para exportar; nunca se guarda en el proyecto.
 */
async function blackMedia(ratio: '16:9' | '9:16' | '4:5'): Promise<string | null> {
  const [width, height] = ratio === '16:9' ? [1920, 1080] : ratio === '4:5' ? [1080, 1350] : [1080, 1920]
  const canvas = new OffscreenCanvas(width, height)
  const g = canvas.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, width, height)
  const png = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
  return generated(`Base ${ratio.replace(':', 'x')}`, '.png', () => png)
}

/** ¿La imagen del montaje nombra algún archivo (un video, una foto)? */
const usesFile = (c: ExportClip): boolean =>
  Boolean(c.media) || Boolean(c.layers?.some((l) => l.media)) || Boolean(c.mix?.a?.media) || Boolean(c.mix?.b?.media)

const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

/** Cuándo acabó la última: los videos de una cola van seguidos y el personaje solo salta con el primero. */
let acabada = -Infinity

async function runJob(job: ExportJob): Promise<ExportSummary | null> {
  player.pause()
  let started = performance.now()
  // Hasta que se elija dónde guardar, el personaje sigue en su botón.
  const salta = started - acabada > 5000
  if (salta) esperarAlSalto(true)
  set({ progress: 0, progressSince: Date.now(), notice: null })
  const elapsed = () => (performance.now() - started) / 1000
  try {
    // Lo primero, dónde guardar: preparar los cuadros puede tardar.
    const first = job.picture.map((c) => c.media || c.layers?.find((l) => l.media)?.media).find(Boolean)
    if (!(await platform.pickOutput(job.settings, first ?? ''))) return null
    // El rato de elegir no cuenta, ni para el aviso ni para lo que falta.
    started = performance.now()
    set({ progressSince: Date.now() })
    if (salta) saltarALaIsla()
    exportMark.set()
    // Uno detrás de otro: los animados son muchos cuadros.
    const images: Parameters<typeof platform.export>[4] = []
    // Para sacar solo el audio no se dibuja nada: vale un punto transparente en su sitio.
    const silentPicture = job.settings.mode === 'full' && /^(mp3|m4a|wav|flac|opus)$/.test(job.settings.format)
    await platform.clearFrames()
    cancelled = false
    progressFrom = 0
    // Con videos, si el visor no puede sacar los cuadros se sigue con el motor (más lento, pero sale).
    let sequence: Awaited<ReturnType<typeof composeFrames>> = null
    let fallback = false
    if (job.composed) {
      try {
        sequence = await composeFrames(job.composed, job.fps)
      } catch (e) {
        if (!job.composed.video || job.visor) throw e
        fallback = true
        notify(`No se pudieron sacar los cuadros del visor (${(e as Error).message}). Se exporta con el motor, que tarda más.`)
        await platform.clearFrames()
      }
    }
    if (job.composed && !fallback) {
      if (!sequence) return null
      progressFrom = COMPOSING
      const prepared = elapsed()
      const whole = { media: '', from: 0, to: job.composed.seconds, volume: 0 }
      const result = await platform.export(
        [{ ...whole, layers: [{ media: '', title: '0', from: 0, box: [0, 0, 0, 0, 1, 1, 0.5, 0.5, 0] }] }],
        job.settings,
        job.mix,
        { width: job.composed.width, height: job.composed.height },
        [sequence],
        job.chapters,
        [],
      )
      if (result) exported(result, prepared)
      return result
    }
    // Una letra que aún no ha llegado saldría con otra en el video.
    if (!silentPicture) await Promise.all([loadFontsIn(job.titles), loadMapsIn(job.titles), loadPromoIn(job.titles), loadSamples(), loadModels()])
    for (const { title, motion, mask } of job.titles)
      images.push(
        silentPicture
          ? BLANK_PNG
          : motion
            ? await titleFrames(title, job.drawn, motion.start, motion.seconds, motion.length, job.fps, platform.frame, mask ? drawFrost : drawTitle)
            : await titlePng(title, job.drawn, mask ? drawFrost : drawTitle),
      )
    // Solo con el fondo por defecto no hay ningún archivo de dónde sacar la medida: se le pone debajo un negro.
    let picture = job.picture
    let made: string | null = null
    // Con fondo transparente no se pone ningún negro debajo: taparía el alfa.
    if (!picture.some(usesFile) && !job.settings.transparent) {
      const format = get().format
      const known = new Set(get().order)
      made = await blackMedia(format === '9:16' || format === '4:5' ? format : '16:9')
      if (!made) throw new Error('No se pudo preparar el fondo negro para exportar.')
      // No se queda en la biblioteca: es solo para esta exportación.
      if (!known.has(made)) set((s) => ({ order: s.order.filter((m) => m !== made) }))
      const under: ExportLayer = { media: made, from: 0, box: [0, 0, 0, 0, 1, 1, 0.5, 0.5, 0] }
      picture = picture.map((c) => ({ ...c, layers: [under, ...(c.layers ?? [])] }))
    }
    const prepared = elapsed()
    const result = await platform.export(picture, job.settings, job.mix, job.canvas, images, job.chapters, job.luts)
    if (result) exported(result, prepared)
    return result
  } catch (e) {
    notify((e as Error).message, { kind: 'error', gesto: 'triste' })
    return null
  } finally {
    exportMark.clear()
    esperarAlSalto(false)
    acabada = performance.now()
    set({ progress: null })
  }
}

/** Prepara la exportación del proyecto entero sin salir del compuesto que se esté editando. */
async function prepareWhole(settings: ExportSettings): Promise<ExportJob | null> {
  const here = get()
  if (!here.nest.length) return prepareExport(settings)
  const time = player.time
  const { nest, clips, items, markers, tracks, selection, past, future, markIn, markOut } = here
  leaveAllCompounds()
  try {
    return await prepareExport(settings)
  } finally {
    // Lo preparado es una copia: se vuelve a donde se estaba, como si no se hubiera salido.
    set({ nest, clips, items, markers, tracks, selection, past, future, markIn, markOut })
    player.seek(time)
  }
}

export async function exportVideo(settings: ExportSettings): Promise<ExportSummary | null> {
  if (get().progress !== null) return null
  set({ settings, dialog: null })
  const job = await prepareWhole(settings)
  return job ? runJob(job) : null
}

/** Guarda el trabajo tal como está ahora, para exportar varios seguidos. */
export async function queueExport(settings: ExportSettings): Promise<void> {
  set({ settings, dialog: null })
  const job = await prepareWhole(settings)
  if (!job) return
  // La cola se guarda sin los cuadros del visor: sin ellos, una cara tapada saldría destapada.
  if (job.visor) return notify('Este video tiene zonas tapadas, máscaras que siguen, imágenes pegadas o marionetas: expórtalo directamente, sin la cola.')
  const name = `${settings.name}.${settings.mode === 'full' ? settings.format : 'mp4'}`
  const { media } = get()
  const saved = withPaths({ ...job, composed: undefined }, (id) => media[id].info.path)
  set((s) => ({ queue: [...s.queue, { id: nextId(), name, job: saved }] }))
  notify(`${name} añadido a la cola (${get().queue.length}).`)
}

/** Guarda la cola en el disco cada vez que cambia. Se arranca desde store.ts cuando el almacén ya existe (no puede ser al cargar este archivo). */
export function watchQueue(): void {
  useStore.subscribe((state, previous) => {
    if (state.queue === previous.queue) return
    if (!state.queue.length) return localStorage.removeItem('queue')
    try {
      localStorage.setItem('queue', JSON.stringify(state.queue.map(({ name, job }) => ({ name, job }))))
    } catch {
      // Sin sitio para guardarla, la cola sigue valiendo mientras la aplicación esté abierta.
    }
  })
}

export const unqueue = (id: number) => set((s) => ({ queue: s.queue.filter((q) => q.id !== id) }))

export async function runQueue(): Promise<void> {
  if (get().progress !== null) return
  set({ dialog: null })
  let done = 0
  while (get().queue.length) {
    const [next] = get().queue
    // Si se cancela o falla, lo que queda sigue en la cola.
    if (!(await runJob(next.job))) return
    unqueue(next.id)
    done++
  }
  if (done > 1) notify(`Cola terminada: ${done} archivos exportados.`, { kind: 'success' })
}

