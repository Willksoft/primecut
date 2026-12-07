/**
 * «Nuevos»: las piezas del último video de referencia (anillos de palabras, globo de
 * degradado, campo de puntos y burbuja de mensaje). Se dibujan en media/nuevos.ts y
 * media/speech.ts. Colores: acento, panel y tinta.
 */
import type { KitKind } from './kit.ts'

/** Las palabras de un anillo: una por línea o separadas por «·». */
export function ringWords(text: string | undefined): string[] {
  return (text ?? '')
    .split(/[\n·]+/)
    .map((word) => word.trim())
    .filter(Boolean)
    .slice(0, 40)
}

/** Sentido de giro y opacidad del anillo, elegidos con su diseño. */
export function ringLook(style: string | undefined): { direction: number; opacity: number } {
  const tenue = style === 'tenue'
  const intenso = style === 'intenso'
  return { direction: style === 'antihorario' ? -1 : 1, opacity: tenue ? 0.32 : intenso ? 0.85 : 0.55 }
}

/** Ajustes del campo de puntos: densidad (columnas), brillo de la nube y hueco central. */
export function dotFieldSettings(
  second: string | undefined,
  value: number,
  size: number | undefined,
): { density: number; glow: number; hole: number; dotSize: number } {
  const numbers = (second ?? '')
    .split(/[\n|,;]+/)
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .map(Number)
    .filter((n) => Number.isFinite(n))
  const clamp01 = (n: number | undefined, usual: number) => (n === undefined ? usual : Math.max(0, Math.min(1, n)))
  return {
    density: Math.max(8, Math.min(48, Math.round(value > 0 ? value : 20))),
    glow: clamp01(numbers[0], 0.55),
    hole: clamp01(numbers[1], 0.28),
    dotSize: size && size > 0 ? size : 1,
  }
}

/** Los colores de un degradado fluido en un momento: una rejilla de `cols` × `rows`, tres valores (rojo, verde, azul) por casilla. */
export interface Degradado {
  cols: number
  rows: number
  rgb: number[]
}

/**
 * Las claves de un degradado fluido: «5x5;0:aabbcc…;0.5:…», con un color de seis cifras por casilla,
 * de izquierda a derecha y de arriba abajo. Entre dos claves los colores se mezclan poco a poco.
 */
export function meshAt(second: string | undefined, t: number): Degradado | undefined {
  const [head, ...rest] = (second ?? '').split(';').map((part) => part.trim())
  const size = /^(\d+)x(\d+)$/.exec(head ?? '')
  if (!size) return undefined
  const [cols, rows] = [Number(size[1]), Number(size[2])]
  if (cols < 2 || rows < 2 || cols > 12 || rows > 12) return undefined
  const keys = rest
    .flatMap((part) => {
      const [time, colors] = part.split(':')
      if (!colors || !Number.isFinite(Number(time)) || colors.length !== cols * rows * 6 || !/^[0-9a-f]+$/i.test(colors)) return []
      return [{ en: Number(time), rgb: Array.from({ length: cols * rows * 3 }, (_, i) => parseInt(colors.slice(i * 2, i * 2 + 2), 16)) }]
    })
    .sort((a, b) => a.en - b.en)
  if (!keys.length) return undefined
  const next = keys.findIndex((k) => k.en > t)
  if (next === 0) return { cols, rows, rgb: keys[0].rgb }
  if (next < 0) return { cols, rows, rgb: keys[keys.length - 1].rgb }
  const [a, b] = [keys[next - 1], keys[next]]
  const f = (t - a.en) / (b.en - a.en)
  return { cols, rows, rgb: a.rgb.map((v, i) => v + (b.rgb[i] - v) * f) }
}

/** El color en un punto del cuadro (u, v de 0 a 1): curva suave que pasa por el centro de cada casilla. */
export function meshColor(mesh: Degradado, u: number, v: number): [number, number, number] {
  const place = (at: number, count: number) => {
    const g = Math.max(0, Math.min(count - 1, at * count - 0.5))
    const i = Math.min(count - 2, Math.floor(g))
    const f = g - i
    // Catmull-Rom: pasa por los cuatro vecinos sin picos.
    const weights = [((-f + 2) * f - 1) * f, (3 * f - 5) * f * f + 2, ((-3 * f + 4) * f + 1) * f, (f - 1) * f * f].map((w) => w / 2)
    return weights.map((w, k) => ({ w, i: Math.max(0, Math.min(count - 1, i + k - 1)) }))
  }
  const [across, down] = [place(u, mesh.cols), place(v, mesh.rows)]
  const out: [number, number, number] = [0, 0, 0]
  for (const y of down)
    for (const x of across) {
      const at = (y.i * mesh.cols + x.i) * 3
      for (let k = 0; k < 3; k++) out[k] += mesh.rgb[at + k] * x.w * y.w
    }
  return [Math.max(0, Math.min(255, out[0])), Math.max(0, Math.min(255, out[1])), Math.max(0, Math.min(255, out[2]))]
}

/** Un instante de la malla de puntos: sus dos pasos, un punto de ella (en altos del cuadro desde el centro) y la luz del centro. */
export interface Malla {
  en: number
  u: [number, number]
  v: [number, number]
  o: [number, number]
  luz: number
  /** El tamaño de los puntos (1 = el normal). */
  tam: number
}

/** Sin claves: puntos separados e inclinados que se aprietan, se enderezan y encienden el centro. */
const LATTICE_USUAL = '0 0.18 0.05 -0.03 0.13 0 0 0;1.2 0.15 0.02 -0.012 0.1 0.02 0.01 0.3;2 0.14 0 0 0.085 0.03 0.01 1;3.6 0.12 -0.018 0.012 0.076 0.02 0 0.25'

const keysOf = (text: string): Malla[] =>
  text
    .split(/[;\n]+/)
    .map((line) => line.trim().split(/\s+/).map(Number))
    .filter((n) => n.length >= 7 && n.slice(0, 7).every(Number.isFinite) && Math.abs(n[1] * n[4] - n[2] * n[3]) > 1e-4)
    .map((n) => ({ en: n[0], u: [n[1], n[2]] as [number, number], v: [n[3], n[4]] as [number, number], o: [n[5], n[6]] as [number, number], luz: Number.isFinite(n[7]) ? Math.max(0, Math.min(1, n[7])) : 0.3, tam: Number.isFinite(n[8]) ? Math.max(0, Math.min(3, n[8])) : 1 }))
    .sort((a, b) => a.en - b.en)

/** La nube de luz de detrás en el instante `t`: «n en base64» con el color de cada casilla de una cuadrícula. */
export function cloudAt(second: string | undefined, t: number): { side: number; rgb: number[] } | undefined {
  const keys = (second ?? '')
    .split(/[;\n]+/)
    .map((line) => /^\s*n\s+([\d.]+)\s+([A-Za-z0-9+/]+=*)\s*$/.exec(line))
    .flatMap((found) => {
      if (!found || found[2].length % 4) return []
      const rgb = Array.from(atob(found[2]), (ch) => ch.charCodeAt(0))
      const side = Math.round(Math.sqrt(rgb.length / 3))
      return side >= 2 && side * side * 3 === rgb.length ? [{ en: Number(found[1]), side, rgb }] : []
    })
    .sort((a, b) => a.en - b.en)
  if (!keys.length) return undefined
  const next = keys.findIndex((k) => k.en > t)
  if (next === 0) return keys[0]
  if (next < 0) return keys[keys.length - 1]
  const [a, b] = [keys[next - 1], keys[next]]
  const f = (t - a.en) / Math.max(1e-6, b.en - a.en)
  return a.side === b.side ? { side: a.side, rgb: a.rgb.map((v, i) => v + (b.rgb[i] - v) * f) } : a
}

/** La malla en el instante `t`, según las claves «en ux uy vx vy ox oy luz tamaño» (separadas por «;»). */
export function latticeAt(second: string | undefined, t: number): Malla {
  const own = keysOf(second ?? '')
  const keys = own.length ? own : keysOf(LATTICE_USUAL)
  const next = keys.findIndex((k) => k.en > t)
  if (next === 0) return keys[0]
  if (next < 0) return keys[keys.length - 1]
  const [a, b] = [keys[next - 1], keys[next]]
  const f = (t - a.en) / Math.max(1e-6, b.en - a.en)
  const mix = (x: number, y: number) => x + (y - x) * f
  const pair = (x: [number, number], y: [number, number]): [number, number] => [mix(x[0], y[0]), mix(x[1], y[1])]
  return { en: t, u: pair(a.u, b.u), v: pair(a.v, b.v), o: pair(a.o, b.o), luz: mix(a.luz, b.luz), tam: mix(a.tam, b.tam) }
}

const l = (...lines: string[]) => lines.join('\n')

const BUBBLE_STYLES: [string, string][] = [
  ['redonda', 'Redonda'],
  ['pico-abajo-izquierda', 'Pico abajo a la izquierda'],
  ['pico-abajo-derecha', 'Pico abajo a la derecha'],
  ['pico-arriba-izquierda', 'Pico arriba a la izquierda'],
  ['pico-arriba-derecha', 'Pico arriba a la derecha'],
]

export const NEW_KIT: KitKind[] = [
  {
    kind: 'nv-mesh',
    name: 'Degradado fluido a pantalla completa',
    group: 'Nuevos',
    text: '',
    second: '',
    hint: 'Opcional, colores medidos: «3x3;0:aabbcc…;1:…» (seis cifras por casilla, de izquierda a derecha y de arriba abajo; cada clave empieza por su segundo)',
    zoom: 1,
    seconds: 4,
    colors: ['#8db0dd', '#c2705a', '#e9d9d4'],
  },
  {
    kind: 'nv-orb',
    name: 'Esfera fluida de colores (orbe)',
    group: 'Nuevos',
    text: '',
    zoom: 0.9,
    seconds: 4,
    colors: ['#d2531f', '#8db0dd', '#ffffff'],
  },
  {
    kind: 'nv-ringwords',
    name: 'Anillo de palabras',
    group: 'Nuevos',
    text: l('Español · Inglés · Portugués · Francés · Alemán · Italiano · Japonés · Coreano · Árabe · Hindi · Ruso · Turco · Polaco · Neerlandés · Sueco · Danés · Griego · Hebreo · Tailandés · Vietnamita · Indonesio · Rumano · Checo · Ucraniano'),
    second: '',
    hint: 'Una palabra por línea o separadas por ·; el segundo texto va en un anillo interior',
    value: 70,
    valueName: 'Radio (% del cuadro)',
    zoom: 0.9,
    seconds: 4,
    style: 'horario',
    styles: [['horario', 'Gira a la derecha'], ['antihorario', 'Gira a la izquierda'], ['tenue', 'Sutil, a la derecha'], ['intenso', 'Marcado, a la derecha']],
    colors: ['#8b8f94', '#b9bdc1', '#e9e9e9'],
  },
  {
    kind: 'nv-globe',
    name: 'Globo de degradado con meridianos',
    group: 'Nuevos',
    text: '32 idiomas',
    second: '',
    hint: 'Palabras de un anillo alrededor (opcional), separadas por ·',
    value: 4,
    valueName: 'Meridianos (2 a 4)',
    zoom: 0.9,
    seconds: 4,
    colors: ['#7ba6da', '#c24a2c', '#ffffff'],
  },
  {
    kind: 'nv-dotfield',
    name: 'Campo de puntos en profundidad',
    group: 'Nuevos',
    text: '',
    second: '',
    hint: 'Nube: «brillo|hueco central» (0 a 1). Malla: claves «en ux uy vx vy ox oy luz tamaño» separadas por «;» (las «n en …» son la nube medida de un video)',
    style: 'nube',
    styles: [['nube', 'Puntos que se alejan sobre una nube azul'], ['malla', 'Malla inclinada que se endereza, con luz en el centro']],
    value: 20,
    valueName: 'Densidad (columnas)',
    zoom: 0.9,
    seconds: 4,
    settle: 3.8,
    colors: ['#c9d36a', '#e8eef2', '#5fd08a'],
  },
  {
    kind: 'se-bubble',
    name: 'Globo que se escribe grande',
    group: 'Nuevos',
    text: 'Gracias por escribirnos.',
    zoom: 0.9,
    seconds: 2.4,
    style: 'redonda',
    styles: BUBBLE_STYLES,
    colors: ['#2a2a2a', '#ffffff', '#111111'],
  },
  {
    kind: 'nv-appicon',
    name: 'Icono de aplicación (WhatsApp, Instagram, YouTube…)',
    group: 'Nuevos',
    text: '',
    hint: 'Nombre debajo del icono (opcional)',
    app: 'whatsapp',
    style: 'salta',
    styles: [['salta', 'Entra con un salto'], ['quieto', 'Sin entrada propia']],
    zoom: 0.6,
    seconds: 2.4,
    colors: ['#2a2a2a', '#ffffff', '#111111'],
  },
]
