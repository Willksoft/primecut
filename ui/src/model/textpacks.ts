/**
 * Estilos de dos textos: un título grande y su rótulo, cada uno con su letra, color y acabado, que al ponerlos en el
 * timeline salen como dos capas (así se cambia cada texto por separado). Cada diseño existe quieto («Estilos») y
 * animado («Animados»): el segundo texto entra un instante después del primero.
 */
import type { Item } from './connected.ts'
import { layer, text } from './layered.ts'
import { BRILLO } from './textpacks-brillo.ts'
import type { Title } from './title.ts'

const font = (id: string, regular: number, bold: number, name: string) => `web:${id}:latin:${regular}-${bold}:${name}`
const ANTON = font('anton', 400, 400, 'Anton')
const BEBAS = font('bebas-neue', 400, 400, 'Bebas Neue')
const DELA = font('dela-gothic-one', 400, 400, 'Dela Gothic One')
const PLAYFAIR = font('playfair-display', 400, 700, 'Playfair Display')
const DANCING = font('dancing-script', 400, 700, 'Dancing Script')
const GREAT = font('great-vibes', 400, 400, 'Great Vibes')
const MONT = font('montserrat', 500, 800, 'Montserrat')
const POPPINS = font('poppins', 500, 700, 'Poppins')
const CAVEAT = font('caveat', 400, 700, 'Caveat')
const MARKER = font('permanent-marker', 400, 400, 'Permanent Marker')
const UNBOUNDED = font('unbounded', 500, 800, 'Unbounded')
const SYNCOPATE = font('syncopate', 400, 700, 'Syncopate')
const ARCHIVO = font('archivo-black', 400, 400, 'Archivo Black')
const LEAGUE = font('league-gothic', 400, 400, 'League Gothic')
const BIG = font('big-shoulders-display', 500, 900, 'Big Shoulders Display')
const JOSEFIN = font('josefin-sans', 300, 700, 'Josefin Sans')
const RALEWAY = font('raleway', 400, 700, 'Raleway')
const PACIFICO = font('pacifico', 400, 400, 'Pacifico')
const CINZEL = font('cinzel', 400, 700, 'Cinzel')

/** Cómo entra cada texto cuando el estilo es animado. */
interface Entry {
  in: string
  /** Segundos que espera antes de entrar. */
  wait?: number
  curve?: string
  /** Grados en el sentido del reloj: el texto va inclinado. */
  rotate?: number
}

export interface Part {
  title: Title
  entry: Entry
}

export interface TextPack {
  id: string
  name: string
  /** Para repartirlos en categorías: se parecen en lo que quieren transmitir. */
  group: string
  /** De una a tres capas; los de dos textos son lo normal. */
  parts: Part[]
  /** Medido en 16:9: al ponerlo en otra forma de cuadro se recoloca y se encoge para que quepa. */
  fit?: boolean
}

const SECONDS = 3.2
const OUT = 'fade|all|forward'

const pack = (id: string, name: string, group: string, top: [Title, Entry], bottom: [Title, Entry]): TextPack => ({
  id,
  name,
  group,
  parts: [
    { title: top[0], entry: top[1] },
    { title: bottom[0], entry: { wait: 0.3, ...bottom[1] } },
  ],
})

const CORE: TextPack[] = [
  pack(
    'color-drop',
    'Color Drop',
    'Impacto',
    [text('#02', 0.5, 0.3, 0.07, '#ffffff', { font: DELA, bold: true, flat: false, drop: '#00000088' }), { in: 'pop|all|forward' }],
    [text('COLOR\nDROP', 0.5, 0.52, 0.15, '#d9ff3a', { font: DELA, bold: true, uppercase: true, leading: 0.9 }), { in: 'grow|word|forward', curve: 'back-out' }],
  ),
  pack(
    'regla-gancho',
    'Regla y gancho',
    'Impacto',
    [text('Regla #1', 0.5, 0.3, 0.06, '#ffffff', { font: BEBAS, bold: true, mark: '#e0242b', markShape: 'pill', spacing: 0.04 }), { in: 'up|word|forward' }],
    [text('SIN GANCHO\nSIN VISTAS', 0.5, 0.52, 0.12, '#ffffff', { font: ANTON, bold: true, uppercase: true, mark: '#e0242b', markShape: 'block', leading: 1.05 }), { in: 'rise|word|forward' }],
  ),
  pack(
    'neon-cartel',
    'Neón y cartel',
    'Neón',
    [text('sin', 0.5, 0.36, 0.14, '#ffffff', { font: DANCING, bold: true, italic: true, flat: false, glow: '#19d8ff' }), { in: 'flicker|char|forward' }],
    [text('GANCHO', 0.5, 0.58, 0.12, '#e32626', { font: ANTON, bold: true, uppercase: true, box: true, boxColor: '#ffffff', boxOpacity: 1 }), { in: 'wipe|all|forward' }],
  ),
  pack(
    'muy-lento',
    'Muy lento',
    'Impacto',
    [text('Muy lento', 0.5, 0.32, 0.07, '#ffffff', { font: BEBAS, bold: true, italic: true, mark: '#b6ff2a', markShape: 'under' }), { in: 'blur-up|word|forward' }],
    [text('LA GENTE\nSE VA', 0.5, 0.53, 0.13, '#f0ff3d', { font: ANTON, bold: true, uppercase: true, gradient: ['#f6ff4a', '#ffb300'], leading: 0.98 }), { in: 'back-up|word|forward' }],
  ),
  pack(
    'estilo-elegante',
    'Estilo elegante',
    'Elegante',
    [text('Estilo', 0.5, 0.38, 0.16, '#f4efe6', { font: GREAT, bold: true }), { in: 'wipe|all|forward' }],
    [text('ELEGANTE', 0.5, 0.57, 0.09, '#f4efe6', { font: PLAYFAIR, bold: true, uppercase: true, spacing: 0.06 }), { in: 'blur|word|forward' }],
  ),
  pack(
    'coleccion',
    'Colección',
    'Elegante',
    [text('Nueva', 0.5, 0.4, 0.12, '#ffffff', { font: DANCING, bold: true }), { in: 'step|char|forward' }],
    [text('COLECCIÓN 2026', 0.5, 0.56, 0.045, '#ffffff', { font: MONT, bold: true, uppercase: true, spacing: 0.3 }), { in: 'fade|char|forward' }],
  ),
  pack(
    'no-pienses',
    'No pienses, siente',
    'Impacto',
    [text('NO PIENSES', 0.5, 0.34, 0.09, '#ffffff', { font: ANTON, bold: true, uppercase: true }), { in: 'up|char|forward' }],
    [text('SIENTE', 0.5, 0.55, 0.16, '#ff3df2', { font: DELA, bold: true, uppercase: true, gradient: ['#ff4df0', '#7a3cff'] }), { in: 'grow|all|forward', curve: 'back-out' }],
  ),
  pack(
    'marcador-verde',
    'Marcador verde',
    'Marcador',
    [text('ENFÓCATE EN EL', 0.5, 0.38, 0.045, '#ffffff', { font: MONT, bold: true, uppercase: true, spacing: 0.22 }), { in: 'fade|word|forward' }],
    [text('GANCHO', 0.5, 0.56, 0.13, '#101010', { font: PLAYFAIR, bold: true, italic: true, uppercase: true, box: true, boxColor: '#d9ff3a', boxOpacity: 1 }), { in: 'wipe|all|forward' }],
  ),
  pack(
    'a-mano',
    'Rotulador a mano',
    'Marcador',
    [text('Ojo', 0.5, 0.36, 0.1, '#ffd60a', { font: CAVEAT, bold: true }), { in: 'blur-up|char|forward' }],
    [text('ESTO IMPORTA', 0.5, 0.56, 0.09, '#ffffff', { font: MARKER, bold: true, uppercase: true, mark: '#ff2d92', markShape: 'under' }), { in: 'stamp|all|forward' }],
  ),
  pack(
    'titular-limpio',
    'Titular limpio',
    'Limpio',
    [text('NUEVO', 0.5, 0.4, 0.045, '#a2e06a', { font: BEBAS, bold: true, uppercase: true, spacing: 0.35 }), { in: 'fade|char|forward' }],
    [text('Aprende más rápido', 0.5, 0.54, 0.09, '#ffffff', { font: POPPINS, bold: true }), { in: 'up|word|forward' }],
  ),
]

// ---------- Carteles tipográficos («Typography · Gravity»): letras anchas, cajas de color y rótulos pequeños ----------

const BLUE = '#2433ff'
const WHITE = '#ffffff'
const wide = (size: number, color: string, more: Partial<Title> = {}) => ({ font: UNBOUNDED, bold: true, uppercase: true, size, color, ...more })
const onBox = (box: string) => ({ box: true, boxColor: box, boxOpacity: 1 })
/** Un rótulo pequeño y fino debajo del titular. */
const small = (words: string, y: number, color = WHITE, more: Partial<Title> = {}): Title => text(words, 0.5, y, 0.03, color, { font: POPPINS, bold: true, ...more })

const POSTERS: TextPack[] = [
  pack('cartel-entrega', 'Entrega digital', 'Cartel',
    [text('DIGITAL\nENTREGA', 0.5, 0.42, 0.075, WHITE, { ...wide(0.075, WHITE), ...onBox(BLUE), leading: 1.1 }), { in: 'wipe|all|forward' }],
    [small('Cómo reiniciar tu negocio', 0.6), { in: 'fade|word|forward' }]),
  pack('cartel-romantico', 'Digital romántico', 'Cartel',
    [text('DIGITAL ROMÁNTICO', 0.5, 0.43, 0.11, WHITE, { font: LEAGUE, uppercase: true, ...onBox(BLUE) }), { in: 'wipe|all|forward' }],
    [small('EDICIÓN LIMITADA', 0.58, WHITE, { size: 0.026, font: MONT, spacing: 0.2, ...onBox('#e0242b') }), { in: 'up|word|forward' }]),
  pack('cartel-taxi', 'Taxi y entrega', 'Cartel',
    [text('TAXI\nENTREGA', 0.5, 0.42, 0.08, WHITE, { font: ARCHIVO, uppercase: true, leading: 0.92 }), { in: 'up|word|forward' }],
    [small('ahorra 12 días al año', 0.6, WHITE, { font: RALEWAY }), { in: 'fade|word|forward' }]),
  pack('cartel-ventas', 'Gran venta', 'Cartel',
    [text('GRAN\nVENTA', 0.5, 0.42, 0.09, WHITE, { ...wide(0.09, WHITE), leading: 0.95 }), { in: 'grow|word|forward', curve: 'back-out' }],
    [small('30 % de descuento', 0.6, WHITE, { size: 0.028, ...onBox('#e0242b') }), { in: 'pop|all|forward' }]),
  pack('cartel-cuenta', 'Abre tu cuenta', 'Cartel',
    [text('Abre tu\ncuenta online', 0.5, 0.42, 0.095, '#ffe14a', { font: BIG, bold: true, leading: 0.9 }), { in: 'rise|word|forward' }],
    [small('EMPIEZA GRATIS', 0.6, WHITE, { size: 0.022, font: MONT, spacing: 0.15, ...onBox('#5b2bff') }), { in: 'wipe|all|forward' }]),
  pack('cartel-por-que', 'Por qué no', 'Cartel',
    [text('POR QUÉ NO', 0.5, 0.4, 0.08, WHITE, wide(0.08, WHITE)), { in: 'up|char|forward' }],
    [text('POR QUÉ NO', 0.5, 0.52, 0.08, '#00000000', { ...wide(0.08, '#00000000'), outline: WHITE, outlineWidth: 0.03 }), { in: 'fade|char|forward' }]),
  pack('cartel-urbano', 'Estilo urbano', 'Cartel',
    [text('URBAN', 0.5, 0.38, 0.08, WHITE, wide(0.08, WHITE)), { in: 'up|word|forward' }],
    [text('STYLE', 0.5, 0.52, 0.08, WHITE, { ...wide(0.08, WHITE), ...onBox(BLUE) }), { in: 'wipe|all|forward' }]),
  pack('cartel-tarjeta', 'Tarjeta blanca', 'Cartel',
    [text('JUAN\nPÉREZ', 0.5, 0.4, 0.075, '#111111', { font: ARCHIVO, uppercase: true, leading: 0.95, ...onBox(WHITE) }), { in: 'wipe|all|forward' }],
    [small('20.08.2026', 0.58, '#111111', { size: 0.026, ...onBox(WHITE) }), { in: 'fade|all|forward' }]),
  pack('cartel-inclinado', 'Cartel inclinado', 'Cartel',
    [text('IMPRESIONES', 0.5, 0.4, 0.05, WHITE, { ...wide(0.05, WHITE), ...onBox(BLUE) }), { in: 'up|all|forward', rotate: -6 }],
    [text('QUE NUNCA\nHABÍAS SENTIDO', 0.5, 0.54, 0.05, WHITE, { ...wide(0.05, WHITE), ...onBox(BLUE), leading: 1.15 }), { in: 'up|all|forward', rotate: -6 }]),
  pack('cartel-gravedad', 'Gravedad', 'Cartel',
    [text('GRAVEDAD', 0.5, 0.38, 0.085, '#00000000', { font: SYNCOPATE, bold: true, uppercase: true, outline: '#ffffffcc', outlineWidth: 0.03, spacing: 0.02 }), { in: 'fade|all|forward' }],
    [text('GRAVEDAD', 0.5, 0.52, 0.085, WHITE, { font: SYNCOPATE, bold: true, uppercase: true, spacing: 0.02 }), { in: 'up|all|forward' }]),
  pack('cartel-servicios', 'Servicios al instante', 'Cartel',
    [text('SERVICIOS\nAL INSTANTE', 0.5, 0.42, 0.065, WHITE, { font: ARCHIVO, uppercase: true, leading: 0.92 }), { in: 'rise|word|forward' }],
    [small('con cariño y a tiempo', 0.6, '#bdbdbd', { font: RALEWAY }), { in: 'fade|word|forward' }]),
]

// ---------- Pósteres de colores: letra condensada y gruesa en bloques de color plano ----------

const INK = '#2b2a2a'
const PURPLE = '#a24bff'
const ORANGE = '#ff4a00'
const POSTER_BLUE = '#3d63e8'
const heavy = (size: number, color: string, more: Partial<Title> = {}): Partial<Title> => ({ font: BIG, bold: true, uppercase: true, size, color, leading: 0.88, ...more })

const COLORS: TextPack[] = [
  pack('poster-morado', 'Nunca te rindas', 'Póster',
    [text('NUNCA\nTE VAS A', 0.5, 0.4, 0.14, INK, { ...heavy(0.14, INK), ...onBox(PURPLE) }), { in: 'grow|word|forward', curve: 'back-out' }],
    [text('RENDIR', 0.5, 0.6, 0.08, WHITE, { ...heavy(0.08, WHITE), ...onBox(PURPLE) }), { in: 'up|word|forward' }]),
  pack('poster-naranja', 'Nunca te dejaré', 'Póster',
    [text('NUNCA TE', 0.5, 0.33, 0.06, WHITE, { ...heavy(0.06, WHITE), ...onBox(ORANGE) }), { in: 'fade|word|forward' }],
    [text('VOY A\nDEJAR', 0.5, 0.52, 0.14, INK, { ...heavy(0.14, INK), ...onBox(ORANGE) }), { in: 'grow|word|forward', curve: 'back-out' }]),
  pack('poster-magenta', 'Magenta y rojo', 'Póster',
    [text('NUNCA', 0.5, 0.36, 0.15, '#c0159a', { ...heavy(0.15, '#c0159a'), ...onBox(INK) }), { in: 'up|word|forward' }],
    [text('JAMÁS', 0.5, 0.56, 0.15, '#e8101e', { ...heavy(0.15, '#e8101e'), ...onBox(INK) }), { in: 'up|word|forward' }]),
  pack('poster-rosa', 'Rosa y rojo', 'Póster',
    [text('DILE', 0.5, 0.3, 0.05, '#c0159a', { ...heavy(0.05, '#c0159a'), ...onBox(INK), spacing: 0.1 }), { in: 'fade|word|forward' }],
    [text('NUNCA\nJAMÁS', 0.5, 0.52, 0.14, '#f27ccf', { ...heavy(0.14, '#f27ccf'), ...onBox(INK) }), { in: 'grow|word|forward' }]),
  pack('poster-azul', 'Naranja sobre azul', 'Póster',
    [text('HACERTE', 0.5, 0.3, 0.06, WHITE, { ...heavy(0.06, WHITE), ...onBox(POSTER_BLUE) }), { in: 'up|word|forward' }],
    [text('NUNCA\nJAMÁS', 0.5, 0.52, 0.14, ORANGE, { ...heavy(0.14, ORANGE), ...onBox(POSTER_BLUE) }), { in: 'grow|word|forward', curve: 'back-out' }]),
  pack('poster-contorno', 'Contorno y bloque', 'Póster',
    [text('Y', 0.5, 0.34, 0.16, INK, { ...heavy(0.16, INK), ...onBox(ORANGE) }), { in: 'pop|all|forward' }],
    [text('DESIERTO', 0.5, 0.56, 0.12, '#00000000', { ...heavy(0.12, '#00000000'), outline: INK, outlineWidth: 0.03, ...onBox(ORANGE) }), { in: 'wipe|all|forward' }]),
  pack('poster-cinta', 'Cinta torcida', 'Póster',
    [text('Y', 0.5, 0.34, 0.16, INK, { ...heavy(0.16, INK), ...onBox(POSTER_BLUE) }), { in: 'pop|all|forward' }],
    [text('TE HARÉ DAÑO', 0.5, 0.55, 0.07, INK, { ...heavy(0.07, INK), ...onBox(ORANGE) }), { in: 'wipe|all|forward', rotate: -4 }]),
]

// ---------- Neón: letras huecas con su brillo y un rótulo rosa debajo ----------

const neon = (id: string, name: string, words: string, color: string, glow: string, face: string, italic = false): TextPack =>
  pack(id, name, 'Neón',
    [text(words, 0.5, 0.4, 0.12, '#00000000', { font: face, bold: true, italic, flat: false, outline: color, outlineWidth: 0.025, glow }), { in: 'flicker|char|forward' }],
    [text('Tipografía popular', 0.5, 0.56, 0.04, '#ffd6ec', { font: RALEWAY, bold: true, flat: false, glow: '#ff3fa8' }), { in: 'fade|word|forward' }])

const NEONS: TextPack[] = [
  neon('neon-berlin', 'Neón Berlín', 'Berlín', '#ffffff', '#9fd8ff', JOSEFIN),
  neon('neon-tokio', 'Neón Tokio', 'Tokio', '#ffffff', '#c9b8ff', MONT),
  neon('neon-roma', 'Neón Roma', 'Roma', '#ff8a1f', '#ff5a00', RALEWAY),
  neon('neon-rem', 'Neón Rem', 'Rem', '#2a8bff', '#1550ff', PACIFICO, true),
  neon('neon-londres', 'Neón Londres', 'Londres', '#26e6d6', '#00bfae', CINZEL),
  neon('neon-cairo', 'Neón El Cairo', 'El Cairo', '#ffa31f', '#ff7a00', PLAYFAIR),
  neon('neon-perth', 'Neón Perth', 'Perth', '#9a66ff', '#6a2cff', JOSEFIN),
  neon('neon-paris', 'Neón París', 'PARÍS', '#ff2a2a', '#ff0000', CINZEL),
  neon('neon-seul', 'Neón Seúl', 'Seúl', '#ff3fa8', '#ff0f8a', MONT),
  neon('neon-roma-rosa', 'Neón Roma rosa', 'Roma', '#ff3fcf', '#d60fa5', PLAYFAIR),
]

export const PACKS: TextPack[] = [...BRILLO, ...CORE, ...POSTERS, ...COLORS, ...NEONS]

/** Lleva un texto medido en 16:9 a un cuadro de otra forma sin que la composición se descuadre. */
function fitted(title: Title, aspect: number): Title {
  // El texto mide sobre el alto o, en cuadros estrechos, sobre 1,2 veces el ancho.
  const unit = Math.min(1, aspect * 1.2)
  // El más ancho ocupa unos dos tercios del cuadro en 16:9: más estrecho, todos encogen lo justo para que no se parta.
  const shrink = Math.min(1, (aspect * 0.79) / unit)
  const k = unit * shrink
  const round = (v: number) => Math.round(v * 10000) / 10000
  return { ...title, size: round(title.size * shrink), x: round(0.5 + ((title.x - 0.5) * (16 / 9) * k) / aspect), y: round(0.5 + (title.y - 0.5) * k) }
}

/** El estilo como un elemento de varias capas, listo para ponerse en el cursor. `aspect`: ancho entre alto del cuadro. */
export function packItems(pack: TextPack, animated: boolean, aspect = 16 / 9): { name: string; items: Item[] } {
  const items = pack.parts.map((part, i) => {
    const { entry } = part
    const title = pack.fit ? fitted(part.title, aspect) : part.title
    const made: Title = animated
      ? {
          ...title,
          animIn: entry.in,
          animOut: OUT,
          animTime: 0.8,
          ...((entry.wait || entry.curve) && { animTune: { in: { ...(entry.wait ? { delay: entry.wait } : {}), ...(entry.curve ? { curve: entry.curve } : {}) } } }),
        }
      : // El estilo quieto tampoco lleva el bucle (ola, brillo, temblor) de la versión animada.
        { ...title, animLoop: undefined }
    const role = i === 0 ? 'título' : pack.parts.length > 2 ? `texto ${i}` : 'texto'
    const placed = layer(`${pack.name}: ${role}`, made, 0, SECONDS, i + 1)
    return entry.rotate ? { ...placed, look: { ...placed.look, rotate: entry.rotate } } : placed
  })
  return { name: pack.name, items }
}
