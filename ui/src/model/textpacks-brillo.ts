/**
 * Títulos con brillo: composiciones de una a tres capas de texto, cada una con su letra, degradado y resplandor,
 * pensadas para fondos oscuros. Cada línea queda en su capa: se cambia el texto, la letra o el color por separado.
 *
 * Las posiciones están medidas en un cuadro 16:9; `packItems` las recoloca para cualquier otra forma.
 */
import { text } from './layered.ts'
import type { Part, TextPack } from './textpacks.ts'
import type { Title } from './title.ts'

export const BRILLO_GROUP = 'Con brillo'

const web = (id: string, weights: string, name: string) => `web:${id}:latin:${weights}:${name}`
/** La «i» de los pesos pide también la cursiva de verdad de la familia. */
const SERIF = web('playfair-display', '400-700i', 'Playfair Display')
const SCRIPT = web('great-vibes', '400-400', 'Great Vibes')
const MONT = web('montserrat', '500-800i', 'Montserrat')
const WIDE = web('unbounded', '500-800', 'Unbounded')
const NARROW = web('oswald', '500-700', 'Oswald')

const WHITE = '#ffffff'

const sans = (weight: number): Partial<Title> => ({ font: 'inter', weight, spacing: -0.025 })
const serif: Partial<Title> = { font: SERIF, italic: true }
const serifBold: Partial<Title> = { font: SERIF, italic: true, bold: true }
const heavy: Partial<Title> = { font: MONT, italic: true, bold: true, spacing: -0.025 }
const wide: Partial<Title> = { font: WIDE, italic: true, bold: true, spacing: -0.03 }
const narrow: Partial<Title> = { font: NARROW, bold: true, uppercase: true }
/** La caligrafía es muy fina: un contorno del mismo color le da cuerpo. */
const script = (color: string, body = 0.012): Partial<Title> => ({ font: SCRIPT, outline: color, outlineWidth: body })

/** Degradado de arriba abajo con su resplandor del tono central. */
const shine = (...colors: string[]): Partial<Title> => ({ gradient: colors, glow: `${colors[Math.floor(colors.length / 2)]}b0` })
const soft: Partial<Title> = { glow: '#ffffff4a' }

const line = (words: string, x: number, y: number, size: number, more: Partial<Title>, entry: string, wait?: number, curve?: string): Part => ({
  title: text(words, x, y, size, more.gradient?.[0] ?? more.color ?? WHITE, { flat: false, blockWidth: 0.98, ...soft, ...more }),
  entry: { in: entry, ...(wait !== undefined ? { wait } : {}), ...(curve ? { curve } : {}) },
})

const make = (id: string, name: string, ...parts: Part[]): TextPack => ({ id: `brillo-${id}`, name, group: BRILLO_GROUP, fit: true, parts })

/** Rojo cortado en franjas, como una señal que falla. */
const SLICED = ['#ff6a55', '#ff4334', '#ff3426', '#ff342622', '#ff3426', '#f52a20', '#f52a2030', '#ee241c', '#d9161666', '#c40f12']

export const BRILLO: TextPack[] = [
  make('movimiento', 'Texto limpio en movimiento',
    line('CLEAN TEXT', 0.5, 0.425, 0.062, sans(600), 'fade|word|forward'),
    line('MOTION STYLE', 0.5, 0.525, 0.112, { ...heavy, ...shine('#ff7a6b', '#f23a3a', '#d81f2a') }, 'skew-slide-cw|all|forward', 0.2)),
  make('faster', 'Faster',
    line('FASTER', 0.5, 0.5, 0.16, { ...heavy, ...shine('#ff7a5c', '#ff3326', '#cf1218'), mark: '#ff2a1f', markShape: 'speed' }, 'skew-slide-cw|all|forward')),
  make('importante', 'Top importante',
    line('top', 0.455, 0.4, 0.085, serif, 'fade|char|forward'),
    line('important', 0.5, 0.505, 0.15, { ...serifBold, ...shine('#ffa3b1', '#f2586c', '#d92d45') }, 'blur-up|word|forward', 0.2),
    line('10', 0.585, 0.625, 0.085, serif, 'pop|char|forward', 0.7)),
  make('estetica', 'Estética llamativa',
    line('aesthetic', 0.5, 0.45, 0.108, sans(800), 'blur|char|forward'),
    line('striking', 0.5, 0.56, 0.118, { ...sans(800), ...shine('#ff5a48', '#f7291f', '#d9120f') }, 'up|word|forward', 0.35)),
  make('naranja', 'Naranja',
    line('Orange', 0.5, 0.5, 0.2, { ...sans(800), ...shine('#ffc04a', '#ff8420', '#ee4d18') }, 'blur-up|char|forward')),
  make('error', 'Error',
    line('Error', 0.5, 0.5, 0.2, { ...sans(900), gradient: SLICED, glow: '#ff1f1f80', mark: '#ff2a1f', markShape: 'speed' }, 'glitch|all|forward')),
  make('limpio', 'Estilo limpio',
    line('Clean', 0.47, 0.45, 0.165, { ...sans(800), ...shine('#ffc15e', '#ff9226', '#e8690f') }, 'rise|all|forward'),
    line('Style', 0.568, 0.58, 0.15, script(WHITE), 'wipe|all|forward', 0.4)),
  make('pajaro', 'Pájaro que gira',
    line('bird', 0.5, 0.39, 0.062, sans(500), 'fade|all|forward'),
    line('spinning', 0.5, 0.497, 0.145, { ...sans(800), ...shine('#ffee7a', '#ffcc2e', '#f2a011') }, 'spin-grow-cw|char|forward', 0.15),
    line('Presets', 0.5, 0.62, 0.078, serif, 'fade|all|forward', 0.8)),
  make('destacado', 'Título destacado',
    line('title', 0.47, 0.41, 0.1, serif, 'wipe|all|forward'),
    line('highlight', 0.5, 0.54, 0.145, { ...sans(800), ...shine('#fff58a', '#ffe133', '#f5c312') }, 'pop|word|forward', 0.3)),
  make('tentador', 'Tentador',
    line('they', 0.565, 0.385, 0.062, sans(500), 'fade|all|forward'),
    line('Tempting', 0.5, 0.52, 0.2, { ...script('#f2cf66', 0.006), ...shine('#fff6c4', '#f4d372', '#d09b2c') }, 'wipe|all|forward', 0.2)),
  make('oro-blanco', 'Oro blanco',
    line('white', 0.45, 0.43, 0.108, serif, 'fade|char|forward'),
    line('Gold', 0.545, 0.55, 0.138, { ...heavy, ...shine('#fff27d', '#ffd426', '#f5ad0c') }, 'shrink|all|forward', 0.3)),
  make('oro', 'Texto dorado',
    line('Gold Text', 0.5, 0.5, 0.152, { ...sans(800), ...shine('#fff0b0', '#f7c447', '#b87d14') }, 'blur-zoom-out|all|forward')),
  make('anio', 'Este año',
    line('this', 0.555, 0.385, 0.07, sans(600), 'fade|all|forward'),
    line('Year', 0.5, 0.525, 0.225, { ...serifBold, ...shine('#fff795', '#ffe03c', '#f2b60f') }, 'blur-up|all|forward', 0.2)),
  make('verde-blanco', 'Verde esmerilado',
    line('white', 0.545, 0.39, 0.068, sans(500), 'fade|all|forward'),
    line('Green', 0.5, 0.525, 0.2, { ...serifBold, ...shine('#e2ffd9', '#63e676', '#149a43') }, 'blur-up|char|forward', 0.2)),
  make('dinero', 'Gana dinero',
    line('EARN', 0.5, 0.415, 0.05, sans(700), 'fade|char|forward'),
    line('MONEY $100', 0.5, 0.51, 0.118, { ...heavy, ...shine('#a6ff8c', '#45ec5e', '#13b441') }, 'bounce-down|word|forward', 0.25)),
  make('innovador', 'Innovador',
    line('this', 0.37, 0.4, 0.065, sans(600), 'fade|all|forward'),
    line('innovative', 0.5, 0.502, 0.128, { ...heavy, ...shine('#a9ff95', '#4ee865', '#17ab42') }, 'blur-left|char|forward', 0.15),
    line('now', 0.635, 0.61, 0.065, sans(600), 'fade|all|forward', 0.8)),
  make('verde', 'Verde limpio',
    line('Green', 0.5, 0.465, 0.18, { ...sans(800), ...shine('#94ff7a', '#46e956', '#1cbc3f') }, 'pop|char|forward'),
    line('clean', 0.5, 0.608, 0.08, sans(500), 'fade|char|forward', 0.5)),
  make('opacidad', 'Opacidad suave',
    line('Smooth opacity', 0.5, 0.47, 0.118, { ...serifBold, ...shine('#a8eeff', '#46bcff', '#1584e8') }, 'fade|char|random'),
    line('text animation', 0.5, 0.585, 0.058, sans(600), 'fade|word|forward', 0.6)),
  make('seleccionado', 'Texto seleccionado',
    line('Text selected', 0.5, 0.5, 0.11, { ...sans(500), glow: '#35c8ff40', mark: '#35c8ff', markShape: 'select' }, 'wipe|all|forward')),
  make('capcut', 'Solo cursiva celeste',
    line('Just', 0.485, 0.39, 0.075, serif, 'fade|all|forward'),
    line('CapCut', 0.5, 0.522, 0.18, { ...serifBold, ...shine('#b5f8ff', '#4dd6f7', '#17a8e6') }, 'elastic-pop|all|forward', 0.2)),
  {
    ...make('agua', 'Agua',
      line('Water', 0.5, 0.5, 0.19, { ...sans(800), ...shine('#b8f0ff', '#44c4ff', '#1b74e0'), animLoop: 'wave' }, 'blur|char|forward')),
  },
  make('arena', 'Futurista arena',
    line('Futurist', 0.5, 0.47, 0.15, { ...sans(800), ...shine('#ff55d8', '#c050f2', '#6f7bff') }, 'skew-cw|all|forward'),
    line('ARENA', 0.6, 0.59, 0.055, sans(600), 'fade|char|forward', 0.45)),
  make('old-money', 'Dinero antiguo',
    line('OLD', 0.455, 0.455, 0.19, { font: SERIF, ...shine('#fff4d2', '#d3b06a', '#7f602a') }, 'fade|char|forward'),
    line('Money', 0.558, 0.59, 0.165, { ...script('#7cc45e', 0.008), ...shine('#d6f7a8', '#76bd55', '#2f7d34') }, 'wipe|all|forward', 0.5)),
  make('azul', 'Limpio y azul',
    line('Clean', 0.5, 0.43, 0.19, { ...sans(900), ...shine('#ffffff', '#fffaf2', '#f1dcc4') }, 'rise|all|forward'),
    line('blue', 0.5, 0.592, 0.17, { ...sans(800), ...shine('#a6ebff', '#4dbcf8', '#2087e6') }, 'rise|all|forward', 0.25)),
  make('todo', 'Personaliza todo',
    line('Customize', 0.5, 0.42, 0.098, serif, 'fade|word|forward'),
    line('everything', 0.5, 0.537, 0.132, { ...sans(800), ...shine('#ff74f2', '#ec35e0', '#b51fd2') }, 'up|char|forward', 0.3)),
  make('agencia', 'Principal y agencia',
    line('Principal', 0.5, 0.47, 0.15, { font: SERIF, bold: true }, 'blur|word|forward'),
    line('AGENCY', 0.415, 0.588, 0.052, sans(700), 'fade|char|forward', 0.45)),
  make('sube', 'La cabeza sube',
    line('head', 0.5, 0.405, 0.118, serif, 'fade|all|forward'),
    line('rising', 0.5, 0.54, 0.175, { ...sans(900), ...shine('#bd7dff', '#8a37f5', '#431bd2') }, 'rise|char|forward', 0.2)),
  make('cambios', 'Cambios listos',
    line('Preset', 0.5, 0.42, 0.108, serif, 'fade|all|forward'),
    line('changes', 0.5, 0.548, 0.15, { ...sans(900), ...shine('#4f8dff', '#2257f5', '#0b2cc8') }, 'flip-y|char|forward', 0.25)),
  make('ajustes', 'Personaliza los ajustes',
    line('Capcut', 0.5, 0.39, 0.062, sans(500), 'fade|all|forward'),
    line('Customize', 0.5, 0.498, 0.128, { ...sans(800), ...shine('#d08cff', '#a23ff2', '#7127d8') }, 'pop|word|forward', 0.2),
    line('Presets', 0.565, 0.618, 0.08, serif, 'fade|all|forward', 0.7)),
  make('captions', 'Subtítulos rosa',
    line('Captions', 0.5, 0.5, 0.2, { ...serifBold, ...shine('#ffe0fb', '#f585e6', '#c545cc') }, 'wipe|all|forward')),
  make('smooth', 'Suave en mayúsculas',
    line('SMOOTH', 0.5, 0.47, 0.14, { ...heavy, ...shine('#cba8ff', '#9c62ff', '#7133e8') }, 'blur-stretch|all|forward'),
    line('animation', 0.5, 0.58, 0.062, sans(600), 'fade|char|forward', 0.5)),
  make('retro', 'Futurista retro',
    line('Futurist', 0.5, 0.465, 0.128, { ...wide, ...shine('#ffb0f3', '#ff3ad6', '#b31391') }, 'skew-slide-cw|all|forward'),
    line('retro', 0.535, 0.578, 0.075, wide, 'fade|char|forward', 0.45)),
  make('caligrafia', 'Caligrafía que sube',
    line('Smooth up', 0.5, 0.5, 0.19, { ...script('#f6efd0', 0.01), ...shine('#fffdf0', '#f4ecc9', '#d9cd9c') }, 'up|char|forward')),
  make('arcoiris', 'Arcoíris',
    line('rainbow text', 0.5, 0.5, 0.138, { ...sans(800), gradient: ['#ff5252', '#ffa532', '#ffec45', '#48f57d', '#3cc9ff', '#8567ff', '#ff58da'], gradientAngle: 90, glow: '#ffffff38' }, 'up|all|forward')),
  make('manzana', 'Manzana por palabras',
    line('apple style\ntext animation', 0.5, 0.5, 0.1, { ...sans(500), leading: 1.16 }, 'blur-up|word|forward')),
  make('manzana-centro', 'Manzana desde el centro',
    line('apple middle', 0.5, 0.5, 0.11, sans(600), 'fade|char|center')),
  make('rebote', 'Rebote plateado',
    line('Bounce', 0.5, 0.5, 0.19, { ...sans(800), ...shine('#ffffff', '#dedede', '#8c8c8c'), animLoop: 'jump' }, 'bounce-down|char|forward')),
  make('trippy', 'Texto que ondula',
    line('Trippy Text', 0.5, 0.5, 0.15, { ...sans(800), ...shine('#bcff7e', '#5cec35', '#22a81c'), animLoop: 'wave' }, 'scatter|char|forward')),
  make('condensado', 'Opacidad condensada',
    line('SMOOTH OPACITY', 0.5, 0.475, 0.158, { ...narrow, ...shine('#a2dcff', '#4aa2f8', '#2468d8') }, 'fade|char|forward'),
    line('SMOOTH OPACITY', 0.5, 0.6, 0.06, { ...narrow, color: '#c3ccd8' }, 'fade|all|forward', 0.7)),
  make('esmeralda', 'Esmeralda',
    line('Esmeralda', 0.5, 0.5, 0.2, { ...script('#4fe6a0', 0.014), ...shine('#dcffec', '#48e29a', '#10915c'), animLoop: 'shine' }, 'wipe|all|forward')),
  make('vhs', 'Cinta VHS',
    line('VHS', 0.4945, 0.5, 0.25, { ...sans(900), color: '#00e1ff', glow: '#00e1ff55', animLoop: 'shake' }, 'glitch|all|forward', 0),
    line('VHS', 0.5055, 0.503, 0.25, { ...sans(900), color: '#ff2b52', glow: '#ff2b5255' }, 'glitch|all|forward', 0.04),
    line('VHS', 0.5, 0.5, 0.25, { ...sans(900), ...shine('#ffffff', '#eef6ff', '#cfdff0') }, 'glitch|all|forward', 0.08)),
  make('dinero-3d', 'Dinero con relieve',
    line('Money $100', 0.5, 0.5, 0.145, { ...heavy, ...shine('#d2ff94', '#59e33c', '#179224'), extrude: '#0c4f16', extrudeDepth: 0.09 }, 'stamp|all|forward')),
]
