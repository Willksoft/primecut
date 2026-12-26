/**
 * El idioma de la interfaz. El código se escribe en español; en inglés, cada texto se cambia al dibujarlo buscando en
 * `en.json` (ver jsx-runtime.ts). Lo que va dentro del video (textos de las piezas, subtítulos) no se toca: es del video.
 */
export type Language = 'es' | 'en'

const KEY = 'idioma'

const stored = (): string | null => (typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY))

function detect(): Language {
  // En las pruebas y las tareas de un agente se habla español: leen lo que sale en pantalla.
  if (typeof location === 'undefined' || /[?&](selftest|tarea|cuadros)/.test(location.search)) return 'es'
  const asked = /[?&]idioma=(es|en)/.exec(location.search)?.[1] ?? stored()
  if (asked === 'es' || asked === 'en') return asked
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export const language: Language = detect()
/** Para dar formato a fechas y números. */
export const locale = language === 'es' ? 'es' : 'en-US'

/** Lo elegido en Ajustes: un idioma, o el del sistema. */
export const chosenLanguage = (): Language | 'system' => {
  const value = stored()
  return value === 'es' || value === 'en' ? value : 'system'
}

/** Cambiar de idioma vuelve a cargar la ventana: así todo se dibuja de nuevo. */
export function setLanguage(value: Language | 'system'): void {
  if (value === 'system') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, value)
  location.reload()
}

interface Hole {
  /** {a}–{d}: solo vale si lo que cae dentro está traducido. */
  strict: boolean
  /** Va entre «», o es {p} (una persona): es un nombre, puede ser cualquier cosa. */
  quoted: boolean
}
interface Pattern {
  match: RegExp
  to: string
  holes: Hole[]
  /** Letras fijas que trae: con pocas, el patrón dice poco y hay que mirar mejor lo que cae en los huecos. */
  weight: number
}

interface Dictionary {
  words: Record<string, string>
  patterns: Pattern[]
  seen: Map<string, string>
  /** Lo que ya se buscó (también lo que no está): un texto con varios patrones posibles no se vuelve a recorrer entero. */
  looked: Map<string, string | undefined>
}
// Uno para toda la ventana: en desarrollo, Vite carga el JSX con su propia copia de este archivo.
const shared = globalThis as { primecutIdioma?: Dictionary }
const dictionaryOf: Dictionary = (shared.primecutIdioma ??= { words: {}, patterns: [], seen: new Map(), looked: new Map() })

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Pone el diccionario. Una entrada con {0}, {1}… vale para cualquier cosa en esos huecos (un número, un nombre de
 * archivo). Con {a}, {b}… solo vale si lo que cae en el hueco también está traducido: así se componen los nombres que se
 * forman solos («{a} lenta» → «{a}, slow»). {p} es el nombre de una persona: se deja tal cual.
 */
export function setWords(dictionary: Record<string, string>): void {
  dictionaryOf.words = dictionary
  dictionaryOf.seen.clear()
  dictionaryOf.looked.clear()
  dictionaryOf.patterns = Object.entries(dictionary)
    .filter(([from]) => /\{[\da-dp]\}/.test(from))
    // Primero las que más dicen: así «{0} capas ocultas» gana a «{0} capas».
    .sort((a, b) => b[0].replace(/\{[\da-dp]\}/g, '').length - a[0].replace(/\{[\da-dp]\}/g, '').length)
    .map(([from, to]) => {
      const names: string[] = []
      const holes: Hole[] = []
      const parts = from.split(/(\{[\da-dp]\})/)
      const source = parts
        .map((part, i) => {
          const hole = /^\{([\da-dp])\}$/.exec(part)
          if (!hole) return escaped(part)
          names.push(hole[1])
          holes.push({ strict: /[a-d]/.test(hole[1]), quoted: hole[1] === 'p' || parts[i - 1].endsWith('«') })
          return '(.+?)'
        })
        .join('')
      const weight = from.replace(/\{[\da-dp]\}|\b(?:mm|ms|px|min)\b/g, '').replace(/[^\p{L}]/gu, '').length
      // En lo traducido, cada hueco pasa a llamarse por el sitio que tenía en el original.
      return { match: new RegExp(`^${source}$`, 's'), to: to.replace(/\{([\da-dp])\}/g, (_, n: string) => `{${names.indexOf(n)}}`), holes, weight }
    })
}

/** Palabras que delatan que lo que cae en un hueco es una frase en español y no un nombre o una cifra. */
const PROSE = /(?:^|\s)(?:de|del|la|las|el|los|que|para|con|por|un|una|al|se|su|en|y|o|a|es|no|lo|sin|sus|este|esta)(?:\s|$)/i
const PARTICLE = /^(?:de|del|la|las|el|los|que|para|con|por|un|una|al|se|su|en|y|o|a|es|no|lo|sin|sus|este|esta)$/i
const FILE = /\.\w{2,5}$/

/** Lo que va en un hueco: traducido, tal cual, o undefined si ese patrón no era el de esta frase. */
function fill(value: string, hole: Hole, weight: number, depth: number): string | undefined {
  if (hole.strict) return find(value, depth)
  if (/^ ?\(?(?:Ctrl|Mayús|Alt|Supr)\+/.test(value)) return keysOf(value)
  if (hole.quoted || weight >= 12 || !/\p{L}/u.test(value) || FILE.test(value)) return translate(value, depth)
  // Un patrón corto («{0} de {1}», «Borrar {0}») casaría con cualquier frase y la dejaría a medias: lo que cae en el hueco
  // tiene que estar traducido o ser un nombre (sin palabras en minúscula).
  const flat = value.trim().replace(/\s+/g, ' ')
  if (!PARTICLE.test(flat) && find(flat, depth) !== undefined) return translate(value, depth)
  return PROSE.test(value) || /(?:^|\s)\p{Ll}/u.test(value) ? undefined : value
}

/** Lo que se le añade a un nombre sin cambiarlo: un número, una flecha o algo entre comillas. */
const TAIL = /^(.+?)( (?:\d+|[←→↑↓↖↗↘↙⇄⇅↔↕↻↺⟲⟳]+|«[^»]*»))$/

/** La traducción de un texto ya recortado, o undefined si no se sabe. */
export function find(key: string, depth = 0): string | undefined {
  const { words, looked } = dictionaryOf
  const exact = words[key]
  if (exact !== undefined) return exact
  if (depth > 3) return undefined
  const memo = `${depth} ${key}`
  if (looked.has(memo)) return looked.get(memo)
  if (looked.size > 50_000) looked.clear()
  const found = compose(key, depth)
  looked.set(memo, found)
  return found
}

/** Un rótulo con su atajo detrás: «Rehacer (Ctrl+Mayús+Z)», «Recortar (T)». */
const SHORTCUT = /^(.+?) \(((?:Ctrl|Mayús|Alt|Shift|Supr)\+?[^()]*|[A-Z0-9])\)$/
const KEYS: Record<string, string> = { Mayús: 'Shift', Supr: 'Del', Espacio: 'Space', Inicio: 'Home', Fin: 'End' }
const keysOf = (shortcut: string) => shortcut.replace(/Mayús|Supr|Espacio|Inicio|Fin/g, (name) => KEYS[name])

/** Una combinación de teclas suelta: «Ctrl Mayús Z». */
const CHORD = /^(?:(?:Ctrl|Alt|Mayús)[ +])+\S+$/

/** Lo que une nombres hechos de partes: «diseño · acabado», «fundido + una vuelta». */
const JOINTS = [' · ', ' + ']

/** Lo que no está tal cual: un patrón con huecos, o un nombre hecho de partes conocidas. */
function compose(key: string, depth: number): string | undefined {
  const shortcut = SHORTCUT.exec(key)
  if (shortcut) {
    const head = find(shortcut[1], depth + 1)
    if (head !== undefined) return `${head} (${keysOf(shortcut[2])})`
  }
  if (CHORD.test(key)) return keysOf(key)
  const joint = JOINTS.find((mark) => key.includes(mark))
  // En el patrón, el «+» de una frase va escapado (el suelto es de la propia expresión).
  const joined = joint?.trim().replace('+', '\\+')
  for (const { match, to, holes, weight } of dictionaryOf.patterns) {
    // Un patrón que dice muy poco («{0} de {1}») no puede tragarse un nombre hecho de partes.
    if (joint && weight < 6 && !match.source.includes(joined!)) continue
    const found = match.exec(key)
    if (!found) continue
    const filled = found.slice(1).map((value, i) => fill(value, holes[i], weight, depth + 1))
    if (filled.every((v) => v !== undefined)) return to.replace(/\{(\d)\}/g, (_, n: string) => filled[Number(n)]!)
  }
  // Los nombres que se forman solos: «diseño · acabado», «Mancha 12», «Barrido →», «Sello «TOP»».
  if (joint) {
    const parts = key.split(joint)
    const spoken = parts.map((part) => translate(part, depth + 1))
    return spoken.some((part, i) => part !== parts[i]) ? spoken.join(joint) : undefined
  }
  const tail = TAIL.exec(key)
  if (tail) {
    const head = find(tail[1], depth + 1)
    if (head !== undefined) return head + tail[2]
  }
  // Una lista de nombres: «Promo, Intro y 5 más».
  const more = /^(.+?) y (\d+) más$/.exec(key)
  const items = (more ? more[1] : key).split(', ')
  if (more || items.length > 1) {
    const spoken = items.map((item) => find(item, depth + 1))
    if (more || spoken.every((item) => item !== undefined)) return items.map((item, i) => spoken[i] ?? item).join(', ') + (more ? ` and ${more[2]} more` : '')
  }
  // «Distribución: Clásica»: el rótulo y lo elegido, si se saben los dos.
  const named = /^([^:.]{2,30}): (.+)$/.exec(key)
  if (named) {
    const label = find(named[1], depth + 1)
    const value = label === undefined ? undefined : find(named[2], depth + 1)
    if (value !== undefined) return `${label}: ${value}`
  }
  return undefined
}

function translate(text: string, depth: number): string {
  const [, before, core, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!
  if (!core) return text
  const flat = core.replace(/\s+/g, ' ')
  // Un rótulo de varias líneas («nombre» y debajo qué hacer) va línea a línea, salvo que la frase entera tenga la suya.
  const lines = core.includes('\n') && dictionaryOf.words[flat] === undefined ? core.split('\n') : undefined
  const spoken = lines?.map((line) => translate(line, depth + 1))
  if (spoken && lines!.every((line, i) => !line.trim() || spoken[i] !== line)) return before + spoken.join('\n') + after
  const found = find(flat, depth)
  if (found !== undefined) return before + found + after
  return spoken ? before + spoken.join('\n') + after : text
}

/** ¿Lleva comillas de las que se escriben en el código para nombrar botones y archivos? */
export const quoted = (text: string): boolean => /[«»]/.test(text)

/**
 * En pantalla no salen las comillas del código («Exportar»): un botón o un nombre se lee solo por su mayúscula, y lo que
 * empieza en minúscula («mi video») lleva las rectas para que no se confunda con la frase.
 */
export function plain(text: string): string {
  let out = text
  for (let before = ''; before !== out; ) {
    before = out
    out = out.replace(/[«“]([^«»“”]*)[»”]/g, (_, inside: string) => (/^\p{Ll}/u.test(inside) ? `"${inside}"` : inside))
  }
  return out.replace(/[«»]/g, '')
}

/** El texto en el idioma de la interfaz. Lo que no está en el diccionario sale como está. */
export function tr(text: string): string {
  if (language === 'es') return quoted(text) ? plain(text) : text
  const { seen } = dictionaryOf
  let done = seen.get(text)
  if (done === undefined) {
    done = translate(text, 0)
    if (quoted(text) || (done !== text && done.includes('“'))) done = plain(done)
    // Los textos con cifras que cambian no deben llenar la memoria.
    if (seen.size > 20_000) seen.clear()
    seen.set(text, done)
  }
  return done
}

/** Lo que se mira al buscar: en inglés valen tanto el nombre en español como el que se ve. */
export const searchable = (...parts: (string | undefined)[]): string => parts.map((part) => (!part ? '' : language === 'es' ? part : `${part} ${tr(part)}`)).join(' ')

/** Carga el diccionario antes de dibujar nada (en español no hace falta) y pasa por aquí las preguntas de la ventana. */
export async function loadLanguage(): Promise<void> {
  if (language === 'en') {
    document.documentElement.lang = 'en'
    setWords((await import('./en.json')).default)
  }
  const { confirm, alert, prompt } = window
  window.confirm = (message) => confirm.call(window, tr(String(message ?? '')))
  window.alert = (message) => alert.call(window, tr(String(message ?? '')))
  window.prompt = (message, value) => prompt.call(window, tr(String(message ?? '')), value)
}
