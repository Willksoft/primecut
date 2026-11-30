/**
 * Los miles de elementos: los iconos de Lucide (licencia ISC, ver tools/generar-iconos.mjs)
 * y los emojis de Windows. Se dibujan y se animan como cualquier gráfico.
 */
import data from './iconos.json' with { type: 'json' }

const ICONS = data as Record<string, string[]>

export const ICON_NAMES = Object.keys(ICONS)
export const iconPaths = (name: string): string[] => ICONS[name] ?? ICONS.sparkles ?? []

/** Los nombres vienen en inglés: así se encuentran también en español. */
const SPANISH: Record<string, string> = {
  casa: 'house home', usuario: 'user', persona: 'user person', gente: 'users', calendario: 'calendar', agenda: 'calendar',
  reloj: 'clock watch timer', tiempo: 'clock timer', correo: 'mail inbox', carta: 'mail', mensaje: 'message mail send',
  chat: 'message', telefono: 'phone', movil: 'smartphone', camara: 'camera', foto: 'image camera', imagen: 'image',
  video: 'video film clapperboard play', pelicula: 'film clapperboard', musica: 'music', sonido: 'volume audio speaker',
  microfono: 'mic', auriculares: 'headphones', corazon: 'heart', estrella: 'star', flecha: 'arrow chevron', carrito: 'shopping-cart',
  compra: 'shopping', tienda: 'store', dinero: 'banknote coins wallet dollar euro', pago: 'credit-card wallet', tarjeta: 'card',
  grafica: 'chart', grafico: 'chart', candado: 'lock', llave: 'key', mapa: 'map', ubicacion: 'pin map locate', lugar: 'pin map',
  coche: 'car', carro: 'car', auto: 'car', avion: 'plane', barco: 'ship sailboat', tren: 'train', bici: 'bike', camion: 'truck',
  comida: 'utensils pizza apple sandwich', cafe: 'coffee', bebida: 'cup wine beer', arbol: 'tree', planta: 'leaf sprout',
  flor: 'flower', sol: 'sun', luna: 'moon', nube: 'cloud', lluvia: 'rain', nieve: 'snow', fuego: 'flame', agua: 'droplet waves',
  rayo: 'zap bolt', energia: 'zap battery', regalo: 'gift', trofeo: 'trophy', premio: 'award medal trophy', libro: 'book',
  lapiz: 'pencil pen', escribir: 'pen type', tijeras: 'scissors', cortar: 'scissors crop', carpeta: 'folder', archivo: 'file',
  documento: 'file', descargar: 'download', subir: 'upload', ajustes: 'settings cog sliders', buscar: 'search', lupa: 'search zoom',
  basura: 'trash', borrar: 'trash eraser', editar: 'pencil edit', compartir: 'share', enlace: 'link', bateria: 'battery',
  computadora: 'laptop monitor computer', ordenador: 'laptop monitor computer', pantalla: 'monitor screen', juego: 'gamepad dice joystick',
  deporte: 'dumbbell volleyball trophy', salud: 'heart-pulse stethoscope hospital pill', medico: 'stethoscope hospital',
  escuela: 'school graduation', trabajo: 'briefcase', maletin: 'briefcase', banco: 'landmark banknote', robot: 'bot',
  cerebro: 'brain', idea: 'lightbulb', cohete: 'rocket', ojo: 'eye', mano: 'hand pointer', cursor: 'mouse-pointer', raton: 'mouse',
  teclado: 'keyboard', correcto: 'check', cerrar: 'x-', alerta: 'alert triangle siren', pregunta: 'question help', informacion: 'info',
  campana: 'bell', bandera: 'flag', etiqueta: 'tag', mundo: 'globe earth', globo: 'globe balloon', edificio: 'building hotel',
  fabrica: 'factory', animal: 'cat dog bird fish rabbit', perro: 'dog', gato: 'cat', pez: 'fish', pajaro: 'bird', bebe: 'baby',
  codigo: 'code terminal braces', datos: 'database', servidor: 'server', escudo: 'shield', seguridad: 'shield lock',
  circulo: 'circle', cuadrado: 'square', triangulo: 'triangle', mas: 'plus', menos: 'minus', reproducir: 'play', pausa: 'pause',
  descuento: 'percent tag', ia: 'sparkles bot brain', magia: 'wand sparkles', brillo: 'sparkle sun', red: 'network share wifi',
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

export function searchIcons(query: string): string[] {
  const wanted = plain(query)
  if (!wanted) return ICON_NAMES
  const also = Object.entries(SPANISH)
    .filter(([word]) => word.startsWith(wanted) && wanted.length > 2)
    .flatMap(([, english]) => english.split(' '))
  const tokens = [wanted.replace(/ /g, '-'), ...also]
  const found = ICON_NAMES.filter((name) => tokens.some((t) => name.includes(t)))
  // Primero los que empiezan por lo buscado: «house» antes que «warehouse».
  const rank = (name: string) => (tokens.some((t) => name === t) ? 0 : tokens.some((t) => name.startsWith(t)) ? 1 : 2)
  return found.sort((a, b) => rank(a) - rank(b))
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i))
const shown = /\p{Emoji_Presentation}/u

const group = (name: string, ...spans: [number, number][]) => ({
  name,
  emojis: spans.flatMap(([a, b]) => range(a, b)).filter((c) => shown.test(c)),
})

export const EMOJI_GROUPS: { name: string; emojis: string[] }[] = [
  group('Caras', [0x1f600, 0x1f64f], [0x1f910, 0x1f917], [0x1f920, 0x1f92f], [0x1f970, 0x1f97a], [0x1fae0, 0x1fae8]),
  group('Personas y gestos', [0x1f466, 0x1f487], [0x1f90c, 0x1f90f], [0x1f918, 0x1f91f], [0x1f930, 0x1f93e], [0x1f9b0, 0x1f9df], [0x1faf0, 0x1faf8]),
  group('Animales y naturaleza', [0x1f300, 0x1f344], [0x1f400, 0x1f43f], [0x1f980, 0x1f9ae], [0x1fab0, 0x1fabf]),
  group('Comida', [0x1f345, 0x1f37f], [0x1f950, 0x1f96f], [0x1f9c0, 0x1f9cb], [0x1fad0, 0x1fadb]),
  group('Actividades', [0x1f380, 0x1f3ff], [0x26bd, 0x26be], [0x1f93f, 0x1f94f]),
  group('Viajes', [0x1f680, 0x1f6ff], [0x26e9, 0x26fd]),
  group('Objetos', [0x1f440, 0x1f465], [0x1f488, 0x1f4ff], [0x1f550, 0x1f5ff], [0x1f9e0, 0x1f9ff], [0x1fa70, 0x1faaf]),
  group('Símbolos', [0x2614, 0x2615], [0x2648, 0x26d4], [0x2705, 0x27bf], [0x2b1b, 0x2b55], [0x1f500, 0x1f53d], [0x1f7e0, 0x1f7eb]),
]

export const EMOJI_COUNT = EMOJI_GROUPS.reduce((sum, g) => sum + g.emojis.length, 0)

export const ICON_STYLES: { id: string; name: string }[] = [
  { id: 'plano', name: 'Línea' },
  { id: 'tarjeta', name: 'Tarjeta' },
  { id: 'circulo', name: 'Círculo' },
  { id: 'cristal', name: 'Cristal' },
  { id: 'neon', name: 'Neón' },
  { id: 'pegatina', name: 'Pegatina' },
]
export const ICON_MOVES: { id: string; name: string }[] = [
  { id: 'draw', name: 'Se dibuja' },
  { id: 'pop', name: 'Aparece de golpe' },
  { id: 'float', name: 'Flota' },
  { id: 'spin', name: 'Gira' },
  { id: 'pulse', name: 'Late' },
  { id: 'swing', name: 'Se balancea' },
]
