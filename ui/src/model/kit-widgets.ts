/**
 * Widgets sólidos de iOS (el tiempo, próximos eventos, música y baterías), como los del último
 * video de referencia. Se dibujan en media/widgets.ts. Lo que enseñan va en sus textos: una
 * línea por cosa, con sus partes separadas por «|». El tamaño del tiempo (pequeño, mediano,
 * grande o mediano que crece) es su diseño.
 */
import type { KitKind } from './kit.ts'

const l = (...lines: string[]) => lines.join('\n')

/** Iconos del tiempo con nombre en español; los demás nombres son los del catálogo de iconos. */
const SKY: Record<string, string> = {
  sol: 'sol', soleado: 'sol', despejado: 'sol', sun: 'sol',
  nube: 'cloud', nubes: 'cloud', nublado: 'cloud',
  parcial: 'cloud-sun', 'sol y nubes': 'cloud-sun', 'poco nublado': 'cloud-sun',
  lluvia: 'cloud-rain', llovizna: 'cloud-drizzle', tormenta: 'cloud-lightning',
  nieve: 'cloud-snow', niebla: 'cloud-fog', viento: 'wind',
  luna: 'moon', noche: 'moon', 'luna y nubes': 'cloud-moon',
}

/** El icono de una parte («lluvia», «cloud-rain»…); `sol` es el sol propio del widget. */
export const skyIcon = (word: string): string => SKY[word.trim().toLowerCase()] ?? word.trim().toLowerCase()

const NUMBER = /^[-−]?\d+(?:[.,]\d+)?\s*°?\s*[CF]?$/i
const isNumber = (part: string) => NUMBER.test(part.trim())
const numberOf = (part: string) => Number(part.trim().replace('−', '-').replace(',', '.').replace(/[^\d.-]/g, ''))

export interface WeatherHour {
  label: string
  temp: number
  icon: string
}
export interface WeatherDay {
  label: string
  low: number
  high: number
  icon: string
}
export interface Weather {
  /** El cielo de ahora («Soleado») y la línea de debajo («Máx. 32° Mín. 24°»). */
  sky: string
  range: string
  icon: string
  hours: WeatherHour[]
  days: WeatherDay[]
}

export const WEATHER_USUAL = l('Soleado|Máx. 32° Mín. 24°', 'Ahora|31', '12 p. m.|32', '1 p. m.|32', '2 p. m.|33', '3 p. m.|32', '4 p. m.|31', 'Sáb|24|32', 'Dom|24|31', 'Lun|23|31', 'Mar|23|30', 'Mié|24|31')

/**
 * Lee el segundo texto del tiempo. Cada línea es, según cuántas cifras lleve: ninguna, el cielo
 * («Soleado|Máx. 32° Mín. 24°»); una, una hora («Ahora|31»); dos, un día («Sáb|24|32», mínima y
 * máxima). Una parte que no es cifra, después de la primera, es su icono («Sáb|24|32|lluvia»).
 */
export function weatherOf(second: string | undefined): Weather {
  const own = (second ?? '').split('\n').map((line) => line.split('|').map((part) => part.trim())).filter((parts) => parts.some(Boolean))
  const parsed: Weather = { sky: '', range: '', icon: 'sol', hours: [], days: [] }
  let header = false
  for (const [label = '', ...rest] of own) {
    const numbers = rest.filter(isNumber).map(numberOf)
    const icon = skyIcon(rest.find((part) => part && !isNumber(part)) ?? 'sol')
    if (numbers.length >= 2) parsed.days.push({ label, low: Math.min(numbers[0], numbers[1]), high: Math.max(numbers[0], numbers[1]), icon })
    else if (numbers.length === 1) parsed.hours.push({ label, temp: numbers[0], icon })
    else if (!header) {
      header = true
      parsed.sky = label
      parsed.range = rest[0] ?? ''
      parsed.icon = skyIcon(rest[1] || 'sol')
    }
  }
  return { ...parsed, hours: parsed.hours.slice(0, 6), days: parsed.days.slice(0, 5) }
}

/** Dónde empieza y acaba la barra de un día, de 0 a 1 entre la mínima y la máxima de la semana. */
export function dayBar(day: WeatherDay, days: WeatherDay[]): [number, number] {
  const low = Math.min(...days.map((d) => d.low))
  const high = Math.max(...days.map((d) => d.high))
  // Un poco de aire a cada lado, como en el de Apple.
  const pad = Math.max(2, (high - low) * 0.12)
  const span = Math.max(1, high - low + pad * 2)
  return [(day.low - low + pad) / span, (day.high - low + pad) / span]
}

export interface UpNextEvent {
  title: string
  time: string
  color: string
}

const EVENT_COLORS = ['#e9a92c', '#3fae63', '#1c6fd0', '#af52de', '#ff6b5a']
const HEX = /^#[0-9a-f]{6}$/i

/** «Título|hora» por línea (con «|#rrggbb» para su color); una línea que empieza por «+» es el pie. */
export function upNextOf(second: string | undefined): { events: UpNextEvent[]; footer: string } {
  const rows = (second ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
  const footer = rows.find((line) => line.startsWith('+'))?.slice(1).trim() ?? ''
  const events = rows
    .filter((line) => !line.startsWith('+'))
    .slice(0, 3)
    .map((line, i) => {
      const [title = '', time = '', color = ''] = line.split('|').map((part) => part.trim())
      return { title, time, color: HEX.test(color) ? color : EVENT_COLORS[i % EVENT_COLORS.length] }
    })
  return { events, footer }
}

export interface Battery {
  name: string
  level: number
  icon: string
}

/** «Nombre|porcentaje» por línea, con «|icono» si se quiere uno dentro del anillo. Cuatro como mucho. */
export function batteriesOf(second: string | undefined): Battery[] {
  return (second ?? '')
    .split('\n')
    .map((line) => line.split('|').map((part) => part.trim()))
    .filter((parts) => parts.some(Boolean))
    .slice(0, 4)
    .map(([name = '', level = '', icon = '']) => ({ name, level: Math.max(0, Math.min(100, isNumber(level) ? numberOf(level) : 0)), icon }))
}

export interface StackCard {
  kind: string
  text: string
  value: number
  second: string
  colors?: string[]
}

const STACK_KINDS: Record<string, string> = {
  tiempo: 'wg-weather', clima: 'wg-weather', weather: 'wg-weather',
  eventos: 'wg-upnext', calendario: 'wg-upnext', agenda: 'wg-upnext', calendar: 'wg-upnext',
  musica: 'wg-music', music: 'wg-music',
  baterias: 'wg-batteries', bateria: 'wg-batteries', batteries: 'wg-batteries',
}

/** Los widgets que pueden ir en una pila (la pila no va dentro de otra). */
export const WIDGET_KINDS = ['wg-weather', 'wg-upnext', 'wg-music', 'wg-batteries']

export const STACK_USUAL = l('eventos', '---', 'musica', '---', 'baterias', '---', 'tiempo')

const plainWord = (word: string) => word.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/**
 * Los widgets de una pila, en orden. Cada bloque va separado por una línea «---»; su primera línea es
 * «tipo|texto|valor» (con «|#acento|#fondo|#tinta» para sus colores) y las demás, sus líneas como en su
 * widget. Lo que falte es lo del widget de fábrica.
 */
export function stackOf(second: string | undefined): StackCard[] {
  return (second ?? '')
    .split(/^\s*-{3,}\s*$/m)
    .map((block) => block.split('\n').filter((line) => line.trim()))
    .flatMap(([head = '', ...rest]): StackCard[] => {
      const [name = '', text, value, ...colors] = head.split('|').map((part) => part.trim())
      const kind = STACK_KINDS[plainWord(name)] ?? (WIDGET_KINDS.includes(name) ? name : '')
      const usual = WIDGET_KIT.find((k) => k.kind === kind)
      if (!usual) return []
      const own = colors.filter((c) => HEX.test(c))
      return [{
        kind,
        text: text ?? usual.text,
        value: value !== undefined && isNumber(value) ? numberOf(value) : (usual.value ?? 0),
        second: rest.length ? rest.join('\n') : (usual.second ?? ''),
        ...(own.length === 3 ? { colors: own } : {}),
      }]
    })
    .slice(0, 6)
}

const WEATHER_STYLES: [string, string][] = [
  ['mediano', 'Mediano, con las horas'],
  ['grande', 'Grande, con las horas y los días'],
  ['crece', 'Mediano que crece a grande'],
  ['pequeno', 'Pequeño'],
]

export const WIDGET_KIT: KitKind[] = [
  {
    kind: 'wg-weather',
    name: 'Widget del tiempo (iOS)',
    group: 'Nuevos',
    text: 'Santo Domingo',
    second: WEATHER_USUAL,
    hint: 'Primera línea «cielo|máximas y mínimas»; luego «hora|grados» (hasta seis) y «día|mínima|máxima» (hasta cinco, en el grande). Al final de cada una puede ir su cielo: lluvia, nube, parcial, luna… En «crece», «Cambia cada» es cuándo crece',
    value: 31,
    valueName: 'Grados de ahora',
    zoom: 1,
    seconds: 4,
    // Sin «settle»: «quieto» lo pararía antes de crecer.
    every: 1.6,
    style: 'mediano',
    styles: WEATHER_STYLES,
    colors: ['#ffd60a', '#3e8de4', '#ffffff'],
  },
  {
    kind: 'wg-upnext',
    name: 'Widget de próximos eventos (iOS)',
    group: 'Nuevos',
    text: 'VIERNES',
    second: l('Revisión de diseño|10:00–11:00', 'Almuerzo con Maya|12:30–13:30', 'Gimnasio|18:00', '+2 eventos más'),
    hint: '«evento|hora» por línea (hasta tres, con «|#rrggbb» para su color); una línea que empieza por «+» va abajo a la izquierda',
    value: 6,
    valueName: 'Día del mes',
    zoom: 1,
    seconds: 4,
    settle: 0.1,
    colors: ['#eb4d3d', '#ffffff', '#111111'],
  },
  {
    kind: 'wg-music',
    name: 'Widget de música (iOS)',
    group: 'Nuevos',
    text: 'Luz de noche',
    second: l('Tu Banda', 'AHORA SUENA'),
    hint: 'Artista y, debajo, lo que va encima del título',
    value: 8,
    valueName: 'Avance de la canción (%)',
    photos: 'si',
    zoom: 1,
    seconds: 4,
    settle: 0.1,
    colors: ['#ffffff', '#7a6a1c', '#ffffff'],
  },
  {
    kind: 'wg-batteries',
    name: 'Widget de baterías (iOS)',
    group: 'Nuevos',
    text: '',
    second: l('iPhone|82', 'AirPods|64', 'Watch|91', 'Estuche|47'),
    hint: '«aparato|porcentaje» por línea (hasta cuatro); con «|icono» lleva uno dentro del anillo',
    zoom: 1,
    seconds: 4,
    settle: 0.1,
    colors: ['#30d158', '#1c1c1e', '#ffffff'],
  },
  {
    kind: 'wg-stack',
    name: 'Pila de widgets que pasa (iOS)',
    group: 'Nuevos',
    text: '',
    second: STACK_USUAL,
    hint: 'Un widget por bloque, separados por una línea «---». Primera línea: «tipo|texto|valor» (tipo: eventos, musica, baterias o tiempo; con «|#acento|#fondo|#tinta», sus colores); debajo, sus líneas como en su widget. «Cambia cada» es cuánto se queda cada uno',
    zoom: 1,
    seconds: 5,
    every: 1.2,
    photos: 'si',
    style: 'puntos',
    styles: [['puntos', 'Con los puntos de página'], ['sin-puntos', 'Sin puntos']],
    colors: ['#1c1c1e', '#c7c7cc', '#111111'],
  },
]
