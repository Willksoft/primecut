/**
 * Efectos con varios controles, como los de After Effects: cada uno trae sus propios ajustes con nombre
 * («Longitud», «Dirección», «Centro»…) y la lista de «Efectos puestos» los enseña todos.
 *
 * No tienen sombreador ni filtro propio: cada control se convierte en los mismos números de `PARAMS` que usan
 * los efectos animados, así que la vista previa (media/gl.ts) y la exportación (Animate.cs) los dibujan igual.
 * Los valores que cambia la persona viven en `Applied.values`, por nombre de control, en las unidades que se ven
 * (por ejemplo 40 para «40 %» o 90 para «90°»).
 */
import type { Params } from './animfx.ts'

/** Un ajuste de un efecto. */
export interface Control {
  id: string
  label: string
  min: number
  max: number
  step: number
  /** El valor con el que viene. */
  value: number
  /** Lo que se escribe tras el número: «%», «°» o nada. */
  unit: string
  /** Un interruptor (0 o 1). */
  kind?: 'switch'
  /** Una lista para elegir: el valor es el lugar de la opción. */
  options?: string[]
}

export type Values = Record<string, number>
type Rgb = [number, number, number]

export interface Controlled {
  id: string
  name: string
  group: string
  controls: Control[]
  /** Si cambia con el tiempo: entonces vale la velocidad y se anima en la lista. */
  moves: boolean
  /** Un color de luz para elegir, y el que trae. */
  color?: string
  at: (v: Values, t: number, rgb: Rgb) => Params
}

const num = (id: string, label: string, min: number, max: number, value: number, unit = '%', step = 1): Control => ({ id, label, min, max, step, value, unit })
const switchOf = (id: string, label: string, value = 0): Control => ({ id, label, min: 0, max: 1, step: 1, value, unit: '', kind: 'switch' })
const choice = (id: string, label: string, options: string[], value = 0): Control => ({ id, label, min: 0, max: options.length - 1, step: 1, value, unit: '', options })
const centreX = () => num('cx', 'Centro: de lado', 0, 100, 50)
const centreY = () => num('cy', 'Centro: arriba y abajo', 0, 100, 50)

/** De la unidad que se ve a la del motor. */
const f = (v: number) => v / 100
const rad = (degrees: number) => (degrees * Math.PI) / 180
/** Número «al azar» y repetible, entre 0 y 1. */
const hash = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.13) * 43758.5453
  return v - Math.floor(v)
}
/** Golpe corto al empezar cada periodo: 1 y cae. */
const beat = (t: number, period: number, sharp: number) => Math.exp(-((t % period) / period) * sharp)

const GROUPS = {
  blur: 'Pro · Desenfoque',
  warp: 'Pro · Distorsión',
  style: 'Pro · Estilizar',
  noise: 'Pro · Ruido y glitch',
  color: 'Pro · Color',
  light: 'Pro · Luz y ritmo',
  particles: 'Pro · Partículas',
}

const make = (group: string, id: string, name: string, controls: Control[], moves: boolean, at: Controlled['at'], color?: string): Controlled => ({
  group,
  id: `a-ae-${id}`,
  name,
  controls,
  moves,
  at,
  ...(color ? { color } : {}),
})

const WARP_CENTRE = [centreX(), centreY()]

export const CONTROLLED: Controlled[] = [
  // ——— Desenfoque ———
  make(GROUPS.blur, 'gauss', 'Desenfoque gaussiano', [num('amount', 'Desenfoque', 0, 100, 25), num('scale', 'Escala', 100, 150, 100)], false, (v) => ({
    blur: f(v.amount) * 0.05,
    zoom: f(v.scale),
  })),
  make(GROUPS.blur, 'direccional', 'Desenfoque direccional', [num('length', 'Longitud', 0, 100, 40), num('angle', 'Dirección', -180, 180, 0, '°')], false, (v) => ({
    dblur: f(v.length) * 0.2,
    dangle: rad(v.angle),
  })),
  make(GROUPS.blur, 'zoomblur', 'Desenfoque de zoom', [num('amount', 'Cantidad', 0, 100, 40), ...WARP_CENTRE], false, (v) => ({
    zblur: f(v.amount) * 0.25,
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(GROUPS.blur, 'spinblur', 'Desenfoque de giro', [num('amount', 'Cantidad', 0, 100, 40), ...WARP_CENTRE], false, (v) => ({
    spin: f(v.amount) * 0.5,
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(
    GROUPS.blur,
    'tilt',
    'Tilt-shift (franja nítida)',
    [num('blur', 'Desenfoque', 0, 100, 60), num('pos', 'Posición de la franja', 0, 100, 50), num('width', 'Ancho nítido', 0, 100, 20), num('soft', 'Suavidad', 0, 100, 40), num('angle', 'Ángulo', -90, 90, 0, '°')],
    false,
    (v) => ({ mkind: 3, mblur: f(v.blur) * 0.06, mx: 0.5, my: f(v.pos), mangle: Math.PI / 2 + rad(v.angle), msize: f(v.width) * 0.5, msoft: 0.02 + f(v.soft) * 0.8 }),
  ),
  make(
    GROUPS.blur,
    'focus',
    'Foco central',
    [num('blur', 'Desenfoque', 0, 100, 60), num('radius', 'Radio nítido', 0, 100, 40), num('soft', 'Suavidad', 0, 100, 45), ...WARP_CENTRE, switchOf('invert', 'Invertir (desenfocar el centro)')],
    false,
    (v) => ({ mkind: 2, mblur: f(v.blur) * 0.06, mx: f(v.cx), my: f(v.cy), mangle: 0, msize: f(v.radius) * 0.8, msoft: 0.02 + f(v.soft) * 0.8, minvert: v.invert ? 1 : 0 }),
  ),
  make(GROUPS.blur, 'mosaico', 'Mosaico', [num('size', 'Tamaño del bloque', 0, 100, 25), num('colors', 'Reducir colores', 0, 100, 0)], false, (v) => ({
    pixel: f(v.size) * 0.12,
    poster: f(v.colors),
  })),

  // ——— Distorsión ———
  make(
    GROUPS.warp,
    'ondas',
    'Ondas ajustables',
    [num('height', 'Altura', 0, 100, 30), num('count', 'Cantidad', 1, 40, 6, ''), num('speed', 'Velocidad', 0, 100, 40), num('scale', 'Escala (tapa los bordes)', 100, 120, 105)],
    true,
    (v, t) => ({ wave: f(v.height) * 0.1, waves: Math.round(v.count), phase: t * f(v.speed) * 14, zoom: f(v.scale) }),
  ),
  make(
    GROUPS.warp,
    'ondulacion',
    'Ondulación radial ajustable',
    [num('height', 'Altura', 0, 100, 30), num('freq', 'Frecuencia', 2, 60, 20, ''), num('speed', 'Velocidad', 0, 100, 40), ...WARP_CENTRE],
    true,
    (v, t) => ({ rip: f(v.height) * 0.12, ripf: v.freq, ripph: t * f(v.speed) * 20, cx: f(v.cx), cy: f(v.cy) }),
  ),
  make(GROUPS.warp, 'lente', 'Lente (ojo de pez)', [num('curve', 'Curvatura', -100, 100, 45), num('bulge', 'Abombado en el centro', 0, 100, 0), ...WARP_CENTRE], false, (v) => ({
    fish: f(v.curve) * 0.6,
    bulge: f(v.bulge) * 0.75,
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(GROUPS.warp, 'remolino', 'Remolino ajustable', [num('angle', 'Ángulo', -360, 360, 120, '°'), ...WARP_CENTRE], false, (v) => ({
    swirl: rad(v.angle),
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(
    GROUPS.warp,
    'caleidoscopio',
    'Caleidoscopio ajustable',
    [num('segments', 'Segmentos', 3, 12, 6, ''), num('zoom', 'Zoom', 50, 200, 100), num('angle', 'Giro', -180, 180, 0, '°'), ...WARP_CENTRE],
    false,
    (v) => ({ kaleido: (Math.round(v.segments) - 2) / 10, zoom: f(v.zoom), angle: rad(v.angle), cx: f(v.cx), cy: f(v.cy) }),
  ),
  make(GROUPS.warp, 'espejo', 'Espejo ajustable', [num('horizontal', 'Horizontal', 0, 100, 100), num('vertical', 'Vertical', 0, 100, 0), ...WARP_CENTRE], false, (v) => ({
    mirrorx: f(v.horizontal),
    mirrory: f(v.vertical),
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(GROUPS.warp, 'polares', 'Coordenadas polares', [num('amount', 'Cantidad', 0, 100, 100), num('zoom', 'Zoom', 50, 200, 100), ...WARP_CENTRE], false, (v) => ({
    polar: f(v.amount),
    zoom: f(v.zoom),
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(GROUPS.warp, 'tunel', 'Túnel', [num('amount', 'Cantidad', -100, 100, 40), num('zoom', 'Zoom', 50, 200, 100), ...WARP_CENTRE], false, (v) => ({
    tunnel: f(v.amount) * 0.6,
    zoom: f(v.zoom),
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(GROUPS.warp, 'doblar', 'Doblar e inclinar', [num('bend', 'Doblar', -100, 100, 40), num('skew', 'Inclinar', -100, 100, 0), num('angle', 'Giro', -45, 45, 0, '°')], false, (v) => ({
    bendy: f(v.bend) * 0.3,
    skew: f(v.skew) * 0.3,
    angle: rad(v.angle),
  })),
  make(
    GROUPS.warp,
    'transformar',
    'Transformar',
    [
      num('scale', 'Escala', 10, 300, 100),
      num('width', 'Ancho', 10, 300, 100),
      num('height', 'Alto', 10, 300, 100),
      num('x', 'Posición: de lado', -100, 100, 0),
      num('y', 'Posición: arriba y abajo', -100, 100, 0),
      num('angle', 'Giro', -180, 180, 0, '°'),
      num('opacity', 'Opacidad', 0, 100, 100),
      switchOf('edges', 'Bordes transparentes', 1),
    ],
    false,
    (v) => ({ zoom: f(v.scale), sx: f(v.width), sy: f(v.height), dx: f(v.x) * 0.5, dy: f(v.y) * 0.5, angle: rad(v.angle), alpha: f(v.opacity), edge: v.edges ? 1 : 0 }),
  ),
  make(
    GROUPS.warp,
    'plano3d',
    'Plano en 3D',
    [num('tilt', 'Inclinación', -80, 80, 35, '°'), num('turn', 'Giro', -80, 80, 0, '°'), num('persp', 'Perspectiva', 15, 100, 30), num('scale', 'Escala', 30, 150, 100)],
    false,
    (v) => ({ rx: rad(v.tilt), ry: rad(v.turn), persp: f(v.persp) * 10, zoom: f(v.scale), edge: 1 }),
  ),

  // ——— Estilizar ———
  make(GROUPS.style, 'poster', 'Póster ajustable', [num('levels', 'Niveles de color', 2, 24, 6, ''), num('contour', 'Contorno', 0, 100, 0), num('dither', 'Tramado', 0, 100, 0)], false, (v) => ({
    poster: (Math.round(v.levels) - 2) / 22,
    contour: f(v.contour),
    dither: f(v.dither),
  })),
  make(GROUPS.style, 'semitono', 'Semitono', [num('dots', 'Tamaño del punto', 0, 100, 35), num('contrast', 'Contraste', 50, 250, 120)], false, (v) => ({
    halftone: f(v.dots),
    contrast: f(v.contrast),
  })),
  make(GROUPS.style, 'bordes', 'Bordes', [num('edges', 'Intensidad', 0, 100, 80), num('darken', 'Oscurecer el fondo', 0, 100, 60), num('saturation', 'Saturación', 0, 200, 100)], false, (v) => ({
    contour: f(v.edges),
    dark: f(v.darken),
    saturation: f(v.saturation),
  })),
  make(GROUPS.style, 'franjas', 'Franjas de cine ajustables', [num('height', 'Altura', 0, 50, 12)], false, (v) => ({ bars: f(v.height) })),
  make(GROUPS.style, 'vineta', 'Viñeta ajustable', [num('amount', 'Cantidad', 0, 100, 55), num('blur', 'Desenfoque de las orillas', 0, 100, 0)], false, (v) => ({
    vignette: f(v.amount),
    ...(v.blur > 0 ? { mkind: 2, mblur: f(v.blur) * 0.05, mx: 0.5, my: 0.5, msize: 0.35, msoft: 0.4 } : {}),
  })),

  // ——— Ruido y glitch ———
  make(
    GROUPS.noise,
    'cortes',
    'Cortes horizontales',
    [num('offset', 'Desplazamiento', 0, 100, 30), num('strips', 'Franjas', 2, 60, 14, ''), num('split', 'Separar colores', 0, 100, 25), num('rate', 'Cambios por segundo', 0, 30, 12, '')],
    true,
    (v, t) => ({ slice: f(v.offset) * 0.3, bands: Math.round(v.strips), seed: Math.floor(t * v.rate), split: f(v.split) * 0.04 }),
  ),
  make(GROUPS.noise, 'tiras', 'Tiras verticales', [num('offset', 'Desplazamiento', 0, 100, 30), num('strips', 'Tiras', 2, 40, 10, ''), num('rate', 'Cambios por segundo', 0, 30, 8, '')], true, (v, t) => ({
    vslice: f(v.offset) * 0.3,
    vbands: Math.round(v.strips),
    seed: Math.floor(t * v.rate),
  })),
  make(GROUPS.noise, 'bloques', 'Bloques movidos', [num('amount', 'Cantidad', 0, 100, 40), num('rate', 'Cambios por segundo', 0, 30, 8, '')], true, (v, t) => ({
    blocks: f(v.amount),
    seed: Math.floor(t * v.rate),
  })),
  make(GROUPS.noise, 'cromatica', 'Aberración cromática', [num('split', 'Separación', 0, 100, 30), num('spread', 'Más fuerte hacia las orillas', 0, 100, 0), ...WARP_CENTRE], false, (v) => ({
    split: f(v.split) * 0.05,
    chroma: f(v.spread) * 0.08,
    cx: f(v.cx),
    cy: f(v.cy),
  })),
  make(GROUPS.noise, 'grano', 'Grano de película', [num('amount', 'Grano', 0, 100, 35), num('lines', 'Líneas de pantalla', 0, 100, 0), num('flicker', 'Parpadeo', 0, 100, 0)], true, (v, t) => ({
    grain: f(v.amount),
    scan: f(v.lines),
    dark: hash(Math.floor(t * 14)) * 0.3 * f(v.flicker),
    time: t,
  })),
  make(
    GROUPS.noise,
    'analogica',
    'Señal analógica',
    [num('noise', 'Ruido', 0, 100, 35), num('lines', 'Líneas', 0, 100, 40), num('split', 'Separar colores', 0, 100, 20), num('glitch', 'Saltos', 0, 100, 25), num('saturation', 'Saturación', 0, 200, 120)],
    true,
    (v, t) => ({
      grain: f(v.noise),
      scan: f(v.lines),
      split: f(v.split) * 0.02,
      slice: hash(Math.floor(t * 8)) > 0.8 ? f(v.glitch) * 0.16 : 0,
      bands: 30,
      seed: Math.floor(t * 8),
      saturation: f(v.saturation),
      time: t,
    }),
  ),
  make(
    GROUPS.noise,
    'temblor',
    'Temblor ajustable',
    [num('strength', 'Fuerza', 0, 100, 30), num('rate', 'Frecuencia', 1, 60, 24, ''), num('rotation', 'Giro', 0, 100, 0), num('zoom', 'Zoom para tapar bordes', 100, 130, 108)],
    true,
    (v, t) => {
      const tick = Math.floor(t * v.rate)
      return {
        zoom: f(v.zoom),
        dx: (hash(tick) - 0.5) * 0.1 * f(v.strength),
        dy: (hash(tick + 7) - 0.5) * 0.1 * f(v.strength),
        angle: (hash(tick + 13) - 0.5) * 0.14 * f(v.rotation),
      }
    },
  ),
  make(GROUPS.noise, 'estrobo', 'Estroboscopio', [num('rate', 'Destellos por segundo', 1, 30, 10, ''), num('dark', 'Oscuridad', 0, 100, 70), num('flash', 'Destello blanco', 0, 100, 0)], true, (v, t) => {
    const on = Math.floor(t * v.rate) % 2 === 1
    return { dark: on ? f(v.dark) : 0, flash: on ? f(v.flash) : 0 }
  }),

  // ——— Color ———
  make(
    GROUPS.color,
    'color',
    'Corrección de color',
    [num('saturation', 'Saturación', 0, 300, 140), num('contrast', 'Contraste', 0, 300, 120), num('hue', 'Tono', -180, 180, 0, '°'), num('brightness', 'Brillo', -100, 100, 0), num('invert', 'Negativo', 0, 100, 0)],
    false,
    (v) => ({
      saturation: f(v.saturation),
      contrast: f(v.contrast),
      hue: rad(v.hue),
      flash: Math.max(0, f(v.brightness)),
      dark: Math.max(0, -f(v.brightness)),
      invert: f(v.invert),
    }),
  ),
  make(GROUPS.color, 'bn', 'Blanco y negro', [num('saturation', 'Color que se queda', 0, 100, 0), num('contrast', 'Contraste', 50, 250, 125), num('brightness', 'Brillo', -100, 100, 0)], false, (v) => ({
    saturation: f(v.saturation),
    contrast: f(v.contrast),
    flash: Math.max(0, f(v.brightness)),
    dark: Math.max(0, -f(v.brightness)),
  })),
  make(
    GROUPS.color,
    'bruma',
    'Bruma suave',
    [num('blur', 'Desenfoque', 0, 100, 25), num('glow', 'Luz', 0, 100, 40), num('contrast', 'Contraste', 50, 100, 85), num('saturation', 'Saturación', 100, 200, 115), num('vignette', 'Viñeta', 0, 100, 25)],
    false,
    (v) => ({ blur: f(v.blur) * 0.02, flash: f(v.glow) * 0.3, contrast: f(v.contrast), saturation: f(v.saturation), vignette: f(v.vignette) }),
  ),
  make(GROUPS.color, 'arcoiris', 'Rotación de tono', [num('speed', 'Velocidad', 0, 100, 40), num('saturation', 'Saturación', 100, 250, 120)], true, (v, t) => ({
    hue: t * f(v.speed) * 6,
    saturation: f(v.saturation),
  })),

  // ——— Luz y ritmo ———
  make(
    GROUPS.light,
    'fuga',
    'Fuga de luz',
    [num('amount', 'Intensidad', 0, 100, 70), num('x', 'Posición: de lado', -50, 150, 80), num('y', 'Posición: arriba y abajo', -50, 150, 30), num('drift', 'Movimiento', 0, 100, 0)],
    true,
    (v, t, rgb) => ({
      leak: f(v.amount),
      leakX: f(v.x) + 0.3 * f(v.drift) * Math.sin(t * 0.9),
      leakY: f(v.y) + 0.2 * f(v.drift) * Math.cos(t * 1.3),
      leakR: rgb[0],
      leakG: rgb[1],
      leakB: rgb[2],
    }),
    '#ff8c33',
  ),
  make(
    GROUPS.light,
    'barrido',
    'Barrido de luz ajustable',
    [num('amount', 'Intensidad', 0, 100, 80), num('speed', 'Velocidad', 10, 300, 100), num('y', 'Altura', 0, 100, 50)],
    true,
    (v, t, rgb) => ({ leak: f(v.amount), leakX: -0.4 + ((t * f(v.speed) * 0.7) % 1) * 1.8, leakY: f(v.y), leakR: rgb[0], leakG: rgb[1], leakB: rgb[2] }),
    '#fff7e0',
  ),
  make(GROUPS.light, 'destello', 'Destello al ritmo', [num('peak', 'Fuerza', 0, 100, 80), num('rate', 'Destellos por segundo', 0.2, 5, 1, '', 0.1), num('sharp', 'Rapidez al caer', 1, 20, 9, '')], true, (v, t) => ({
    flash: f(v.peak) * beat(t, 1 / v.rate, v.sharp),
  })),
  make(GROUPS.light, 'pulso', 'Pulso de zoom', [num('zoom', 'Zoom', 0, 100, 30), num('rate', 'Pulsos por segundo', 0.2, 5, 1.5, '', 0.1), num('sharp', 'Rapidez al caer', 1, 20, 6, '')], true, (v, t) => ({
    zoom: 1 + 0.5 * f(v.zoom) * beat(t, 1 / v.rate, v.sharp),
  })),

  // ——— Partículas ———
  make(
    GROUPS.particles,
    'particulas',
    'Partículas',
    [choice('kind', 'Tipo', ['Nieve', 'Lluvia', 'Brillos', 'Confeti']), num('amount', 'Cantidad', 0, 100, 60), num('speed', 'Velocidad', 0, 300, 100), num('dim', 'Oscurecer el fondo', 0, 100, 0)],
    true,
    (v, t) => ({ particles: Math.round(v.kind) + 1, density: f(v.amount), time: t * f(v.speed), dark: f(v.dim) * 0.4 }),
  ),
]

export const controlledById = new Map(CONTROLLED.map((e) => [e.id, e]))
export const CONTROLLED_ENTRIES = CONTROLLED.map(({ id, name, group }) => ({ id, name, group }))

/** Los controles del efecto con lo elegido encima de lo que trae, dentro de sus límites. */
export function valuesOf(effect: Controlled, given?: Values): Values {
  const out: Values = {}
  for (const c of effect.controls) {
    const value = given?.[c.id]
    out[c.id] = typeof value === 'number' && Number.isFinite(value) ? Math.max(c.min, Math.min(c.max, value)) : c.value
  }
  return out
}

/** Un color #rrggbb como tres números de 0 a 1 (blanco si no se entiende). */
export function rgbOf(color: string | undefined): Rgb {
  const part = (at: number) => (color && /^#[0-9a-f]{6}$/i.test(color) ? parseInt(color.slice(at, at + 2), 16) / 255 : 1)
  return [part(1), part(3), part(5)]
}

/** Los controles que la persona cambió respecto a los que trae el efecto. */
export const changedValues = (effect: Controlled, given?: Values): boolean =>
  Boolean(given) && effect.controls.some((c) => given![c.id] !== undefined && given![c.id] !== c.value)

/** El número con su unidad, para enseñarlo junto al control. */
export function showValue(control: Control, value: number): string {
  if (control.options) return control.options[Math.round(value)] ?? ''
  const text = Number.isInteger(control.step) ? String(Math.round(value)) : value.toFixed(1)
  if (control.unit === '%') return `${text} %`
  return `${text}${control.unit}`
}
