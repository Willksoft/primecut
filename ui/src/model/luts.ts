/**
 * LUTs: aspectos de color que se hornean en una tabla de 17 puntos por lado. La
 * vista previa y el motor reciben los mismos bytes, así que se ven igual.
 */
import { grade as advanced, isAdvanced, LUT_SIZE, lutOf, type Color } from './color.ts'
import type { Applied } from './fx.ts'

export interface Recipe {
  /** Exposición, en pasos de luz. */
  exposure?: number
  /** Ganancia de rojo, verde y azul. */
  gain?: [number, number, number]
  /** Menor que 1 aclara los medios; mayor, los oscurece. */
  gamma?: number
  /** Curva en S: de -1 (plano) a 1 (marcado). */
  contrast?: number
  /** Cuánto se levanta el negro y cuánto se baja el blanco. */
  fade?: number
  roll?: number
  /** 1 = igual, 0 = sin color. */
  saturation?: number
  /** Aviva solo lo que tiene poco color. */
  vibrance?: number
  /** Tinte de las sombras y de las luces: tono (0 a 360) y fuerza (0 a 1). */
  shadows?: [number, number]
  highlights?: [number, number]
  /** Por familias de color: tono del centro, cuánto se gira y cuánto color queda. */
  hues?: [number, number, number][]
  /** Blanco y negro mezclando los canales así. */
  mono?: [number, number, number]
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b

function toHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b)
  const chroma = max - Math.min(r, g, b)
  let hue = 0
  if (chroma) {
    if (max === r) hue = ((g - b) / chroma) % 6
    else if (max === g) hue = (b - r) / chroma + 2
    else hue = (r - g) / chroma + 4
    hue = (hue * 60 + 360) % 360
  }
  return [hue, max ? chroma / max : 0, max]
}

function fromHsv(h: number, s: number, v: number): [number, number, number] {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return [channel(5), channel(3), channel(1)]
}

/** Hacia dónde empuja un tinte, sin cambiar la luz. */
function push(hue: number): [number, number, number] {
  const [r, g, b] = fromHsv(((hue % 360) + 360) % 360, 1, 1)
  const gray = luma(r, g, b)
  return [r - gray, g - gray, b - gray]
}

/** El aspecto sobre un color de 0 a 1. */
export function apply(recipe: Recipe, r: number, g: number, b: number): [number, number, number] {
  const { exposure = 0, gain = [1, 1, 1], gamma = 1, contrast = 0, fade = 0, roll = 0, saturation = 1, vibrance = 0 } = recipe
  const light = 2 ** exposure
  let c = [r, g, b].map((v, i) => clamp(v * light * gain[i]) ** gamma)

  if (recipe.hues) {
    let [h, s, v] = toHsv(c[0], c[1], c[2])
    let turn = 0
    let keep = 1
    for (const [center, shift, amount] of recipe.hues) {
      const away = Math.abs(((h - center + 540) % 360) - 180)
      const weight = Math.max(0, 1 - away / 60)
      turn += shift * weight
      keep *= 1 + (amount - 1) * weight
    }
    h = (h + turn + 360) % 360
    s = clamp(s * keep)
    c = fromHsv(h, s, v)
  }

  if (recipe.mono) {
    const [wr, wg, wb] = recipe.mono
    const gray = clamp((c[0] * wr + c[1] * wg + c[2] * wb) / (wr + wg + wb))
    c = [gray, gray, gray]
  } else if (saturation !== 1 || vibrance) {
    const gray = luma(c[0], c[1], c[2])
    const own = Math.max(...c) - Math.min(...c)
    const amount = saturation * (1 + vibrance * (1 - own))
    c = c.map((v) => clamp(gray + (v - gray) * amount))
  }

  // Curva en S: oscurece lo oscuro y aclara lo claro sin pasarse de los extremos.
  if (contrast) c = c.map((v) => clamp(v + contrast * (v * v * (3 - 2 * v) - v)))

  const level = luma(c[0], c[1], c[2])
  for (const [tone, weight] of [
    [recipe.shadows, (1 - level) ** 2],
    [recipe.highlights, level ** 2],
  ] as const) {
    if (!tone) continue
    const direction = push(tone[0])
    c = c.map((v, i) => clamp(v + direction[i] * tone[1] * 0.28 * weight))
  }

  return [fade + c[0] * (1 - fade - roll), fade + c[1] * (1 - fade - roll), fade + c[2] * (1 - fade - roll)]
}

type Row = [id: string, name: string, recipe: Recipe]

// Familias de color que más se retocan.
const RED = 0
const ORANGE = 30
const YELLOW = 60
const GREEN = 120
const CYAN = 180
const BLUE = 225
const MAGENTA = 310

const GROUPS: [group: string, rows: Row[]][] = [
  [
    'Creativos',
    [
      ['infrarrojo', 'Infrarrojo', { hues: [[GREEN, -130, 1.35], [YELLOW, -90, 1.2], [CYAN, 20, 0.8]], contrast: 0.3 }],
      ['planeta-rojo', 'Planeta rojo', { hues: [[GREEN, -105, 0.9], [YELLOW, -35, 1.1], [BLUE, -25, 0.4], [CYAN, 0, 0.3]], gain: [1.1, 0.95, 0.85], contrast: 0.35 }],
      ['solo-azules', 'Solo azules', { hues: [[RED, 0, 0.05], [ORANGE, 0, 0.1], [YELLOW, 0, 0.05], [GREEN, 0, 0.05], [BLUE, 0, 1.35], [CYAN, 15, 1.2]], contrast: 0.35 }],
      ['solo-verdes', 'Solo verdes', { hues: [[RED, 0, 0.05], [ORANGE, 0, 0.15], [BLUE, 0, 0.05], [MAGENTA, 0, 0.05], [GREEN, 0, 1.4], [YELLOW, 20, 1.15]], contrast: 0.3 }],
      ['neon-nocturno', 'Neón nocturno', { exposure: -0.25, saturation: 1.45, vibrance: 0.4, hues: [[BLUE, 25, 1.3], [RED, -35, 1.3]], contrast: 0.55, shadows: [262, 0.4] }],
      ['cobre-petroleo', 'Cobre y petróleo', { hues: [[ORANGE, -8, 1.35], [YELLOW, -28, 1.1], [GREEN, 55, 0.75], [BLUE, -42, 0.9]], contrast: 0.45 }],
      ['verano-acido', 'Verano ácido', { hues: [[YELLOW, 38, 1.4], [GREEN, 32, 1.25], [ORANGE, 18, 1.2], [BLUE, -45, 1.1]], exposure: 0.12, contrast: 0.2 }],
      ['campo-lavanda', 'Campo de lavanda', { hues: [[BLUE, 42, 1.05], [GREEN, 75, 0.45], [CYAN, 50, 0.7]], fade: 0.07, shadows: [265, 0.32], highlights: [330, 0.14] }],
      ['azul-electrico', 'Azul eléctrico', { gain: [0.84, 0.96, 1.2], hues: [[BLUE, 0, 1.6], [CYAN, 18, 1.3]], contrast: 0.6, exposure: 0.05 }],
      ['sol-medianoche', 'Sol de medianoche', { shadows: [238, 0.65], highlights: [24, 0.75], gamma: 1.12, saturation: 0.95, contrast: 0.25 }],
      ['chocolate', 'Chocolate', { saturation: 0.45, gain: [1.14, 0.96, 0.78], gamma: 1.12, contrast: 0.4, shadows: [18, 0.4] }],
      ['menta-fresca', 'Menta fresca', { gain: [0.93, 1.07, 1.02], shadows: [165, 0.3], highlights: [150, 0.22], exposure: 0.12, saturation: 0.88, fade: 0.04 }],
      ['alto-voltaje', 'Alto voltaje', { contrast: 0.95, saturation: 1.55, gamma: 1.04 }],
      ['fantasma', 'Fantasma', { saturation: 0.14, exposure: 0.28, contrast: -0.2, fade: 0.14, highlights: [195, 0.2] }],
    ],
  ],
  [
    'Cine',
    [
      ['teal-calido', 'Taquillazo', { contrast: 0.45, shadows: [190, 0.55], highlights: [32, 0.4], saturation: 1.05 }],
      ['teal-suave', 'Estreno', { contrast: 0.25, shadows: [195, 0.35], highlights: [38, 0.22], fade: 0.02 }],
      ['teal-duro', 'Persecución', { contrast: 0.7, shadows: [188, 0.75], highlights: [28, 0.55], saturation: 1.1 }],
      ['drama', 'Drama', { contrast: 0.5, saturation: 0.75, shadows: [215, 0.3], highlights: [40, 0.18], exposure: -0.1 }],
      ['epico', 'Épica', { contrast: 0.6, saturation: 0.9, shadows: [220, 0.45], highlights: [42, 0.45] }],
      ['oeste', 'Frontera', { contrast: 0.35, highlights: [45, 0.5], shadows: [18, 0.3], saturation: 0.85, hues: [[BLUE, -20, 0.6]] }],
      ['espacio', 'Órbita', { contrast: 0.45, shadows: [228, 0.55], highlights: [185, 0.3], saturation: 0.8 }],
      ['apocalipsis', 'Fin del mundo', { contrast: 0.55, saturation: 0.45, gain: [1.08, 1, 0.86], fade: 0.02 }],
      ['detective', 'Detective', { contrast: 0.6, saturation: 0.4, shadows: [200, 0.35], exposure: -0.2 }],
      ['comedia', 'Comedia', { exposure: 0.15, saturation: 1.15, highlights: [40, 0.2], contrast: 0.1 }],
      ['fantasia', 'Fantasía', { saturation: 1.2, shadows: [265, 0.4], highlights: [50, 0.35], contrast: 0.25 }],
      ['terror', 'Terror', { contrast: 0.55, saturation: 0.5, gain: [0.9, 1.02, 0.98], shadows: [160, 0.35], exposure: -0.25 }],
      ['blockbuster-frio', 'Hielo y acero', { contrast: 0.45, gain: [0.93, 1, 1.1], saturation: 0.8, highlights: [200, 0.2] }],
      ['indie', 'Indie', { fade: 0.07, contrast: 0.15, saturation: 0.82, shadows: [170, 0.25], highlights: [48, 0.2] }],
      ['festival', 'Festival', { fade: 0.04, roll: 0.03, contrast: 0.35, saturation: 0.9, hues: [[GREEN, -25, 0.7], [ORANGE, 0, 1.15]] }],
      ['bruno', 'Cine oscuro', { gamma: 1.18, contrast: 0.4, saturation: 0.85, shadows: [210, 0.3] }],
    ],
  ],
  [
    'Viaje',
    [
      ['alpes', 'Alpes', { contrast: 0.3, hues: [[GREEN, 22, 0.78], [YELLOW, -8, 0.8], [BLUE, -22, 1.05]], shadows: [190, 0.3], highlights: [40, 0.14], fade: 0.02 }],
      ['lago', 'Lago turquesa', { hues: [[CYAN, -6, 1.3], [BLUE, -25, 1.15], [GREEN, 15, 0.85]], contrast: 0.3, vibrance: 0.15 }],
      ['postal', 'Postal', { vibrance: 0.35, contrast: 0.3, highlights: [42, 0.2], saturation: 1.08 }],
      ['mochila', 'Mochilero', { fade: 0.05, saturation: 0.88, gain: [1.05, 1, 0.92], contrast: 0.2 }],
      ['tropico', 'Trópico', { vibrance: 0.4, hues: [[GREEN, 12, 1.2], [CYAN, 0, 1.25]], highlights: [48, 0.22], contrast: 0.2 }],
      ['mediterraneo', 'Mediterráneo', { hues: [[BLUE, -12, 1.25], [ORANGE, -4, 1.15]], exposure: 0.08, contrast: 0.2, highlights: [38, 0.15] }],
      ['safari', 'Safari', { gain: [1.1, 1.02, 0.85], contrast: 0.35, hues: [[GREEN, -35, 0.7]], shadows: [25, 0.2] }],
      ['nordico', 'Nórdico', { saturation: 0.65, gain: [0.95, 1, 1.07], fade: 0.06, contrast: 0.2 }],
      ['marrakech', 'Zoco', { gain: [1.12, 0.99, 0.88], saturation: 1.12, shadows: [350, 0.2], highlights: [40, 0.3], contrast: 0.25 }],
      ['tokio', 'Tokio', { shadows: [250, 0.45], highlights: [320, 0.25], hues: [[CYAN, 0, 1.3]], contrast: 0.35 }],
      ['isla', 'Isla', { exposure: 0.15, vibrance: 0.3, hues: [[BLUE, -30, 1.2]], highlights: [55, 0.18] }],
      ['carretera', 'Carretera', { contrast: 0.4, saturation: 0.8, highlights: [35, 0.35], shadows: [205, 0.25] }],
      ['glaciar', 'Glaciar', { hues: [[BLUE, -18, 0.9]], gain: [0.92, 1.01, 1.1], exposure: 0.12, contrast: 0.2 }],
      ['aventura', 'Aventura', { contrast: 0.45, vibrance: 0.25, shadows: [192, 0.35], highlights: [34, 0.28] }],
    ],
  ],
  [
    'Naturaleza',
    [
      ['selva', 'Selva', { hues: [[GREEN, 25, 1.1], [YELLOW, 20, 0.95]], contrast: 0.35, shadows: [175, 0.3], exposure: -0.08 }],
      ['pradera', 'Pradera', { hues: [[GREEN, -12, 1.2], [YELLOW, -6, 1.15]], exposure: 0.08, vibrance: 0.2 }],
      ['hoja-seca', 'Hojas secas', { hues: [[GREEN, -55, 0.9], [YELLOW, -22, 1.15]], contrast: 0.3, highlights: [32, 0.2] }],
      ['cerezo', 'Cerezos', { hues: [[RED, -14, 1.1], [MAGENTA, 18, 1.2], [GREEN, 20, 0.6]], fade: 0.05, exposure: 0.1 }],
      ['mar', 'Mar abierto', { hues: [[CYAN, 8, 1.2], [BLUE, -8, 1.25]], contrast: 0.35, shadows: [215, 0.2] }],
      ['amanecer', 'Amanecer', { highlights: [30, 0.5], shadows: [275, 0.3], exposure: 0.06, saturation: 1.08, fade: 0.03 }],
      ['hora-dorada', 'Hora dorada', { gain: [1.09, 1.01, 0.86], highlights: [42, 0.45], vibrance: 0.2, contrast: 0.2 }],
      ['hora-azul', 'Hora azul', { gain: [0.9, 0.96, 1.14], shadows: [230, 0.35], contrast: 0.25 }],
      ['tormenta', 'Tormenta', { saturation: 0.55, gamma: 1.12, contrast: 0.5, shadows: [210, 0.3] }],
      ['nieve', 'Nieve limpia', { exposure: 0.2, gain: [0.97, 1, 1.06], saturation: 0.85, contrast: 0.15 }],
      ['arena', 'Arena', { saturation: 0.7, gain: [1.08, 1.01, 0.9], fade: 0.06, exposure: 0.08 }],
      ['cielo', 'Cielo intenso', { hues: [[BLUE, 0, 1.45], [CYAN, 15, 1.25]], contrast: 0.3 }],
      ['musgo', 'Musgo', { hues: [[GREEN, -18, 0.75], [CYAN, -30, 0.6]], saturation: 0.85, contrast: 0.35, shadows: [95, 0.2] }],
    ],
  ],
  [
    'Retrato',
    [
      ['piel-calida', 'Piel cálida', { hues: [[ORANGE, 0, 1.1]], highlights: [28, 0.2], contrast: 0.1, exposure: 0.08 }],
      ['piel-clara', 'Piel luminosa', { exposure: 0.18, contrast: -0.12, saturation: 0.95, highlights: [20, 0.12] }],
      ['bronceado', 'Bronceado', { hues: [[ORANGE, -6, 1.25], [RED, 6, 1.05]], gain: [1.05, 0.99, 0.92], contrast: 0.2 }],
      ['porcelana', 'Porcelana', { exposure: 0.15, saturation: 0.78, fade: 0.04, highlights: [210, 0.1] }],
      ['durazno', 'Durazno', { highlights: [18, 0.35], shadows: [340, 0.15], fade: 0.05, saturation: 0.95 }],
      ['editorial', 'Editorial', { contrast: 0.45, saturation: 0.82, hues: [[ORANGE, 0, 1.15]], shadows: [215, 0.15] }],
      ['boda', 'Boda', { exposure: 0.14, fade: 0.06, saturation: 0.88, highlights: [40, 0.18], contrast: 0.05 }],
      ['bebe', 'Delicado', { exposure: 0.2, contrast: -0.25, saturation: 0.85, highlights: [340, 0.12], fade: 0.05 }],
      ['estudio', 'Estudio', { contrast: 0.3, vibrance: 0.12, exposure: 0.04 }],
      ['rubor', 'Rubor', { hues: [[RED, -10, 1.2]], highlights: [350, 0.2], fade: 0.03 }],
      ['moka', 'Moca', { saturation: 0.7, gain: [1.07, 0.98, 0.9], shadows: [25, 0.25], contrast: 0.25 }],
      ['natural', 'Natural', { contrast: 0.14, vibrance: 0.18 }],
    ],
  ],
  [
    'Ciudad y noche',
    [
      ['ciberpunk', 'Ciberpunk', { shadows: [220, 0.6], highlights: [310, 0.55], hues: [[CYAN, 0, 1.4], [YELLOW, -40, 0.8]], contrast: 0.45 }],
      ['vapor', 'Vaporwave', { shadows: [275, 0.55], highlights: [185, 0.4], saturation: 1.15, fade: 0.07 }],
      ['farolas', 'Farolas', { gain: [1.1, 0.98, 0.82], shadows: [215, 0.3], contrast: 0.4 }],
      ['asfalto', 'Asfalto', { saturation: 0.45, contrast: 0.45, gain: [0.97, 1, 1.04], shadows: [220, 0.2] }],
      ['rotulos', 'Rótulos', { vibrance: 0.5, saturation: 1.2, contrast: 0.5, gamma: 1.08 }],
      ['madrugada', 'Madrugada', { gamma: 1.2, gain: [0.88, 0.96, 1.15], saturation: 0.8, contrast: 0.3 }],
      ['sodio', 'Sodio', { shadows: [30, 0.35], highlights: [48, 0.55], saturation: 0.75, contrast: 0.3 }],
      ['metro', 'Metro', { gain: [0.94, 1.05, 0.97], saturation: 0.72, contrast: 0.4, shadows: [165, 0.25] }],
      ['club', 'Club', { shadows: [290, 0.55], highlights: [210, 0.35], contrast: 0.45, saturation: 1.15 }],
      ['lluvia', 'Calle mojada', { gain: [0.93, 0.99, 1.08], contrast: 0.5, saturation: 0.85, highlights: [35, 0.2] }],
      ['urbano', 'Urbano', { contrast: 0.4, hues: [[GREEN, -20, 0.4], [BLUE, -15, 0.7], [ORANGE, 0, 1.12]], fade: 0.03 }],
      ['rojo-vivo', 'Solo cálidos', { hues: [[GREEN, 0, 0.25], [CYAN, 0, 0.2], [BLUE, 0, 0.2], [MAGENTA, 0, 0.5], [RED, 0, 1.25]], contrast: 0.3 }],
    ],
  ],
  [
    'Analógico',
    [
      ['carrete-100', 'Carrete 100', { fade: 0.04, contrast: 0.28, saturation: 0.94, highlights: [45, 0.16], shadows: [200, 0.12] }],
      ['carrete-200', 'Carrete 200', { fade: 0.05, contrast: 0.3, gain: [1.05, 1.01, 0.94], hues: [[GREEN, -15, 0.85]] }],
      ['carrete-400', 'Carrete 400', { fade: 0.06, contrast: 0.35, saturation: 0.86, shadows: [150, 0.2], highlights: [40, 0.2] }],
      ['carrete-800', 'Carrete 800', { fade: 0.08, contrast: 0.4, saturation: 0.8, shadows: [175, 0.35], highlights: [25, 0.25] }],
      ['diapositiva', 'Diapositiva', { contrast: 0.55, saturation: 1.25, gamma: 1.06, shadows: [225, 0.15] }],
      ['caducado', 'Caducado', { fade: 0.12, roll: 0.04, saturation: 0.72, shadows: [300, 0.3], highlights: [65, 0.3] }],
      ['super8', 'Súper 8', { fade: 0.09, gain: [1.12, 1, 0.82], contrast: 0.3, saturation: 0.9, hues: [[BLUE, -30, 0.7]] }],
      ['vhs', 'Cinta VHS', { fade: 0.1, roll: 0.06, saturation: 1.15, shadows: [245, 0.3], contrast: -0.1 }],
      ['instantanea', 'Instantánea', { fade: 0.11, roll: 0.03, saturation: 0.85, shadows: [210, 0.22], highlights: [50, 0.3] }],
      ['revista-60', 'Revista 60', { fade: 0.06, saturation: 1.1, highlights: [48, 0.35], hues: [[RED, 10, 1.15], [BLUE, -35, 0.85]] }],
      ['album', 'Álbum viejo', { fade: 0.1, saturation: 0.5, gain: [1.08, 1, 0.86], contrast: 0.1 }],
      ['tecnicolor', 'Tres tintas', { saturation: 1.35, contrast: 0.35, hues: [[RED, -6, 1.2], [CYAN, 14, 1.1], [GREEN, 30, 0.9]] }],
      ['cruzado-azul', 'Cruzado azul', { contrast: 0.45, shadows: [230, 0.45], highlights: [62, 0.45], saturation: 1.1 }],
      ['laboratorio', 'Sin blanquear', { contrast: 0.75, saturation: 0.35, gamma: 1.05 }],
    ],
  ],
  [
    'Moda',
    [
      ['mate', 'Mate', { fade: 0.1, contrast: 0.2, saturation: 0.9 }],
      ['mate-frio', 'Mate frío', { fade: 0.1, contrast: 0.2, saturation: 0.82, shadows: [215, 0.3] }],
      ['mate-calido', 'Mate cálido', { fade: 0.1, contrast: 0.2, saturation: 0.88, highlights: [36, 0.3], shadows: [20, 0.15] }],
      ['crema', 'Crema', { fade: 0.08, roll: 0.05, saturation: 0.75, highlights: [46, 0.35] }],
      ['oliva', 'Oliva', { hues: [[GREEN, -40, 0.65], [CYAN, -40, 0.5]], shadows: [70, 0.2], saturation: 0.9, contrast: 0.25 }],
      ['terracota', 'Terracota', { hues: [[ORANGE, -14, 1.15], [RED, 12, 1], [GREEN, -40, 0.5], [BLUE, 0, 0.5]], contrast: 0.2 }],
      ['gris-perla', 'Gris perla', { saturation: 0.35, fade: 0.07, exposure: 0.1 }],
      ['minimal', 'Minimalista', { exposure: 0.15, saturation: 0.6, contrast: 0.2, highlights: [200, 0.08] }],
      ['chicle', 'Chicle', { shadows: [195, 0.35], highlights: [335, 0.35], saturation: 1.2, exposure: 0.1 }],
      ['verano', 'Verano', { vibrance: 0.3, exposure: 0.12, highlights: [52, 0.28], hues: [[BLUE, -22, 1.1]] }],
      ['lujo', 'Lujo', { contrast: 0.5, saturation: 0.72, highlights: [44, 0.3], gamma: 1.06 }],
      ['aire', 'Aire', { exposure: 0.22, contrast: -0.18, saturation: 0.9, highlights: [190, 0.1] }],
    ],
  ],
  [
    'Blanco y negro',
    [
      ['bn-suave', 'Gris suave', { mono: [0.3, 0.59, 0.11], contrast: -0.15, fade: 0.04 }],
      ['bn-filtro-rojo', 'Filtro rojo', { mono: [0.85, 0.2, -0.05], contrast: 0.4 }],
      ['bn-filtro-verde', 'Filtro verde', { mono: [0.1, 0.85, 0.05], contrast: 0.25 }],
      ['bn-filtro-azul', 'Filtro azul', { mono: [0.1, 0.2, 0.7], contrast: 0.2 }],
      ['bn-prensa', 'Prensa', { mono: [0.3, 0.59, 0.11], contrast: 0.85, gamma: 1.05 }],
      ['bn-alta-luz', 'Clave alta', { mono: [0.4, 0.5, 0.1], exposure: 0.35, contrast: -0.1 }],
      ['bn-baja-luz', 'Clave baja', { mono: [0.4, 0.5, 0.1], gamma: 1.45, contrast: 0.35 }],
      ['bn-calido', 'Gris cálido', { mono: [0.3, 0.59, 0.11], contrast: 0.2, highlights: [38, 0.22], shadows: [25, 0.12] }],
      ['bn-frio', 'Gris frío', { mono: [0.3, 0.59, 0.11], contrast: 0.25, shadows: [220, 0.28] }],
      ['bn-duotono', 'Duotono azul y oro', { mono: [0.3, 0.59, 0.11], contrast: 0.3, shadows: [232, 0.65], highlights: [45, 0.65] }],
      ['bn-duotono-rosa', 'Duotono morado y rosa', { mono: [0.3, 0.59, 0.11], contrast: 0.3, shadows: [268, 0.7], highlights: [340, 0.7] }],
      ['bn-duotono-bosque', 'Duotono verde', { mono: [0.3, 0.59, 0.11], contrast: 0.3, shadows: [160, 0.65], highlights: [75, 0.4] }],
    ],
  ],
]

export const RECIPES = new Map<string, Recipe>(GROUPS.flatMap(([, rows]) => rows.map(([id, , recipe]): [string, Recipe] => [id, recipe])))

/** Remates que se ponen encima de cualquier LUT: así salen miles. `colour`: no hacen nada en blanco y negro. */
const FINISHES: [id: string, name: string, recipe: Recipe, colour?: boolean][] = [
  ['calido', 'cálido', { gain: [1.08, 1, 0.9] }],
  ['frio', 'frío', { gain: [0.9, 1, 1.1] }],
  ['mate', 'mate', { fade: 0.09, contrast: -0.1 }],
  ['fuerte', 'con contraste', { contrast: 0.45 }],
  ['suave', 'suave', { contrast: -0.3, exposure: 0.05 }],
  ['claro', 'claro', { exposure: 0.3 }],
  ['oscuro', 'oscuro', { gamma: 1.3 }],
  ['vivo', 'vivo', { saturation: 1.4, vibrance: 0.2 }, true],
  ['apagado', 'apagado', { saturation: 0.55 }, true],
  ['sombraazul', 'sombras verde azul', { shadows: [190, 0.5] }],
  ['sombravioleta', 'sombras violeta', { shadows: [270, 0.5] }],
  ['sombraverde', 'sombras verdes', { shadows: [130, 0.45] }],
  ['sombraroja', 'sombras rojizas', { shadows: [10, 0.45] }],
  ['luzoro', 'luces doradas', { highlights: [44, 0.6] }],
  ['luzrosa', 'luces rosas', { highlights: [335, 0.55] }],
  ['luzcielo', 'luces celestes', { highlights: [200, 0.55] }],
  ['lavado', 'lavado', { fade: 0.06, roll: 0.08 }],
  ['pelicula', 'de película', { fade: 0.04, contrast: 0.25, shadows: [200, 0.25], highlights: [38, 0.25] }],
  ['nocturno', 'nocturno', { exposure: -0.35, gain: [0.9, 0.97, 1.12] }],
  ['alba', 'de amanecer', { gain: [1.06, 0.99, 0.96], highlights: [22, 0.45], shadows: [255, 0.25] }],
  ['bosque', 'de bosque', { gain: [0.95, 1.06, 0.94], shadows: [150, 0.3] }],
  ['retro', 'retro', { fade: 0.07, gain: [1.07, 1.01, 0.86], highlights: [55, 0.3] }],
  ['taquilla', 'de taquilla', { contrast: 0.3, shadows: [192, 0.45], highlights: [30, 0.4] }],
  ['pastel', 'pastel', { fade: 0.12, exposure: 0.12, contrast: -0.2 }],
]
const FINISH = new Map(FINISHES.map(([id, , recipe]) => [id, recipe]))

/** Los pasos de un LUT: el aspecto y, si lleva «aspecto+remate», el remate después. */
export function chainOf(id: string): Recipe[] | undefined {
  const [base, finish] = id.split('+')
  const recipe = RECIPES.get(base)
  if (!recipe) return undefined
  if (!finish) return [recipe]
  const more = FINISH.get(finish)
  return more ? [recipe, more] : undefined
}

export const LUT_ENTRIES = [
  ...GROUPS.flatMap(([group, rows]) => rows.map(([id, name]) => ({ id, name, group }))),
  ...FINISHES.flatMap(([finish, label, , colour]) =>
    GROUPS.flatMap(([, rows]) =>
      rows
        .filter(([, , recipe]) => !(colour && recipe.mono))
        .map(([id, name]) => ({ id: `${id}+${finish}`, name: `${name} · ${label}`, group: `Mil · ${label[0].toUpperCase()}${label.slice(1)}` })),
    ),
  ),
]

const tables = new Map<string, Uint8Array>()

/**
 * La tabla que hace falta para un color y un LUT: primero las ruedas y tintes, y
 * sobre eso el aspecto a la intensidad pedida. Sin nada de eso, no hay tabla.
 */
export function tableOf(color: Color | undefined, filter: Applied | undefined): Uint8Array | undefined {
  const chain = filter && filter.amount > 0 ? chainOf(filter.id) : undefined
  const own = isAdvanced(color)
  if (!chain) return own ? lutOf(color!) : undefined
  const amount = Math.min(1, filter!.amount)
  const key = JSON.stringify([filter!.id, amount, own ? [color!.tint, color!.hue, color!.master, color!.shadows, color!.mids, color!.highlights] : 0])
  const known = tables.get(key)
  if (known) return known
  const n = LUT_SIZE
  const table = new Uint8Array(n * n * n * 3)
  let at = 0
  for (let b = 0; b < n; b++)
    for (let g = 0; g < n; g++)
      for (let r = 0; r < n; r++) {
        let input: [number, number, number] = [r / (n - 1), g / (n - 1), b / (n - 1)]
        if (own) input = advanced(color!, ...input)
        const out = chain.reduce<[number, number, number]>((seen, recipe) => apply(recipe, ...seen), input)
        for (let i = 0; i < 3; i++) table[at++] = Math.round(clamp(input[i] + (out[i] - input[i]) * amount) * 255)
      }
  // Las miniaturas piden muchas a la vez: caben todas.
  if (tables.size > 220) tables.clear()
  tables.set(key, table)
  return table
}
