/**
 * Las plantillas de subtítulos palabra por palabra («captions»): cada una es un conjunto de decisiones —cómo sale
 * cada palabra, cómo se resalta la que suena, si lleva caja, contorno o sombra—, no un dibujo aparte. Se dibujan en
 * media/captions.ts; aquí solo están los datos, para listarlas, probarlas y que las IA las pidan por su id.
 * El id de cada una, como tipo de gráfico, es «sub-» y su nombre (sub-viral, sub-caja-oscura…).
 */

export const CAPTION_GROUPS = ['Redes', 'Resaltado', 'Cajas', 'Cine', 'Aparecen', 'Clásicos'] as const
export type CaptionGroup = (typeof CAPTION_GROUPS)[number]

export interface CaptionLook {
  /** Sin «sub-»; el tipo de gráfico es `sub-${id}`. */
  id: string
  name: string
  group: CaptionGroup
  /** `line`: la frase entera con la palabra que suena marcada; `build`: las palabras van entrando; `one`: una palabra cada vez. */
  mode: 'line' | 'build' | 'one'
  /** Cómo se marca la palabra que suena. */
  mark: 'pill' | 'box' | 'marker' | 'underline' | 'color' | 'scale' | 'glow' | 'none'
  /** Tamaño respecto al de siempre (1). */
  size?: number
  weight?: number
  upper?: boolean
  /** Grosor del contorno negro, respecto al tamaño (0 lo quita). Por defecto 0,16. */
  stroke?: number
  shadow?: boolean
  /** Una caja detrás de la frase. */
  frame?: 'dark' | 'light' | 'accent' | 'glass' | 'bar'
  /** Las palabras que aún no suenan: se ven (por defecto), apagadas u ocultas. */
  future?: 'show' | 'dim' | 'hide'
  /** Las que ya sonaron se quedan del color de realce. */
  stay?: boolean
  /** Todo el texto del color de realce. */
  tint?: boolean
  /** Cómo entra cada palabra al sonar (en `build` y `one`). */
  enter?: 'none' | 'rise' | 'pop' | 'fade'
  /** Letra a letra, como una máquina de escribir. */
  typed?: boolean
  /** En `one`: cada cuántas palabras toca el color de realce (0 nunca). */
  alternate?: number
  /** Dónde se pone: 0 arriba del todo, 1 abajo del todo. */
  y?: number
  /** Cuántas palabras como mucho por tarjeta. */
  most?: number
  /** Una línea para la ficha. */
  hint: string
}

/** Las tres de siempre llevan su propio dibujo (media/captions.ts); aquí solo se cuentan para la galería. */
export const BUILTIN_LOOKS: Pick<CaptionLook, 'id' | 'name' | 'group' | 'mode' | 'mark' | 'hint' | 'most'>[] = [
  { id: 'karaoke', name: 'Palabra resaltada', group: 'Resaltado', mode: 'line', mark: 'pill', hint: 'Una píldora de color salta de palabra en palabra.' },
  { id: 'one', name: 'Una palabra cada vez', group: 'Redes', mode: 'one', mark: 'none', hint: 'La palabra que suena, grande y sola.', most: 3 },
  { id: 'build', name: 'Van apareciendo', group: 'Aparecen', mode: 'build', mark: 'color', hint: 'Las palabras aparecen al sonar.' },
]

export const CAPTION_LOOKS: CaptionLook[] = [
  // Redes: lo que se ve en los reels y los videos cortos.
  { id: 'viral', name: 'Viral', group: 'Redes', mode: 'line', mark: 'color', upper: true, size: 1.1, stroke: 0.2, shadow: true, hint: 'Mayúsculas con contorno grueso; la palabra que suena, de color.' },
  { id: 'viral-caja', name: 'Viral con caja', group: 'Redes', mode: 'line', mark: 'box', upper: true, size: 1.05, stroke: 0.14, hint: 'Mayúsculas; la palabra que suena, sobre una caja de color.' },
  { id: 'impacto', name: 'Impacto', group: 'Redes', mode: 'one', mark: 'none', upper: true, size: 1.35, stroke: 0.2, enter: 'pop', alternate: 2, most: 2, hint: 'Una palabra enorme que salta, de dos en dos con color.' },
  { id: 'salto', name: 'Palabras que saltan', group: 'Redes', mode: 'build', mark: 'color', upper: true, stroke: 0.18, enter: 'pop', hint: 'Cada palabra salta al aparecer.' },
  { id: 'susurro', name: 'Una palabra fina', group: 'Redes', mode: 'one', mark: 'none', weight: 400, size: 1.1, stroke: 0, shadow: true, enter: 'fade', most: 3, hint: 'Una palabra cada vez, en letra fina.' },
  { id: 'doble', name: 'Dos a dos', group: 'Redes', mode: 'one', mark: 'none', upper: true, size: 1.2, stroke: 0.18, enter: 'rise', alternate: 2, most: 2, hint: 'Palabras sueltas que suben y alternan color.' },
  // Resaltado: cómo se marca la palabra que suena.
  { id: 'rotulador', name: 'Rotulador', group: 'Resaltado', mode: 'line', mark: 'marker', hint: 'Un trazo de rotulador detrás de la palabra que suena.' },
  { id: 'subrayado', name: 'Subrayado', group: 'Resaltado', mode: 'line', mark: 'underline', stroke: 0.12, hint: 'Una línea de color crece bajo la palabra que suena.' },
  { id: 'color', name: 'Color por palabra', group: 'Resaltado', mode: 'line', mark: 'color', hint: 'Solo cambia de color la palabra que suena.' },
  { id: 'escala', name: 'Palabra que crece', group: 'Resaltado', mode: 'line', mark: 'scale', hint: 'La palabra que suena se agranda y se pinta.' },
  { id: 'caja', name: 'Caja por palabra', group: 'Resaltado', mode: 'line', mark: 'box', hint: 'Una caja redondeada sobre la palabra que suena.' },
  { id: 'neon', name: 'Neón', group: 'Resaltado', mode: 'line', mark: 'glow', stroke: 0, future: 'dim', hint: 'La palabra que suena se enciende como un neón.' },
  { id: 'acumulado', name: 'Se llena de color', group: 'Resaltado', mode: 'line', mark: 'color', stay: true, future: 'dim', hint: 'Las palabras se van pintando y se quedan, como en un karaoke.' },
  // Cajas: la frase sobre un fondo.
  { id: 'caja-oscura', name: 'Caja oscura', group: 'Cajas', mode: 'line', mark: 'color', frame: 'dark', stroke: 0, hint: 'Texto claro sobre una caja oscura.' },
  { id: 'caja-clara', name: 'Caja clara', group: 'Cajas', mode: 'line', mark: 'pill', frame: 'light', stroke: 0, hint: 'Texto oscuro sobre una caja blanca.' },
  { id: 'caja-color', name: 'Caja de color', group: 'Cajas', mode: 'line', mark: 'none', frame: 'accent', stroke: 0, hint: 'Texto sobre una caja del color de realce.' },
  { id: 'cinta', name: 'Cinta', group: 'Cajas', mode: 'line', mark: 'color', frame: 'bar', stroke: 0, size: 0.9, hint: 'Una cinta oscura de lado a lado.' },
  { id: 'cristal', name: 'Cristal', group: 'Cajas', mode: 'line', mark: 'color', frame: 'glass', stroke: 0, shadow: true, hint: 'Una caja translúcida como un cristal.' },
  // Cine: sobrios.
  { id: 'cine', name: 'Cine', group: 'Cine', mode: 'line', mark: 'none', weight: 500, size: 0.8, stroke: 0, shadow: true, y: 0.88, hint: 'Letra media y discreta, como en una película.' },
  { id: 'elegante', name: 'Elegante', group: 'Cine', mode: 'line', mark: 'color', weight: 300, size: 0.85, stroke: 0, shadow: true, y: 0.86, hint: 'Letra finísima; la palabra que suena, de color.' },
  { id: 'documental', name: 'Documental', group: 'Cine', mode: 'line', mark: 'none', weight: 600, size: 0.75, frame: 'dark', stroke: 0, y: 0.9, hint: 'Pequeño y limpio sobre una caja suave.' },
  { id: 'susurrado', name: 'Se enciende', group: 'Cine', mode: 'line', mark: 'color', weight: 500, size: 0.85, stroke: 0, shadow: true, future: 'dim', stay: true, y: 0.86, hint: 'Las palabras se encienden al sonar y ahí se quedan.' },
  // Aparecen: las palabras entran al sonar.
  { id: 'sube', name: 'Suben', group: 'Aparecen', mode: 'build', mark: 'color', enter: 'rise', hint: 'Cada palabra sube al aparecer.' },
  { id: 'desvanece', name: 'Se desvanecen', group: 'Aparecen', mode: 'build', mark: 'none', enter: 'fade', stroke: 0.1, shadow: true, hint: 'Cada palabra se enciende despacio.' },
  { id: 'maquina', name: 'Máquina de escribir', group: 'Aparecen', mode: 'build', mark: 'none', typed: true, weight: 600, stroke: 0.1, hint: 'Se escribe letra a letra al ritmo de la voz.' },
  { id: 'salta-caja', name: 'Saltan en caja', group: 'Aparecen', mode: 'build', mark: 'color', frame: 'dark', enter: 'pop', stroke: 0, hint: 'Las palabras saltan dentro de una caja oscura.' },
  // Clásicos: la frase entera, sin marcar palabras (valen aunque no haya tiempos por palabra).
  { id: 'clasico', name: 'Clásico', group: 'Clásicos', mode: 'line', mark: 'none', hint: 'Blanco con contorno negro: el de siempre.' },
  { id: 'amarillo', name: 'Amarillo', group: 'Clásicos', mode: 'line', mark: 'none', tint: true, stroke: 0.14, hint: 'Todo del color de realce, con contorno.' },
  { id: 'sombra', name: 'Sombra suave', group: 'Clásicos', mode: 'line', mark: 'none', stroke: 0, shadow: true, hint: 'Sin contorno, con una sombra suave.' },
  { id: 'mayusculas', name: 'Mayúsculas', group: 'Clásicos', mode: 'line', mark: 'none', upper: true, size: 0.95, hint: 'Todo en mayúsculas con contorno.' },
  { id: 'caja-simple', name: 'Caja simple', group: 'Clásicos', mode: 'line', mark: 'none', frame: 'dark', stroke: 0, hint: 'La frase sobre una caja oscura.' },
]

/** Para la galería: todas (las de siempre y las nuevas) con su grupo, en el orden de los grupos. */
export function allCaptionLooks(): { id: string; name: string; group: CaptionGroup; hint: string }[] {
  const all = [...BUILTIN_LOOKS, ...CAPTION_LOOKS]
  return CAPTION_GROUPS.flatMap((group) => all.filter((l) => l.group === group).map(({ id, name, hint }) => ({ id, name, group, hint })))
}

/** El tipo de gráfico de una plantilla. */
export const captionKind = (id: string): string => `sub-${id}`

export const lookOf = (kind: string): CaptionLook | undefined => CAPTION_LOOKS.find((l) => captionKind(l.id) === kind)

/** ¿Es un tipo de gráfico de subtítulos por palabra? */
export const isCaptionKind = (kind: string): boolean => kind.startsWith('sub-') && (BUILTIN_LOOKS.some((l) => captionKind(l.id) === kind) || CAPTION_LOOKS.some((l) => captionKind(l.id) === kind))

/** Cuántas palabras caben en una tarjeta y a qué altura va, para una plantilla. */
export function placing(kind: string, portrait: boolean): { most: number; letters: number; y: number } {
  const look = lookOf(kind) ?? BUILTIN_LOOKS.find((l) => captionKind(l.id) === kind)
  const most = look?.most ?? (look?.mode === 'one' ? 3 : 4)
  const y = (look as CaptionLook | undefined)?.y ?? (portrait ? 0.7 : 0.82)
  return { most, letters: portrait ? 18 : 26, y }
}

export const CAPTION_POSITIONS = [
  ['arriba', 'Arriba', 0.18],
  ['centro', 'Centro', 0.5],
  ['abajo', 'Abajo', 0.82],
] as const
