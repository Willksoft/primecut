/**
 * «Luz y cristal»: etiquetas, botones, buscadores y tarjetas con brillo, con los mismos textos y
 * letras de las referencias. Cada diseño está una vez; sus variantes se eligen en los ajustes.
 */
import type { KitKind } from './kit.ts'

/** Letras del catálogo (se bajan la primera vez): la normal y la gruesa. */
export const INTER = 'web:inter:latin:500-600:Inter'
export const POPPINS = 'web:poppins:latin:500-600:Poppins'

const l = (...lines: string[]) => lines.join('\n')

type Row = [kind: string, name: string, text: string, extra?: Partial<KitKind>]
const group = (rows: Row[]): KitKind[] => rows.map(([kind, name, text, extra]) => ({ zoom: 1, seconds: 5, font: INTER, ...extra, kind, name, group: 'Luz y cristal', text }))

export const BUTTON_STYLES: [string, string][] = [
  ['degradado', 'Degradado azul'], ['contorno', 'Contorno'], ['pastel', 'Pastel'], ['neon', 'Neón azul'], ['arcoiris', 'Contorno de tres colores'],
  ['violeta', 'Violeta'], ['noche', 'Noche'], ['perla', 'Perla'], ['claro', 'Blanco'], ['violeta-borde', 'Borde violeta'],
  ['discontinuo', 'Discontinuo'], ['rosa', 'Degradado rosa'], ['cian', 'Esquinas cian'], ['oro', 'Oro'], ['todos', 'Los catorce juntos'],
]
export const PILL_STYLES: [string, string][] = [
  ['cielo', 'Cielo'], ['aro', 'Aro de colores'], ['calido', 'Oscuro cálido'], ['menta', 'Menta'],
  ['celeste', 'Celeste'], ['nebulosa', 'Nebulosa'], ['aro-azul', 'Aro azul'], ['azul', 'Azul intenso'], ['todos', 'Los ocho juntos'],
]

export const LIGHT_KIT: KitKind[] = group([
  [
    'ui-status', 'Etiquetas de estado', '',
    {
      second: l(
        'In progress|#4fe0e4|half', 'To-do|#a9b4ff|plus', 'In Review|#e8c94a|clipboard', 'Design Review|#b89bff|frame', 'Rework|#ff9a96|undo',
        'Done|#5be38c|check', 'Not Started|#ff93a8|minus', 'Blocked|#ff9a9a|x', 'On Hold|#95bdff|stop', 'Archived|#c9c9cc|arrow',
      ),
      hint: 'Una por línea: texto|color|icono (half, plus, clipboard, frame, undo, check, minus, x, stop, arrow)',
      colors: ['#4fe0e4', '#ffffff', '#000000'],
    },
  ],
  ['ui-button', 'Botón brillante', 'Get Started', { style: 'degradado', styles: BUTTON_STYLES, colors: ['#4cc9ff', '#4a3cff', '#ffffff'] }],
  ['ui-pill', 'Píldora de colores', 'Start Now', { style: 'cielo', styles: PILL_STYLES, font: POPPINS, colors: ['#2a8cff', '#ffffff', '#0b0c10'] }],
  ['ui-create', 'Botón con resplandor', 'Create', { colors: ['#8a2be2', '#d62e6b', '#ffffff'] }],
  ['ui-pearl', 'Botón perla', 'Download for Mac', { colors: ['#4f9dff', '#ff7a7a', '#2b3350'] }],
  ['ui-search', 'Buscador de luz', 'Anime Transition', { style: 'aurora', styles: [['aurora', 'Aro de aurora'], ['grande', 'Gigante de colores']], colors: ['#2bff9a', '#7b3cff', '#ffffff'] }],
  ['ui-ask', 'Caja de pregunta', 'Hello', { second: 'Ask away...', hint: 'Texto dentro de la caja', colors: ['#6d9bff', '#ffffff', '#ffffff'] }],
  [
    'ui-metric', 'Tarjeta de métrica', '400%',
    { second: l('Conversion rate', 'Increase vs last month', 'Data updated 2h ago', 'Monthly'), hint: 'Título, pie, aviso y periodo', colors: ['#3f86ff', '#a8d8ff', '#ffffff'] },
  ],
  [
    'ui-login', 'Acceso con luz', 'Welcome Back',
    {
      second: l('Sign to your account', 'Email:', 'hello@example.com', 'Password:', '*******************', 'Forgot Password?', 'Or'),
      hint: 'Subtítulo, correo y su valor, contraseña y su valor, enlace y separador', colors: ['#1ec8ff', '#0a49d8', '#ffffff'],
    },
  ],
  [
    'ui-music', 'Reproductor esmerilado', 'Out of Time',
    {
      second: l('Your Artist', 'Ada banyak perjalanan yang membuat kita dewasa, bukan karena panjangnya langkah, tapi karena banyaknya kekecewaan yang kita terima tanpa suara.', '+ Playlist', 'Typography   Story   Music'),
      hint: 'Artista, descripción, botón y pestañas de arriba (vacía: sin ellas)', photos: 'si', colors: ['#08d4d8', '#22d65f', '#ffffff'],
    },
  ],
  [
    'ui-nav', 'Barra liquid glass', '',
    { second: l('home|Home', 'search|Search', 'chart|Analytics', 'clock|History', 'user|Profile'), hint: 'Una por línea: dibujo|texto (home, search, chart, clock, user)', colors: ['#ffffff', '#ffffff', '#ffffff'] },
  ],
  ['ui-controls', 'Controles liquid glass', 'Focus', { colors: ['#ffffff', '#ffffff', '#ffffff'] }],
])
