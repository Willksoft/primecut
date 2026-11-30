/**
 * El anuncio de la propia aplicación, escena a escena (media/promo.ts). La interfaz son fotos de
 * la aplicación de verdad. Los textos y las cifras se cambian a la derecha.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, second: string, hint: string, seconds: number]

const l = (...lines: string[]) => lines.join('\n')

const rows: Row[] = [
  ['pc-open', 'Promo: apertura', 'Prime Cut Pro', l('Corta', 'Anima', 'Publica'), 'Tres palabras, una por línea', 8],
  ['pc-app', 'Promo: la aplicación', 'Tu estudio de video', 'Todo empieza en tu equipo', 'Frase de abajo', 8],
  ['pc-cut', 'Promo: cortar', 'Corta sin perder el ritmo', 'Corta, borra y todo se junta solo', 'Frase de abajo', 8],
  ['pc-drag', 'Promo: arrastrar una pieza', 'Arrastra y cobra vida', 'Foto, nombre y precio: los tuyos', 'Frase de abajo', 8],
  ['pc-walls', 'Promo: el catálogo', 'Un catálogo entero', l('Productos', 'Carruseles', 'Cristal', 'Datos', 'Formas', 'Transiciones', 'Efectos', 'LUTs', 'Texto'), 'Letrero de cada panel', 6],
  ['pc-fx', 'Promo: transiciones, efectos y LUTs', 'Transiciones, efectos y color', l('300 | transiciones', '207 | efectos', '178 | LUTs'), 'cifra | nombre', 8],
  ['pc-text', 'Promo: texto y subtítulos', 'Subtítulos y letras con vida', l('4,854 animaciones', '2,326 letras'), 'Dos cifras', 4],
  ['pc-burst', 'Promo: ráfaga de piezas', 'Todo en un mismo lugar', l('700+ | piezas animadas', '300 | transiciones', '207 | efectos', '3,997 | formas', '2,326 | letras', '4,854 | animaciones de texto'), 'cifra | nombre', 14],
  ['pc-ready', 'Promo: proyectos listos', 'Empieza con un proyecto listo', 'Ábrelo y cambia lo tuyo', 'Frase de abajo', 8],
  ['pc-export', 'Promo: exportar', 'Y exporta', l('MP4', 'MOV', 'ProRes', 'WebM', 'GIF'), 'Formatos', 6],
  ['pc-flash', 'Promo: destellos', '', l('piezas'), 'Primera línea: piezas, palabras, fotos, colores, letras o interfaz; debajo, las palabras', 2],
  ['pc-animate', 'Promo: animar', 'Anímalo como quieras', 'Entradas, salidas y fotogramas clave', 'Frase de abajo', 6],
  ['pc-color', 'Promo: color', 'Color de cine', 'Ruedas, curvas y LUTs', 'Frase de abajo', 6],
  ['pc-formats', 'Promo: formatos', 'En todos los formatos', l('16:9', '9:16', '1:1', '4:5'), 'Un formato por línea', 6],
  ['pc-audio', 'Promo: sonido', 'Sonido en cada detalle', l('Efectos listos para arrastrar', 'Cada pieza trae el suyo: cámbialo o quítalo'), 'Dos frases', 6],
  ['pc-end', 'Promo: cierre', 'Prime Cut Pro', l('Corta, anima y publica', 'Editor de video para Windows'), 'Lema y detalle', 6],
]

const story: Row[] = [
  ['pn-idea', 'Guion: todo comienza con una idea', 'Todo comienza con una idea', '', 'La frase', 6],
  ['pn-motion', 'Guion: dale movimiento', 'Dale movimiento', '', 'La frase', 6],
  ['pn-brand', 'Guion: dale personalidad', 'Dale personalidad', 'Tu marca, a tu manera', 'La frase pequeña', 4],
  ['pn-alive', 'Guion: dale vida', 'Dale vida', '', 'La frase', 6],
  ['pn-reveal', 'Guion: presentamos', 'Prime Cut Pro', 'Presentamos', 'La palabra de antes', 6],
  ['pn-experiences', 'Guion: experiencias visuales', 'Diseña experiencias visuales', '', 'La frase', 8],
  ['pn-before', 'Guion: lo ordinario', 'Transforma lo ordinario', l('mensajes|Ana|¿Nos vemos hoy a las 5?', 'correo|Cliente|Me encantó el video', 'calendario|Reunión|Hoy a las 4:00', 'tienda|Tu Tienda|Nuevo pedido recibido', 'fotos|Fotos|Tu video está listo', 'entrega|Entregas|Tu pedido está cerca'), 'Un aviso por línea: app|quién|mensaje', 4],
  ['pn-after', 'Guion: lo extraordinario', 'En algo extraordinario', l('mensajes|Ana|¿Nos vemos hoy a las 5?', 'correo|Cliente|Me encantó el video', 'calendario|Reunión|Hoy a las 4:00', 'tienda|Tu Tienda|Nuevo pedido recibido', 'fotos|Fotos|Tu video está listo', 'entrega|Entregas|Tu pedido está cerca'), 'Un aviso por línea: app|quién|mensaje', 8],
  ['pn-simple', 'Guion: menos complejidad', 'Menos complejidad', l('Importa', 'Arrastra', 'Exporta'), 'Tres pasos', 4],
  ['pn-count', 'Guion: las cifras', 'Todo en un mismo lugar', l('700+ | piezas animadas', '300 | transiciones', '207 | efectos', '3,997 | formas', '2,326 | letras', '4,854 | animaciones de texto'), 'cifra | nombre', 12],
  ['pn-flash', 'Guion: ráfaga', '', 'piezas', 'Primera línea: piezas o palabras; debajo, las palabras', 2],
  ['pn-drag', 'Guion: arrastrar un aviso de cristal', 'Arrastra y cobra vida', 'Tu mensaje, tu icono y tu color', 'Frase de abajo', 8],
  ['pn-more', 'Guion: más creatividad', 'Más creatividad', '', 'La frase', 10],
  ['pn-end', 'Guion: cierre', 'Prime Cut Pro', l('Dale vida a tus ideas', 'Para Windows y Mac'), 'Eslogan y plataformas', 6],
  ['pn-logo', 'Logo animado', 'Prime Cut Pro', '', 'El nombre de debajo (vacío: solo el logo)', 5],
]

const kinds = (list: Row[]): KitKind[] => list.map(([kind, name, text, second, hint, seconds]) => ({
  kind,
  name,
  group: 'Nuevos',
  text,
  second,
  hint,
  seconds,
  zoom: 0.9,
  colors: ['#0a84ff', '#ffffff', '#101012'],
}))

export const STORY_KIT: KitKind[] = kinds(story)
export const PROMO_KIT: KitKind[] = kinds(rows)
