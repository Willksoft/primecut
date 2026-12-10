/**
 * El dibujo del timeline, el mismo en el editor (Timeline.tsx, que pone encima lo que se arrastra y responde al
 * ratón) y en el timeline del agente (AgentTimeline.tsx, solo para mirar): la regla, las pistas, los clips con sus
 * imágenes, ondas y curvas de volumen, transiciones, animaciones, marcadores y el nombre de cada pista.
 */
import { LAYER_FX } from '../model/layerfx'
import { touchedOf } from '../model/touched'
import { animationTime, loopOf, motionOf } from '../model/anim'
import { thumbnailOf } from '../media/titleThumbnails'
import type { Title } from '../model/title'
import { thumbnails } from '../media/shared'
import { cameraRuns } from '../model/cameras'
import { ADJUSTMENT, ALL_EFFECTS, FILTERS, nameOf } from '../model/fx'
import { everyClip } from '../model/compound'
import { moveName } from '../model/motion'
import { tagColor } from '../model/tags'
import { shapeName } from '../model/shapes'
import { graphicKind } from '../model/graphics'
import { combine, fades, pointsEnvelope, type Envelope } from '../model/audio'
import { MAX_LANES, namedTrack, type Item, type Tracks } from '../model/connected'
import { windows, type Size } from '../model/compose'
import { isBase, isGap } from '../model/gaps'
import type { Marker } from '../model/project'
import * as edit from '../model/timeline'
import type { currentSound, Media } from '../store'
import { canvasColors, holoPaint, LETRA_INTERFAZ, type CanvasInk } from '../theme'
import { GUTTER } from '../timelineView'
import { clock } from './format'
import { tr } from '../i18n/lang'

export const RULER = 22
export const PAD = 4
export const FILM = 46
export const WAVE = 26
export const MAIN = FILM + WAVE
export const OVER = 38
export const SOUND = 28
export const GAP = 3

/**
 * Dónde queda cada pista. Siempre hay una libre por encima y por debajo de las
 * usadas: arrastrar algo ahí crea la pista.
 */
export function layout(items: Item[]) {  const above = Math.min(MAX_LANES, Math.max(0, ...items.map((i) => i.lane)) + 1)
  const below = Math.min(MAX_LANES, Math.max(1, ...items.map((i) => -i.lane)) + 1)
  const main = RULER + PAD + above * (OVER + GAP)
  const top = (lane: number) =>
    lane > 0 ? main - lane * (OVER + GAP) : main + MAIN + GAP + (-lane - 1) * (SOUND + GAP)
  const height = main + MAIN + GAP + below * (SOUND + GAP) + PAD
  const lanes = [
    ...Array.from({ length: above }, (_, i) => above - i),
    ...Array.from({ length: below }, (_, i) => -(i + 1)),
  ]
  /** Pista que hay a una altura: 0 es la principal. */
  const laneAt = (y: number) => {
    if (y >= main && y < main + MAIN) return 0
    if (y < main) return Math.min(above, Math.max(1, Math.ceil((main - y) / (OVER + GAP))))
    return -Math.min(below, Math.max(1, Math.floor((y - main - MAIN - GAP) / (SOUND + GAP)) + 1))
  }
  return { main, top, height, lanes, laneAt, above, below }
}

export type Rows = ReturnType<typeof layout>

export const rowHeight = (lane: number) => (lane > 0 ? OVER : SOUND)

/** Lo que se dibuja: el proyecto (con lo que se arrastra ya puesto) y de dónde salen sus archivos. */
export interface TimelineScene {
  /** La pista principal y las conectadas. */
  clips: edit.Clip[]
  items: Item[]
  /** Las filas, de lo ya confirmado: no saltan mientras se arrastra. */
  rows: Rows
  tracks: Tracks
  markers: Marker[]
  selection: ReadonlySet<number>
  markIn: number | null
  markOut: number | null
  /** Tramos prerenderizados. */
  cached?: [number, number][]
  /** Tamaño del cuadro del proyecto: con él se dibujan los textos y los gráficos. */
  frame: Size
  media: (id: string) => Media | undefined
  /** Nombre y tipo de un archivo que no está abierto: el proyecto del agente solo trae su ruta. */
  nameOf?: (id: string) => string | undefined
  audioOnly?: (id: string) => boolean
  /** La mezcla que de verdad suena: la música que baja con la voz dibuja esa curva. */
  sound?: () => ReturnType<typeof currentSound>
}

/** Zoom y desplazamiento: los del editor (timelineView) o una vista quieta que lo enseña todo (fittedView). */
export interface TimelineScale {
  readonly width: number
  readonly scale: number
  readonly scroll: number
  x(time: number): number
}

/** Cómo se pinta un clip: el relleno, las rayas de arriba y abajo, la onda y, en las piezas, el velo y el hilo. */
interface ClipPaint {
  fill: string
  line: string | CanvasGradient
  wave?: string
  /** Un velo sobre el relleno: el degradado de la marca, en las piezas. */
  sheen?: CanvasGradient
  /** El hilo que lo une a la principal, cuando no va del color de las rayas. */
  thread?: CanvasGradient
}

/** Ajusta el lienzo a su tamaño en pantalla, con la densidad de la pantalla, y lo deja limpio. */
export function fitCanvas(canvas: HTMLCanvasElement, g: CanvasRenderingContext2D): { width: number; height: number } {
  const ratio = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  g.clearRect(0, 0, width, height)
  return { width, height }
}

/**
 * Dibuja el timeline en un lienzo ya ajustado (fitCanvas) de `total` píxeles de alto. `overlays` pinta lo que va
 * encima de los clips y debajo de los nombres de las pistas: en el editor, lo que se arrastra.
 */
export function drawTimeline(
  g: CanvasRenderingContext2D,
  total: number,
  scene: TimelineScene,
  view: TimelineScale,
  dark: boolean,
  overlays?: (ink: CanvasInk) => void,
): void {
  const width = view.width
  const ink = canvasColors(dark)
  const { tracks } = scene
  /** Dónde manda cada cámara encendida (ver cameras.ts): se calcula al dibujar. */
  let runs = new Map<number, [number, number][]>()
  /** Dónde queda la etiqueta con el nombre de cada clip (de izquierda a derecha), para no escribir encima. */
  const names = new Map<number, [number, number]>()
  /** Una barra arriba del clip por cada animación, tan larga como dura. */
  const animations = (clip: edit.Clip, left: number, right: number, top: number) => {
    if (right < GUTTER || left > view.width) return
    const total = edit.length(clip)
    const spans = (['in', 'out'] as const).map((slot) => {
      const move = clip.motion?.[slot]
      // Una entrada o salida de texto, o un animador atado a ella, también marca su tramo.
      const text = clip.title && (motionOf(slot === 'in' ? clip.title.animIn : clip.title.animOut) || clip.title.animators?.some((a) => a.when === slot)) ? animationTime(clip.title, total) : 0
      if (!move) return text
      if (!move.beats?.length) return Math.max(text, Math.min(move.duration, total))
      return Math.max(text, slot === 'in' ? Math.min(total, Math.max(...move.beats) + 0.2) : total - Math.min(...move.beats))
    })
    spans.forEach((seconds, side) => {
      if (!seconds) return
      const wide = Math.min(right - left, seconds * view.scale)
      const x = side ? right - wide : left
      g.fillStyle = '#ffd60a'
      g.fillRect(x, top + 1, wide, 3)
      g.fillRect(side ? x : x + wide - 1, top + 1, 1, 9)
      if (wide <= 34) return
      // Lo que dura, junto al final de su raya; si cae sobre el nombre del clip (clips cortos), no se escribe: la raya
      // ya lo enseña.
      const text = `${seconds.toFixed(1)} s`
      const room = g.measureText(text).width
      const at = side ? x + 4 : x + wide - room - 4
      const name = names.get(clip.id)
      if (name && at < name[1] + 4 && at + room > name[0] - 4) return
      g.fillText(text, at, top + 11)
    })
  }

  const waveform = (media: Media | undefined, clip: edit.Clip, left: number, right: number, bottom: number, size: number) => {
    const peaks = media?.peaks
    if (!peaks) return
    const volume = clip.muted ? 1 : clip.volume
    const sample = (x: number) => Math.floor((media.info.videoStart + edit.sourceAt(clip, (x - left) / view.scale)) * 100)
    const first = Math.max(left, 0)
    const last = Math.min(right, view.width)
    if (last <= first) return
    g.beginPath()
    g.moveTo(first, bottom)
    for (let x = first; ; x += 1) {
      const at = Math.min(x, last)
      const from = sample(at)
      const to = Math.max(from + 1, sample(at + 1))
      let peak = 0
      for (let i = from; i < to && i < peaks.length; i++) if (peaks[i] > peak) peak = peaks[i]
      // Un poco realzado: así lo flojo también dibuja su silueta.
      const height = Math.min(size, (peak / 255) ** 0.75 * size * volume)
      g.lineTo(at, bottom - Math.max(1, height))
      if (at >= last) break
    }
    g.lineTo(last, bottom)
    g.closePath()
    g.fill()
  }

  /** La línea del volumen: fundidos y bajadas de la música. */
  const curve = (envelope: Envelope, left: number, top: number, size: number) => {
    if (!envelope.length) return
    g.beginPath()
    envelope.forEach(([time, gain], i) => {
      const x = left + time * view.scale
      const y = top + 3 + (1 - gain) * (size - 6)
      if (i) g.lineTo(x, y)
      else g.moveTo(x, y)
    })
    g.lineWidth = 1.2
    g.strokeStyle = 'rgb(255 255 255 / 0.75)'
    g.stroke()
  }

  /** Fundidos y puntos de volumen de un clip. */
  const shape = (clip: edit.Clip) =>
    combine(
      fades(edit.length(clip), clip.fadeIn, clip.fadeOut),
      pointsEnvelope(clip.points, clip.from, clip.to, edit.speedOf(clip)),
    )

  const dots = (clip: edit.Clip, left: number, top: number, size: number) => {
    // Los fotogramas clave, como rombos en el borde de arriba.
    for (const key of clip.keys ?? []) {
      if (key.at < clip.from - 0.02 || key.at > clip.to + 0.02) continue
      const x = left + edit.offsetOf(clip, key.at) * view.scale
      g.beginPath()
      g.moveTo(x, top + 2)
      g.lineTo(x + 4, top + 6)
      g.lineTo(x, top + 10)
      g.lineTo(x - 4, top + 6)
      g.closePath()
      g.fillStyle = '#ffd60a'
      g.fill()
    }
    // Las claves de las propiedades añadidas, como rombos celestes en el borde de abajo.
    const animated = [clip.title?.fxKeys, clip.title?.colorKeys, clip.title?.propKeys, clip.channels, clip.fxKeys].flatMap(
      (keys) => Object.values(keys ?? {}) as { keys: [number, unknown][] }[],
    )
    for (const track of animated)
      for (const [at] of track.keys) {
        if (at < clip.from - 0.02 || at > clip.to + 0.02) continue
        const x = left + edit.offsetOf(clip, at) * view.scale
        const y = top + size - 6
        g.beginPath()
        g.moveTo(x, y - 4)
        g.lineTo(x + 4, y)
        g.lineTo(x, y + 4)
        g.lineTo(x - 4, y)
        g.closePath()
        g.fillStyle = '#5ac8fa'
        g.fill()
      }
    for (const [source, gain] of clip.points ?? []) {
      if (source < clip.from || source > clip.to) continue
      g.beginPath()
      g.arc(left + edit.offsetOf(clip, source) * view.scale, top + 3 + (1 - gain) * (size - 6), 3.5, 0, Math.PI * 2)
      g.fillStyle = '#fff'
      g.fill()
    }
  }

  const filmstrip = (media: Media | undefined, clip: edit.Clip, left: number, right: number, top: number, size: number) => {
    const asset = media?.asset
    if (!asset || !(asset.media.videoConfig || asset.image)) return
    const tile = Math.max(20, (size * asset.media.width) / asset.media.height)
    // Cada casilla muestra el instante que empieza en ella.
    for (let x = left + Math.max(0, Math.floor(-left / tile)) * tile; x < Math.min(right, view.width); x += tile) {
      const bitmap = thumbnails.get(asset, edit.sourceAt(clip, (x - left) / view.scale))
      if (bitmap) g.drawImage(bitmap, x, top, tile, size)
    }
  }

  /** Textos, formas y gráficos se enseñan dibujados, repetidos a lo largo del clip. */
  const drawnstrip = (title: Title, left: number, right: number, top: number, size: number) => {
    const image = thumbnailOf(title, scene.frame)
    const tile = Math.max(20, (size * image.width) / image.height)
    for (let x = left + Math.max(0, Math.floor(-left / tile)) * tile; x < Math.min(right, view.width); x += tile + 1)
      g.drawImage(image, x, top, tile, size)
  }

  /** Un ojo: abierto si la cámara está encendida, tachado si no. */
  const eyeGlyph = (x: number, y: number, open: boolean) => {
    g.save()
    g.strokeStyle = open ? '#f2f2f4' : '#9a9aa2'
    g.fillStyle = g.strokeStyle
    g.lineWidth = 1.3
    g.beginPath()
    g.moveTo(x, y + 4.5)
    g.quadraticCurveTo(x + 6, y - 2.5, x + 12, y + 4.5)
    g.quadraticCurveTo(x + 6, y + 11.5, x, y + 4.5)
    g.stroke()
    g.beginPath()
    g.arc(x + 6, y + 4.5, 1.8, 0, Math.PI * 2)
    g.fill()
    if (!open) {
      g.beginPath()
      g.moveTo(x + 1, y + 10)
      g.lineTo(x + 11, y - 1)
      g.stroke()
    }
    g.restore()
  }
  /** Una cámara de cine pequeña. */
  const cameraGlyph = (x: number, y: number) => {
    g.save()
    g.fillStyle = '#9fe3f5'
    g.beginPath()
    g.roundRect(x, y + 1.5, 8.5, 7, 1.5)
    g.fill()
    g.beginPath()
    g.moveTo(x + 9.5, y + 5)
    g.lineTo(x + 13, y + 2.5)
    g.lineTo(x + 13, y + 7.5)
    g.closePath()
    g.fill()
    g.restore()
  }

  const box = (
    clip: edit.Clip,
    left: number,
    right: number,
    top: number,
    size: number,
    colors: ClipPaint,
    selected: boolean,
    paint: () => void,
  ) => {
    const w = Math.max(1, right - left)
    g.save()
    g.beginPath()
    g.rect(left, top, w, size)
    g.clip()
    g.fillStyle = scene.media(clip.mediaId)?.info.missing ? '#5a2a2a' : colors.fill
    g.fillRect(left, top, w, size)
    if (colors.sheen) {
      g.fillStyle = colors.sheen
      g.fillRect(left, top, w, size)
    }
    paint()
    if (w > 40) {
      const info = scene.media(clip.mediaId)?.info
      const layer = clip.mediaId === ADJUSTMENT
      const applied = [
        ...LAYER_FX.filter(([id]) => clip.fx?.[id] !== undefined).map(([, name]) => tr(name)),
        ...(clip.effects ?? []).map((e) => tr(nameOf(ALL_EFFECTS, e.id))),
        ...(clip.filter ? [tr(nameOf(FILTERS, clip.filter.id))] : []),
        ...(['in', 'out', 'combo'] as const).flatMap((slot) => (clip.motion?.[slot] ? [tr(moveName(slot, clip.motion[slot]!.id))] : [])),
        // Las de texto también se anotan: entrada, salida, bucle y cuántos animadores lleva.
        ...(clip.title
          ? [motionOf(clip.title.animIn)?.name, motionOf(clip.title.animOut)?.name, loopOf(clip.title.animLoop)?.name, clip.title.animators?.length ? `${clip.title.animators.length} animador${clip.title.animators.length > 1 ? 'es' : ''}` : undefined].flatMap((n) => (n ? [tr(n)] : []))
          : []),
      ]
      const cameraState = clip.cam ? ((clip as { hidden?: boolean }).hidden ? 'apagada' : runs.has(clip.id) ? 'activa' : 'tapada por otra') : ''
      const name = isBase(clip)
        ? clip.name ?? tr(clip.canvas === 0 ? 'Cola negra' : 'Fondo negro')
        : clip.inner
        ? clip.name ?? tr(`Compuesto · ${everyClip([...clip.inner.clips, ...clip.inner.items]).filter((c) => !c.inner && !isGap(c)).length} capas`)
        : clip.cam
        ? `${clip.name ?? tr('Cámara')} · ${tr(cameraState)}`
        : layer
        ? clip.name ?? `${tr('Capa de ajuste')}: ${applied.join(', ') || tr('vacía')}`
        : clip.title
          ? clip.name ?? (clip.title.graphic ? tr(graphicKind(clip.title.graphic.kind).name) + (clip.title.graphic.only?.length ? ` · ${tr(`parte ${clip.title.graphic.only[0] + 1}`)}` : '') : clip.title.shape ? tr(shapeName(clip.title.shape.kind)) : clip.title.text.replace(/\s+/g, ' '))
          : clip.name ?? (info?.missing ? tr(`Falta: ${info.name}`) : (info?.name ?? scene.nameOf?.(clip.mediaId) ?? ''))
      const speed = clip.curve ? ` · ${tr('curva')}` : edit.speedOf(clip) === 1 ? '' : ` · ${edit.speedOf(clip)}×`
      const sound = clip.title || layer || isBase(clip) ? '' : clip.muted ? ` · ${tr('silencio')}` : clip.volume !== 1 ? ` · ${Math.round(clip.volume * 100)} %` : ''
      const badge = speed + sound
      const label = `${name} · ${clock(edit.length(clip))}${badge}`
      // El nombre sigue a la vista aunque el principio de la capa haya quedado atrás.
      const from = Math.max(left, GUTTER)
      const seen = left + w - from
      // La cámara lleva su ojo (para encenderla y apagarla) y su dibujo antes del nombre.
      const lead = clip.cam ? 36 : 0
      if (seen > 30) {
        g.fillStyle = 'rgb(0 0 0 / 0.5)'
        const strip = Math.min(seen, g.measureText(label).width + 12 + lead)
        g.fillRect(from, top, strip, 15)
        names.set(clip.id, [from, from + strip])
        if (clip.cam) {
          eyeGlyph(from + 4, top + 3, !(clip as { hidden?: boolean }).hidden)
          cameraGlyph(from + 22, top + 3)
        }
        g.fillStyle = '#f2f2f4'
        g.fillText(label, from + 6 + lead, top + 8)
        // Lo que se tocó en el editor de texto, en una segunda línea: animaciones con sus ajustes, letra y aspecto.
        const touched = clip.title && size >= 34 ? touchedOf(clip) : []
        if (touched.length && seen > 70) {
          const words = tr(touched.map((t) => t.label).join(' · '))
          const room = seen - 12
          g.fillStyle = 'rgb(0 0 0 / 0.4)'
          g.fillRect(from, top + 15, Math.min(seen, g.measureText(words).width + 12), 13)
          g.fillStyle = 'rgb(255 255 255 / 0.82)'
          let shown = words
          while (shown.length > 3 && g.measureText(shown).width > room) shown = shown.slice(0, -2)
          g.fillText(shown === words ? words : `${shown.trimEnd()}…`, from + 6, top + 22)
        }
      }
    }
    g.restore()
    if (selected) {
      g.lineWidth = 2
      g.strokeStyle = '#ffd60a'
      g.strokeRect(left + 1, top + 1, Math.max(1, w - 2), size - 2)
    } else {
      // El borde derecho marca el corte con el siguiente.
      g.fillStyle = 'rgb(0 0 0 / 0.6)'
      g.fillRect(left + w - 1, top, 1, size)
      g.fillStyle = colors.line
      g.fillRect(left, top, w - 1, 1)
      g.fillRect(left, top + size - 1, w - 1, 1)
    }
  }

  const list = scene.clips
  const connected = scene.items
  const rows = scene.rows
  const selected = scene.selection
  g.font = `500 10.5px ${LETRA_INTERFAZ}`
  g.textBaseline = 'middle'

  // Regla. Con el timeline más estrecho que su columna de nombres la escala sale negativa y las marcas irían hacia
  // atrás sin acabar nunca: entonces no se dibujan.
  const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => s * view.scale >= 70) ?? 1200
  for (let t = Math.floor(view.scroll / step) * step; view.scale > 0 && view.x(t) < width; t += step) {
    const x = Math.round(view.x(t))
    g.fillStyle = ink.gapLine
    g.fillRect(x, RULER - 8, 1, 8)
    g.fillStyle = ink.gap
    // Con pasos de décimas, la suma de decimales no debe enseñar "0:01.10".
    const tenths = Math.round(t * 10)
    g.fillText(step < 1 ? `${clock(Math.floor(tenths / 10))}.${tenths % 10}` : clock(t), x + 4, RULER / 2)
  }

  // Fondo de cada pista, con una pista de uso en las vacías.
  g.fillStyle = ink.track
  g.fillRect(GUTTER, rows.main, width - GUTTER, MAIN)
  const mainTint = tagColor(tracks[0]?.color)
  if (mainTint) {
    g.globalAlpha = 0.16
    g.fillStyle = mainTint
    g.fillRect(GUTTER, rows.main, width - GUTTER, MAIN)
    g.globalAlpha = 1
  }
  for (const lane of rows.lanes) {
    g.fillStyle = ink.free
    g.fillRect(GUTTER, rows.top(lane), width - GUTTER, rowHeight(lane))
    const tint = tagColor(tracks[lane]?.color)
    if (tint) {
      g.globalAlpha = 0.16
      g.fillStyle = tint
      g.fillRect(GUTTER, rows.top(lane), width - GUTTER, rowHeight(lane))
      g.globalAlpha = 1
    }
    if (list.length && (lane === 1 || lane === -1) && !connected.some((i) => Math.sign(i.lane) === Math.sign(lane))) {
      g.fillStyle = ink.hint
      g.fillText(
        lane > 0
          ? tr('Arrastra aquí un video (desde la biblioteca o desde la pista principal)')
          : tr('Arrastra aquí música, efectos o el sonido de un video'),
        GUTTER + 12,
        rows.top(lane) + rowHeight(lane) / 2,
      )
    }
  }
  for (const { clip, start, end } of edit.place(list)) {
    const left = view.x(start)
    const right = view.x(end)
    if (right < 0 || left > width) continue
    const media = scene.media(clip.mediaId)
    // Un hueco no es un elemento: se ve el fondo de la pista. El fondo por defecto tampoco se dibuja:
    // está ahí para poder colocar cosas, pero no se ve en el timeline.
    if (isGap(clip) || isBase(clip)) continue
    const tint = tagColor(clip.tag)
    const colors = isBase(clip)
      ? { fill: '#101216', line: '#363a45' }
      : tint
        ? { fill: tint, line: tint }
        : { fill: '#223a5e', line: '#3d5a86' }
    box(clip, left, right, rows.main, MAIN, colors, selected.has(clip.id), () => {
      if (clip.inner) {
        // Se enseña la primera imagen que lleve dentro.
        const shownInside = everyClip([...clip.inner.clips, ...clip.inner.items]).find((c) => scene.media(c.mediaId)?.asset)
        if (shownInside) filmstrip(scene.media(shownInside.mediaId), shownInside, left, right, rows.main, FILM)
      } else filmstrip(media, clip, left, right, rows.main, FILM)
      g.fillStyle = clip.muted || tracks[0]?.muted ? '#4d586c' : '#7f9fca'
      waveform(media, clip, left, right, rows.main + MAIN - 1, WAVE - 2)
      curve(shape(clip), left, rows.main + FILM, WAVE)
      dots(clip, left, rows.main + FILM, WAVE)
    })
  }

  // Transiciones: una pieza sobre el corte, tan ancha como dura.
  for (const w of windows(list)) {
    const left = view.x(w.at)
    const wide = Math.max(14, w.duration * view.scale)
    const middle = view.x(w.at + w.duration / 2)
    const x = middle - wide / 2
    if (x + wide < 0 || left > width) continue
    const chosen = selected.has(w.to.clip.id)
    const y = rows.main + FILM / 2 - 9
    g.beginPath()
    g.rect(x, y, wide, 18)
    g.fillStyle = 'rgb(20 20 26 / 0.72)'
    g.fill()
    g.lineWidth = 1.2
    g.strokeStyle = chosen ? '#ffd60a' : 'rgb(255 255 255 / 0.65)'
    g.stroke()
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.moveTo(middle - 6, y + 4)
    g.lineTo(middle, y + 9)
    g.lineTo(middle - 6, y + 14)
    g.fill()
    g.beginPath()
    g.moveTo(middle + 6, y + 4)
    g.lineTo(middle, y + 9)
    g.lineTo(middle + 6, y + 14)
    g.fill()
  }

  runs = cameraRuns(connected.filter((i) => i.lane > 0 && !tracks[i.lane]?.hidden))
  // Las piezas (textos, formas y gráficos) llevan la marca y no un morado: grafito con el degradado holográfico, que
  // corre a lo ancho del timeline (cada pieza enseña su tramo). Las rayas van en los tonos claros, que se leen sobre
  // el grafito con los dos temas; el hilo cruza el fondo de las pistas y toma los del tema.
  const piece: ClipPaint = {
    fill: '#232329',
    line: holoPaint(g, true, GUTTER, 0, width, 0),
    wave: '#e4e4ea',
    sheen: holoPaint(g, true, GUTTER, 0, width, 0, 0.13),
    thread: holoPaint(g, dark, GUTTER, 0, width, 0),
  }
  // Pistas conectadas
  const sound = connected.some((i) => i.duck) ? (scene.sound?.() ?? null) : null
  for (const item of connected) {
    const left = view.x(item.at)
    const right = view.x(item.at + edit.length(item))
    if (right < 0 || left > width) continue
    const media = scene.media(item.mediaId)
    const top = rows.top(item.lane)
    const size = rowHeight(item.lane)
    const video = item.lane > 0
    const baseColors: ClipPaint = item.cam
      ? { fill: '#1d4a5c', line: '#3a93b0', wave: '#8fd6e8' }
      : item.mediaId === ADJUSTMENT
      ? { fill: '#7a2f5c', line: '#c0528f', wave: '#f0a6cd' }
      : item.title
      ? piece
      : video
      ? { fill: '#2b4468', line: '#4b6d9c', wave: '#8fb4e8' }
      : (media ? media.info.audioOnly : scene.audioOnly?.(item.mediaId))
        ? { fill: '#1f5c3b', line: '#2f8556', wave: '#6fdc9a' }
        : { fill: '#1c5160', line: '#2c7688', wave: '#67cbe0' }
    // El color propio de la tarjeta manda (sin el velo de la marca); la forma de onda se queda como estaba.
    const tint = tagColor(item.tag)
    const colors: ClipPaint = tint ? { fill: tint, line: tint, wave: baseColors.wave } : baseColors
    // Hilo que lo une a la principal.
    g.fillStyle = colors.thread ?? colors.line
    if (video) g.fillRect(Math.round(left) + 3, top + size, 1, rows.main - top - size)
    else g.fillRect(Math.round(left) + 3, rows.main + MAIN, 1, top - rows.main - MAIN)
    g.globalAlpha = item.hidden || tracks[item.lane]?.hidden ? 0.35 : 1
    box(item, left, right, top, size, colors, selected.has(item.id), () => {
      if (item.title) drawnstrip(item.title, left, right, top, size)
      else if (video) filmstrip(media, item, left, right, top, size)
      else {
        g.fillStyle = item.muted || tracks[item.lane]?.muted ? '#5b6270' : (colors.wave ?? '#8fb4e8')
        waveform(media, item, left, right, top + size - 1, size - 3)
      }
      // La música que baja con la voz muestra la curva que de verdad suena.
      const sounding =
        item.duck && sound?.extra.find((p) => p.at === item.at && p.from === item.from && p.mediaId === item.mediaId)
      curve(
        (sounding && sounding.envelope) || shape(item),
        left,
        top,
        size,
      )
      dots(item, left, top, size)
    })
    for (const [from, to] of item.cam ? (runs.get(item.id) ?? []) : []) {
      g.fillStyle = '#5ee0a0'
      g.fillRect(view.x(from), top + size - 4, Math.max(2, view.x(to) - view.x(from)), 3)
    }
    g.globalAlpha = 1
  }

  // Cuánto duran las animaciones de entrada y de salida de cada clip.
  for (const placed of edit.place(list)) animations(placed.clip, view.x(placed.start), view.x(placed.end), rows.main)
  for (const item of connected) animations(item, view.x(item.at), view.x(item.at + edit.length(item)), rows.top(item.lane))

  // Marcadores: bandera en la regla y línea fina hacia abajo.
  for (const [n, marker] of scene.markers.entries()) {
    const x = Math.round(view.x(marker.at))
    if (x < GUTTER || x > width) continue
    g.fillStyle = ink.marker
    g.beginPath()
    g.moveTo(x - 5, 2)
    g.lineTo(x + 5, 2)
    g.lineTo(x + 5, 10)
    g.lineTo(x, 15)
    g.lineTo(x - 5, 10)
    g.fill()
    g.fillRect(x, 15, 1, 7)
    g.fillStyle = ink.markerFill
    g.fillRect(x, RULER, 1, total - RULER)
    g.fillStyle = ink.markerText
    // El nombre solo si cabe antes de la marca siguiente: si no, se enciman.
    const next = scene.markers[n + 1]
    if (!next || view.x(next.at) - x > g.measureText(marker.name).width + 18) g.fillText(marker.name, x + 8, 8)
  }

  // Pistas bloqueadas: rayadas, para que se note que no responden.
  for (const [key, track] of Object.entries(tracks)) {
    const lane = Number(key)
    if (!track.locked || (lane !== 0 && !rows.lanes.includes(lane))) continue
    const top = lane === 0 ? rows.main : rows.top(lane)
    const size = lane === 0 ? MAIN : rowHeight(lane)
    g.save()
    g.beginPath()
    g.rect(GUTTER, top, width - GUTTER, size)
    g.clip()
    g.fillStyle = ink.veil
    g.fillRect(GUTTER, top, width - GUTTER, size)
    g.strokeStyle = ink.veilLine
    g.lineWidth = 1
    g.beginPath()
    for (let x = GUTTER - size; x < width; x += 12) {
      g.moveTo(x, top + size)
      g.lineTo(x + size, top)
    }
    g.stroke()
    g.restore()
  }

  // Marcas de entrada y salida
  if (scene.markIn !== null || scene.markOut !== null) {
    const a = view.x(scene.markIn ?? 0)
    const b = view.x(scene.markOut ?? edit.duration(list))
    g.fillStyle = ink.markFill
    g.fillRect(a, 0, b - a, total)
    g.fillStyle = ink.mark
    g.fillRect(a, 0, 2, total)
    g.fillRect(b - 2, 0, 2, total)
  }

  // Lo prerenderizado, como una raya verde al pie de la regla.
  for (const [a, b] of scene.cached ?? []) {
    g.fillStyle = '#30b85a'
    g.fillRect(view.x(a), RULER - 3, (b - a) * view.scale, 3)
  }

  overlays?.(ink)

  // Nombres de las pistas, por encima de lo que se desplaza.
  g.fillStyle = ink.gutter
  g.fillRect(0, 0, GUTTER, total)
  g.fillStyle = ink.edge
  g.fillRect(GUTTER - 1, 0, 1, total)
  const label = (text: string, color: string | CanvasGradient, top: number, size: number) => {
    g.fillStyle = color
    g.fillRect(8, top + size / 2 - 7, 3, 14)
    g.fillStyle = ink.label
    g.fillText(text, 18, top + size / 2)
  }
  // La principal lleva el degradado de la marca, salvo que tenga su color.
  label(tracks[0]?.name ?? tr(namedTrack(tracks, 0)), tagColor(tracks[0]?.color) ?? holoPaint(g, dark, 0, rows.main + MAIN / 2 - 7, 0, rows.main + MAIN / 2 + 7), rows.main, MAIN)
  for (const lane of rows.lanes) {
    const name = tracks[lane]?.name ?? tr(namedTrack(tracks, lane))
    // La separación entre pistas ayuda a saber dónde soltar.
    label(name, tagColor(tracks[lane]?.color) ?? (lane > 0 ? ink.videoLabel : ink.audioLabel), rows.top(lane), rowHeight(lane))
  }

  // Centrado en las pistas, no en todo el lienzo: en un timeline estrecho (el del agente) no pisa los nombres.
  if (!list.length) {
    g.fillStyle = ink.ruler
    g.textAlign = 'center'
    g.fillText(tr('El timeline está vacío'), GUTTER + (width - GUTTER) / 2, rows.main + MAIN / 2)
    g.textAlign = 'start'
  }
}
