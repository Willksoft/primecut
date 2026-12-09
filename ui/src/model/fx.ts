import type { FxTrack } from './fxanim.ts'
/**
 * Catálogo de transiciones, efectos y filtros. La vista previa los dibuja con WebGL
 * (media/gl.ts) y la exportación con filtros de FFmpeg que hacen la misma cuenta.
 */

import type { FxKeys } from './fxanim.ts'
import type { LayerFx } from './layerfx.ts'
import { LUT_ENTRIES } from './luts.ts'

/** Identificador de las capas de efectos: no usan archivo, actúan sobre lo de debajo. */
export const ADJUSTMENT = 'adjustment'

export interface Transition {
  id: string
  /** Segundos, repartidos a los dos lados del corte. */
  duration: number
}

/** «tiles»: como la lineal, pero entera por baldosas de un cuarto del alto (cada una con un poco de azar). */
export type ZoneKind = 'all' | 'linear' | 'radial' | 'band' | 'tiles'

/** Dónde actúa un efecto de zona: forma, centro, ángulo, desde dónde, suavidad, invertida y desvanecer. */
export interface Zone {
  kind?: ZoneKind
  /** Centro, en fracciones del cuadro. */
  x?: number
  y?: number
  /** Hacia dónde crece (lineal y franja), en grados; 90 = hacia abajo. */
  angle?: number
  /** Desde dónde empieza, en altos del cuadro. */
  size?: number
  soft?: number
  invert?: boolean
  /** De 0 a 1: además de desenfocar, desvanece. */
  fade?: number
}

export interface Applied {
  zone?: Zone
  /** Solo en `LAYER_EFFECT` (lo pone la composición): las propiedades de la capa y su reloj. */
  layer?: { fx?: LayerFx; keys?: FxKeys; shift: number; rate: number }
  id: string
  /** Intensidad, de 0 a 1. */
  amount: number
  /** Apagado con el ojo: se queda en la lista con sus ajustes, pero no se ve ni se exporta. */
  off?: boolean
  /** Solo en los efectos con controles (ver aefx.ts): lo elegido en cada uno, por nombre, en las unidades que se ven. */
  values?: Record<string, number>
  /** Solo en los animados: lo rápido que va (1 = como viene). */
  speed?: number
  /** Cuánto pesa cada cosa que hace (1 = como viene), por nombre de número. */
  tune?: Record<string, number>
  /** Otro color para los de luz. */
  tint?: string
  /** La fuerza cambiando con el tiempo (solo los animados). El instante es del original. */
  amountKeys?: FxTrack
  /** Solo al componer: de dónde cuenta ese tiempo. */
  clock?: { shift: number; rate: number }
}

export interface Entry {
  id: string
  name: string
  group: string
}

const list = (group: string, entries: [string, string][]): Entry[] => entries.map(([id, name]) => ({ id, name, group }))

/** Los identificadores son los de `xfade` de FFmpeg. */
export const TRANSITIONS: Entry[] = [
  ...list('Fundidos', [
    ['fade', 'Fundido'],
    ['fadeblack', 'A negro'],
    ['fadewhite', 'A blanco'],
    ['fadegrays', 'A grises'],
    ['dissolve', 'Disolver'],
    ['pixelize', 'Píxeles'],
    ['zoomin', 'Acercar'],
  ]),
  ...list('Barridos', [
    ['wipeleft', 'Izquierda'],
    ['wiperight', 'Derecha'],
    ['wipeup', 'Arriba'],
    ['wipedown', 'Abajo'],
    ['smoothleft', 'Suave izq.'],
    ['smoothright', 'Suave der.'],
    ['smoothup', 'Suave arriba'],
    ['smoothdown', 'Suave abajo'],
    ['wipetl', 'Esquina ↖'],
    ['wipetr', 'Esquina ↗'],
    ['wipebl', 'Esquina ↙'],
    ['wipebr', 'Esquina ↘'],
    ['diagtl', 'Diagonal ↖'],
    ['diagtr', 'Diagonal ↗'],
    ['diagbl', 'Diagonal ↙'],
    ['diagbr', 'Diagonal ↘'],
  ]),
  ...list('Movimiento', [
    ['slideleft', 'Empujar izq.'],
    ['slideright', 'Empujar der.'],
    ['slideup', 'Empujar arriba'],
    ['slidedown', 'Empujar abajo'],
    ['coverleft', 'Tapar izq.'],
    ['coverright', 'Tapar der.'],
    ['coverup', 'Tapar arriba'],
    ['coverdown', 'Tapar abajo'],
    ['revealleft', 'Destapar izq.'],
    ['revealright', 'Destapar der.'],
    ['revealup', 'Destapar arriba'],
    ['revealdown', 'Destapar abajo'],
    // Sin squeezeh ni squeezev: en el último cuadro dividen por cero y FFmpeg se cae.
  ]),
  ...list('Formas', [
    ['circleopen', 'Círculo abre'],
    ['circleclose', 'Círculo cierra'],
    ['circlecrop', 'Foco redondo'],
    ['rectcrop', 'Foco cuadrado'],
    ['vertopen', 'Telón abre'],
    ['vertclose', 'Telón cierra'],
    ['horzopen', 'Párpado abre'],
    ['horzclose', 'Párpado cierra'],
    ['radial', 'Reloj'],
    ['hlslice', 'Lamas izq.'],
    ['hrslice', 'Lamas der.'],
    ['vuslice', 'Lamas arriba'],
    ['vdslice', 'Lamas abajo'],
  ]),
]

export const EFFECTS: Entry[] = [
  ...list('Enfoque', [
    ['blur', 'Desenfoque'],
    ['sharpen', 'Nitidez'],
    ['glow', 'Resplandor'],
    ['pixelate', 'Pixelar'],
  ]),
  ...list('Forma', [
    ['mirror', 'Espejo'],
    ['mirrorv', 'Reflejo vertical'],
    ['kaleido', 'Caleidoscopio'],
    ['fliph', 'Voltear horizontal'],
    ['flipv', 'Voltear vertical'],
    ['shake', 'Vibración'],
  ]),
  ...list('Estilo', [
    ['vignette', 'Viñeta'],
    ['grain', 'Grano'],
    ['bars', 'Franjas de cine'],
    ['scanlines', 'Líneas de TV'],
    ['rgbshift', 'Separar colores'],
    ['negative', 'Negativo'],
    ['posterize', 'Póster'],
    ['emboss', 'Relieve'],
  ]),
]

/** Los fijos y los animados (que se apuntan solos al cargar animfx). */
export const ALL_EFFECTS: Entry[] = [...EFFECTS]

/** Color: mezcla de canales, contraste y un desplazamiento por canal. */
export interface Grade {
  /** 3×3 por filas. */
  matrix: number[]
  contrast: number
  lift: [number, number, number]
}

const LUMA = [0.2126, 0.7152, 0.0722]
const SAME = [1, 0, 0, 0, 1, 0, 0, 0, 1]

/** Saturación `s` seguida de una ganancia por canal. */
const toned = (s: number, red = 1, green = 1, blue = 1): number[] =>
  [red, green, blue].flatMap((gain, row) => LUMA.map((l, column) => gain * (l * (1 - s) + (row === column ? s : 0))))

const grade = (matrix: number[], contrast = 1, lift: Grade['lift'] = [0, 0, 0]): Grade => ({ matrix, contrast, lift })

const LOOKS: [string, string, string, Grade][] = [
  ['bn', 'Blanco y negro', 'Blanco y negro', grade(toned(0))],
  ['noir', 'Noir', 'Blanco y negro', grade(toned(0), 1.5, [-0.02, -0.02, -0.02])],
  ['plata', 'Plata', 'Blanco y negro', grade(toned(0, 1.05, 1.06, 1.1), 0.9, [0.05, 0.05, 0.06])],
  ['sepia', 'Sepia', 'Blanco y negro', grade([0.393, 0.769, 0.189, 0.349, 0.686, 0.168, 0.272, 0.534, 0.131])],
  ['calido', 'Cálido', 'Tonos', grade(toned(1.05, 1.1, 1.01, 0.88))],
  ['frio', 'Frío', 'Tonos', grade(toned(1, 0.9, 1.0, 1.14))],
  ['dorado', 'Dorado', 'Tonos', grade(toned(1.1, 1.16, 1.04, 0.8), 1.05, [0.02, 0.01, -0.02])],
  ['atardecer', 'Atardecer', 'Tonos', grade(toned(1.2, 1.2, 0.95, 0.85), 1.08)],
  ['noche', 'Azul noche', 'Tonos', grade(toned(0.7, 0.75, 0.88, 1.2), 1.12, [-0.03, -0.02, 0.01])],
  ['bosque', 'Bosque', 'Tonos', grade(toned(0.95, 0.9, 1.08, 0.9), 1.05)],
  ['rosa', 'Rosa', 'Tonos', grade(toned(1, 1.12, 0.94, 1.05), 0.98, [0.03, 0, 0.02])],
  ['invierno', 'Invierno', 'Tonos', grade(toned(0.75, 0.96, 1.02, 1.14), 0.96, [0.03, 0.04, 0.06])],
  ['vivo', 'Vívido', 'Estilo', grade(toned(1.45), 1.12)],
  ['apagado', 'Apagado', 'Estilo', grade(toned(0.55), 0.95)],
  ['contraste', 'Alto contraste', 'Estilo', grade(toned(1.05), 1.4)],
  ['suave', 'Suave', 'Estilo', grade(toned(0.9), 0.82, [0.05, 0.05, 0.05])],
  ['pastel', 'Pastel', 'Estilo', grade(toned(0.75, 1.05, 1.04, 1.05), 0.8, [0.1, 0.09, 0.1])],
  ['cine', 'Cine', 'Película', grade([1.12, 0.02, -0.1, -0.03, 1.02, 0.02, -0.08, 0.06, 1.02], 1.14, [0.01, 0, 0.015])],
  ['vintage', 'Vintage', 'Película', grade([0.82, 0.22, 0.04, 0.08, 0.88, 0.04, 0.06, 0.16, 0.7], 0.88, [0.07, 0.05, 0.04])],
  ['desvaido', 'Desvaído', 'Película', grade(toned(0.8), 0.72, [0.08, 0.08, 0.09])],
  ['polaroid', 'Polaroid', 'Película', grade(toned(1.1, 1.08, 1.03, 0.94), 0.9, [0.07, 0.05, 0.08])],
  ['cruzado', 'Revelado cruzado', 'Película', grade([1.1, -0.05, 0, 0, 1.1, -0.05, 0, 0.1, 0.8], 1.18, [-0.03, 0.01, 0.07])],
  ['retro', 'Retro 70', 'Película', grade([1.05, 0.12, -0.05, 0.02, 0.96, 0.02, -0.02, 0.08, 0.78], 0.92, [0.06, 0.03, 0])],
  ['neon', 'Neón', 'Película', grade([1.25, -0.15, 0.15, -0.1, 1.1, 0.1, 0.1, -0.15, 1.35], 1.2)],

  ['carbon', 'Carbón', 'Blanco y negro', grade(toned(0), 1.8, [-0.08, -0.08, -0.08])],
  ['niebla', 'Niebla', 'Blanco y negro', grade(toned(0), 0.65, [0.14, 0.14, 0.15])],
  ['selenio', 'Selenio', 'Blanco y negro', grade(toned(0, 1.04, 0.98, 1.08), 1.15)],
  ['cobre', 'Cobre', 'Blanco y negro', grade(toned(0, 1.18, 0.96, 0.78), 1.1)],
  ['cian', 'Cianotipo', 'Blanco y negro', grade(toned(0, 0.72, 0.98, 1.25), 1.12)],

  ['miel', 'Miel', 'Tonos', grade(toned(1, 1.18, 1.06, 0.72), 0.98, [0.03, 0.02, -0.02])],
  ['coral', 'Coral', 'Tonos', grade(toned(1.1, 1.16, 0.97, 0.95), 1.04, [0.02, 0, 0])],
  ['lavanda', 'Lavanda', 'Tonos', grade(toned(0.9, 1.05, 0.96, 1.16), 0.96, [0.03, 0.02, 0.05])],
  ['menta', 'Menta', 'Tonos', grade(toned(0.95, 0.9, 1.1, 1.02), 0.98, [0, 0.03, 0.02])],
  ['oceano', 'Océano', 'Tonos', grade(toned(1.05, 0.78, 1.02, 1.2), 1.08)],
  ['otono', 'Otoño', 'Tonos', grade([1.15, 0.1, -0.08, 0.02, 0.95, 0, -0.05, 0.02, 0.8], 1.08)],
  ['primavera', 'Primavera', 'Tonos', grade(toned(1.25, 1.03, 1.08, 0.96), 0.98, [0.02, 0.03, 0.01])],
  ['desierto', 'Desierto', 'Tonos', grade(toned(0.8, 1.18, 1.02, 0.82), 1.05, [0.04, 0.02, 0])],
  ['hielo', 'Hielo', 'Tonos', grade(toned(0.7, 0.92, 1.05, 1.18), 1.02, [0.06, 0.08, 0.1])],
  ['vino', 'Vino', 'Tonos', grade(toned(0.9, 1.1, 0.82, 0.95), 1.15, [-0.01, -0.03, -0.01])],

  ['hdr', 'Más detalle', 'Estilo', grade(toned(1.2), 1.22, [0.02, 0.02, 0.02])],
  ['moda', 'Moda', 'Estilo', grade(toned(0.85, 1.06, 1.0, 1.03), 1.18, [0.03, 0.02, 0.03])],
  ['comida', 'Comida', 'Estilo', grade(toned(1.35, 1.08, 1.02, 0.92), 1.08)],
  ['retrato', 'Piel suave', 'Estilo', grade(toned(0.95, 1.07, 1.01, 0.97), 0.92, [0.04, 0.03, 0.03])],
  ['paisaje', 'Paisaje', 'Estilo', grade(toned(1.4, 0.98, 1.06, 1.06), 1.12)],
  ['nocturno', 'Nocturno', 'Estilo', grade(toned(0.85, 0.85, 0.95, 1.15), 1.2, [-0.06, -0.05, -0.02])],
  ['luminoso', 'Luminoso', 'Estilo', grade(toned(1.05), 0.95, [0.1, 0.1, 0.1])],
  ['sombrio', 'Sombrío', 'Estilo', grade(toned(0.7), 1.15, [-0.1, -0.1, -0.09])],
  ['lavado', 'Lavado', 'Estilo', grade(toned(0.6, 1.02, 1.02, 1.05), 0.7, [0.14, 0.13, 0.13])],

  ['tealorange', 'Turquesa y naranja', 'Película', grade([1.18, 0.04, -0.16, -0.04, 1.02, 0.04, -0.14, 0.1, 1.08], 1.16)],
  ['matrix', 'Verde código', 'Película', grade([0.6, 0.15, 0.05, 0.15, 1.1, 0.1, 0.05, 0.2, 0.65], 1.2, [-0.03, 0.02, -0.03])],
  ['western', 'Western', 'Película', grade([1.2, 0.18, -0.1, 0.05, 0.92, 0, -0.08, 0, 0.7], 1.2, [0.02, 0, -0.02])],
  ['thriller', 'Suspense', 'Película', grade(toned(0.55, 0.88, 1.02, 1.05), 1.3, [-0.06, -0.04, -0.03])],
  ['romance', 'Romance', 'Película', grade(toned(0.92, 1.12, 0.98, 1.02), 0.9, [0.07, 0.04, 0.05])],
  ['ochentas', 'Años 80', 'Película', grade([1.15, -0.05, 0.1, 0, 0.95, 0.1, 0.1, 0, 1.2], 1.05, [0.05, 0.01, 0.08])],
  ['noventas', 'Años 90', 'Película', grade([0.95, 0.1, 0, 0.02, 1, 0.02, 0, 0.08, 0.9], 0.88, [0.06, 0.07, 0.06])],
  ['sepiasuave', 'Sepia suave', 'Película', grade([0.7, 0.4, 0.1, 0.2, 0.85, 0.05, 0.15, 0.3, 0.6], 0.95)],
  ['lomo', 'Lomo', 'Película', grade(toned(1.35, 1.05, 1, 0.95), 1.35, [-0.03, -0.03, 0])],
  ['kodak', 'Película cálida', 'Película', grade([1.08, 0.04, -0.03, 0, 1.01, 0, -0.02, 0.03, 0.92], 1.06, [0.03, 0.02, 0])],
  ['fuji', 'Película fría', 'Película', grade([0.96, 0.02, 0.01, 0, 1.04, 0.01, 0.01, 0.04, 1.02], 1.08, [0, 0.02, 0.03])],
]

/** Todos los LUTs: los de matriz de aquí y los de tabla de `luts.ts`. */
export const FILTERS: Entry[] = [...LOOKS.map(([id, name, group]) => ({ id, name, group })), ...LUT_ENTRIES]

/** El filtro a la intensidad pedida: con 0 no cambia nada. */
export function filterGrade(filter: Applied): Grade | null {
  const look = LOOKS.find(([id]) => id === filter.id)?.[3]
  const t = Math.max(0, Math.min(1, filter.amount))
  if (!look || t === 0) return null
  const mix = (from: number, to: number) => Math.round((from + (to - from) * t) * 1e4) / 1e4
  return {
    matrix: look.matrix.map((v, i) => mix(SAME[i], v)),
    contrast: mix(1, look.contrast),
    lift: [mix(0, look.lift[0]), mix(0, look.lift[1]), mix(0, look.lift[2])],
  }
}

export const nameOf = (entries: Entry[], id: string) => entries.find((e) => e.id === id)?.name ?? id

/** Un efecto recién puesto: los de forma van enteros; los demás, a media intensidad. */
export const defaultAmount = (id: string) =>
  ['mirror', 'mirrorv', 'kaleido', 'fliph', 'flipv', 'negative'].includes(id) || id.startsWith('a-ae-') ? 1 : id.startsWith('a-') ? 0.7 : 0.5

/** Los que no tienen intensidad: o están o no. */
export const hasAmount = (id: string) => !['mirror', 'mirrorv', 'kaleido', 'fliph', 'flipv'].includes(id)

/**
 * Los efectos fijos, en movimiento: o se cambian por su versión animada o llevan además un
 * movimiento. El grano y la vibración ya se mueven solos.
 */
export const LIVELY: Record<string, string[]> = {
  blur: ['a-focus'],
  sharpen: ['sharpen', 'a-pulse'],
  glow: ['glow', 'a-breathe'],
  pixelate: ['a-pixel'],
  mirror: ['mirror', 'a-sway'],
  mirrorv: ['mirrorv', 'a-wave'],
  kaleido: ['kaleido', 'a-spin'],
  fliph: ['a-flipbeat'],
  flipv: ['flipv', 'a-bounce'],
  vignette: ['a-vignette'],
  bars: ['a-bars'],
  scanlines: ['scanlines', 'a-handheld'],
  rgbshift: ['a-rgb'],
  negative: ['a-negative'],
  posterize: ['posterize', 'a-huebeat'],
  emboss: ['emboss', 'a-handheld'],
}

/** Lo que de verdad se pone al elegir un efecto. */
export const recipe = (id: string, live: boolean): string[] => (live && LIVELY[id]) || [id]

export const DEFAULT_TRANSITION = 0.8
