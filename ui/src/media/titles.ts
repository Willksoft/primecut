/**
 * Dibuja los textos como imágenes transparentes del tamaño del cuadro. La vista
 * previa y la exportación usan este mismo dibujo, así salen idénticos.
 */
import { adaptFor } from '../model/material'
import { poseAt as poseAt2, STILL, type Keyframe, type KeyEase } from '../model/keyframes'
import { applyMaterial } from './material'
import { filterOf, hasLayerFx, type LayerFx } from '../model/layerfx'
import { isKeyed, titleAt } from '../model/fxanim'
import { finestUnit, looksOf, UNIT_ORDER, windowOf, type Structure } from '../model/textlayers'
import { filmGraphic } from './camera'
import { poseAt, posing } from '../model/poses'
import { combine, loopOf, moving, ownMoves, REST, scrambled, type State, type Unit } from '../model/anim'
import type { Size } from '../model/compose'
import { graphicClock, isBackground } from '../model/graphics'
import { glassShapes } from './graphics'
import { drawGlassMask } from './kit'
import { drawShape } from './shapes'
import { drawMask } from './mask'
import { alVolverGrafica } from './grafica.ts'
import { drop, tidy } from './tidy'
import { hasPerspective } from '../model/perspective'
import { inPerspective, regionOf, type Region } from './perspective'
import { familyOf, type Title } from '../model/title'
import { spacedWords } from '../model/spaces'
import { completo, faltanHtml } from './htmllayer'

const FONT = '"Inter Variable", Inter, "Segoe UI", sans-serif'
/** Cuántos dibujos se guardan, y cuántos píxeles entre todos (unos 400 MB): en 4K caben menos. */
const KEPT = 24
const KEPT_PIXELS = 48 * 1920 * 1080
const SOFT = 'rgb(0 0 0 / 0.55)'

const cache = new Map<string, ImageBitmap>()
alVolverGrafica(() => cache.clear())

/** Con la letra ya cargada se vuelve a dibujar lo que salió con la de reserva. */
export const fontsReady = Promise.all([document.fonts.load(`500 40px ${FONT}`), document.fonts.load(`700 40px ${FONT}`)])
  .catch(() => [])
  .then(() => cache.clear())

/** Instante dentro del clip de texto, para dibujar sus animaciones. */
export interface Moment {
  time: number
  length: number
}

/** El instante solo cuenta cuando el texto se está moviendo; si no, es el mismo dibujo. */
const stillOr = (title: Title, moment: Moment | undefined): Moment | undefined => {
  // Un gráfico quieto ya da siempre el mismo instante: así no se repiten cuadros.
  if (title.graphic) {
    // Mientras entra o sale, cada instante es un dibujo distinto aunque por dentro esté quieto.
    if (moment && (posing(title.graphic, moment.time, moment.length) || ownMoves(title, moment.time, moment.length))) return moment
    return { time: graphicClock(title, moment?.time ?? 3), length: 0 }
  }
  return moment && moving(title, moment.time, moment.length) ? moment : undefined
}

export function titleKey(title: Title, size: Size, moment?: Moment): string {
  const live = stillOr(title, moment)
  // Lo animado cambia el dibujo aunque el título guardado sea el mismo.
  const changing = isKeyed(title) ? [now(title, moment)] : []
  return JSON.stringify([title, size.width, size.height, ...(live ? [live.time.toFixed(3), live.length.toFixed(3)] : []), ...changing])
}

/** El texto con las mayúsculas y minúsculas pedidas. */
function cased(title: Title): string {
  if (title.uppercase) return title.text.toLocaleUpperCase('es')
  if (title.textCase === 'lower') return title.text.toLocaleLowerCase('es')
  if (title.textCase === 'capitalize') return title.text.toLocaleLowerCase('es').replace(/(^|\s)(\S)/g, (_, space: string, letter: string) => space + letter.toLocaleUpperCase('es'))
  return title.text
}

const DIGIT = /[0-9]/

/** Lo que avanza un trozo de texto. Con cifras de ancho fijo (`cell`, en puntos), cada cifra mide su hueco. */
function measurer(g: OffscreenCanvasRenderingContext2D, cell: number): (text: string) => number {
  if (!cell) return (text) => g.measureText(text).width
  return (text) =>
    DIGIT.test(text)
      ? text.split(/([0-9])/).reduce((sum, part) => sum + (!part ? 0 : DIGIT.test(part) ? cell : g.measureText(part).width), 0)
      : g.measureText(text).width
}

/** Lo que se escribe de un trozo: con cifras de ancho fijo, cada cifra va aparte, centrada en su hueco. */
function figured(g: OffscreenCanvasRenderingContext2D, run: Run, cell: number): Run[] {
  if (!cell || !DIGIT.test(run.text)) return [run]
  const out: Run[] = []
  let x = run.x
  for (const part of run.text.split(/([0-9])/)) {
    if (!part) continue
    const own = g.measureText(part).width
    if (DIGIT.test(part)) {
      out.push({ text: part, x: x + (cell - own) / 2, y: run.y })
      x += cell
    } else {
      out.push({ ...run, text: part, x })
      // En una línea justificada los espacios se abren: el trozo avanza también eso.
      x += own + (run.gap ?? 0) * (part.match(/\s/g)?.length ?? 0)
    }
  }
  return out
}

/** Parte el texto en líneas que quepan, con los espacios seguidos que lleve (un rótulo monoespaciado los usa). */
function wrap(text: string, width: number, measure: (text: string) => number): string[] {
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = []
    let line = ''
    for (const { space, word } of spacedWords(paragraph)) {
      const next = line ? `${line}${space}${word}` : word
      if (line && measure(next) > width) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
    return lines
  })
}

/** Un trozo de texto con su esquina izquierda y su línea media; `gap`, lo que se abre cada espacio al justificar. */
interface Run {
  text: string
  x: number
  y: number
  gap?: number
}

/** Una pieza que se mueve por su cuenta: una letra, una palabra, una línea o todo. */
interface Piece {
  /** Trozos de texto que la forman. */
  runs: Run[]
  cx: number
  cy: number
  width: number
  height: number
  /** Cuál es, contando todas las líneas, palabras y letras del texto. */
  line: number
  word: number
  char: number
}

interface Layout {
  lines: { text: string; x: number; y: number; width: number; gap?: number }[]
  left: number
  top: number
  width: number
  height: number
}

function pieces(layout: Layout, unit: Unit, step: number, measure: (text: string) => number): Piece[] {
  const piece = (runs: Piece['runs'], x: number, width: number, y: number, line: number, word: number, char: number): Piece => ({
    runs,
    cx: x + width / 2,
    cy: y,
    width,
    height: step,
    line,
    word,
    char,
  })
  if (unit === 'all')
    return [
      {
        runs: layout.lines.map(({ text, x, y, gap }) => ({ text, x, y, gap })),
        cx: layout.left + layout.width / 2,
        cy: layout.top + layout.height / 2,
        width: layout.width,
        height: layout.height,
        line: 0,
        word: 0,
        char: 0,
      },
    ]
  let words = 0
  let chars = 0
  return layout.lines.flatMap((line, row) => {
    if (unit === 'line') return [piece([{ text: line.text, x: line.x, y: line.y, gap: line.gap }], line.x, line.width, line.y, row, 0, 0)]
    // Una línea justificada abre `gap` más en cada espacio: las palabras y las letras cuentan los espacios de antes.
    const opened = (text: string) => (line.gap ?? 0) * (text.match(/\s/g)?.length ?? 0)
    // Las palabras y, dentro de cada una, sus letras: así cada letra sabe de qué palabra es.
    const parts = line.text.split(/(\s+)/)
    let before = ''
    return parts.flatMap((part) => {
      const start = before
      before += part
      if (!part.trim()) return []
      const word = words++
      // Se mide el texto de antes entero: así se respeta el espacio entre pares de letras.
      const x = line.x + measure(start) + opened(start)
      const width = line.x + measure(before) + opened(before) - x
      if (unit === 'word') return [piece([{ text: part, x, y: line.y }], x, width, line.y, row, word, 0)]
      let inside = start
      return Array.from(part).map((letter) => {
        const lx = line.x + measure(inside) + opened(inside)
        inside += letter
        return piece([{ text: letter, x: lx, y: line.y }], lx, line.x + measure(inside) + opened(inside) - lx, line.y, row, word, chars++)
      })
    })
  })
}

/** Rayas de velocidad detrás de un trozo: afiladas hacia fuera, más largas por la izquierda. */
function speedLines(g: OffscreenCanvasRenderingContext2D, color: string, x: number, y: number, wide: number, pixels: number): void {
  const clear = `${color.slice(0, 7)}00`
  // [altura, de dónde sale, hasta dónde llega, grosor], en altos de letra desde el borde del texto.
  const streaks: [number, number, number, number][] = [
    [-0.27, -0.95, 0.5, 0.032],
    [-0.08, -0.62, 0.9, 0.02],
    [0.13, -1.15, 0.7, 0.042],
    [0.29, -0.7, 1.1, 0.024],
  ]
  const alpha = g.globalAlpha
  for (const [dy, from, reach, thick] of streaks) {
    const start = x + from * pixels
    const end = start + reach * pixels
    const left = g.createLinearGradient(start, 0, end, 0)
    left.addColorStop(0, clear)
    left.addColorStop(1, color)
    g.fillStyle = left
    g.fillRect(start, y + dy * pixels, end - start, thick * pixels)
    const tail = x + wide - 0.2 * pixels
    const far = tail + (0.35 - from * 0.25) * pixels
    const right = g.createLinearGradient(tail, 0, far, 0)
    right.addColorStop(0, color)
    right.addColorStop(1, clear)
    g.globalAlpha = alpha * 0.7
    g.fillStyle = right
    g.fillRect(tail, y + (dy + 0.06) * pixels, far - tail, thick * pixels * 0.8)
    g.globalAlpha = alpha
  }
}

/** El marco de «texto seleccionado»: un rectángulo fino con un punto en cada esquina. */
function selectionBox(g: OffscreenCanvasRenderingContext2D, color: string, x: number, y: number, wide: number, pixels: number): void {
  const left = x - pixels * 0.28
  const right = x + wide + pixels * 0.28
  const top = y - pixels * 0.7
  const bottom = y + pixels * 0.68
  g.strokeStyle = color
  g.lineWidth = Math.max(1, pixels * 0.035)
  g.strokeRect(left, top, right - left, bottom - top)
  g.fillStyle = color
  for (const [cx, cy] of [[left, top], [right, top], [left, bottom], [right, bottom]]) {
    g.beginPath()
    g.arc(cx, cy, pixels * 0.085, 0, Math.PI * 2)
    g.fill()
  }
}

/**
 * Los trozos de una pieza con todo su estilo: caja aparte, resplandor, sombra, contorno y relleno. `cell`: el hueco de
 * cada cifra si van de ancho fijo (las letras se escriben por trozos; lo de alrededor, como un solo trozo).
 */
function paint(g: OffscreenCanvasRenderingContext2D, title: Title, runs: Piece['runs'], pixels: number, cell = 0): void {
  const spacing = g.wordSpacing
  const measure = measurer(g, cell)
  /** Cada trozo con su ancho; con `letters`, partido como se escribe, y con el trozo entero al lado. */
  const write = (draw: (text: string, x: number, y: number, wide: number, whole: { x: number; wide: number }) => void, letters = false) =>
    runs.forEach((r) => {
      const parts = letters ? figured(g, r, cell) : [r]
      // Una línea justificada reparte lo que le falta entre sus espacios.
      if (r.gap) g.wordSpacing = `${parseFloat(spacing) + r.gap}px`
      const whole = { x: r.x, wide: measure(r.text) }
      for (const p of parts) draw(p.text, p.x, p.y, p === r ? whole.wide : measure(p.text), whole)
      if (r.gap) g.wordSpacing = spacing
    })
  const shadow = (color: string, blur: number, offset: number) => {
    g.shadowColor = color
    g.shadowBlur = blur
    g.shadowOffsetX = 0
    g.shadowOffsetY = offset
  }
  g.shadowColor = 'transparent'
  if (title.mark && title.markShape === 'speed') {
    write((_, x, y, wide) => speedLines(g, title.mark!, x, y, wide, pixels))
  } else if (title.mark && title.markShape === 'select') {
    write((_, x, y, wide) => selectionBox(g, title.mark!, x, y, wide, pixels))
  } else if (title.mark) {
    // La franja va detrás de cada trozo, a su ancho.
    g.fillStyle = title.mark
    write((_, x, y, wide) => {
      const shape = title.markShape ?? 'block'
      const [top, tall, extra] =
        shape === 'half' ? [0.02, 0.52, 0.1] : shape === 'under' ? [0.5, 0.14, 0.02] : shape === 'strike' ? [-0.03, 0.12, 0.08] : [-0.6, 1.2, shape === 'pill' ? 0.4 : 0.16]
      if (shape === 'strike') return
      g.beginPath()
      g.roundRect(x - pixels * extra, y + pixels * top, wide + pixels * extra * 2, pixels * tall, shape === 'pill' ? pixels * tall : pixels * 0.06)
      g.fill()
    })
  }
  if (title.echo) {
    g.fillStyle = title.echo
    const alpha = g.globalAlpha
    for (let k = 3; k >= 1; k--) {
      g.globalAlpha = alpha * (0.75 - k * 0.18)
      write((text, x, y) => g.fillText(text, x, y + pixels * 0.2 * k), true)
    }
    g.globalAlpha = alpha
  }
  if (title.extrude) {
    g.fillStyle = title.extrude
    const depth = pixels * (title.extrudeDepth ?? 0.14)
    const steps = Math.max(2, Math.min(40, Math.ceil(depth / 2)))
    for (let k = steps; k >= 1; k--) write((text, x, y) => g.fillText(text, x + (depth * k) / steps, y + (depth * k) / steps), true)
  }
  if (title.glow) {
    // Dos pasadas: una sola se ve floja sobre un fondo claro.
    shadow(title.glow, pixels * 0.45, 0)
    g.fillStyle = title.glow
    write((t, x, y) => g.fillText(t, x, y), true)
    write((t, x, y) => g.fillText(t, x, y), true)
    g.shadowColor = 'transparent'
  } else if (title.drop) {
    g.fillStyle = title.drop
    write((t, x, y) => g.fillText(t, x + pixels * 0.09, y + pixels * 0.09), true)
  }
  if (title.outline2) {
    g.strokeStyle = title.outline2
    g.lineWidth = pixels * ((title.outlineWidth ?? 0.1) * 2 + 0.14)
    g.lineJoin = 'round'
    write((text, x, y) => g.strokeText(text, x, y), true)
  }
  if (title.outline) {
    g.strokeStyle = title.outline
    // La mitad del trazo queda bajo la letra.
    g.lineWidth = pixels * (title.outlineWidth ?? 0.1) * 2
    g.lineJoin = 'round'
    g.shadowColor = 'transparent'
    write((t, x, y) => g.strokeText(t, x, y), true)
    // Sin relleno: se borra el interior para que quede solo el contorno.
    if (title.color === '#00000000') {
      g.globalCompositeOperation = 'destination-out'
      g.fillStyle = '#000'
      write((t, x, y) => g.fillText(t, x, y), true)
      g.globalCompositeOperation = 'source-over'
    }
  }
  const bare = !title.flat && !title.box && !title.glow && !title.drop && !title.outline && !title.extrude && !title.mark && !title.echo
  if (bare) shadow(SOFT, pixels * 0.18, pixels * 0.05)
  else g.shadowColor = 'transparent'
  g.fillStyle = title.color
  write((text, x, y, _, whole) => {
    if (title.gradient && title.gradient.length > 1) {
      // De arriba abajo de cada línea: así vale igual letra a letra que todo junto.
      const turn = ((title.gradientAngle ?? 0) * Math.PI) / 180
      const reach = pixels * 0.45
      // El ángulo gira la línea del degradado alrededor del centro de la línea de texto; a lo ancho, abarca la pieza.
      const along = Math.abs(Math.sin(turn)) > 0.01 ? Math.max(reach, whole.wide / 2) : reach
      const dx = Math.sin(turn) * along
      const dy = Math.cos(turn) * along
      const cx = whole.x + whole.wide / 2
      const fill = g.createLinearGradient(cx - dx, y - dy, cx + dx, y + dy)
      title.gradient.forEach((color, i) => fill.addColorStop(i / (title.gradient!.length - 1), color))
      g.fillStyle = fill
    }
    g.fillText(text, x, y)
  }, true)
  g.shadowColor = 'transparent'
  // Subrayado y tachado: una línea del color de la letra por cada trozo.
  if (title.underline || title.strike) {
    g.fillStyle = title.gradient?.[0] ?? title.color
    const thick = Math.max(1, pixels * (title.bold || (title.weight ?? 0) >= 600 ? 0.075 : 0.055))
    write((_, x, y, wide) => {
      if (title.underline) g.fillRect(x, y + pixels * 0.42, wide, thick)
      if (title.strike) g.fillRect(x, y - thick / 2 - pixels * 0.02, wide, thick)
    })
  }
  if (title.mark && title.markShape === 'strike') {
    g.fillStyle = title.mark
    write((_, x, y, wide) => g.fillRect(x - pixels * 0.08, y - pixels * 0.03, wide + pixels * 0.16, pixels * 0.12))
  }
}

/** Una capa de movimiento: el cambio y el trozo de texto alrededor de cuyo centro se hace. */
interface Layer {
  state: State
  piece: Piece
}

/** Dibuja algo desplazado, girado, escalado, desenfocado o asomando, capa dentro de capa, cada una alrededor de su centro. */
function placed(g: OffscreenCanvasRenderingContext2D, layers: Layer[], pixels: number, draw: () => void, anchor?: Title['anchor']): void {
  // El punto de anclaje: la esquina, el borde o el centro de cada pieza, alrededor del que gira y crece.
  const ax = anchor ? (anchor.endsWith('left') || anchor === 'left' ? -1 : anchor.endsWith('right') || anchor === 'right' ? 1 : 0) : 0
  const ay = anchor ? (anchor.startsWith('top') ? -1 : anchor.startsWith('bottom') ? 1 : 0) : 0
  let alpha = 1
  let blur = 0
  for (const { state } of layers) {
    if (state.alpha <= 0.002 || state.scale <= 0.001 || (state.wipe ?? 1) <= 0 || (state.rise ?? 1) <= 0) return
    alpha *= Math.min(1, state.alpha)
    blur += state.blur
  }
  g.save()
  g.globalAlpha = alpha
  if (blur > 0.004) g.filter = `blur(${(blur * pixels).toFixed(2)}px)`
  const margin = pixels * 0.6
  for (const { state, piece } of layers) {
    if (state.wipe !== undefined && state.wipe < 1) {
      g.beginPath()
      g.rect(piece.cx - piece.width / 2 - margin, 0, (piece.width + margin * 2) * state.wipe, g.canvas.height)
      g.clip()
    }
    let rise = 0
    if (state.rise !== undefined && state.rise < 1) {
      // Sube desde detrás de su propio borde de abajo.
      g.beginPath()
      g.rect(0, piece.cy - piece.height / 2 - margin, g.canvas.width, piece.height + margin)
      g.clip()
      rise = (1 - state.rise) * piece.height
    }
    const px = piece.cx + (ax * piece.width) / 2
    const py = piece.cy + (ay * piece.height) / 2
    g.translate(px + state.x * pixels, py + state.y * pixels + rise)
    g.rotate(state.rotate)
    if (state.skew) g.transform(1, 0, Math.tan(state.skew), 1, 0, 0)
    g.scale(state.scale * state.stretch, state.scale * state.tall)
    g.translate(-px, -py)
  }
  draw()
  g.restore()
}

const regions = new Map<string, Region>()
/** Dónde está la pieza: se mira una vez en varios instantes, para que la perspectiva no baile. */
function placeOf(title: Title, size: Size): Region {
  const { perspective: _, ...plain } = title
  const small = { width: 192, height: Math.max(2, Math.round((192 * size.height) / size.width / 2) * 2) }
  const key = JSON.stringify([plain, small.height])
  let found = regions.get(key)
  if (!found) {
    found = regionOf([0.5, 1.4, 2.6, 4, 5.5].map((time) => drawFlat(plain, small, { time, length: 6 })))
    if (regions.size > 60) regions.clear()
    regions.set(key, found)
  }
  return found
}

/** Con perspectiva ajustada, el plano deformado; si no, tal cual. */
function tilted(canvas: OffscreenCanvas, title: Title, size: Size): OffscreenCanvas {
  return hasPerspective(title.perspective) ? inPerspective(canvas, title, placeOf(title, size)) : canvas
}

/** Una capa dibujada, puesta como digan sus claves en ese momento, sobre su propio centro. */
function posed(g: OffscreenCanvasRenderingContext2D, title: Title, size: Size, time: number, keys: Keyframe[] | undefined, ease: KeyEase | undefined, drawn: OffscreenCanvas): void {
  const pose = keys?.length ? poseAt2(keys, time, ease) : STILL
  const x = title.x * size.width
  const y = title.y * size.height
  g.save()
  g.globalAlpha = pose.opacity
  g.translate(x + pose.x * size.width, y + pose.y * size.height)
  g.rotate((pose.rotate * Math.PI) / 180)
  g.scale(pose.zoom, pose.zoom)
  g.drawImage(drawn, -x, -y, size.width, size.height)
  g.restore()
}

/** La capa recortada por otra: cada una con su movimiento, y solo queda lo que coincide (o lo que no). */
function cut(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  const { cutout, ...plain } = title
  const time = at?.time ?? 0
  const other = cutout!.offset + time
  const mine = drawTitle(plain, size, at)
  const theirs = drawTitle(cutout!.title, size, { time: Math.max(0, other), length: cutout!.length })
  const stencil = new OffscreenCanvas(size.width, size.height)
  // Fuera de su duración la otra capa no está: no recorta nada que enseñar.
  if (other >= -0.001 && other <= cutout!.length + 0.001)
    posed(stencil.getContext('2d')!, cutout!.title, size, other, cutout!.keys, cutout!.ease, theirs)
  const out = new OffscreenCanvas(size.width, size.height)
  const g = out.getContext('2d')!
  posed(g, plain, size, time + (title.fxShift ?? 0), cutout!.own?.keys, cutout!.own?.ease, mine)
  if (cutout!.luma) lumaToAlpha(stencil)
  if (cutout!.mode) {
    // Unir o excluir: la silueta de la otra entra con el color de esta, como si fueran un solo trazado.
    const tinted = new OffscreenCanvas(size.width, size.height)
    const t = tinted.getContext('2d')!
    t.drawImage(stencil, 0, 0)
    t.globalCompositeOperation = 'source-in'
    t.fillStyle = plain.color || '#ffffff'
    t.fillRect(0, 0, size.width, size.height)
    g.globalCompositeOperation = cutout!.mode === 'unir' ? 'source-over' : 'xor'
    g.drawImage(tinted, 0, 0)
    for (const used of [mine, theirs, stencil, tinted]) drop(used)
    return out
  }
  g.globalCompositeOperation = cutout!.invert ? 'destination-out' : 'destination-in'
  g.drawImage(stencil, 0, 0)
  for (const used of [mine, theirs, stencil]) drop(used)
  return out
}

/** Recorte por luminosidad: cada píxel pasa a ser tan opaco como claro era (y como opaco ya fuese). */
function lumaToAlpha(canvas: OffscreenCanvas): void {
  const g = canvas.getContext('2d')!
  const image = g.getImageData(0, 0, canvas.width, canvas.height)
  const d = image.data
  for (let i = 0; i < d.length; i += 4) {
    const luma = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    d[i + 3] = Math.round((luma * d[i + 3]) / 255)
    d[i] = d[i + 1] = d[i + 2] = 255
  }
  g.putImageData(image, 0, 0)
}

/** La máscara animada de la capa, sobre el dibujo ya hecho. */
function clipped(canvas: OffscreenCanvas, title: Title, at: Moment | undefined): OffscreenCanvas {
  if (!title.clipMask) return canvas
  const mask = now(title, at).clipMask!.mask
  const stencil = new OffscreenCanvas(canvas.width, canvas.height)
  drawMask(stencil.getContext('2d')!, mask, canvas.width, canvas.height)
  const out = new OffscreenCanvas(canvas.width, canvas.height)
  const g = out.getContext('2d')!
  g.drawImage(canvas, 0, 0)
  g.globalCompositeOperation = 'destination-in'
  g.drawImage(stencil, 0, 0)
  drop(stencil)
  drop(canvas)
  return out
}

export function drawTitle(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  return clipped(wholeTitle(title, size, at), title, at)
}

function wholeTitle(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  if (title.cutout) return cut(title, size, at)
  const seen = now(title, at)
  let canvas = drawFlat(seen.material ? silhouette(seen) : seen, size, at)
  // Cada paso puede dar otro lienzo: el de antes ya no hace falta y, en 4K, son 33 MB cada uno.
  const step = (next: OffscreenCanvas) => {
    drop(canvas, next)
    canvas = next
  }
  if (seen.material) step(applyMaterial(canvas, { ...seen.material, adapt: adaptFor(seen.material, seen.shape?.kind) }, (at?.time ?? 3) + (seen.fxShift ?? 0)))
  step(blocked(canvas, seen, size, at))
  step(tilted(canvas, seen, size))
  step(filtered(canvas, seen.fx))
  return canvas
}

/**
 * Una forma o una pieza no tiene letras, pero también puede entrar, salir y repetirse como un texto: lo hace
 * entera, como un solo bloque, alrededor de su centro.
 */
function blocked(canvas: OffscreenCanvas, title: Title, size: Size, at: Moment | undefined): OffscreenCanvas {
  if (!title.shape && !title.graphic) return canvas
  const animators = title.animators ?? []
  if (!title.animIn && !title.animOut && !title.animLoop && !title.animEmphasis && !animators.length) return canvas
  const moment = at && ownMoves(title, at.time, at.length) ? at : undefined
  if (!moment && !animators.length) return canvas
  const structure: Structure = { unit: 'all', count: { all: 1, line: 1, word: 1, char: 1 }, of: [{ line: 0, word: 0, char: 0 }] }
  const looks = looksOf(title, moment, structure, (at?.time ?? 0) + (title.fxShift ?? 0), true)
  const layers = looks.pieces[0]?.layers ?? []
  if (!layers.length) return canvas
  const pixels = Math.max(8, 0.08 * Math.min(size.height, size.width * 1.2))
  const piece: Piece = { runs: [], cx: size.width / 2, cy: title.y * size.height, width: size.width, height: size.height * 0.25, line: 0, word: 0, char: 0 }
  const out = new OffscreenCanvas(canvas.width, canvas.height)
  const g = out.getContext('2d')!
  // Gira y crece alrededor del centro de la capa, que es donde está puesta.
  const centre: Piece = { ...piece, cx: title.x * size.width }
  placed(g, layers.map((layer) => ({ state: layer.state, piece: centre })), pixels, () => g.drawImage(canvas, 0, 0))
  return out
}

/** La capa en blanco y sin adornos: de su recorte sale el material. */
const silhouette = (title: Title): Title => ({
  ...title,
  material: undefined,
  color: '#ffffff',
  flat: true,
  box: false,
  glow: undefined,
  drop: undefined,
  gradient: undefined,
  extrude: undefined,
  echo: undefined,
  outline2: undefined,
  mark: undefined,
  outline: title.outline ? '#ffffff' : undefined,
  ...(title.shape ? { shape: { ...title.shape, color2: undefined, color3: undefined, paint: undefined, shadow: undefined, photo: undefined } } : {}),
})

/** Por dónde desenfoca una forma o un texto: su silueta, con la caja si la tiene. */
function backdropMask(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  const seen = now(title, at)
  const white = silhouette(seen)
  return tilted(blocked(drawFlat(seen.box && !seen.shape ? { ...white, box: true, boxColor: '#ffffff', boxOpacity: 1 } : white, size, at), seen, size, at), seen, size)
}

/** El recorte de una capa con material, para ver a través de ella. */
export function materialMask(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  const seen = now(title, at)
  return tilted(blocked(drawFlat(silhouette(seen), size, at), seen, size, at), seen, size)
}

/** La capa en ese instante; sin instante (una miniatura), como al tercer segundo. */
const now = (title: Title, at: Moment | undefined) => titleAt(title, (at?.time ?? 3) + (title.fxShift ?? 0))

/** Resplandor, desenfoque y demás propiedades añadidas, sobre la capa ya dibujada. */
function filtered(canvas: OffscreenCanvas, fx: LayerFx | undefined): OffscreenCanvas {
  if (!hasLayerFx(fx)) return canvas
  const out = new OffscreenCanvas(canvas.width, canvas.height)
  const g = out.getContext('2d')!
  g.filter = filterOf(fx!, canvas.height)
  g.drawImage(canvas, 0, 0)
  return out
}

/**
 * La letra de un texto y dónde cae su bloque en un cuadro de ese tamaño; deja la letra puesta en `g`. Lo usan el
 * dibujo y la escritura sobre el visor, que así caen en el mismo sitio.
 */
export function textBlock(g: OffscreenCanvasRenderingContext2D, title: Title, size: Size) {
  // El texto no crece sin límite en cuadros verticales: manda el lado corto. Sin un mínimo fijo en píxeles: un texto
  // pequeño (las pestañas de una web, un pie de foto) tiene que medir lo mismo en la vista, a 720 y a 1080.
  const pixels = Math.max(0.5, title.size * Math.min(size.height, size.width * 1.2))
  const weight = title.weight ? Math.max(100, Math.min(900, Math.round(title.weight / 100) * 100)) : title.bold ? 700 : 500
  g.font = `${title.italic ? 'italic ' : ''}${weight} ${pixels}px ${familyOf(title)}`
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  g.letterSpacing = `${(title.spacing ?? 0) * pixels}px`
  g.wordSpacing = `${(title.wordSpacing ?? 0) * pixels}px`
  // El hueco de cada cifra de ancho fijo lleva también el espaciado de después, como cualquier letra.
  const cell = title.figures ? (title.figures + (title.spacing ?? 0)) * pixels : 0
  const measure = measurer(g, cell)
  const limit = size.width * Math.max(0.2, Math.min(0.98, title.blockWidth ?? 0.9))
  const text = cased(title)
  const wrapped = text.split(/\r?\n/).flatMap((paragraph) => wrap(paragraph, limit, measure).map((line, i, all) => ({ line, last: i === all.length - 1 })))
  const texts = wrapped.map((w) => w.line)
  const step = pixels * (title.leading ?? 1.25)
  const widths = texts.map(measure)
  const width = Math.max(...widths, 1)
  const height = step * texts.length
  const pad = pixels * 0.4
  // Sujeto por un borde, crece hacia el otro; si no, centrado en x. El bloque nunca se sale del cuadro.
  const start = title.x * size.width - (title.pin === 'left' ? 0 : title.pin === 'right' ? width : width / 2)
  const left = Math.min(Math.max(pad, start), Math.max(pad, size.width - width - pad))
  const top = Math.min(Math.max(pad, title.y * size.height - height / 2), Math.max(pad, size.height - height - pad))
  return { pixels, weight, limit, wrapped, texts, step, widths, width, height, pad, left, top, cell, measure }
}

function drawFlat(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  if (title.graphic) {
    // Un fondo es suave: se dibuja a la mitad y se estira, igual en la vista previa y al exportar.
    const half = isBackground(title.graphic.kind) ? 2 : 1
    const drawn = { width: Math.round(size.width / half / 2) * 2, height: Math.round(size.height / half / 2) * 2 }
    return filmGraphic(title, drawn, at?.time ?? 3, at?.length ?? 0)
  }
  const canvas = new OffscreenCanvas(size.width, size.height)
  const g = canvas.getContext('2d')!
  // Inclinada alrededor de su propio centro.
  if (title.skew) {
    const slant = Math.tan((-Math.max(-60, Math.min(60, title.skew)) * Math.PI) / 180)
    g.transform(1, 0, slant, 1, -slant * title.y * size.height, 0)
  }
  if (title.shape) {
    const moment = stillOr(title, at)
    drawShape(g, title, size, moment?.time, moment?.length)
    return canvas
  }
  const { pixels, wrapped, texts, step, widths, width, height, pad, left, top, cell, measure } = textBlock(g, title, size)
  const share = title.align === 'left' || title.align === 'justify' ? 0 : title.align === 'right' ? 1 : 0.5
  const layout: Layout = {
    lines: texts.map((text, i) => {
      // Justificado: todas las líneas llenan el ancho del bloque menos la última de cada párrafo.
      const spaces = text.match(/\s/g)?.length ?? 0
      const fill = title.align === 'justify' && !wrapped[i].last && spaces > 0 && widths[i] < width
      return { text, x: left + (width - widths[i]) * share, y: top + step * (i + 0.5), width: fill ? width : widths[i], ...(fill ? { gap: (width - widths[i]) / spaces } : {}) }
    }),
    left,
    top,
    width,
    height,
  }

  // Qué animación toca en este momento y cuánto lleva.
  const moment = stillOr(title, at)
  const { motion, p } = windowOf(title, moment)

  const whole: Piece = { runs: [], cx: left + width / 2, cy: top + height / 2, width, height, line: 0, word: 0, char: 0 }
  const animators = title.animators ?? []
  // El bucle, la entrada y los animadores pueden ir por piezas distintas: se dibuja con la más pequeña.
  const loop = moment ? loopOf(title.animLoop) : undefined
  const unit = finestUnit(title, motion, loop)
  const lists: Partial<Record<Unit, Piece[]>> = {}
  for (const u of UNIT_ORDER) if (UNIT_ORDER.indexOf(u) <= UNIT_ORDER.indexOf(unit)) lists[u] = pieces(layout, u, step, measure)
  const list = lists[unit]!
  const structure: Structure = {
    unit,
    count: { all: 1, line: lists.line?.length ?? 0, word: lists.word?.length ?? 0, char: lists.char?.length ?? 0 },
    of: list.map((piece) => ({ line: piece.line, word: piece.word, char: piece.char })),
  }
  const looks = moment || animators.length ? looksOf(title, moment, structure, (at?.time ?? 0) + (title.fxShift ?? 0)) : null

  if (title.box && title.text.trim()) {
    // La caja aparece con el texto; si el bloque se mueve entero, se mueve con él.
    const base: State = { ...REST, alpha: motion && motion.unit !== 'all' && p < 1 ? Math.min(1, p * 2.5) : 1 }
    const box = looks ? combine(base, looks.block) : base
    placed(g, [{ state: box, piece: whole }], pixels, () => {
      g.globalAlpha *= title.boxOpacity ?? 0.62
      g.fillStyle = title.boxColor ?? '#000000'
      g.beginPath()
      g.roundRect(left - pad, top - pad / 2, width + pad * 2, height + pad, pixels * 0.25)
      g.fill()
    })
  }

  if (!looks) {
    paint(g, title, pieces(layout, 'line', step, measure).flatMap((l) => l.runs), pixels, cell)
    return canvas
  }
  const shown = looks.pieces.some((l) => l.scramble) ? decoding(g, list, looks.pieces.map((l) => l.scramble), unit, moment?.time ?? 0) : list.map((piece) => piece.runs)
  const groupPiece = (u: Unit, group: number): Piece => (u === 'all' ? whole : (lists[u]?.[group] ?? whole))
  list.forEach((piece, i) => {
    const look = looks.pieces[i]
    const style: Title = {
      ...title,
      ...(look.fill ? { color: look.fill, gradient: undefined } : {}),
      ...(look.stroke ? { outline: look.stroke, ...(title.outline ? {} : { outlineWidth: (title.outlineWidth ?? 0.1) * look.strokeAmount }) } : {}),
    }
    placed(g, look.layers.map((layer) => ({ state: layer.state, piece: groupPiece(layer.unit, layer.group) })), pixels, () => paint(g, style, shown[i], pixels, cell), title.anchor)
  })
  return canvas
}

/**
 * Los trozos de cada pieza mientras se descifra: unas 18 letras distintas por segundo.
 * Las letras al azar no miden lo mismo que las de verdad, así que cada línea se vuelve
 * a juntar y se queda centrada donde estaba.
 */
function decoding(g: OffscreenCanvasRenderingContext2D, list: Piece[], scrambling: boolean[], unit: Unit, time: number): Piece['runs'][] {
  const tick = Math.floor(time * 18)
  const wider: number[] = []
  const runs = list.map((piece, i) => {
    wider[i] = 0
    if (!scrambling[i]) return piece.runs
    return piece.runs.map((r, k) => {
      const text = scrambled(r.text, i * 31 + k * 7 + tick * 13.7)
      const extra = g.measureText(text).width - g.measureText(r.text).width
      wider[i] += extra
      // Una palabra o una línea entera se centra sobre sí misma.
      return { ...r, text, x: unit === 'char' ? r.x : r.x - extra / 2 }
    })
  })
  if (unit !== 'char') return runs
  const lines = new Map<number, number[]>()
  list.forEach((piece, i) => lines.set(piece.cy, [...(lines.get(piece.cy) ?? []), i]))
  for (const line of lines.values()) {
    let shift = -line.reduce((sum, i) => sum + wider[i], 0) / 2
    for (const i of line) {
      runs[i] = runs[i].map((r) => ({ ...r, x: r.x + shift }))
      shift += wider[i]
    }
  }
  return runs
}

/** Se ha abierto una foto nueva: lo dibujado sin ella ya no vale. */
export const forgetTitles = () => cache.clear()

export function titleImage(title: Title, size: Size, moment?: Moment): ImageBitmap {
  const key = titleKey(title, size, moment)
  const known = cache.get(key)
  if (known) {
    // Vuelve al final de la fila: sale la que hace más que no se usa.
    cache.delete(key)
    cache.set(key, known)
    return known
  }
  const antes = faltanHtml()
  const image = drawTitle(title, size, moment).transferToImageBitmap()
  // A una capa HTML aún le faltaba su cuadro: este dibujo vale para ahora, pero no se guarda.
  if (faltanHtml() !== antes) return image
  cache.set(key, image)
  const room = Math.max(6, Math.min(KEPT, Math.floor(KEPT_PIXELS / (size.width * size.height))))
  while (cache.size > room) {
    const [oldest, old] = cache.entries().next().value!
    cache.delete(oldest)
    // Quien la pidió en este mismo cuadro todavía la va a pintar: se cierra después.
    setTimeout(() => old.close())
  }
  return image
}

async function png(canvas: OffscreenCanvas): Promise<string> {
  const blob = await canvas.convertToBlob({ type: 'image/png' })
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** El mismo dibujo como PNG, para que el motor lo ponga encima al exportar. */
/** La silueta del cristal de un gráfico: por ahí se desenfoca lo de debajo. */
export function drawFrost(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  return clipped(wholeFrost(title, size, at), title, at)
}

function wholeFrost(title: Title, size: Size, at?: Moment): OffscreenCanvas {
  if (title.material) return materialMask(title, size, at)
  if (!title.graphic) return backdropMask(title, size, at)
  const board = new OffscreenCanvas(size.width, size.height)
  drawGlassMask(board.getContext('2d')!, glassShapes(title, size, graphicClock(title, at?.time ?? 3), poseAt(title.graphic!, at?.time ?? 3, at?.length ?? 0)), size)
  // El desenfoque de debajo sigue a la pieza también en perspectiva.
  return tilted(blocked(board, title, size, at), title, size)
}

export async function titlePng(title: Title, size: Size, draw = drawTitle): Promise<string> {
  await fontsReady
  return png(await completo(() => draw(title, size)))
}

/** Los cuadros de un tramo animado: cada dibujo distinto una vez y el orden en que van. */
export async function titleFrames(
  title: Title,
  size: Size,
  start: number,
  seconds: number,
  length: number,
  fps: number,
  /** Entrega cada cuadro en cuanto está dibujado y devuelve cómo referirse a él. */
  keep: (png: string) => Promise<string> = async (png) => png,
  draw = drawTitle,
): Promise<{ frames: string[]; order: number[]; fps: number }> {
  await fontsReady
  const frames: string[] = []
  const known = new Map<string, number>()
  const order: number[] = []
  const count = Math.max(1, Math.ceil(seconds * fps - 0.001))
  for (let n = 0; n < count; n++) {
    const moment = { time: start + n / fps, length }
    const key = titleKey(title, size, moment)
    let index = known.get(key)
    if (index === undefined) {
      index = frames.push(await keep(await png(await completo(() => draw(title, size, moment))))) - 1
      known.set(key, index)
      await tidy()
    }
    order.push(index)
  }
  return { frames, order, fps }
}
