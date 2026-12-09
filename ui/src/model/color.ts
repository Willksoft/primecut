/**
 * Corrección de color básica. Se hace en tres pasos sencillos (ganancia por canal,
 * contraste y saturación) que la vista previa y el motor aplican igual.
 */
import { applyCurves, hasCurves, type ToneCurves } from './tonecurve.ts'

/** Cada ajuste va de -1 a 1; 0 = sin cambio. */
export interface Color {
  exposure?: number
  contrast?: number
  saturation?: number
  /** Negativo enfría, positivo calienta. */
  temperature?: number
  /** Negativo verdea, positivo tira a magenta. */
  tint?: number
  /** Giro de todos los colores: -1 a 1 es media vuelta a cada lado. */
  hue?: number
  /** Ruedas por zonas de luz. */
  master?: Wheel
  shadows?: Wheel
  mids?: Wheel
  highlights?: Wheel
  /** Curvas de todo, rojo, verde y azul (ver tonecurve.ts). */
  curves?: ToneCurves
}

/** Una rueda: hacia dónde se empuja el color (x, y dentro del círculo), brillo y saturación. */
export interface Wheel {
  x?: number
  y?: number
  light?: number
  saturation?: number
}

export const ZONES: [key: 'master' | 'shadows' | 'mids' | 'highlights', name: string][] = [
  ['master', 'Maestro'],
  ['shadows', 'Sombras'],
  ['mids', 'Medios'],
  ['highlights', 'Luces'],
]

const idle = (wheel: Wheel | undefined) => !wheel || (!wheel.x && !wheel.y && !wheel.light && !wheel.saturation)

/** Usa algo que va por tabla de color (ruedas, curvas, tinte o tono). */
export const isAdvanced = (color: Color | undefined) =>
  Boolean(color && (color.tint || color.hue || ZONES.some(([zone]) => !idle(color[zone])) || hasCurves(color.curves)))

/** Todo lo que cambia la tabla, para saber si dos son la misma. */
export const tableKey = (color: Color): unknown[] => [color.tint, color.hue, color.master, color.shadows, color.mids, color.highlights, color.curves]

/** Sin ajustes básicos (los de los deslizadores de siempre). */
export const isBasicNeutral = (color: Color | undefined) =>
  !color || (!color.exposure && !color.contrast && !color.saturation && !color.temperature)

export const isNeutral = (color: Color | undefined) => isBasicNeutral(color) && !isAdvanced(color)

export interface Stages {
  /** Ganancia de rojo, verde y azul. */
  gain: [number, number, number]
  /** Factor de contraste alrededor del gris medio. */
  contrast: number
  /** 1 = igual, 0 = blanco y negro. */
  saturation: number
}

export function stages({ exposure = 0, contrast = 0, saturation = 0, temperature = 0 }: Color): Stages {
  // Los límites dejan cada ganancia por debajo de 2, que es lo que admite el motor.
  const light = 2 ** (exposure * 0.8)
  return {
    gain: [light * (1 + 0.14 * temperature), light, light * (1 - 0.14 * temperature)],
    contrast: 1 + contrast * 0.6,
    saturation: 1 + saturation * 0.9,
  }
}

const LUMA = [0.2126, 0.7152, 0.0722]

/** Matriz 3×3 (por filas) que cambia la saturación sin cambiar el gris. */
export function saturationMatrix(saturation: number): number[] {
  return [0, 1, 2].flatMap((row) => LUMA.map((l, column) => l * (1 - saturation) + (row === column ? saturation : 0)))
}

/** Puntos por lado de la tabla de color. */
export const LUT_SIZE = 17

/** El color (0 a 1) hacia el que apunta un punto de la rueda, sin cambiar su luz media. */
export function wheelTint(x: number, y: number): [number, number, number] {
  const radius = Math.min(1, Math.hypot(x, y))
  if (!radius) return [0, 0, 0]
  // Arriba el rojo; en el sentido del reloj, hacia el verde y el azul.
  const angle = Math.atan2(x, -y)
  const channel = (shift: number) => Math.cos(angle - shift) * radius
  return [channel(0), channel((2 * Math.PI) / 3), channel((4 * Math.PI) / 3)]
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const luma = (r: number, g: number, b: number) => LUMA[0] * r + LUMA[1] * g + LUMA[2] * b

/** Los ajustes avanzados sobre un color de 0 a 1. */
export function grade(color: Color, r: number, g: number, b: number): [number, number, number] {
  const { tint = 0, hue = 0 } = color
  if (tint) {
    r *= 1 + tint * 0.07
    g *= 1 - tint * 0.14
    b *= 1 + tint * 0.07
  }
  if (hue) {
    // Giro en YIQ: la luz se queda donde estaba.
    const angle = hue * Math.PI
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    const i = 0.596 * r - 0.274 * g - 0.322 * b
    const q = 0.211 * r - 0.523 * g + 0.312 * b
    const ii = i * Math.cos(angle) - q * Math.sin(angle)
    const qq = i * Math.sin(angle) + q * Math.cos(angle)
    r = y + 0.956 * ii + 0.621 * qq
    g = y - 0.272 * ii - 0.647 * qq
    b = y - 1.106 * ii + 1.703 * qq
  }
  r = clamp(r)
  g = clamp(g)
  b = clamp(b)

  const light = luma(r, g, b)
  const dark = (1 - light) ** 2
  const bright = light ** 2
  const weights = { master: 1, shadows: dark, mids: 1 - dark - bright, highlights: bright }
  let saturation = 1
  for (const [zone] of ZONES) {
    const wheel = color[zone]
    if (idle(wheel)) continue
    const weight = weights[zone]
    const [tr, tg, tb] = wheelTint(wheel!.x ?? 0, wheel!.y ?? 0)
    const lift = (wheel!.light ?? 0) * 0.25
    r += weight * (tr * 0.2 + lift)
    g += weight * (tg * 0.2 + lift)
    b += weight * (tb * 0.2 + lift)
    saturation *= 1 + weight * (wheel!.saturation ?? 0)
  }
  if (saturation !== 1) {
    const gray = luma(r, g, b)
    r = gray + (r - gray) * saturation
    g = gray + (g - gray) * saturation
    b = gray + (b - gray) * saturation
  }
  r = clamp(r)
  g = clamp(g)
  b = clamp(b)
  // Las curvas van al final: se dibujan sobre lo que ya se ve.
  return hasCurves(color.curves) ? toned(color.curves!)(r, g, b) : [r, g, b]
}

/** La última curva preparada: la tabla pregunta miles de veces seguidas por la misma. */
let ready: { of: ToneCurves; apply: ReturnType<typeof applyCurves> } | null = null
const toned = (curves: ToneCurves) => {
  if (ready?.of !== curves) ready = { of: curves, apply: applyCurves(curves) }
  return ready.apply
}

const tables = new Map<string, Uint8Array>()

/** Tabla de color en bytes RGB; el rojo cambia más deprisa, como en los archivos .cube. */
export function lutOf(color: Color): Uint8Array {
  const key = JSON.stringify(tableKey(color))
  const known = tables.get(key)
  if (known) return known
  const n = LUT_SIZE
  const table = new Uint8Array(n * n * n * 3)
  let at = 0
  for (let b = 0; b < n; b++)
    for (let g = 0; g < n; g++)
      for (let r = 0; r < n; r++) {
        const out = grade(color, r / (n - 1), g / (n - 1), b / (n - 1))
        for (const value of out) table[at++] = Math.round(value * 255)
      }
  if (tables.size > 24) tables.clear()
  tables.set(key, table)
  return table
}

export function base64(bytes: Uint8Array): string {
  // Por bloques: pasar cientos de miles de bytes de golpe desborda la pila.
  let text = ''
  for (let at = 0; at < bytes.length; at += 0x8000) text += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(text)
}
