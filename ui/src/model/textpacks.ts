/**
 * Estilos de dos textos: un título grande y su rótulo, cada uno con su letra, color y acabado, que al ponerlos en el
 * timeline salen como dos capas (así se cambia cada texto por separado). Cada diseño existe quieto («Estilos») y
 * animado («Animados»): el segundo texto entra un instante después del primero.
 */
import type { Item } from './connected.ts'
import { layer, text } from './layered.ts'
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

/** Cómo entra cada texto cuando el estilo es animado. */
interface Entry {
  in: string
  /** Segundos que espera antes de entrar. */
  wait?: number
  curve?: string
}

interface Part {
  title: Title
  entry: Entry
}

export interface TextPack {
  id: string
  name: string
  /** Para repartirlos en categorías: se parecen en lo que quieren transmitir. */
  group: string
  parts: [Part, Part]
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

export const PACKS: TextPack[] = [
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

/** El estilo como un elemento de dos capas, listo para ponerse en el cursor. */
export function packItems(pack: TextPack, animated: boolean): { name: string; items: Item[] } {
  const items = pack.parts.map(({ title, entry }, i) => {
    const made: Title = animated
      ? {
          ...title,
          animIn: entry.in,
          animOut: OUT,
          animTime: 0.8,
          ...((entry.wait || entry.curve) && { animTune: { in: { ...(entry.wait ? { delay: entry.wait } : {}), ...(entry.curve ? { curve: entry.curve } : {}) } } }),
        }
      : { ...title }
    return layer(`${pack.name}: ${i ? 'texto' : 'título'}`, made, 0, SECONDS, i + 1)
  })
  return { name: pack.name, items }
}
