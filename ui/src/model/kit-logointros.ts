/**
 * «Intros de logo»: las técnicas que más se venden en Envato y Shutterstock como «logo reveal» o «logo sting»
 * (partículas, arena, brillo y oro, rayos, glitch, cristales, tinta, volumen, trazo, minimal, neón, onda expansiva,
 * rebanadas y píxeles), hechas aquí sin copiar ninguna plantilla: cada técnica una vez. Toman tu logo y lo ponen al
 * lado del nombre (sin logo, el nombre hace de logo); el lema va debajo. El acabado (los colores del logo, un color,
 * oro o cromo) y los colores (acento, fondo y texto) van en los ajustes. Se dibujan en media/logointros.ts.
 */
import type { KitKind } from './kit.ts'

/** Los acabados del logo, para elegir en todas. */
export const FINISHES: [id: string, name: string][] = [
  ['original', 'Colores del logo'],
  ['color', 'Un color'],
  ['oro', 'Oro'],
  ['cromo', 'Cromo'],
]

export const LOGO_INTRO_HINT = 'Lema (debajo del logo)'

type Row = [kind: string, name: string, colors: [accent: string, fondo: string, texto: string], style: string, settle?: number]

/** Dark, claro y de color: que no salgan todas iguales al ponerlas. */
const ROWS: Row[] = [
  ['li-particulas', 'Partículas que forman el logo', ['#4fd1ff', '#05070d', '#ffffff'], 'original', 2.4],
  ['li-polvo', 'Arena que trae el viento', ['#e9b872', '#120d08', '#fff6e8'], 'original', 2.2],
  ['li-brillo', 'Oro con destello', ['#f6d77a', '#0b0a08', '#fff4d6'], 'oro', 3.6],
  ['li-rayos', 'Rayos de luz detrás', ['#ffd166', '#0d0a1a', '#ffffff'], 'original'],
  ['li-glitch', 'Glitch digital', ['#00f0ff', '#07070a', '#ffffff'], 'original'],
  ['li-cristales', 'Cristales que encajan', ['#7fe7ff', '#0a1220', '#ffffff'], 'cromo', 2.6],
  ['li-tinta', 'Mancha de tinta', ['#151515', '#f2ede4', '#ffffff'], 'original', 2.4],
  ['li-volumen', 'Logo en 3D que gira', ['#3d7bff', '#eef1f6', '#10131a'], 'original'],
  ['li-trazo', 'Se dibuja a línea', ['#ff6b4a', '#0e0f12', '#ffffff'], 'original', 2.6],
  ['li-minimal', 'Minimal con líneas', ['#111111', '#ffffff', '#111111'], 'original', 2.6],
  ['li-neon', 'Neón que se enciende', ['#3ce8ff', '#07080c', '#e8fbff'], 'color'],
  ['li-onda', 'Golpe con onda y humo', ['#ff8a3d', '#101014', '#ffffff'], 'original', 2.6],
  ['li-rebanadas', 'Franjas que se cruzan', ['#ff3d6e', '#ffffff', '#111111'], 'original', 2],
  ['li-pixeles', 'Píxeles que se resuelven', ['#22e39b', '#0b0d10', '#ffffff'], 'original', 2.2],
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
