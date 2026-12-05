/**
 * «Botones»: animados y a medida. Cada diseño está una vez; el texto, los colores, el icono (o
 * ninguno), su lado y cómo se mueve se cambian en los ajustes de la capa.
 */
import type { KitKind } from './kit.ts'
import { INTER } from './kit-light.ts'

/** Cómo se mueve el icono de un botón. */
export const BUTTON_MOVES: [id: string, name: string][] = [
  ['quieto', 'Quieto'], ['desliza', 'Empuja hacia delante'], ['vuela', 'Sale volando y vuelve'], ['rebota', 'Rebota'],
  ['gira', 'Gira'], ['late', 'Late'], ['sacude', 'Se sacude'],
]

const l = (...lines: string[]) => lines.join('\n')

/** Los que llevan un icono junto al texto: de entrada, cuál, a qué lado y cómo se mueve. */
const SIGNS: Record<string, [icon: string, side: 'izquierda' | 'derecha', move: string]> = {
  'btn-generate': ['sparkles', 'derecha', 'late'],
  'btn-blob': ['phone', 'izquierda', 'sacude'],
  'btn-outline': ['send', 'derecha', 'vuela'],
  'btn-aurora': ['send', 'derecha', 'desliza'],
  'btn-rainbow': ['arrow-right', 'derecha', 'desliza'],
  'btn-embers': ['send', 'derecha', 'desliza'],
  'btn-nebula': ['sparkles', 'izquierda', 'gira'],
  'btn-neon': ['zap', 'izquierda', 'late'],
  'btn-core': ['send', 'derecha', 'desliza'],
  'btn-liquid': ['arrow-right', 'derecha', 'desliza'],
  'btn-click': ['arrow-right', 'derecha', 'desliza'],
  'btn-download': ['download', 'izquierda', 'rebota'],
}

export const buttonSign = (kind: string) => SIGNS[kind]
/** El movimiento con el que viene un botón. */
export const buttonMove = (kind: string) => SIGNS[kind]?.[2] ?? 'late'

type Row = [kind: string, name: string, text: string, extra?: Partial<KitKind>]
const group = (rows: Row[]): KitKind[] =>
  rows.map(([kind, name, text, extra]) => ({ zoom: 1.65, seconds: 5, font: INTER, ...(SIGNS[kind] ? { icon: SIGNS[kind][0] } : {}), ...extra, kind, name, group: 'Botones', text }))

/** El enjambre de letras: va con los efectos de texto. */
export const SWARM_KIT: KitKind[] = [
  {
    kind: 'tx-swarm',
    name: 'Enjambre que forma el texto',
    group: 'Efectos de texto',
    text: 'Prisma',
    zoom: 1,
    seconds: 4,
    font: INTER,
    style: 'formar',
    styles: [['formar', 'Las motas forman el texto'], ['deshacer', 'El texto se deshace'], ['nube', 'Solo el enjambre']],
    colors: ['#c2417a', '#3f6fe0', '#111312'],
  },
]

/** Partículas que se ajustan: diseño, cantidad y colores. */
export const EMITTER_KIT: KitKind[] = [
  {
    kind: 'fx-emitter',
    name: 'Emisor de partículas',
    group: 'Motion',
    text: '',
    zoom: 1,
    seconds: 4,
    value: 140,
    valueName: 'Cantidad de motas',
    style: 'chispas',
    styles: [['chispas', 'Chispas que salen'], ['fuente', 'Fuente que sube y cae'], ['nieve', 'Cae como nieve'], ['burbujas', 'Burbujas que suben'], ['orbita', 'Motas en órbita']],
    colors: ['#ffb347', '#ff4d8d', '#111312'],
  },
]

export const BUTTON_KIT: KitKind[] = group([
  ['btn-generate', 'Píldora con halo', 'Generate AI', { colors: ['#6a2cff', '#dcb0ff', '#ffffff'] }],
  [
    'btn-tabs', 'Barra que se abre', '',
    { second: l('house|Home', 'calendar|Meetings', 'bell|Notification'), hint: 'Una por línea: icono|texto (el icono en inglés: house, bell, user…)', every: 1.8, colors: ['#bfee2a', '#efff9a', '#17181c'] },
  ],
  ['btn-blob', 'Mancha que pasa', 'Schedule a Call', { colors: ['#2f6bff', '#8fe8ff', '#0b1b33'] }],
  ['btn-outline', 'Borde degradado', 'Learn more', { colors: ['#39d5ff', '#9b52ff', '#ffffff'] }],
  ['btn-aurora', 'Aurora con luz abajo', 'Get Started', { colors: ['#3a6bff', '#ffb494', '#ffffff'] }],
  ['btn-rainbow', 'Borde arcoíris', 'Get Started', { colors: ['#ff5fa2', '#37e8e0', '#ffffff'] }],
  ['btn-embers', 'Luces suaves', 'Get Started', { colors: ['#ff6a3c', '#7b5cff', '#ffffff'] }],
  ['btn-nebula', 'Nebulosa', 'Get Started', { colors: ['#2c3cd8', '#a04bff', '#ffffff'] }],
  ['btn-neon', 'Borde de neón', 'Get Started', { colors: ['#2b8cff', '#7a4dff', '#ffffff'] }],
  ['btn-core', 'Luz en el centro', 'Get Started', { colors: ['#1442f0', '#a8d8ff', '#ffffff'] }],
  ['btn-liquid', 'Relleno que sube', 'Join now', { every: 3.2, colors: ['#c6f432', '#14161a', '#ffffff'] }],
  ['btn-click', 'Botón con clic', 'Click here', { every: 2.4, colors: ['#2f6bff', '#6fb0ff', '#ffffff'] }],
  ['btn-download', 'Descarga que termina', 'Download', { second: 'Done', hint: 'Texto al terminar', every: 3.6, colors: ['#15161c', '#35d07f', '#ffffff'] }],
  ['btn-switch', 'Botón interruptor', 'Dark mode', { every: 1.8, colors: ['#35d07f', '#2a2c34', '#ffffff'] }],
  [
    'btn-round', 'Botones redondos de acción', '',
    { second: l('heart|Like', 'send|Share', 'bell|Alerts', 'zap|Boost'), hint: 'Una por línea: icono|texto (sin texto, solo el icono)', every: 1.2, colors: ['#6a5cff', '#ff6ab0', '#ffffff'] },
  ],
])
