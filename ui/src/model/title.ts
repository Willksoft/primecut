/** Textos sobre la imagen: títulos, rótulos y subtítulos. */

import type { LayerFx } from './layerfx.ts'
import type { ColorKeys, FxKeys } from './fxanim.ts'
import type { PropKeys } from './fxanim.ts'
import type { PathKey } from './pen.ts'
import type { Animator } from './animators.ts'
import type { Origin, TuneSet } from './animtune.ts'
import type { Mask, MaskNumber } from './mask.ts'
import type { Perspective } from './perspective.ts'
import type { Graphic } from './graphics.ts'
import type { ColorTrack, FxTrack } from './fxanim.ts'
import type { Keyframe, KeyEase } from './keyframes.ts'
import type { Material, MaterialColor, MaterialNumber } from './material.ts'
import type { Shape } from './shapes.ts'

export interface Title {
  text: string
  /** Alto de la letra, en fracción del alto del cuadro. */
  size: number
  color: string
  /** Caja detrás del texto. */
  box: boolean
  bold: boolean
  align: 'left' | 'center' | 'right' | 'justify'
  /** Centro del bloque, en fracción del cuadro. */
  x: number
  y: number
  /** Una de FONTS; sin ella, la primera. */
  font?: string
  italic?: boolean
  uppercase?: boolean
  /** Otro modo de escribir las letras: todo en minúsculas o cada palabra con mayúscula inicial. Con `uppercase`, manda este. */
  textCase?: 'lower' | 'capitalize'
  /** Grosor de la letra, de 100 a 900; sin él, el de `bold`. */
  weight?: number
  /** Espacio añadido entre palabras, en fracción de su alto. */
  wordSpacing?: number
  /**
   * Cifras de ancho fijo: cada cifra ocupa esto (en fracción del alto de la letra) y va centrada en su hueco, así un
   * contador o un reloj no baila al cambiar. Sin él, cada cifra mide lo suyo. Las de Geist miden 0,6; las de Inter, 0,65.
   */
  figures?: number
  underline?: boolean
  strike?: boolean
  /** Ancho máximo del bloque, en fracción del ancho del cuadro (0,9 si no se dice). */
  blockWidth?: number
  /**
   * Por qué borde se sujeta el bloque: con «left», `x` es donde empieza y el texto crece hacia la derecha (con «right»,
   * donde acaba). Sin él, `x` es el centro del bloque.
   */
  pin?: 'left' | 'right'
  /** Giro del degradado, en grados: 0 va de arriba abajo, 90 de izquierda a derecha. */
  gradientAngle?: number
  /** Color del contorno; sin él, no hay. */
  outline?: string
  /** Grosor del contorno, en fracción del alto de la letra. */
  outlineWidth?: number
  /** Resplandor de este color alrededor de la letra. */
  glow?: string
  /** Sombra dura desplazada. */
  drop?: string
  /** Colores de arriba abajo en lugar de uno liso. */
  gradient?: string[]
  /** Canto en 3D de este color, y su fondo en altos de letra. */
  extrude?: string
  extrudeDepth?: number
  /** Copias que se quedan detrás, hacia abajo. */
  echo?: string
  /** Segundo contorno, por fuera del primero. */
  outline2?: string
  /** Franja detrás de cada línea, y su forma. */
  mark?: string
  markShape?: 'block' | 'half' | 'under' | 'pill' | 'strike' | 'speed' | 'select'
  /** Animaciones: ver anim.ts. */
  animIn?: string
  animOut?: string
  animLoop?: string
  /** Segundos que duran la entrada y la salida. */
  animTime?: number
  /** Énfasis: un movimiento de los de bucle que se hace una vez con el texto quieto, desde `emphasisAt` y durante `emphasisTime` segundos. */
  animEmphasis?: string
  emphasisAt?: number
  emphasisTime?: number
  /** El punto alrededor del que giran y crecen las animaciones; sin decir, el centro de cada pieza. */
  anchor?: Origin
  /** Ajustes sencillos de la entrada, la salida y el bucle: distancia, fuerza, retraso, escalonado y curva (ver animtune.ts). */
  animTune?: TuneSet
  /** Color y opacidad de la caja; sin definir, negra al 62 %. */
  boxColor?: string
  boxOpacity?: number
  /** Espacio entre letras, en fracción de su alto. */
  spacing?: number
  /** Entrelineado: alto de cada línea, en altos de letra (1,25 si no se dice). */
  leading?: number
  /** Sin la sombra suave que se pone cuando no hay contorno, caja ni resplandor. */
  flat?: boolean
  /** Fondo o elemento animado (ver graphics.ts). */
  graphic?: Graphic
  /** Propiedades añadidas a la capa (ver layerfx.ts). */
  fx?: LayerFx
  /** Las que cambian con el tiempo (ver fxanim.ts). */
  fxKeys?: FxKeys
  /** Los colores que cambian con el tiempo. */
  colorKeys?: ColorKeys
  /** Números del texto o de la forma que cambian con el tiempo (ver props.ts). */
  propKeys?: PropKeys
  /** Cambios que recorren las letras (ver animators.ts). */
  animators?: Animator[]
  /** La figura de la pluma transformándose (ver pen.ts). */
  pathKeys?: PathKey[]
  /** Solo al componer: la máscara de la capa cuando está animada. No se guarda. */
  clipMask?: { mask: Mask; keys?: Partial<Record<MaskNumber, FxTrack>> }
  /** Inclinación en grados, como una cursiva de toda la capa. */
  skew?: number
  /** Cuánto desenfoca lo que tiene detrás, en fracción del alto del cuadro (ver glass.ts). */
  backdrop?: number
  /** El cristal solo desenfoca lo de detrás, sin avivar ni aclarar su color (como el marco de muchos anuncios). */
  clearGlass?: boolean
  /** Solo al componer: segundos que se han recortado del principio de la capa. No se guarda. */
  fxShift?: number
  /** Perspectiva ajustada del plano (ver perspective.ts). */
  perspective?: Perspective
  /** Con forma no hay texto: se dibuja la figura (ver shapes.ts). */
  shape?: Shape
  /** Metal, cristal… en vez del color liso (ver material.ts). */
  material?: Material
  /** Solo al componer: la capa que la recorta y cómo se mueven las dos. No se guarda. */
  cutout?: Cutout
  /** Sus números y colores que cambian con el tiempo. */
  materialKeys?: Partial<Record<MaterialNumber, FxTrack>>
  materialColors?: Partial<Record<MaterialColor, ColorTrack>>
  /** Los subtítulos se importan y exportan como SRT. */
  subtitle?: boolean
  /** Tarjeta de captions «Por palabras» (ver wordcaptions.ts): el id de su plantilla. */
  byWord?: string
  /** Capa de un componente de interfaz: qué parte es y qué papel del tema pinta (ver interfaz.ts). */
  interfaz?: { componente: string; parte: string; papel: string; radio?: boolean; pintado?: string; letra?: string; esquina?: number }
}

export interface Cutout {
  title: Title
  keys?: Keyframe[]
  ease?: KeyEase
  /** Segundos del recorte cuando la capa recortada va por el segundo 0. */
  offset: number
  length: number
  invert?: boolean
  /** Unir o excluir en lugar de recortar (ver Matte en links.ts). */
  mode?: 'unir' | 'excluir'
  /** Recortar por la luminosidad de la otra capa. */
  luma?: boolean
  /** Las claves de la propia capa: se aplican al dibujar, para que el recorte no se mueva con ella. */
  own?: { keys: Keyframe[]; ease?: KeyEase }
}

/** Inter (la de la aplicación) y DM Sans vienen incluidas; las demás son las de Windows. */
export const FONTS: { id: string; name: string; family: string }[] = [
  { id: 'inter', name: 'Inter', family: '"Inter Variable", Inter' },
  { id: 'dm', name: 'DM Sans', family: '"DM Sans Variable", "DM Sans"' },
  { id: 'segoe', name: 'Segoe UI', family: '"Segoe UI"' },
  { id: 'arial', name: 'Arial', family: 'Arial' },
  { id: 'georgia', name: 'Georgia', family: 'Georgia, serif' },
  { id: 'impact', name: 'Impact', family: 'Impact' },
  { id: 'bahnschrift', name: 'Bahnschrift', family: 'Bahnschrift' },
  { id: 'condensed', name: 'Condensada', family: '"Bahnschrift Condensed", "Arial Narrow", Impact' },
  { id: 'consolas', name: 'Consolas', family: 'Consolas, monospace' },
]

/** Prefijo de las fuentes instaladas en Windows: "sys:Nombre de la familia". */
export const SYSTEM_FONT = 'sys:'

/**
 * Prefijo de las del catálogo libre, que se bajan la primera vez que se usan:
 * "web:identificador:alfabeto:normal-negrita:Nombre".
 */
export const WEB_FONT = 'web:'

export interface WebFont {
  id: string
  /** La familia tiene cursiva propia y hay que traerla (se marca con una «i» tras los pesos). */
  italics?: boolean
  subset: string
  regular: number
  bold: number
  name: string
}

export const webFontId = (f: WebFont) => `${WEB_FONT}${f.id}:${f.subset}:${f.regular}-${f.bold}${f.italics ? 'i' : ''}:${f.name}`

/**
 * Los grosores sueltos que piden las letras del catálogo en `data` (el «peso» de cada texto): además de la
 * normal y la negrita hay que traer esos, o el navegador dibuja el texto con la normal o la negrita.
 */
export function webWeightsIn(data: unknown, found = new Map<string, Set<number>>()): Map<string, Set<number>> {
  if (!data || typeof data !== 'object') return found
  const { font, weight } = data as { font?: unknown; weight?: unknown }
  if (typeof font === 'string' && font.startsWith(WEB_FONT) && typeof weight === 'number') {
    const wanted = Math.max(100, Math.min(900, Math.round(weight / 100) * 100))
    // La normal y la negrita ya se traen con la letra, registradas como 400 y 700.
    if (wanted !== 400 && wanted !== 700) found.set(font, (found.get(font) ?? new Set<number>()).add(wanted))
  }
  for (const value of Object.values(data)) webWeightsIn(value, found)
  return found
}

export function parseWebFont(font: string | undefined): WebFont | null {
  if (!font?.startsWith(WEB_FONT)) return null
  const [id = '', subset = 'latin', weights = '400-400', ...name] = font.slice(WEB_FONT.length).split(':')
  // El identificador acaba en una dirección y en el nombre de la familia: solo lo que cabe ahí.
  if (!/^[a-z0-9-]+$/.test(id) || !/^[a-z0-9-]+$/.test(subset)) return null
  const italics = weights.endsWith('i')
  const [regular, bold] = (italics ? weights.slice(0, -1) : weights).split('-').map(Number)
  return { id, subset, regular: regular || 400, bold: bold || regular || 400, name: name.join(':') || id, ...(italics ? { italics } : {}) }
}

/**
 * Letra importada por la persona: "own:identificador:peso:Nombre". El archivo vive en su
 * biblioteca y también viaja dentro del proyecto (ver ownfonts.ts).
 */
export const OWN_FONT = 'own:'

export interface OwnFont {
  id: string
  name: string
  weight: number
}

export const ownFontId = (f: OwnFont) => `${OWN_FONT}${f.id}:${f.weight}:${f.name}`

export function parseOwnFont(font: string | undefined): OwnFont | null {
  if (!font?.startsWith(OWN_FONT)) return null
  const [id = '', weight = '400', ...name] = font.slice(OWN_FONT.length).split(':')
  if (!/^[a-z0-9-]+$/.test(id)) return null
  return { id, weight: Number(weight) || 400, name: name.join(':') || id }
}

export const familyOf = (title: Title): string => {
  const web = parseWebFont(title.font)
  if (web) return `"wf-${web.id}", "Segoe UI", sans-serif`
  const own = parseOwnFont(title.font)
  if (own) return `"own-${own.id}", "Segoe UI", sans-serif`
  const family = title.font?.startsWith(SYSTEM_FONT)
    ? // Las comillas del nombre romperían la lista de familias.
      `"${title.font.slice(SYSTEM_FONT.length).replace(/["\\]/g, '')}"`
    : (FONTS.find((f) => f.id === title.font) ?? FONTS[0]).family
  return `${family}, "Segoe UI", sans-serif`
}

export const fontName = (font: string | undefined): string =>
  parseWebFont(font)?.name ??
  parseOwnFont(font)?.name ??
  (font?.startsWith(SYSTEM_FONT) ? font.slice(SYSTEM_FONT.length) : (FONTS.find((f) => f.id === font) ?? FONTS[0]).name)

/**
 * La familia de una letra sin sus grosores: «web:anton:latin:400-400:Anton» y «web:anton:latin:400-700:Anton»
 * son la misma, igual que dos importadas con el mismo archivo y distinto peso. Sirve para no repetirlas en una lista.
 */
export const fontFamilyKey = (font: string | undefined): string => {
  const web = parseWebFont(font)
  if (web) return `${WEB_FONT}${web.id}`
  const own = parseOwnFont(font)
  if (own) return `${OWN_FONT}${own.id}`
  return font?.startsWith(SYSTEM_FONT) ? font.toLowerCase() : (FONTS.find((f) => f.id === font) ?? FONTS[0]).id
}

/** Identificador que usan los clips de texto en lugar de un archivo. */
export const TITLE = 'title'

type Style = { id: string; label: string; group: string; style: Omit<Title, 'text'> }

const base = { size: 0.08, color: '#ffffff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5 } as const

const make = (group: string, id: string, label: string, change: Partial<Title>): Style => ({
  id,
  label,
  group,
  style: { ...base, ...change },
})

export const STYLES: Style[] = [
  make('Títulos', 'title', 'Título', { size: 0.11 }),
  make('Títulos', 'heavy', 'Impacto', { size: 0.15, font: 'impact', bold: false, uppercase: true, outline: '#000000', outlineWidth: 0.1 }),
  make('Títulos', 'elegant', 'Elegante', { size: 0.1, font: 'georgia', bold: false, italic: true }),
  make('Títulos', 'wide', 'Espaciado', { size: 0.065, uppercase: true, spacing: 0.35, bold: false }),
  make('Títulos', 'neon', 'Neón', { size: 0.11, color: '#e8fbff', glow: '#00d4ff' }),
  make('Títulos', 'pink', 'Neón rosa', { size: 0.11, color: '#fff0fa', glow: '#ff2ea6', italic: true }),
  make('Títulos', 'retro', 'Retro', { size: 0.12, color: '#ffd23f', drop: '#d7263d', uppercase: true, font: 'bahnschrift' }),
  make('Títulos', 'outline', 'Solo contorno', { size: 0.13, color: '#00000000', outline: '#ffffff', outlineWidth: 0.07, uppercase: true }),
  make('Títulos', 'code', 'Código', { size: 0.07, font: 'consolas', color: '#7ee787', box: true, boxColor: '#0d1117', boxOpacity: 0.95 }),
  make('Títulos', 'gold', 'Oro', { size: 0.13, color: '#ffd76a', font: 'georgia', drop: '#7a5200', uppercase: true, spacing: 0.04 }),
  make('Títulos', 'silver', 'Plata', { size: 0.12, color: '#e9edf5', drop: '#59606e', uppercase: true, spacing: 0.12 }),
  make('Títulos', 'comic', 'Cómic', { size: 0.13, color: '#ffe500', outline: '#111111', outlineWidth: 0.18, drop: '#111111', font: 'impact', bold: false }),
  make('Títulos', 'pop', 'Pop', { size: 0.13, color: '#ff4d8d', outline: '#ffffff', outlineWidth: 0.16, uppercase: true }),
  make('Títulos', 'ocean', 'Océano', { size: 0.12, color: '#7ee8ff', drop: '#0a3d91', italic: true }),
  make('Títulos', 'lime', 'Lima', { size: 0.12, color: '#c8ff2e', outline: '#123300', outlineWidth: 0.12, uppercase: true, font: 'bahnschrift' }),
  make('Títulos', 'fire', 'Fuego', { size: 0.13, color: '#fff1b0', glow: '#ff5a00', uppercase: true, font: 'impact', bold: false }),
  make('Títulos', 'ice', 'Hielo', { size: 0.12, color: '#ffffff', glow: '#6ecbff', spacing: 0.1, uppercase: true }),
  make('Títulos', 'toxic', 'Tóxico', { size: 0.12, color: '#eaffd0', glow: '#39ff14', font: 'consolas' }),
  make('Títulos', 'violet', 'Violeta', { size: 0.12, color: '#f3e8ff', glow: '#9d4dff', italic: true }),
  make('Títulos', 'shadowbig', 'Sombra larga', { size: 0.13, color: '#ffffff', drop: '#000000', uppercase: true }),
  make('Títulos', 'doublecolor', 'Dos tonos', { size: 0.13, color: '#00e5ff', drop: '#ff2ea6', uppercase: true, font: 'impact', bold: false }),
  make('Títulos', 'thin', 'Fino', { size: 0.1, bold: false, font: 'segoe', spacing: 0.22, uppercase: true }),
  make('Títulos', 'poster', 'Cartel', { size: 0.17, font: 'impact', bold: false, uppercase: true, leading: 1.05 }),
  make('Títulos', 'destino', 'Destino', { size: 0.17, font: 'condensed', color: '#f0000c', uppercase: true, flat: true }),
  make('Títulos', 'antetitulo', 'Antetítulo', { size: 0.045, font: 'inter', bold: false, flat: true }),
  make('Títulos', 'minimal', 'Mínimo', { size: 0.07, bold: false, font: 'arial', spacing: 0.06 }),
  make('Títulos', 'classic', 'Clásico', { size: 0.11, font: 'georgia', bold: true }),
  make('Títulos', 'terminal', 'Terminal', { size: 0.08, font: 'consolas', color: '#33ff66', glow: '#00aa33' }),
  make('Títulos', 'chalk', 'Contorno doble', { size: 0.12, color: '#111111', outline: '#ffffff', outlineWidth: 0.2, uppercase: true }),
  make('Títulos', 'redline', 'Borde rojo', { size: 0.12, color: '#ffffff', outline: '#e5262b', outlineWidth: 0.14 }),
  make('Títulos', 'blackline', 'Borde negro', { size: 0.12, color: '#ffffff', outline: '#000000', outlineWidth: 0.12 }),

  make('Rótulos', 'lowergold', 'Rótulo oro', { size: 0.05, color: '#111114', box: true, boxColor: '#ffd76a', boxOpacity: 1, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'lowerred', 'Noticia', { size: 0.05, box: true, boxColor: '#c4161c', boxOpacity: 1, uppercase: true, align: 'left', x: 0.3, y: 0.84 }),
  make('Rótulos', 'lowergreen', 'Rótulo verde', { size: 0.05, box: true, boxColor: '#12844a', boxOpacity: 0.95, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'lowerpurple', 'Rótulo morado', { size: 0.05, box: true, boxColor: '#6a2bd9', boxOpacity: 0.95, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'lowerglass', 'Cristal', { size: 0.05, box: true, backdrop: 0.025, boxColor: '#ffffff', boxOpacity: 0.22, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'topbar', 'Barra arriba', { size: 0.045, box: true, boxOpacity: 0.85, uppercase: true, spacing: 0.1, y: 0.09 }),
  make('Rótulos', 'price', 'Precio', { size: 0.1, color: '#111114', box: true, boxColor: '#ffe14d', boxOpacity: 1, x: 0.8, y: 0.18 }),
  make('Rótulos', 'live', 'En vivo', { size: 0.04, box: true, boxColor: '#e5262b', boxOpacity: 1, uppercase: true, spacing: 0.14, x: 0.1, y: 0.08 }),
  make('Rótulos', 'quote', 'Cita', { size: 0.065, bold: false, italic: true, font: 'georgia', box: true, boxOpacity: 0.45, leading: 1.45 }),
  make('Rótulos', 'handle', 'Usuario', { size: 0.042, box: true, boxColor: '#000000', boxOpacity: 0.55, x: 0.5, y: 0.93 }),

  make('Rótulos', 'lower', 'Rótulo', { size: 0.055, box: true, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'lowerlight', 'Rótulo claro', { size: 0.055, color: '#111114', box: true, boxColor: '#ffffff', boxOpacity: 0.94, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'lowerblue', 'Rótulo azul', { size: 0.055, box: true, boxColor: '#0a84ff', boxOpacity: 1, align: 'left', x: 0.28, y: 0.8 }),
  make('Rótulos', 'tag', 'Etiqueta roja', { size: 0.045, box: true, boxColor: '#e5262b', boxOpacity: 1, uppercase: true, spacing: 0.08, align: 'left', x: 0.16, y: 0.1 }),
  make('Rótulos', 'sticker', 'Pegatina', { size: 0.075, color: '#111114', box: true, boxColor: '#ffe14d', boxOpacity: 1, y: 0.2 }),
  make('Subtítulos', 'subtitle', 'Subtítulo', { size: 0.052, box: true, bold: false, y: 0.88, subtitle: true }),
  make('Subtítulos', 'subclean', 'Con sombra', { size: 0.055, bold: false, y: 0.88, subtitle: true }),
  make('Subtítulos', 'subyellow', 'Amarillo', { size: 0.058, color: '#ffd60a', outline: '#000000', outlineWidth: 0.14, y: 0.86, subtitle: true }),
  make('Subtítulos', 'subwhite', 'Borde negro', { size: 0.056, outline: '#000000', outlineWidth: 0.16, y: 0.87, subtitle: true }),
  make('Subtítulos', 'subboxwhite', 'Caja blanca', { size: 0.052, color: '#111114', box: true, boxColor: '#ffffff', boxOpacity: 0.95, y: 0.86, subtitle: true }),
  make('Subtítulos', 'subboxyellow', 'Caja amarilla', { size: 0.056, color: '#111114', box: true, boxColor: '#ffd60a', boxOpacity: 1, y: 0.78, subtitle: true }),
  make('Subtítulos', 'subneon', 'Neón', { size: 0.062, color: '#ffffff', glow: '#00d4ff', y: 0.8, subtitle: true }),
  make('Subtítulos', 'subimpact', 'Viral', { size: 0.085, font: 'impact', bold: false, uppercase: true, color: '#ffffff', outline: '#000000', outlineWidth: 0.2, y: 0.62, subtitle: true }),
  make('Subtítulos', 'subgreen', 'Verde', { size: 0.06, color: '#7dff5a', outline: '#000000', outlineWidth: 0.16, y: 0.84, subtitle: true }),
  make('Subtítulos', 'subpink', 'Rosa', { size: 0.062, color: '#ffffff', outline: '#ff2ea6', outlineWidth: 0.16, uppercase: true, y: 0.72, subtitle: true }),
  make('Subtítulos', 'subelegant', 'Elegante', { size: 0.055, bold: false, italic: true, font: 'georgia', y: 0.88, subtitle: true }),

  make('Subtítulos', 'subreel', 'Para reels', { size: 0.075, uppercase: true, outline: '#000000', outlineWidth: 0.16, y: 0.68, subtitle: true }),
  // Más subtítulos de frase: cada diseño una vez (el color se cambia en el estilo).
  make('Subtítulos', 'subcine', 'Cine', { size: 0.046, bold: false, weight: 500, drop: '#000000', y: 0.9, subtitle: true }),
  make('Subtítulos', 'subnetflix', 'Plataforma', { size: 0.05, bold: false, weight: 600, outline: '#000000', outlineWidth: 0.08, drop: '#000000', y: 0.88, subtitle: true }),
  make('Subtítulos', 'subdoc', 'Documental', { size: 0.042, bold: false, weight: 500, box: true, boxColor: '#000000', boxOpacity: 0.55, y: 0.9, subtitle: true }),
  make('Subtítulos', 'subnews', 'Noticias', { size: 0.048, uppercase: true, box: true, boxColor: '#c8102e', boxOpacity: 1, spacing: 0.02, y: 0.86, subtitle: true }),
  make('Subtítulos', 'subband', 'Franja por línea', { size: 0.048, weight: 600, mark: '#111114', markShape: 'block', y: 0.88, subtitle: true }),
  make('Subtítulos', 'subround', 'Píldora', { size: 0.05, weight: 700, mark: '#1c1c20', markShape: 'pill', y: 0.86, subtitle: true }),
  make('Subtítulos', 'subglass', 'Cristal', { size: 0.05, weight: 600, box: true, boxColor: '#ffffff', boxOpacity: 0.18, backdrop: 0.02, y: 0.86, subtitle: true }),
  make('Subtítulos', 'subserif', 'Serifa', { size: 0.054, bold: false, font: 'georgia', drop: '#000000', y: 0.87, subtitle: true }),
  make('Subtítulos', 'subcondensed', 'Condensada', { size: 0.066, font: 'condensed', uppercase: true, outline: '#000000', outlineWidth: 0.12, y: 0.84, subtitle: true }),
  make('Subtítulos', 'submono', 'Terminal', { size: 0.044, font: 'consolas', bold: false, color: '#7dff5a', box: true, boxColor: '#000000', boxOpacity: 0.8, y: 0.88, subtitle: true }),
  make('Subtítulos', 'subspaced', 'Espaciada', { size: 0.04, uppercase: true, weight: 600, spacing: 0.22, drop: '#000000', y: 0.88, subtitle: true }),
  make('Subtítulos', 'subthin', 'Fina', { size: 0.056, bold: false, weight: 300, drop: '#000000', y: 0.87, subtitle: true }),
  make('Subtítulos', 'subheavy', 'Gruesa', { size: 0.07, weight: 900, outline: '#000000', outlineWidth: 0.22, y: 0.8, subtitle: true }),
  make('Subtítulos', 'subdouble', 'Doble borde', { size: 0.066, uppercase: true, weight: 900, outline: '#000000', outlineWidth: 0.08, outline2: '#ffd60a', y: 0.8, subtitle: true }),
  make('Subtítulos', 'subretro', 'Retro', { size: 0.07, uppercase: true, font: 'impact', bold: false, drop: '#ff3d6e', y: 0.78, subtitle: true }),
  make('Subtítulos', 'subextrude', 'En relieve', { size: 0.068, uppercase: true, weight: 900, extrude: '#1b1b1f', extrudeDepth: 0.12, y: 0.78, subtitle: true }),
  make('Subtítulos', 'subgradient', 'Degradado', { size: 0.068, uppercase: true, weight: 900, gradient: ['#ffffff', '#ffd60a'], outline: '#000000', outlineWidth: 0.12, y: 0.78, subtitle: true }),
  make('Subtítulos', 'subhighlight', 'Subrayador', { size: 0.056, weight: 800, color: '#ffffff', mark: '#ff3d6e', markShape: 'half', y: 0.84, subtitle: true }),
  make('Subtítulos', 'subleft', 'A la izquierda', { size: 0.05, weight: 700, align: 'left', pin: 'left', x: 0.08, blockWidth: 0.6, drop: '#000000', y: 0.86, subtitle: true }),
  make('Subtítulos', 'subtop', 'Arriba', { size: 0.05, weight: 700, outline: '#000000', outlineWidth: 0.14, y: 0.12, subtitle: true }),
  make('Subtítulos', 'subitalic', 'Cursiva', { size: 0.058, italic: true, weight: 700, outline: '#000000', outlineWidth: 0.12, y: 0.86, subtitle: true }),
  make('Subtítulos', 'subecho', 'Eco', { size: 0.064, uppercase: true, weight: 900, echo: '#ff2ea6', y: 0.8, subtitle: true }),
]

export const styled = (id: string, text: string): Title => ({ ...(STYLES.find((s) => s.id === id) ?? STYLES[0]).style, text })

/** Lo que define el aspecto: todo menos el texto, dónde está si es subtítulo y cómo se mueve. */
export function restyled(title: Title, style: Omit<Title, 'text'>): Title {
  const { animIn, animOut, animLoop, animTime, animators, animTune, animEmphasis, emphasisAt, emphasisTime, anchor } = title
  // Los animadores se quedan con las claves de sus números: cambiar el aspecto no cambia cómo se mueve.
  const animatorKeys = Object.fromEntries(Object.entries(title.propKeys ?? {}).filter(([name]) => name.startsWith('anim.')))
  return {
    ...(animIn ? { animIn } : {}),
    ...(animOut ? { animOut } : {}),
    ...(animLoop ? { animLoop } : {}),
    ...(animTime ? { animTime } : {}),
    ...(animTune ? { animTune } : {}),
    ...(animEmphasis ? { animEmphasis, ...(emphasisAt !== undefined ? { emphasisAt } : {}), ...(emphasisTime !== undefined ? { emphasisTime } : {}) } : {}),
    ...(anchor ? { anchor } : {}),
    ...(animators?.length ? { animators, ...(Object.keys(animatorKeys).length ? { propKeys: animatorKeys } : {}) } : {}),
    ...style,
    text: title.text,
    ...(title.subtitle ? { subtitle: true, x: title.x, y: title.y } : {}),
  }
}
