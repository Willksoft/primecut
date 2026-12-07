/**
 * La búsqueda de los catálogos, para la aplicación y para el agente: sin tildes ni
 * mayúsculas, con las palabras de la calle (esfera por orbe, clic por botón), sin
 * exigir los plurales y perdonando una errata. Ordena por acierto.
 */

/** Palabras que no distinguen nada y no se exigen. */
const FILLER = new Set(['a', 'al', 'con', 'de', 'del', 'el', 'en', 'es', 'la', 'las', 'lo', 'los', 'mi', 'o', 'para', 'por', 'que', 'se', 'son', 'su', 'sus', 'tu', 'un', 'una', 'y', 'the', 'of', 'to', 'with'])

/** Grupos de palabras que quieren decir lo mismo o casi: se buscan entre ellas. */
const SAME: string[][] = [
  ['orbe', 'esfera', 'bola', 'globo', 'bolita', 'sphere', 'orb'],
  ['circulo', 'circle', 'redondo', 'aro', 'anillo', 'ring'],
  ['burbuja', 'globo', 'esfera', 'orbe', 'bolita'],
  ['mensaje', 'chat', 'comentario', 'conversacion', 'message'],
  ['notificacion', 'aviso', 'alerta', 'notification'],
  ['boton', 'botones', 'clic', 'click', 'pulsar', 'toque', 'button', 'botonera'],
  ['desenfoque', 'blur', 'borroso', 'desenfocado', 'desenfocar'],
  ['giro', 'girar', 'rotar', 'rotacion', 'spin', 'vuelta', 'rotate'],
  ['remolino', 'espiral', 'swirl', 'vortice', 'torbellino'],
  ['latigazo', 'whip', 'barrido', 'golpe'],
  ['zoom', 'acercar', 'alejar', 'acercamiento', 'alejamiento'],
  ['destello', 'flash', 'fogonazo', 'brillo', 'glow'],
  ['onda', 'ondas', 'wave', 'ondulacion', 'ondulado'],
  ['transicion', 'transiciones', 'pasar', 'cambio', 'corte'],
  ['forma', 'formas', 'figura', 'figuras', 'shape'],
  ['recorrido', 'recorridos', 'trayecto', 'trayectoria', 'movimiento', 'animacion'],
  ['degradado', 'gradiente', 'gradient', 'degrade'],
  ['fondo', 'background', 'backdrop'],
  ['llamada', 'telefono', 'call', 'entrante'],
  ['coche', 'car', 'auto', 'automovil', 'vehiculo'],
  ['musica', 'cancion', 'reproductor', 'music', 'player'],
  ['interruptor', 'switch', 'toggle', 'palanca'],
  ['velocimetro', 'gauge', 'aguja', 'medidor'],
  ['formulario', 'form', 'registro', 'inicio', 'sesion', 'login'],
  ['confeti', 'confetti', 'celebrar', 'fiesta'],
  ['cinta', 'ribbon', 'banda', 'liston'],
  ['maquina', 'typewriter', 'escribir', 'teclado'],
  ['abanico', 'fan', 'desplegar', 'abanicar'],
  ['persiana', 'blind', 'blinds', 'cortina'],
  ['subtitulo', 'subtitulos', 'caption', 'letras'],
  ['texto', 'text', 'titulo', 'title', 'letra', 'palabra'],
  ['cristal', 'glass', 'vidrio', 'translucido'],
  ['mapa', 'map', 'globo', 'pais', 'mundo'],
  ['grafico', 'grafica', 'chart', 'dato', 'dato', 'estadistica'],
  ['producto', 'product', 'tienda', 'precio', 'compra'],
  ['carrusel', 'carousel', 'galeria', 'fotos'],
  ['particula', 'particulas', 'particle', 'motas', 'puntos'],
  ['pixel', 'pixeles', 'bloques', 'block'],
  ['glitch', 'fallo', 'interferencia', 'error'],
  ['humo', 'niebla', 'smoke', 'fog'],
  ['fuego', 'llama', 'fire', 'flame'],
  ['luz', 'light', 'luces', 'brillo'],
  ['latido', 'pulso', 'beat', 'pulse'],
  ['rebote', 'bounce', 'rebotar', 'muelle'],
  ['elastico', 'elastic', 'goma', 'flexible'],
  ['caida', 'caer', 'drop', 'bajar'],
  ['subir', 'sube', 'rise', 'arriba'],
  ['entrar', 'entrada', 'in', 'aparecer', 'aparece'],
  ['salir', 'salida', 'out', 'desaparecer'],
]

const same = new Map<string, Set<string>>()
for (const group of SAME) {
  const words = group.map(normalize)
  for (const word of words) same.set(word, new Set([...(same.get(word) ?? []), ...words]))
}

/** Minúsculas, sin tildes y con todo lo que no sea letra o número convertido en espacio. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Las palabras de un texto, ya normalizadas. */
export function words(text: string): string[] {
  const clean = normalize(text)
  return clean ? clean.split(' ').filter(Boolean) : []
}

/** Una palabra sin el plural (esferas → esfera, botones → botón, luces → luz). */
export function singular(word: string): string {
  if (word.length < 4) return word
  if (word.endsWith('ces') && word.length > 4) return `${word.slice(0, -3)}z`
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2)
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

/** A qué palabras se parece esta: ella y sus sinónimos. */
function partners(word: string): Set<string> {
  const out = new Set([word])
  const canonical = singular(word)
  out.add(canonical)
  for (const other of same.get(word) ?? []) out.add(other)
  for (const other of same.get(canonical) ?? []) out.add(other)
  return out
}

/** Distancia de edición corta: se corta en cuanto pasa de `most`. */
function distance(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + cost)
      best = Math.min(best, row[j])
    }
    if (best > most) return most + 1
    previous = row
  }
  return previous[b.length]
}

/** Cuánto se parece una palabra buscada a una del texto: 0 si no se parece. */
function wordScore(query: string, text: string): number {
  if (query === text || singular(query) === singular(text)) return 8
  const wanted = partners(query)
  const found = partners(text)
  for (const word of wanted) if (found.has(word)) return 5
  if (query.length >= 3 && text.startsWith(query)) return 4
  if (text.length >= 3 && query.startsWith(text)) return 4
  if (query.length >= 3 && text.includes(query)) return 3
  if (text.length >= 3 && query.includes(text)) return 3
  // Una errata (dos si la palabra es larga).
  const allowed = query.length >= 8 ? 2 : 1
  if (query.length >= 4 && distance(query, text, allowed) <= allowed) return 2
  return 0
}

/** Si un texto contesta a lo buscado, sin ordenar. */
export function matches(text: string, query: string): boolean {
  const wanted = words(query).filter((w) => !FILLER.has(w))
  if (!wanted.length) return true
  const haystack = words(text).filter((w) => !FILLER.has(w))
  return wanted.every((word) => haystack.some((have) => wordScore(word, have) > 0))
}

export interface Found<T> {
  items: T[]
  /** Contestan a todas las palabras. */
  all: boolean
  /** Al menos contestan a una: sirve para decir «estas coinciden solo en parte». */
  any: boolean
}

/**
 * Lo que contesta a lo buscado, por acierto. Si nada contesta a todo, devuelve lo que
 * más se acerca (y `all: false`), para que quien busque pueda avisar en vez de dejarlo vacío.
 */
export function search<T>(items: readonly T[], query: string, textOf: (item: T) => string): Found<T> {
  const wanted = words(query).filter((word) => !FILLER.has(word))
  if (!wanted.length) return { items: [...items], all: true, any: true }
  const scored = items.map((item, order) => {
    const haystack = [...new Set(words(textOf(item)).filter((word) => !FILLER.has(word)))]
    let matched = 0
    let score = 0
    for (const word of wanted) {
      let best = 0
      for (const have of haystack) best = Math.max(best, wordScore(word, have))
      if (best > 0) {
        matched += 1
        score += best
      }
    }
    return { item, order, matched, score }
  })
  const full = scored.filter((entry) => entry.matched === wanted.length)
  if (full.length) return { items: byScore(full), all: true, any: true }
  const partial = scored.filter((entry) => entry.matched > 0)
  if (!partial.length) return { items: [], all: false, any: false }
  const best = Math.max(...partial.map((entry) => entry.matched))
  return { items: byScore(partial.filter((entry) => entry.matched === best)), all: false, any: true }
}

/**
 * Cuando nada contesta a todo: lo que contesta a cualquiera de las palabras, contando más las
 * raras y la primera (suele ser la cosa: «orbe azul»). En «chat icono whatsapp», la única pieza de
 * WhatsApp va antes que las muchas de chat.
 * Solo cuentan los aciertos firmes (la palabra, su sinónimo o su comienzo), no las erratas.
 */
export function closest<T>(items: readonly T[], query: string, textOf: (item: T) => string): T[] {
  const texts = items.map((item) => [...new Set(words(textOf(item)).filter((word) => !FILLER.has(word)))])
  const score = new Map<number, number>()
  for (const [place, word] of words(query).filter((w) => !FILLER.has(w)).entries()) {
    const weight = place ? 1 : 2
    const hits = texts.map((haystack, i) => ({ i, best: Math.max(0, ...haystack.map((have) => wordScore(word, have))) })).filter((hit) => hit.best >= 4)
    for (const { i, best } of hits) score.set(i, (score.get(i) ?? 0) + weight * (best / 8) * Math.log(1 + items.length / hits.length))
  }
  return byScore([...score].map(([order, value]) => ({ item: items[order], order, score: value })))
}

function byScore<T>(list: { item: T; order: number; score: number }[]): T[] {
  return [...list].sort((a, b) => b.score - a.score || a.order - b.order).map((entry) => entry.item)
}

/**
 * Palabras visuales que no están en el nombre de la pieza: el agente busca «orbe» o
 * «degradado» y tiene que encontrar `se-orb`, no quedarse con el nombre comercial.
 */
export const PIECE_ALIASES: Record<string, string> = {
  'wg-weather': 'widget tiempo clima temperatura grados sol pronostico horas dias semana tarjeta azul crece mediano grande pequeño ios iphone apple weather forecast',
  'wg-upnext': 'widget calendario agenda eventos proximos citas reuniones dia fecha tarjeta blanca ios iphone apple calendar up next events',
  'wg-music': 'widget musica cancion reproductor ahora suena album portada disco tarjeta dorada ios iphone apple music now playing',
  'wg-batteries': 'widget baterias bateria carga porcentaje anillos aparatos auriculares reloj tarjeta oscura ios iphone apple batteries',
  'wg-stack': 'widgets pila pasan deslizan suben carrusel vertical puntos pagina varios tiempo eventos musica baterias ios iphone apple smart stack',
  'nv-mesh': 'degradado fluido gradiente malla colores fondo pantalla completa aurora manchas suave liquido',
  'nv-globe': 'orbe esfera degradado bola meridianos globo mundo idiomas',
  'nv-ringwords': 'anillo aro circulo texto circular palabras orbita idiomas lenguas',
  'nv-dotfield': 'puntos motas rejilla campo particulas fondo oscuro nube estrellas cielo constelacion espacio',
  'nv-appicon': 'logo icono app aplicacion whatsapp instagram telegram youtube tiktok marca red social telefono simbolo',
  'nv-orb': 'orbe esfera fluida colores bola degradado circular energia asistente voz',
  'se-orb': 'orbe esfera esfera-degradado degradado burbuja globo bola circular',
  'se-reply': 'orbe esfera degradado burbuja globo bola',
  'se-bubble': 'globo burbuja esfera orbe',
  'se-orbit': 'orbe esfera anillo orbita circulo',
  'se-secured': 'orbe esfera degradado globo',
  'se-signoff': 'orbe esfera degradado globo',
  orb: 'orbe esfera degradado globo burbuja bola',
  bubbles: 'burbuja burbujas globo puntos esfera',
  ring: 'anillo aro circulo circulos',
  logo: 'anillo circulo aro',
  linear: 'degradado gradiente color',
  radial: 'degradado gradiente halo esfera',
  aurora: 'degradado gradiente color',
  dots: 'puntos motas',
  grid: 'cuadricula puntos',
  'ag-globe': 'globo esfera mundo red',
  'map-globe': 'globo esfera mundo mapa red',
  'map-bubbles': 'burbuja burbujas globo',
  'map-dots': 'puntos motas mapa',
  'ct-rings': 'anillo anillos circulo',
  'mf-dots': 'puntos motas',
  'cl-rings': 'anillo anillos circulo',
}

/** Las palabras visuales de una pieza (las de los degradados, para todas las suyas). */
export function aliasesOf(kind: string): string {
  return PIECE_ALIASES[kind] ?? (/^bg-g-/.test(kind) ? 'degradado gradiente color fondo' : '')
}
