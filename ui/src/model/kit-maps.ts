/**
 * Mapas animados (se dibujan en media/maps.ts). Colores: acento (lo señalado), tierra y mar.
 * En los geográficos, un lugar es una ciudad, un país o unas coordenadas «18.47, -69.9».
 */
import type { KitKind } from './kit.ts'

const PLACES = 'Un lugar por línea: ciudad, país o «Nombre|18.47, -69.9»'
const l = (...lines: string[]) => lines.join('\n')

/** Maneras de colorear un mapa: acento, tierra y mar. */
export const MAP_THEMES: [id: string, name: string, colors: [string, string, string]][] = [
  ['noche', 'Noche', ['#c6f432', '#2b3352', '#0d1224']],
  ['claro', 'Claro', ['#ff5a36', '#ffffff', '#cfe3f5']],
  ['oceano', 'Océano', ['#ffd60a', '#1d6f8a', '#06283d']],
  ['neon', 'Neón', ['#ff2d95', '#2a1650', '#0b0420']],
  ['papel', 'Papel', ['#c8451d', '#f1e4c8', '#d8c7a0']],
  ['atardecer', 'Atardecer', ['#ffd166', '#a4466a', '#3a1c4d']],
  ['bosque', 'Bosque', ['#f4a261', '#2d6a4f', '#12332a']],
  ['gris', 'Blanco y negro', ['#ffffff', '#4a4a4f', '#17171a']],
]

/** Cómo se dibuja la tierra. */
export const MAP_STYLES: [id: string, name: string][] = [
  ['plano', 'Plano'], ['digital', 'Digital'], ['holograma', 'Holográfico'], ['puntos', 'Con puntos'], ['hexagonos', 'Hexágonos'],
  ['rayas', 'A rayas'], ['cuadricula', 'Cuadrícula'], ['circuito', 'Circuito'], ['contornos', 'Solo contornos'],
]

type Row = [kind: string, name: string, text: string, extra?: Partial<KitKind>]
const rows: Row[] = [
  ['map-country', 'País señalado desde el mundo', 'República Dominicana', { second: 'Aquí estamos', hint: 'Frase debajo' }],
  ['map-globe', 'Globo que gira hasta el país', 'República Dominicana', { second: 'Santo Domingo', hint: 'Frase debajo' }],
  ['map-shape', 'Silueta del país que se dibuja', 'República Dominicana', { second: 'Envíos a todo el país', hint: 'Frase debajo' }],
  ['map-dots', 'Mapa de puntos con lugares', 'Estamos en todo el mundo', { second: l('Santo Domingo', 'Nueva York', 'Madrid', 'Bogota', 'Tokio'), hint: PLACES }],
  ['map-pins', 'Chinchetas que caen', 'Nuestras sedes', { second: l('Santo Domingo|Central', 'Nueva York|Tienda', 'Madrid|Oficina'), hint: PLACES, seconds: 6 }],
  ['map-route', 'Ruta por varios lugares', 'Nuestro recorrido', { second: l('Santo Domingo', 'La Romana', 'Punta Cana', 'Samana', 'Puerto Plata'), hint: PLACES, every: 1.3, seconds: 8 }],
  ['map-flight', 'Vuelos desde un punto', 'Volamos a', { second: l('Santo Domingo', 'Nueva York', 'Miami', 'Madrid', 'Bogota', 'Toronto'), hint: 'La primera línea es el origen', seconds: 6.5 }],
  ['map-colors', 'Países que se van pintando', 'Ya disponibles en', { second: l('República Dominicana', 'Colombia', 'México', 'España', 'Argentina'), hint: 'Un país por línea', every: 0.7, seconds: 6 }],
  ['map-values', 'Mapa de cifras por país', 'Ventas por país', { second: l('México|820', 'Colombia|610', 'República Dominicana|540', 'Argentina|330', 'Perú|210'), hint: 'país|cifra por línea', seconds: 6 }],
  ['map-bubbles', 'Burbujas por ciudad', 'Dónde nos compran', { second: l('Santo Domingo|920', 'Madrid|640', 'Buenos Aires|430', 'Tokio|300', 'Mumbai|520'), hint: 'lugar|cifra por línea', seconds: 6 }],
  ['map-compare', 'Dos países frente a frente', 'Comparación', { second: l('República Dominicana|11 millones', 'España|48 millones'), hint: 'país|dato (dos líneas)', seconds: 5 }],
  ['map-tour', 'Viaje parada a parada', 'Qué visitar', { second: l('Santo Domingo|Zona Colonial', 'Punta Cana|Playa Bávaro', 'Samana|Cayo Levantado', 'Jarabacoa|Montaña y ríos'), hint: 'lugar|frase por línea', every: 2.4, seconds: 10 }],
  ['map-city', 'Calles con ruta hasta tu local', 'Nuestro local', { second: 'A 5 minutos de ti', hint: 'Frase debajo', value: 3, valueName: 'Plano (número)' }],
  ['map-nearby', 'Sitios cerca de ti', 'Cerca de nosotros', { second: l('Cafetería|2 min', 'Farmacia|4 min', 'Parque|6 min', 'Banco|8 min'), hint: 'sitio|tiempo por línea', value: 7, valueName: 'Plano (número)', seconds: 6 }],
  ['map-delivery', 'Reparto en camino', 'Tu pedido va en camino', { value: 11, valueName: 'Plano (número)', seconds: 6.5 }],
  ['map-radar', 'Radar que busca alrededor', 'Buscando cerca de ti…', { second: '6 lugares encontrados', hint: 'Resultado', value: 5, valueName: 'Plano (número)', seconds: 5 }],
  ['map-store', 'Estamos aquí', 'Estamos aquí', { second: l('Calle Principal 12', 'Abierto hasta las 9'), hint: 'Dirección y una frase', value: 2, valueName: 'Plano (número)' }],
]

export const MAP_KIT: KitKind[] = rows.map(([kind, name, text, extra]) => ({
  zoom: 1,
  seconds: 5,
  colors: [...MAP_THEMES[0][2]],
  ...extra,
  kind,
  name,
  group: 'Mapas',
  text,
}))
