/** Segunda tanda de piezas: cortinas (media/curtains3.ts) y gráficas (media/data2.ts). */
import type { KitGroup, KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, extra?: Partial<Omit<KitKind, 'kind' | 'name' | 'group' | 'text'>>]

const group = (name: KitGroup, base: Partial<KitKind>, rows: Row[]): KitKind[] =>
  rows.map(([kind, label, text, extra]) => ({ zoom: 0.9, seconds: 5, ...base, ...extra, kind, name: label, group: name, text }))

const l = (...lines: string[]) => lines.join('\n')

export const BATCH_KIT: KitKind[] = [
  ...group('Cortinas', { zoom: 1, seconds: 1.2 }, [
    ['ct-honeycomb', 'Panal que se llena', ''],
    ['ct-bubblegrid', 'Burbujas que se inflan', ''],
    ['ct-fliptiles', 'Azulejos que voltean', ''],
    ['ct-brush', 'Brochazos', ''],
    ['ct-zipper', 'Cremallera', ''],
    ['ct-fan', 'Abanico de cortina', ''],
    ['ct-blockfall', 'Bloques que caen', ''],
    ['ct-comb', 'Peine que se cruza', ''],
    ['ct-bolt', 'Rayo que parte', ''],
    ['ct-echo', 'Ondas de eco', ''],
    ['ct-page', 'Pasar página', ''],
    ['ct-ribbons', 'Cintas que bajan', ''],
    ['ct-trimosaic', 'Mosaico de triángulos', ''],
    ['ct-pinwheel', 'Molinillo', ''],
  ]),
  ...group('Datos', {}, [
    ['data-gauge', 'Velocímetro de datos', 'Satisfacción', { second: 'de clientes contentos', hint: 'Debajo', value: 82, valueName: 'Porcentaje', settle: 2.4 }],
    ['data-liquid', 'Líquido que sube', 'Objetivo del año', { second: 'ya conseguido', hint: 'Debajo', value: 68, valueName: 'Porcentaje' }],
    ['data-treemap', 'Mapa de rectángulos', 'Gasto por área', { second: l('Anuncios|42', 'Equipo|28', 'Estudio|16', 'Envíos|9', 'Otros|5'), hint: 'nombre|valor por línea', settle: 2.4 }],
    ['data-bubbles', 'Burbujas por tamaño', 'Dónde te ven', { second: l('Reels|62', 'Shorts|45', 'TikTok|38', 'Web|18', 'Correo|9'), hint: 'nombre|valor (hasta 6)' }],
    ['data-sunburst', 'Gráfica polar', 'Fortalezas', { second: l('Rapidez|90', 'Diseño|75', 'Precio|55', 'Soporte|80', 'Calidad|95', 'Alcance|60'), hint: 'nombre|valor (hasta 6)', settle: 2.4 }],
    ['data-pyramid', 'Pirámide por niveles', 'Tu comunidad', { second: l('Embajadores', 'Compradores', 'Seguidores', 'Visitantes'), hint: 'De arriba abajo, un nivel por línea', settle: 2.4 }],
    ['data-waterfall', 'Cascada de cifras', 'Cómo creció la caja', { second: l('Inicio|120', 'Ventas|85', 'Gastos|-48', 'Socios|36', 'Impuestos|-22'), hint: 'nombre|cambio (el primero es de donde se parte)', settle: 3.2 }],
    ['data-heatmap', 'Mapa de calor', 'Horas con más visitas', { second: l('Mañana|2,5,4,6,5,3,1', 'Tarde|4,6,7,8,9,6,3', 'Noche|7,8,6,9,10,8,5'), hint: 'fila|valores separados por comas', settle: 2.2 }],
    ['data-roadmap', 'Hoja de ruta de datos', 'Lo que viene', { second: l('Enero|Lanzamos la versión nueva', 'Marzo|Llegan las plantillas', 'Junio|Aplicación para el teléfono', 'Octubre|Trabajo en equipo'), hint: 'cuándo|qué por línea', settle: 2.6 }],
    ['data-versus', 'Antes y ahora', 'Antes|Ahora', { second: l('Ventas|40|88', 'Visitas|55|92', 'Reseñas|22|64', 'Tiempo|90|35'), hint: 'nombre|antes|ahora por línea', settle: 2.4 }],
  ]),
]
