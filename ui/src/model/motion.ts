/**
 * Animaciones paramétricas de un clip, sin keyframes: se elige qué hace al entrar, al
 * salir o mientras dura, con cuánta fuerza, cuánto tarda y con qué comportamiento. Sale
 * como los mismos números que los efectos animados (ver animfx.ts).
 */
import { pack, type Params } from './animfx.ts'
import { GRID_ORDERS, gridOfAmount, gridWipe } from './gridwipe.ts'
import { PIXEL_DIRECTIONS, pixelWipe } from './pixelwipe.ts'
import { VFX_ENTRANCES } from './motion-vfx.ts'

export interface Move {
  id: string
  /** Intensidad, de 0 a 1. */
  amount: number
  /** Segundos de la entrada o la salida; en un combo, lo que tarda una vuelta. */
  duration: number
  ease: string
  /** Entrada o salida a golpes: en estos segundos del clip avanza un paso (sustituye a duración y comportamiento). */
  beats?: number[]
  /** Segundos que espera antes de empezar, para escalonar varias capas. */
  delay?: number
  /** Color de las que lo usan (los píxeles de color del barrido de píxeles). */
  color?: string
  /** Barrido de píxeles: cuánto se dentan los bloques del borde y cuánto se transparentan (0 a 1). */
  ragged?: number
  soft?: number
  /** Barrido de píxeles: parte de los bloques de la franja que van de color (0 ninguno). */
  tint?: number
}

export interface Motion {
  in?: Move
  out?: Move
  /** Mientras dura el clip. */
  combo?: Move
  /** Desenfoque de movimiento: cada cuadro promedia varios instantes, como una cámara. */
  blur?: boolean
}

/** Instantes que se promedian en cada cuadro, repartidos en lo que dura el "obturador". */
export const BLUR_SAMPLES = 6
export const blurTimes = (time: number, amount = 1, count = BLUR_SAMPLES): number[] =>
  Array.from({ length: Math.max(1, count) }, (_, i) => Math.max(0, time + (i / Math.max(1, count - 1) - 0.5) * Math.max(0, amount) / 45))

/** Los de los fotogramas clave: más, porque un movimiento rápido recorre mucho en un cuadro. */
export const SMEAR_SAMPLES = 12
export const smearTimes = (time: number, count = SMEAR_SAMPLES, amount = 1): number[] =>
  Array.from({ length: Math.max(1, count) }, (_, i) => Math.max(0, time + (i / Math.max(1, count - 1) - 0.5) * Math.max(0, amount) / 45))

/**
 * Cuántas veces pintar una capa que recorre `pixels` en un cuadro: lo lento no necesita tantas, y
 * lo que apenas se mueve (menos de punto y medio) se pinta una sola vez.
 */
export const smearCount = (pixels: number, amount = 1): number =>
  amount <= 0 || pixels < 1.5 ? 1 : Math.max(3, Math.min(SMEAR_SAMPLES, Math.ceil((pixels / 4) * Math.min(3, amount))))

export type Slot = 'in' | 'out' | 'combo'

// ---------- Comportamientos ----------

function bounce(p: number): number {
  const k = 7.5625
  if (p < 1 / 2.75) return k * p * p
  if (p < 2 / 2.75) return k * (p -= 1.5 / 2.75) * p + 0.75
  if (p < 2.5 / 2.75) return k * (p -= 2.25 / 2.75) * p + 0.9375
  return k * (p -= 2.625 / 2.75) * p + 0.984375
}

/** Curva de CSS cubic-bezier: se busca el parámetro cuya x es la pedida. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return (p: number) => {
    let low = 0
    let high = 1
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2
      if (at(x1, x2, mid) < p) low = mid
      else high = mid
    }
    return at(y1, y2, (low + high) / 2)
  }
}

export const EASES: { id: string; name: string; at: (p: number) => number }[] = [
  { id: 'linear', name: 'Lineal', at: (p) => p },
  { id: 'smooth', name: 'Suave', at: (p) => p * p * (3 - 2 * p) },
  { id: 'speedup', name: 'Acelerar', at: (p) => p ** 3 },
  { id: 'brake', name: 'Frenar', at: (p) => 1 - (1 - p) ** 3 },
  { id: 'bounce', name: 'Rebote', at: bounce },
  { id: 'softin', name: 'Entrada suave', at: bezier(0.42, 0, 1, 1) },
  { id: 'softout', name: 'Salida suave', at: bezier(0, 0, 0.58, 1) },
  { id: 'ease', name: 'Ease', at: bezier(0.25, 0.1, 0.25, 1) },
  { id: 'elastic', name: 'Elástico', at: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * ((2 * Math.PI) / 3)) + 1) },
  { id: 'back', name: 'Se pasa', at: (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2 },
  // Los de los anuncios: la mayor parte del camino en muy poco tiempo.
  { id: 'expoout', name: 'Entra rápido, frena largo', at: (p) => (p >= 1 ? 1 : p <= 0 ? 0 : 1 - 2 ** (-10 * p)) },
  { id: 'expoin', name: 'Arranca lento, sale disparado', at: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (10 * p - 10)) },
  {
    id: 'expoinout',
    name: 'Lento · rápido · lento',
    at: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2),
  },
  { id: 'snap', name: 'Golpe con rebote', at: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-7 * p) * Math.cos(12 * p)) },
  // Tres golpes: avanza en la primera mitad de cada tercio y se queda quieto en la otra.
  {
    id: 'steps',
    name: 'Por pasos',
    at: (p) => {
      if (p >= 1) return 1
      const step = Math.floor(Math.max(0, p) * 3)
      const t = Math.min(1, (Math.max(0, p) * 3 - step) * 2)
      return (step + t * t * (3 - 2 * t)) / 3
    },
  },
]

export const easeOf = (id: string) => (EASES.find((e) => e.id === id) ?? EASES[1]).at

// ---------- Catálogo ----------

export interface MoveKind {
  id: string
  name: string
  group: string
  /** Para entrar o salir: `k` va de 1 (fuera) a 0 (en su sitio). Para un combo: `k` es la vuelta, de 0 a 1. */
  at: (k: number, a: number, color?: string, move?: Move) => Params
  /** Lleva un color que se puede cambiar. */
  colored?: boolean
  /** Acepta «bordes» y «suavidad» sin llevar color: en la cuadrícula, el espacio entre baldosas y sus esquinas. */
  edged?: boolean
  /** Al salir, si no es la entrada al revés (el barrido de píxeles sigue hacia el mismo lado). */
  leave?: MoveKind['at']
}

const kind = (group: string, id: string, name: string, at: MoveKind['at']): MoveKind => ({ group, id, name, at })

/**
 * El barrido de píxeles en cada dirección; la intensidad es el tamaño de los bloques. Va primero: es lo último que
 * se hizo.
 */
const PIXEL_WIPES: MoveKind[] = PIXEL_DIRECTIONS.map((d) => ({
  ...kind('Barrido de píxeles', `pw-${d.id}`, `Barrido de píxeles ${d.arrow}`, (k, a, color, move) =>
    pixelWipe(k, d.angle, { cell: 0.012 + 0.036 * a, color, ragged: move?.ragged, soft: move?.soft, tint: move?.tint }),
  ),
  // Se va por donde entró: lo primero que se tapa es lo primero que apareció.
  leave: (k, a, color, move) => pixelWipe(k, d.angle + Math.PI, { cell: 0.012 + 0.036 * a, color, ragged: move?.ragged, soft: move?.soft, tint: move?.tint }),
  colored: true,
}))

/**
 * La cuadrícula con cada orden (ver gridwipe.ts); la intensidad elige la cuadrícula (2×2, 3×3, 4×4, 5×3), «bordes»
 * deja un espacio entre baldosas y «suavidad» les redondea las esquinas mientras crecen.
 */
const GRID_WIPES: MoveKind[] = GRID_ORDERS.map((o, index) => ({
  ...kind('Cuadrícula', `gw-${o.id}`, `Cuadrícula · ${o.name}`, (k, a, _color, move) =>
    gridWipe(k, gridOfAmount(a), index, { gap: move?.ragged, corner: move?.soft }),
  ),
  // Se va en el mismo orden en que llegó: la primera baldosa en aparecer es la primera en irse.
  leave: (k, a, _color, move) => gridWipe(k, gridOfAmount(a), index, { gap: move?.ragged, corner: move?.soft, reverse: true }),
  edged: true,
}))

const TURN = Math.PI * 2
const fade = (k: number) => Math.max(0, Math.min(1, 1 - k))
/** Lo que aparece moviéndose se ve entero enseguida. */
const show = (k: number) => Math.max(0, Math.min(1, (1 - k) * 2.5))

/** Entradas; las salidas son las mismas vistas al revés. Lo último que se hizo va primero. */
export const ENTRANCES: MoveKind[] = [
  ...VFX_ENTRANCES,
  ...GRID_WIPES,
  ...PIXEL_WIPES,
  // Como si se moviera la cámara: el desenfoque va en la dirección del gesto.
  kind('Cámara', 'cam-zoom', 'Zoom de cámara', (k, a) => ({ zoom: 1 + 0.6 * a * k, zblur: 0.4 * a * k, alpha: show(k) })),
  kind('Cámara', 'cam-pan', 'Barrido de cámara', (k, a) => ({ dx: -0.9 * a * k, dblur: 0.4 * a * k, edge: 1, alpha: show(k) })),
  kind('Cámara', 'cam-tilt', 'Cabeceo de cámara', (k, a) => ({ dy: 0.9 * a * k, dblur: 0.4 * a * k, dangle: Math.PI / 2, edge: 1, alpha: show(k) })),
  kind('Cámara', 'cam-spin', 'Giro de lente', (k, a) => ({ angle: -0.7 * a * k, spin: 0.5 * a * k, zoom: 1 + 0.25 * a * k, alpha: show(k) })),
  kind('Cámara', 'cam-fish', 'Sale del ojo de pez', (k, a) => ({ fish: 0.85 * a * k, chroma: 0.03 * a * k, alpha: show(k) })),
  kind('Cámara', 'cam-focus', 'Enfoca de las orillas', (k, a) => ({ mkind: 2, mblur: 0.08 * a * k, mx: 0.5, my: 0.5, msize: 0.9 * (1 - k), msoft: 0.4, alpha: show(k) })),
  kind('Aparecer', 'fade', 'Fundido', (k) => ({ alpha: fade(k) })),
  kind('Aparecer', 'blurfade', 'Desenfoque', (k, a) => ({ alpha: show(k), blur: 0.06 * a * k })),
  kind('Aparecer', 'black', 'Desde negro', (k) => ({ dark: Math.min(1, Math.max(0, k)) })),
  kind('Aparecer', 'white', 'Desde blanco', (k, a) => ({ flash: Math.min(1, Math.max(0, k)) * (0.5 + a / 2) })),
  kind('Aparecer', 'gray', 'Gana color', (k) => ({ saturation: 1 - Math.max(0, k) })),
  kind('Aparecer', 'pixel', 'Pixelado', (k, a) => ({ pixel: 0.12 * a * Math.max(0, k), alpha: show(k) })),

  kind('Zoom', 'zoomin', 'Acercar', (k, a) => ({ zoom: 1 - 0.8 * a * k, alpha: show(k), edge: 1 })),
  kind('Zoom', 'zoomout', 'Alejar', (k, a) => ({ zoom: 1 + 2 * a * k, alpha: show(k) })),
  kind('Zoom', 'elastic', 'Zoom elástico', (k, a) => ({ zoom: Math.max(0.05, 1 - a * k + 0.25 * a * Math.sin(k * 9) * k), alpha: show(k), edge: 1 })),
  kind('Zoom', 'punch', 'Golpe de zoom', (k, a) => ({ zoom: 1 + 0.8 * a * Math.max(0, k) ** 2, split: 0.02 * a * k })),
  kind('Zoom', 'zoomblur', 'Zoom desenfocado', (k, a) => ({ zoom: 1 + 1.2 * a * k, blur: 0.04 * a * k, alpha: show(k) })),
  kind('Zoom', 'zoomspin', 'Zoom girando', (k, a) => ({ zoom: 1 - 0.85 * a * k, angle: -TURN * a * k, alpha: show(k), edge: 1 })),
  kind('Zoom', 'zoomtop', 'Zoom desde arriba', (k, a) => ({ zoom: 1 + a * k, dy: -0.4 * a * k, alpha: show(k) })),
  kind('Zoom', 'zoomside', 'Zoom desde un lado', (k, a) => ({ zoom: 1 + a * k, dx: -0.4 * a * k, alpha: show(k) })),

  kind('Deslizar', 'left', 'Desde la izquierda', (k, a) => ({ dx: -(0.2 + a) * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'right', 'Desde la derecha', (k, a) => ({ dx: (0.2 + a) * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'up', 'Desde abajo', (k, a) => ({ dy: (0.2 + a) * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'down', 'Desde arriba', (k, a) => ({ dy: -(0.2 + a) * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'topleft', 'Desde la esquina ↖', (k, a) => ({ dx: -a * k, dy: -a * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'topright', 'Desde la esquina ↗', (k, a) => ({ dx: a * k, dy: -a * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'bottomleft', 'Desde la esquina ↙', (k, a) => ({ dx: -a * k, dy: a * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'bottomright', 'Desde la esquina ↘', (k, a) => ({ dx: a * k, dy: a * k, edge: 1, alpha: show(k) })),
  kind('Deslizar', 'whip', 'Latigazo', (k, a) => ({ dx: 1.2 * a * k, blur: 0.02 * a * Math.abs(k), split: 0.03 * a * k, edge: 1, alpha: show(k) })),

  kind('Giro', 'spin', 'Girar ↻', (k, a) => ({ angle: -Math.PI * 2 * a * k, alpha: show(k), edge: 1 })),
  kind('Giro', 'spinback', 'Girar ↺', (k, a) => ({ angle: Math.PI * 2 * a * k, alpha: show(k), edge: 1 })),
  kind('Giro', 'tilt', 'Inclinado', (k, a) => ({ angle: 0.6 * a * k, zoom: 1 - 0.3 * a * k, alpha: show(k), edge: 1 })),
  kind('Giro', 'swing', 'Columpio', (k, a) => ({ angle: 0.5 * a * Math.sin(k * 10) * k, alpha: show(k), edge: 1 })),
  kind('Giro', 'flipx', 'Voltear de lado', (k) => ({ sx: Math.max(0.001, Math.cos(Math.min(1, Math.max(0, k)) * (Math.PI / 2))), alpha: show(k), edge: 1 })),
  kind('Giro', 'flipy', 'Voltear de arriba', (k) => ({ sy: Math.max(0.001, Math.cos(Math.min(1, Math.max(0, k)) * (Math.PI / 2))), alpha: show(k), edge: 1 })),

  kind('Forma', 'stretchx', 'Estirar a lo ancho', (k, a) => ({ sx: 1 + 2 * a * k, alpha: show(k) })),
  kind('Forma', 'stretchy', 'Estirar a lo alto', (k, a) => ({ sy: 1 + 2 * a * k, alpha: show(k) })),
  kind('Forma', 'squash', 'Aplastar', (k, a) => ({ sx: 1 + a * k, sy: Math.max(0.02, 1 - 0.95 * a * k), edge: 1, alpha: show(k) })),
  kind('Forma', 'jelly', 'Gelatina', (k, a) => ({ sx: 1 + 0.4 * a * Math.sin(k * 14) * k, sy: 1 - 0.4 * a * Math.sin(k * 14) * k, edge: 1, alpha: show(k) })),

  // Franja: se abre desde una línea en el centro (al salir, se cierra hasta ella).
  kind('Cine', 'band', 'Franja', (k) => ({ bars: 0.5 * Math.max(0, Math.min(1, k)) })),

  kind('Efecto', 'glitch', 'Glitch', (k, a) => ({ slice: 0.2 * a * Math.max(0, k), bands: 14, seed: Math.floor(k * 14 + 1e-4), split: 0.03 * a * k, alpha: show(k) })),
  kind('Efecto', 'shake', 'Sacudida', (k, a) => ({ dx: 0.08 * a * Math.sin(k * 40) * k, dy: 0.05 * a * Math.cos(k * 33) * k, zoom: 1 + 0.1 * a * k })),
  kind('Efecto', 'wave', 'Ondas', (k, a) => ({ wave: 0.08 * a * Math.max(0, k), waves: 5, phase: k * 12, alpha: show(k) })),

  // Por un camino curvo: k va de 1 (fuera) a 0 (en su sitio).
  kind('Trayectoria', 'arcleft', 'Arco desde la izquierda', (k, a) => ({ dx: -(0.4 + a) * k, dy: -0.7 * a * Math.sin(Math.max(0, Math.min(1, k)) * Math.PI), edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'arcright', 'Arco desde la derecha', (k, a) => ({ dx: (0.4 + a) * k, dy: -0.7 * a * Math.sin(Math.max(0, Math.min(1, k)) * Math.PI), edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'scurve', 'En forma de S', (k, a) => ({ dx: -(0.4 + a) * k, dy: 0.45 * a * Math.sin(k * Math.PI * 2), edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'spiral', 'En espiral', (k, a) => ({ dx: 0.6 * a * k * Math.cos(k * Math.PI * 3), dy: 0.6 * a * k * Math.sin(k * Math.PI * 3), zoom: Math.max(0.05, 1 - 0.7 * a * k), edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'dropbounce', 'Cae botando', (k, a) => ({ dy: -(0.5 + a) * k * Math.abs(Math.cos(k * 8)), edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'zigzag', 'En zigzag', (k, a) => ({ dx: -(0.4 + a) * k, dy: 0.28 * a * (Math.abs(((k * 4) % 2) - 1) * 2 - 1) * k, edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'swoop', 'Planeo desde abajo', (k, a) => ({ dx: -(0.3 + a) * k, dy: (0.3 + a) * k * k, angle: -0.5 * a * k, zoom: 1 + 0.4 * a * k, edge: 1, alpha: show(k) })),
  kind('Trayectoria', 'loop', 'Da una vuelta y llega', (k, a) => ({ dx: -a * k + 0.28 * a * Math.sin(k * Math.PI * 2), dy: 0.28 * a * (Math.cos(k * Math.PI * 2) - 1), edge: 1, alpha: show(k) })),
]

/** Mientras dura el clip; `k` va de 0 a 1 en cada vuelta. */
export const COMBOS: MoveKind[] = [
  kind('Ken Burns', 'kbin', 'Acercar despacio', (k, a) => ({ zoom: 1 + 0.5 * a * k })),
  kind('Ken Burns', 'kbout', 'Alejar despacio', (k, a) => ({ zoom: 1 + 0.5 * a * (1 - k) })),
  kind('Ken Burns', 'panleft', 'Paneo ←', (k, a) => ({ zoom: 1 + 0.4 * a, dx: 0.2 * a * (0.5 - k) * 2 * 0.5 })),
  kind('Ken Burns', 'panright', 'Paneo →', (k, a) => ({ zoom: 1 + 0.4 * a, dx: -0.2 * a * (0.5 - k) * 2 * 0.5 })),
  kind('Ken Burns', 'panup', 'Paneo ↑', (k, a) => ({ zoom: 1 + 0.4 * a, dy: 0.2 * a * (0.5 - k) * 2 * 0.5 })),
  kind('Ken Burns', 'pandown', 'Paneo ↓', (k, a) => ({ zoom: 1 + 0.4 * a, dy: -0.2 * a * (0.5 - k) * 2 * 0.5 })),
  kind('Ken Burns', 'diagin', 'Acercar en diagonal', (k, a) => ({ zoom: 1 + 0.5 * a * k, dx: -0.1 * a * k, dy: -0.1 * a * k })),
  kind('Ken Burns', 'diagout', 'Alejar en diagonal', (k, a) => ({ zoom: 1 + 0.5 * a * (1 - k), dx: 0.1 * a * (1 - k), dy: 0.1 * a * (1 - k) })),
  kind('Ken Burns', 'rotatein', 'Acercar girando', (k, a) => ({ zoom: 1 + 0.5 * a * k, angle: 0.12 * a * k })),

  kind('Vaivén', 'float', 'Flotar', (k, a) => ({ dy: 0.05 * a * Math.sin(k * TURN), edge: 1 })),
  kind('Vaivén', 'sway', 'Balanceo', (k, a) => ({ angle: 0.14 * a * Math.sin(k * TURN), zoom: 1 + 0.2 * a })),
  kind('Vaivén', 'drift', 'Deriva', (k, a) => ({ dx: 0.07 * a * Math.sin(k * TURN), dy: 0.05 * a * Math.cos(k * TURN), zoom: 1 + 0.15 * a })),
  kind('Vaivén', 'pendulum', 'Péndulo', (k, a) => ({ angle: 0.35 * a * Math.sin(k * TURN), cy: 0, edge: 1 })),
  kind('Vaivén', 'orbit', 'Órbita', (k, a) => ({ dx: 0.08 * a * Math.cos(k * TURN), dy: 0.08 * a * Math.sin(k * TURN), zoom: 1 + 0.18 * a })),
  kind('Vaivén', 'slide', 'Ida y vuelta', (k, a) => ({ dx: 0.2 * a * Math.sin(k * TURN), edge: 1 })),

  kind('Ritmo', 'pulse', 'Pulso', (k, a) => ({ zoom: 1 + 0.15 * a * Math.max(0, Math.sin(k * TURN)) })),
  kind('Ritmo', 'beat', 'Golpe', (k, a) => ({ zoom: 1 + 0.3 * a * Math.exp(-k * 7) })),
  kind('Ritmo', 'breathe', 'Respirar', (k, a) => ({ zoom: 1 + 0.12 * a * (0.5 - 0.5 * Math.cos(k * TURN)) })),
  kind('Ritmo', 'jump', 'Saltar', (k, a) => ({ dy: -0.12 * a * Math.abs(Math.sin(k * TURN)), edge: 1 })),
  kind('Ritmo', 'blink', 'Parpadear', (k, a) => ({ alpha: k < 0.5 ? 1 : 1 - a })),
  kind('Ritmo', 'flash', 'Destellar', (k, a) => ({ flash: a * Math.exp(-k * 9) })),
  kind('Ritmo', 'blurpulse', 'Enfocar y desenfocar', (k, a) => ({ blur: 0.03 * a * (0.5 - 0.5 * Math.cos(k * TURN)) })),

  kind('Trayectoria', 'pathcircle', 'En círculo', (k, a) => ({ dx: 0.22 * a * Math.sin(k * TURN), dy: 0.22 * a * (1 - Math.cos(k * TURN)) - 0.22 * a, edge: 1 })),
  kind('Trayectoria', 'patheight', 'En ocho', (k, a) => ({ dx: 0.26 * a * Math.sin(k * TURN), dy: 0.13 * a * Math.sin(k * TURN * 2), edge: 1 })),
  kind('Trayectoria', 'pathwave', 'Va y viene ondulando', (k, a) => ({ dx: 0.28 * a * Math.sin(k * TURN), dy: 0.09 * a * Math.sin(k * TURN * 4), angle: 0.08 * a * Math.cos(k * TURN * 4), edge: 1 })),
  kind('Trayectoria', 'pathsquare', 'Por las cuatro esquinas', (k, a) => {
    const side = Math.max(-1, Math.min(1, Math.sin(k * TURN) * 2.2))
    const up = Math.max(-1, Math.min(1, -Math.cos(k * TURN) * 2.2))
    return { dx: 0.2 * a * side, dy: 0.16 * a * up, edge: 1 }
  }),
  kind('Trayectoria', 'pathdiagonal', 'De esquina a esquina', (k, a) => ({ dx: 0.26 * a * Math.sin(k * TURN), dy: 0.18 * a * Math.sin(k * TURN), edge: 1 })),

  kind('Giro', 'turn', 'Girar sin parar', (k, a) => ({ angle: k * TURN * (a < 0.5 ? 1 : 2), edge: 1 })),
  kind('Giro', 'wobble', 'Tambaleo', (k, a) => ({ angle: 0.1 * a * Math.sin(k * TURN * 3), zoom: 1 + 0.1 * a })),
  kind('Giro', 'coin', 'Moneda', (k) => ({ sx: Math.max(0.02, Math.abs(Math.cos(k * Math.PI))), edge: 1 })),
  kind('Giro', 'rubber', 'Goma', (k, a) => ({ sx: 1 + 0.2 * a * Math.sin(k * TURN), sy: 1 - 0.2 * a * Math.sin(k * TURN), edge: 1 })),
]

export const movesOf = (slot: Slot) => (slot === 'combo' ? COMBOS : ENTRANCES)
const find = (slot: Slot, id: string) => movesOf(slot).find((m) => m.id === id)
export const moveName = (slot: Slot, id: string) => find(slot, id)?.name ?? id

export const DEFAULT_MOVE: Record<Slot, Omit<Move, 'id'>> = {
  in: { amount: 0.5, duration: 0.8, ease: 'brake' },
  out: { amount: 0.5, duration: 0.8, ease: 'speedup' },
  combo: { amount: 0.5, duration: 3, ease: 'smooth' },
}

export const hasMotion = (motion: Motion | undefined) => Boolean(motion?.in || motion?.out || motion?.combo)

/** Junta dos listas de cambios: las escalas se multiplican, los desplazamientos se suman. */
function merge(into: Params, extra: Params): void {
  for (const [key, value] of Object.entries(extra) as [keyof Params, number][]) {
    const before = into[key]
    if (before === undefined) into[key] = value
    else if (key === 'zoom' || key === 'sx' || key === 'sy' || key === 'alpha' || key === 'saturation') into[key] = before * value
    else if (key === 'edge' || key === 'cx' || key === 'cy' || key === 'bands' || key === 'waves') into[key] = value
    else into[key] = before + value
  }
}

/** Lo que tarda cada golpe en llegar. */
const HIT = 0.2

/** Cuánto se ha avanzado, de 0 a 1, con un paso suave en cada golpe. */
export function stepped(beats: number[], time: number): number {
  return beats.reduce((sum, beat) => {
    const t = Math.max(0, Math.min(1, (time - beat) / HIT))
    return sum + t * t * (3 - 2 * t)
  }, 0) / beats.length
}

/**
 * Los números de las animaciones de un clip en un instante. `center` es el centro de la
 * capa en el cuadro: alrededor de él se amplía y se gira; `size`, su ancho y alto (fracciones del cuadro).
 */
export function motionParams(motion: Motion, time: number, length: number, center: [number, number] = [0.5, 0.5], size?: [number, number]): number[] {
  const result: Params = {}
  const entrance = motion.in && find('in', motion.in.id)
  if (entrance) {
    const move = motion.in!
    const span = Math.max(0.05, Math.min(move.duration, length))
    const delay = Math.max(0, move.delay ?? 0)
    if (move.beats?.length) {
      const done = stepped(move.beats, time)
      if (done < 1) merge(result, entrance.at(1 - done, move.amount, move.color, move))
    } else if (time >= delay && time < span + delay) merge(result, entrance.at(1 - easeOf(move.ease)(Math.max(0, (time - delay) / span)), move.amount, move.color, move))
  }
  const exit = motion.out && find('out', motion.out.id)
  if (exit) {
    const move = motion.out!
    const span = Math.max(0.05, Math.min(move.duration, length))
    const delay = Math.max(0, move.delay ?? 0)
    const at = exit.leave ?? exit.at
    if (move.beats?.length) {
      const done = stepped(move.beats, time)
      if (done > 0) merge(result, at(done, move.amount, move.color, move))
    } else if (time > length - span - delay) merge(result, at(easeOf(move.ease)(Math.min(1, (time - (length - span - delay)) / span)), move.amount, move.color, move))
  }
  const combo = motion.combo && find('combo', motion.combo.id)
  if (combo) {
    const move = motion.combo!
    const turn = Math.max(0.2, move.duration)
    // Los de Ken Burns recorren el clip una sola vez; los demás repiten.
    const once = combo.group === 'Ken Burns'
    const k = once ? Math.max(0, Math.min(1, time / Math.max(0.05, length))) : (time % turn) / turn
    merge(result, combo.at(easeOf(move.ease)(k), move.amount))
  }
  result.time = time
  const [x, y] = center
  // Los que giran sobre un borde lo llevan escrito; el resto, sobre el centro de la capa.
  result.cx = x + ((result.cx ?? 0.5) - 0.5)
  result.cy = y + ((result.cy ?? 0.5) - 0.5)
  // El barrido de píxeles recorre solo la caja de la capa (si se sabe y no llena el cuadro).
  if ((result.pwipe || result.gwipe) && size && (size[0] < 0.999 || size[1] < 0.999)) {
    result.pwbx = x - size[0] / 2
    result.pwby = y - size[1] / 2
    result.pwbw = Math.max(0.01, size[0])
    result.pwbh = Math.max(0.01, size[1])
  }
  return pack(result)
}
