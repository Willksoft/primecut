/**
 * «Intros de logo»: intros de marca en 2D moderno, como las que más se buscan en Envato («intro logo 2d», «flat logo
 * opener»): colores planos y vivos, formas que entran con rebote (círculos que barren la pantalla, la ficha del logo
 * con confeti, líquido plano, pinceladas, píldoras, marcos tipográficos, letras que botan, sombra larga), sin viñetas
 * ni destellos. Hechas aquí sin copiar ninguna plantilla: cada técnica una vez. Toman tu logo y lo ponen al lado del
 * nombre (sin logo, el nombre hace de logo y su inicial va en la ficha); el lema va debajo. El acabado del logo y los
 * colores (acento, fondo y texto; el acento da también sus dos vecinos) van en los ajustes. Se dibujan en
 * media/logointros.ts.
 */
import type { KitKind } from './kit.ts'

/** Los acabados del logo, para elegir en todas. */
export const FINISHES: [id: string, name: string][] = [
  ['original', 'Colores del logo'],
  ['blanco', 'Blanco'],
  ['color', 'Del color de acento'],
]

export const LOGO_INTRO_HINT = 'Lema (debajo del logo)'

type Row = [kind: string, name: string, colors: [accent: string, fondo: string, texto: string], style: string, settle?: number]

/** Fondos claros, oscuros y de color, para que no salgan todas iguales al ponerlas. Nada morado. */
const ROWS: Row[] = [
  ['li-circulos', 'Círculos de color que barren', ['#ff5a36', '#fff4e6', '#1b1b1f'], 'original', 2.2],
  ['li-confeti', 'Ficha con confeti', ['#2f6bff', '#ffd23f', '#14151a'], 'blanco', 2.6],
  ['li-liquido', 'Salpicadura líquida', ['#16c79a', '#0f1b2d', '#ffffff'], 'blanco'],
  ['li-pincelada', 'Pincelada que lo descubre', ['#ff3b5c', '#ffffff', '#111111'], 'original', 2],
  ['li-geometrico', 'Anillo y puntos', ['#ffb800', '#22252f', '#ffffff'], 'blanco', 2.6],
  ['li-marco', 'Marco tipográfico', ['#f5c400', '#121212', '#ffffff'], 'blanco', 2.4],
  ['li-pildoras', 'Píldoras que se cruzan', ['#00b4ff', '#f7f7f2', '#111111'], 'original', 2],
  ['li-rebote', 'Letras que botan', ['#ff7a00', '#e8f6ff', '#0d1b2a'], 'original', 2.4],
  ['li-sombra', 'Sombra larga retro', ['#2449c9', '#5b8cff', '#eef4ff'], 'blanco', 2],
  ['li-particulas', 'Puntos que forman el logo', ['#ff4f8b', '#101828', '#ffffff'], 'original', 2.4],
  ['li-trazo', 'Se dibuja a línea', ['#ff6b4a', '#fbf7f0', '#1a1a1a'], 'original', 2.6],
  ['li-minimal', 'Minimal con líneas', ['#111111', '#ffffff', '#111111'], 'original', 2.6],
  ['li-rebanadas', 'Franjas que se cruzan', ['#ff3d6e', '#ffffff', '#111111'], 'original', 2],
  ['li-glitch', 'Glitch digital', ['#00f0ff', '#0b0b10', '#ffffff'], 'original'],
]

export const LOGO_INTRO_KIT: KitKind[] = ROWS.map(([kind, name, colors, style, settle]) => ({
  kind,
  name,
  group: 'Intros de logo',
  text: 'Tu Marca',
  second: 'Tu lema aquí',
  hint: LOGO_INTRO_HINT,
  zoom: 1,
  seconds: 5,
  colors,
  style,
  styles: FINISHES,
  ...(settle !== undefined ? { settle } : {}),
}))

export const LOGO_INTRO_KINDS = LOGO_INTRO_KIT.map((k) => k.kind)
