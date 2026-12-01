/**
 * Miles de estilos de texto: cada uno es un acabado, unos colores y una letra. Todos se
 * dibujan con las mismas opciones de un título, así que se pueden seguir retocando.
 */
import { SYSTEM_FONT, type Title } from './title.ts'

type Style = Omit<Title, 'text'>
type Colors = { main: string; second: string; dark: string }

export const STYLE_COLORS: ({ id: string; name: string } & Colors)[] = (
  [
    ['white', 'Blanco', '#ffffff', '#aab4c4', '#101014'],
    ['black', 'Negro', '#111114', '#5a5a66', '#ffffff'],
    ['yellow', 'Amarillo', '#ffe500', '#ff9f0a', '#141200'],
    ['gold', 'Oro', '#ffd76a', '#b8860b', '#2b1d00'],
    ['orange', 'Naranja', '#ff8a1f', '#ffd23f', '#3a1500'],
    ['red', 'Rojo', '#ff3b30', '#ff9a8b', '#2c0000'],
    ['wine', 'Vino', '#b0123f', '#ff6b93', '#ffffff'],
    ['pink', 'Rosa', '#ff4d9d', '#ffb3d4', '#36001c'],
    ['magenta', 'Magenta', '#e500c8', '#7b2cff', '#ffffff'],
    ['violet', 'Violeta', '#9d5cff', '#d8c2ff', '#1c0736'],
    ['indigo', 'Índigo', '#4b46e5', '#8ec5ff', '#ffffff'],
    ['blue', 'Azul', '#1f8bff', '#9bd0ff', '#001a38'],
    ['sky', 'Cielo', '#6ecbff', '#ffffff', '#08304a'],
    ['cyan', 'Cian', '#22e4ea', '#1f8bff', '#002a30'],
    ['teal', 'Turquesa', '#00c2a8', '#b6fff2', '#002b25'],
    ['mint', 'Menta', '#7dffb2', '#00a86b', '#00301b'],
    ['green', 'Verde', '#30d158', '#d4ff8a', '#00290d'],
    ['lime', 'Lima', '#c8ff2e', '#5fbf00', '#14260a'],
    ['cream', 'Crema', '#fdf1d8', '#d9a95b', '#3b2a12'],
    ['coral', 'Coral', '#ff7a66', '#ffd1a8', '#3a0d05'],
    ['peach', 'Melocotón', '#ffbe98', '#ff6f91', '#40160e'],
    ['silver', 'Plata', '#e6eaf2', '#8791a3', '#171a21'],
    ['bronze', 'Bronce', '#d08a4e', '#ffd9b0', '#2e1606'],
    ['ice', 'Hielo', '#eafaff', '#7fd4ff', '#0b2440'],
  ] as [string, string, string, string, string][]
).map(([id, name, main, second, dark]) => ({ id, name, main, second, dark }))

export const STYLE_FONTS: { id: string; name: string }[] = [
  { id: 'dm', name: 'DM Sans' },
  { id: 'impact', name: 'Impact' },
  { id: 'bahnschrift', name: 'Bahnschrift' },
  { id: 'condensed', name: 'Condensada' },
  { id: 'segoe', name: 'Segoe UI' },
  { id: 'arial', name: 'Arial' },
  { id: 'georgia', name: 'Georgia' },
  { id: 'consolas', name: 'Consolas' },
  ...[
    'Arial Black', 'Verdana', 'Trebuchet MS', 'Franklin Gothic Medium', 'Palatino Linotype', 'Times New Roman', 'Courier New',
    'Comic Sans MS', 'Segoe Script', 'Segoe Print', 'Ink Free', 'Gabriola', 'Candara', 'Constantia',
  ].map((name) => ({ id: `${SYSTEM_FONT}${name}`, name })),
]

/** Acabados: qué se hace con los colores. */
export const STYLE_LOOKS: { id: string; name: string; group: string; make: (c: Colors) => Partial<Title> }[] = (
  [
    ['plain', 'Limpio', 'Simples', (c) => ({ color: c.main })],
    ['flat', 'Plano', 'Simples', (c) => ({ color: c.main, flat: true })],
    ['italic', 'Cursiva', 'Simples', (c) => ({ color: c.main, italic: true })],
    ['caps', 'Mayúsculas', 'Simples', (c) => ({ color: c.main, uppercase: true, spacing: 0.06 })],
    ['airy', 'Espaciado', 'Simples', (c) => ({ color: c.main, uppercase: true, spacing: 0.36, bold: false, size: 0.065 })],
    ['hard', 'Sombra dura', 'Sombras', (c) => ({ color: c.main, drop: c.dark })],
    ['tinted', 'Sombra de color', 'Sombras', (c) => ({ color: c.dark, drop: c.main })],
    ['solid3d', 'Bloque 3D', 'Sombras', (c) => ({ color: c.main, extrude: c.second, extrudeDepth: 0.14, uppercase: true })],
    ['long3d', 'Sombra larga', 'Sombras', (c) => ({ color: c.main, extrude: c.dark, extrudeDepth: 0.4, uppercase: true })],
    ['retro3d', 'Retro 3D', 'Sombras', (c) => ({ color: c.main, extrude: c.dark, extrudeDepth: 0.18, outline: c.second, outlineWidth: 0.07, uppercase: true })],
    ['echo', 'Eco', 'Sombras', (c) => ({ color: c.main, echo: c.second, uppercase: true })],
    ['line', 'Borde', 'Contornos', (c) => ({ color: c.main, outline: c.dark, outlineWidth: 0.12 })],
    ['thick', 'Borde grueso', 'Contornos', (c) => ({ color: c.main, outline: c.dark, outlineWidth: 0.22, uppercase: true })],
    ['double', 'Doble borde', 'Contornos', (c) => ({ color: c.main, outline: c.dark, outlineWidth: 0.1, outline2: c.second, uppercase: true })],
    ['hollow', 'Hueco', 'Contornos', (c) => ({ color: '#00000000', outline: c.main, outlineWidth: 0.06, uppercase: true })],
    ['sticker', 'Pegatina', 'Contornos', (c) => ({ color: c.main, outline: '#ffffff', outlineWidth: 0.2, drop: '#00000055', uppercase: true })],
    ['comic', 'Cómic', 'Contornos', (c) => ({ color: c.main, outline: '#111111', outlineWidth: 0.16, drop: '#111111', italic: true, uppercase: true })],
    ['neon', 'Neón', 'Luz', (c) => ({ color: '#ffffff', glow: c.main })],
    ['glow', 'Resplandor', 'Luz', (c) => ({ color: c.main, glow: c.second })],
    ['neonline', 'Neón de tubo', 'Luz', (c) => ({ color: '#00000000', outline: c.main, outlineWidth: 0.05, glow: c.main, uppercase: true })],
    ['halo', 'Halo oscuro', 'Luz', (c) => ({ color: c.main, glow: c.dark })],
    ['gradient', 'Degradado', 'Degradados', (c) => ({ color: c.main, gradient: [c.main, c.second] })],
    ['sunset', 'Degradado tres', 'Degradados', (c) => ({ color: c.main, gradient: [c.second, c.main, c.dark], uppercase: true })],
    ['metal', 'Metálico', 'Degradados', (c) => ({ color: c.main, gradient: ['#ffffff', c.main, c.second, '#ffffff', c.main], outline: c.dark, outlineWidth: 0.07, uppercase: true })],
    ['gradline', 'Degradado con borde', 'Degradados', (c) => ({ color: c.main, gradient: [c.main, c.second], outline: '#ffffff', outlineWidth: 0.12, uppercase: true })],
    ['grad3d', 'Degradado 3D', 'Degradados', (c) => ({ color: c.main, gradient: [c.main, c.second], extrude: c.dark, extrudeDepth: 0.16, uppercase: true })],
    ['gradglow', 'Degradado con luz', 'Degradados', (c) => ({ color: c.main, gradient: ['#ffffff', c.main], glow: c.second })],
    ['box', 'Caja', 'Cajas', (c) => ({ color: c.dark, box: true, boxColor: c.main, boxOpacity: 1 })],
    ['boxdark', 'Caja oscura', 'Cajas', (c) => ({ color: c.main, box: true, boxColor: c.dark, boxOpacity: 0.9 })],
    ['glass', 'Caja de cristal', 'Cajas', (c) => ({ color: '#ffffff', box: true, backdrop: 0.025, boxColor: c.main, boxOpacity: 0.28 })],
    ['marker', 'Resaltador', 'Marcas', (c) => ({ color: c.dark, mark: c.main, markShape: 'block', flat: true })],
    ['halfmark', 'Medio resaltado', 'Marcas', (c) => ({ color: '#ffffff', mark: c.main, markShape: 'half' })],
    ['under', 'Subrayado', 'Marcas', (c) => ({ color: '#ffffff', mark: c.main, markShape: 'under' })],
    ['pill', 'Pastilla', 'Marcas', (c) => ({ color: c.dark, mark: c.main, markShape: 'pill', flat: true, leading: 1.6 })],
    ['strikethrough', 'Tachado', 'Marcas', (c) => ({ color: '#ffffff', mark: c.main, markShape: 'strike' })],
  ] as [string, string, string, (c: Colors) => Partial<Title>][]
).map(([id, name, group, make]) => ({ id, name, group, make }))

export const STYLE_TOTAL = STYLE_LOOKS.length * STYLE_COLORS.length * STYLE_FONTS.length

const base: Style = { size: 0.1, color: '#ffffff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5 }

export function composedStyle(look: string, color: string, font: string): Style {
  const finish = STYLE_LOOKS.find((l) => l.id === look) ?? STYLE_LOOKS[0]
  const colors = STYLE_COLORS.find((c) => c.id === color) ?? STYLE_COLORS[0]
  // Impact ya es gruesa: en negrita se emborrona.
  return { ...base, ...finish.make(colors), font, ...(font === 'impact' ? { bold: false } : {}) }
}

export interface Pick {
  id: string
  name: string
  look: string
  color: string
  font: string
}

/**
 * Los estilos que cumplen lo elegido (`''` = cualquiera), en un orden que mezcla
 * acabados, colores y letras para que la primera página ya sea variada.
 */
export function stylesFor(group: string, color: string, font: string, from: number, count: number): { total: number; list: Pick[] } {
  const looks = STYLE_LOOKS.filter((l) => !group || l.group === group)
  const colors = STYLE_COLORS.filter((c) => !color || c.id === color)
  const fonts = STYLE_FONTS.filter((f) => !font || f.id === font)
  const total = looks.length * colors.length * fonts.length
  const list: Pick[] = []
  for (let n = from; n < Math.min(total, from + count); n++) {
    // El número se reparte en tres ruedas que avanzan a la vez: no se repite ninguna terna.
    const l = n % looks.length
    const rest = Math.floor(n / looks.length)
    const c = (rest + l * 5) % colors.length
    const f = (Math.floor(rest / colors.length) + l + c) % fonts.length
    const look = looks[l]
    const tint = colors[c]
    const face = fonts[f]
    list.push({ id: `${look.id}.${tint.id}.${face.id}`, name: `${look.name} ${tint.name.toLowerCase()} · ${face.name}`, look: look.id, color: tint.id, font: face.id })
  }
  return { total, list }
}
