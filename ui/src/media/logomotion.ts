/**
 * El logo de Prime Cut Pro en movimiento, sencillo y en blanco y negro: la ficha aparece, la marca
 * se dibuja a línea, se llena y la cruza un brillo. Con un logo propio, el mismo recorrido.
 * Y la marca con su nombre como en la cabecera de la web: el isotipo al lado de «PrimeCut» y la
 * etiqueta «Pro» holográfica.
 */
import { DEGRADADO_HOLO, EN_FICHA, LARGO_PETALO, PETALOS, TRAZO_LOGO, VISTA_LOGO } from '../marca'
import { box, flat, measure, soft, write, type Space } from './agents'
import { logoSize, ownLogo } from './brand'
import { clamp } from './elements'
import { INK, letters } from './promokit'
import { expoInOut, expoOut, font, mixed, phase } from './stage'

/** Las esquinas de la ficha, en proporción a su lado (las del icono de la aplicación). */
const ESQUINA = EN_FICHA.radio / 260

/** La animación en (x, y). Dura unos 2 s y luego se queda quieta. */
export function animatedLogo(p: Space, x: number, y: number, side: number, t: number): void {
  const { g } = p
  if (t <= 0) return
  const born = expoOut(phase(t, 0, 0.6))
  const half = side / 2
  g.save()
  g.translate(x, y)
  g.globalAlpha *= phase(t, 0, 0.25)
  g.scale(0.82 + 0.18 * born, 0.82 + 0.18 * born)
  soft(p, side * 0.28, 'rgba(16,18,40,0.22)', side * 0.09)
  box(g, -half, -half, side, side, side * ESQUINA, '#0b0b0d')
  flat(g)
  const drawn = expoInOut(phase(t, 0.3, 0.9))
  const filled = phase(t, 1.05, 0.35)
  if (p.b.title.graphic?.logo) {
    // Tu logo se destapa de abajo arriba.
    const edge = side * 0.38 - drawn * side * 0.76
    g.save()
    g.beginPath()
    g.rect(-half, edge, side, half - edge)
    g.clip()
    ownLogo(g, p.b.title.graphic, 0, 0, side * 0.62, 1.2)
    g.restore()
  } else {
    g.save()
    g.scale(side / 260, side / 260)
    g.translate(-130 + EN_FICHA.x, -130 + EN_FICHA.y)
    g.scale(EN_FICHA.escala, EN_FICHA.escala)
    if (drawn > 0 && filled < 1) {
      // Los seis pétalos se dibujan a línea a la vez, cada uno desde su primera esquina.
      g.setLineDash([LARGO_PETALO * drawn, 4000])
      g.strokeStyle = '#ffffff'
      g.lineWidth = 12.6
      g.lineJoin = 'round'
      for (const petalo of PETALOS) g.stroke(new Path2D(petalo))
      g.setLineDash([])
    }
    if (filled > 0) {
      g.globalAlpha *= filled
      g.fillStyle = '#ffffff'
      g.fill(new Path2D(TRAZO_LOGO))
    }
    g.restore()
  }
  // Un solo brillo que la cruza.
  const sweep = phase(t, 1.55, 0.7)
  if (sweep > 0 && sweep < 1) {
    g.save()
    g.beginPath()
    g.roundRect(-half, -half, side, side, side * ESQUINA)
    g.clip()
    g.rotate(0.5)
    const at = mixed(-side, side, expoInOut(sweep))
    const band = g.createLinearGradient(at - side * 0.18, 0, at + side * 0.18, 0)
    band.addColorStop(0, 'rgba(255,255,255,0)')
    band.addColorStop(0.5, 'rgba(255,255,255,0.22)')
    band.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = band
    g.fillRect(at - side * 0.18, -side, side * 0.36, side * 2)
    g.restore()
  }
  g.restore()
}

// ---------- La marca con su nombre, como en la cabecera de la web ----------

/**
 * Las medidas de la cabecera de la web (web/app/globals.css: `.marca` con letra de 18 px), en proporción al cuerpo de
 * letra: el isotipo mide 23 de alto y va a 6 del nombre; la etiqueta va a 7, tiene el alto de las mayúsculas de Inter
 * (0,727), 11:5 de ancho para que sus cuadritos sean cuadrados y esquinas de 0,2.
 */
const MARK = 23 / 18
const GAP = 6 / 18
const TAG_GAP = 7 / 18
const TAG_H = 0.727
const TAG_W = (TAG_H * 11) / 5
const TAG_R = 0.2
/** Interletraje del nombre (-0,02 em) y el de «PRO» (0,08 em de su letra, que es la mitad). */
const TRACKING = -0.02
const PRO_TRACKING = 0.08
const PRO_INK = '#1a1236'
/** Lo ancho que puede ser un logo propio junto al nombre, en veces su alto. */
const OWN_WIDE = 1.6

type G = Space['g']

export interface Nameplate {
  /** Lo que se escribe: el nombre sin el «Pro» del final, que va en la etiqueta. */
  name: string
  pro: boolean
  size: number
  /** Con el conjunto centrado en x = 0: el centro del logo, el borde izquierdo del nombre y el centro de la etiqueta. */
  mark: number
  left: number
  tag: number
  /** El alto del logo (el isotipo o el tuyo, que cabe en ese alto y hasta 1,6 veces de ancho). */
  side: number
  width: number
}

/** El ancho de un texto con su interletraje (en em), medido como lo escribe letters(). */
function tracked(p: Space, value: string, size: number, weight: number, tracking: number): number {
  p.g.save()
  p.g.letterSpacing = `${size * tracking}px`
  const width = measure(p, value, size, weight)
  p.g.restore()
  return width
}

/** Cuánto queda el centro de las mayúsculas por debajo de la línea en la que escribe write() (textBaseline «middle»). */
function capMiddle(p: Space, size: number, weight: number): number {
  p.g.save()
  font(p.b, size, weight)
  p.g.textBaseline = 'middle'
  const m = p.g.measureText('H')
  p.g.restore()
  return (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2
}

/**
 * Dónde va cada parte de la marca escrita con letra de `size`. Un «Pro» al final del nombre sale como la etiqueta
 * holográfica de Prime Cut; con un logo propio, el nombre se escribe tal cual.
 */
export function nameplate(p: Space, text: string, size: number): Nameplate {
  const side = size * MARK
  const own = logoSize(p.b.title.graphic, side, OWN_WIDE)
  const whole = text.trim()
  const pro = own ? null : /^(.*\S)\s+pro$/i.exec(whole)
  const name = pro ? pro[1] : whole
  const markW = own ? own.w : (side * VISTA_LOGO.ancho) / VISTA_LOGO.alto
  const nameW = name ? tracked(p, name, size, 700, TRACKING) : 0
  const tagW = pro ? size * TAG_W : 0
  const width = markW + (name ? size * GAP + nameW : 0) + (pro ? size * TAG_GAP + tagW : 0)
  const left = -width / 2 + markW + size * GAP
  return { name, pro: Boolean(pro), size, mark: -width / 2 + markW / 2, left, tag: left + nameW + size * TAG_GAP + tagW / 2, side, width }
}

/**
 * El isotipo suelto, sin ficha y del color del nombre: los seis pétalos se dibujan a línea y se llenan (un segundo). Un
 * logo propio se destapa de abajo arriba. `side` es su alto y `t` cuenta desde que empieza.
 */
export function drawnMark(p: Space, x: number, y: number, side: number, t: number, color = INK): void {
  const { g } = p
  if (t <= 0 || side <= 1) return
  const born = expoOut(phase(t, 0, 0.7))
  const drawn = expoInOut(phase(t, 0, 0.8))
  g.save()
  g.translate(x, y)
  g.scale(0.9 + 0.1 * born, 0.9 + 0.1 * born)
  if (logoSize(p.b.title.graphic, side, OWN_WIDE)) {
    const edge = side / 2 - drawn * side
    g.beginPath()
    g.rect(-side * OWN_WIDE, edge, side * OWN_WIDE * 2, side / 2 - edge + 1)
    g.clip()
    ownLogo(g, p.b.title.graphic, 0, 0, side, OWN_WIDE)
  } else {
    const filled = phase(t, 0.6, 0.35)
    g.scale(side / VISTA_LOGO.alto, side / VISTA_LOGO.alto)
    g.translate(-VISTA_LOGO.ancho / 2, -VISTA_LOGO.alto / 2)
    if (filled < 1) {
      g.setLineDash([LARGO_PETALO * drawn, 4000])
      g.strokeStyle = color
      g.lineWidth = 16
      g.lineJoin = 'round'
      for (const petalo of PETALOS) g.stroke(new Path2D(petalo))
      g.setLineDash([])
    }
    if (filled > 0) {
      g.globalAlpha *= filled
      g.fillStyle = color
      g.fill(new Path2D(TRAZO_LOGO))
    }
  }
  g.restore()
}

const COLS = 11
const ROWS = 5
/** Cada cuánto vuelve a cruzar el barrido de cuadritos, y con él el resplandor (3,2 s, como en la web). */
const SWEEP = 3.2
/** El tono y el retraso de cada cuadrito (components/Logo.tsx): el brillo cruza la etiqueta en diagonal. */
const CELLS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS
  const row = Math.floor(i / COLS)
  return { col, row, hue: 200 + col * 16 + row * 22, delay: col * 0.06 + (ROWS - 1 - row) * 0.035 }
})
/** Lo que tarda un cuadrito en encenderse (el 4 % de la vuelta) y el barrido en llegar al último. */
const LIGHT = 0.04 * SWEEP
const FORMED = Math.max(...CELLS.map((c) => c.delay)) + LIGHT

/** El ease-out de las animaciones de la web, a dos decimales. */
const easeOut = (x: number) => 1 - (1 - clamp(x)) ** 2

/** Un cuadrito del barrido a `u` (0 a 1) de su vuelta: los fotogramas de `barrido-pixel` (styles/31-marca.css). */
function spark(u: number): { alpha: number; scale: number; hue: number; light: number } {
  if (u < 0.04) {
    const k = easeOut(u / 0.04)
    return { alpha: 0.95 * k, scale: 0.2 + 0.62 * k, hue: 0, light: 76 }
  }
  if (u < 0.1) {
    // De brightness(1.15) a hue-rotate(70deg): CSS no los mezcla, cambia de uno a otro a la mitad.
    const k = easeOut((u - 0.04) / 0.06)
    return { alpha: 0.95 - 0.35 * k, scale: 0.82 - 0.04 * k, hue: k < 0.5 ? 0 : 70, light: k < 0.5 ? 76 : 68 }
  }
  if (u < 0.18) {
    const k = easeOut((u - 0.1) / 0.08)
    return { alpha: 0.6 * (1 - k), scale: 0.78, hue: 70 * (1 - k), light: 68 }
  }
  return { alpha: 0, scale: 0.78, hue: 0, light: 68 }
}

/**
 * El degradado de la etiqueta en (0, 0, w, h), como `background: var(--holo)` con `background-size: 300%`: una tira
 * tres veces más ancha a 115° que la animación `holograma` corre dos tiras hacia la izquierda cada 7 s.
 */
function holo(g: G, w: number, h: number, t: number): void {
  const tile = w * 3
  const shift = -(((t / 7) * tile * 2) % tile)
  const angle = (115 * Math.PI) / 180
  const dx = Math.sin(angle)
  const dy = -Math.cos(angle)
  const half = (tile * Math.abs(dx) + h * Math.abs(dy)) / 2
  for (const start of [shift, shift + tile]) {
    const cx = start + tile / 2
    const paint = g.createLinearGradient(cx - dx * half, h / 2 - dy * half, cx + dx * half, h / 2 + dy * half)
    for (const [at, color] of DEGRADADO_HOLO) paint.addColorStop(at, color)
    g.fillStyle = paint
    g.fillRect(start, 0, tile, h)
  }
}

/**
 * La etiqueta «Pro» centrada en (x, y), como la de la web: el degradado holográfico corre de lado, un barrido de
 * cuadritos de colores la cruza en diagonal cada 3,2 s y la rodea un resplandor mientras pasa. La primera vez, el
 * barrido la forma cuadrito a cuadrito. `size` es la letra del nombre y `t` cuenta desde que empieza a formarse.
 */
export function proTag(p: Space, x: number, y: number, size: number, t: number): void {
  if (t <= 0) return
  const { g } = p
  const w = size * TAG_W
  const h = size * TAG_H
  /** Un píxel de la cabecera de la web, donde la letra mide 18. */
  const unit = size / 18
  const cw = w / COLS
  const ch = h / ROWS
  const base = g.globalAlpha
  // Lo ya formado: la etiqueta entera o los cuadritos por los que ya pasó el barrido.
  const corners = new Path2D()
  corners.roundRect(0, 0, w, h, size * TAG_R)
  const formed = t >= FORMED
  const shape = formed ? corners : new Path2D()
  if (!formed)
    for (const c of CELLS) {
      const k = easeOut((t - c.delay) / LIGHT)
      if (k <= 0) continue
      // Ya entero, medio píxel de más para que no se vea la junta con el de al lado.
      const s = 0.2 + 0.8 * k
      const over = k >= 1 ? 0.5 : 0
      shape.rect(c.col * cw + (cw * (1 - s)) / 2 - over, c.row * ch + (ch * (1 - s)) / 2 - over, cw * s + over * 2, ch * s + over * 2)
    }
  g.save()
  g.translate(x - w / 2, y - h / 2)
  // El resplandor (resplandor-pro): sube hasta el 14 % de la vuelta y se apaga al 32 %.
  const beat = (t % SWEEP) / SWEEP
  const glow = beat < 0.14 ? easeOut(beat / 0.14) : beat < 0.32 ? 1 - easeOut((beat - 0.14) / 0.18) : 0
  if (glow > 0.01) {
    g.save()
    g.filter = `blur(${5 * unit * glow * p.s}px)`
    g.fillStyle = g.strokeStyle = `rgba(170,150,255,${0.55 * glow})`
    g.lineWidth = 2 * unit * glow
    g.fill(shape)
    g.stroke(shape)
    g.filter = `blur(${2 * unit * glow * p.s}px)`
    g.fillStyle = `rgba(140,230,255,${0.5 * glow})`
    g.fill(shape)
    g.restore()
  }
  g.save()
  g.clip(corners)
  g.save()
  if (!formed) g.clip(shape)
  holo(g, w, h, t)
  g.restore()
  for (const c of CELLS) {
    if (t < c.delay) continue
    const { alpha, scale, hue, light } = spark(((t - c.delay) % SWEEP) / SWEEP)
    if (alpha < 0.01) continue
    const tone = c.hue + hue
    g.globalAlpha = base * alpha
    soft(p, 3 * unit, `hsla(${tone}, 100%, 62%, 0.95)`, 0)
    box(g, c.col * cw + (cw * (1 - scale)) / 2, c.row * ch + (ch * (1 - scale)) / 2, cw * scale, ch * scale, 0.5 * unit, `hsl(${tone}, 100%, ${light}%)`)
  }
  flat(g)
  g.globalAlpha = base
  g.restore()
  // «PRO» se enfoca cuando la etiqueta ya está casi hecha.
  const ink = expoOut(phase(t, 0.3, 0.45))
  if (ink > 0) {
    const small = size * 0.5
    g.save()
    g.globalAlpha = base * ink
    const blur = (1 - ink) * small * 0.2 * p.s
    if (blur > 0.5) g.filter = `blur(${blur}px)`
    g.letterSpacing = `${small * PRO_TRACKING}px`
    write(p, 'PRO', w / 2, h / 2 - capMiddle(p, small, 800), small, PRO_INK, 800)
    g.restore()
  }
  g.restore()
}

/** Cuándo empieza cada parte de la marca y cómo llega el logo a su sitio. */
interface Entrance {
  mark: number
  name: number
  tag: number
  /** Color del isotipo y del nombre (la etiqueta es siempre la suya). */
  color?: string
  /** Dónde está el logo mientras llega a su sitio y a qué tamaño (por defecto, en su sitio y a su tamaño). */
  markX?: number
  markScale?: number
}

/**
 * La marca entera con el centro de sus mayúsculas en `y`: el logo se dibuja, el nombre entra letra a letra y la
 * etiqueta se forma con su barrido. El logo va siempre al lado del nombre, nunca encima.
 */
export function drawNameplate(p: Space, plate: Nameplate, y: number, at: Entrance): void {
  const { g, t } = p
  const { color = INK, markX = plate.mark, markScale = 1 } = at
  g.save()
  g.translate(markX, y)
  g.scale(markScale, markScale)
  drawnMark(p, 0, 0, plate.side, t - at.mark, color)
  g.restore()
  const { size } = plate
  if (plate.name) letters(p, plate.name, plate.left, y - capMiddle(p, size, 700), size, color, at.name, { weight: 700, step: 0.035, align: 'left', tracking: TRACKING })
  if (plate.pro) proTag(p, plate.tag, y, size, t - at.tag)
}
