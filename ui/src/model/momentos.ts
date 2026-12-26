/**
 * Los mejores momentos de un video hablado, para sacar clips cortos: se juntan frases enteras hasta la duración pedida y
 * se puntúa cómo empieza (una pregunta, un número, una promesa), con qué ritmo se habla y si acaba en una idea cerrada.
 */
import { bare, isFiller, type Word } from './words.ts'

export interface Momento {
  from: number
  to: number
  titulo: string
}

export interface OpcionesMomentos {
  cuantos: number
  /** Lo que debería durar cada uno, en segundos. */
  segundos: number
  /** Cómo de fuerte se habla en ese tramo respecto a lo normal (1 = normal). */
  energia?: (from: number, to: number) => number
}

interface Frase {
  from: number
  to: number
  words: Word[]
}

/** Una pausa así separa dos frases aunque no haya punto. */
const PAUSA = 0.7
const LARGA = 28

/** Lo que se dice, por frases. */
export function frasesDe(words: Word[]): Frase[] {
  const frases: Frase[] = []
  let ahora: Word[] = []
  const cerrar = () => {
    if (ahora.length) frases.push({ from: ahora[0].from, to: ahora.at(-1)!.to, words: ahora })
    ahora = []
  }
  for (const word of words) {
    const antes = ahora.at(-1)
    if (antes && (word.from - antes.to > PAUSA || ahora.length >= LARGA)) cerrar()
    ahora.push(word)
    if (/[.?!…]["”»)]*$/.test(word.text)) cerrar()
  }
  cerrar()
  return frases
}

const lista = (text: string) => new Set(text.split(' '))
/** Con esto se empieza algo que apetece oír. */
const GANCHO = lista(
  'secreto error errores nunca siempre mejor peor importante clave truco dinero gratis imaginate imagina atencion cuidado verdad mentira nadie todos increible problema solucion aprendi descubri consejo razon ' +
    'secret mistake mistakes never always best worst important key trick money free imagine attention careful truth lie nobody everyone incredible problem solution learned discovered tip reason',
)
const PREGUNTA = lista('que como cuando cuanto cuantos donde quien cual sabes sabias quieres what how when where who which why did do')
/** Con esto se sigue algo que ya venía de antes: suelto no se entiende. */
const COLGADA = lista('y e o pero porque entonces asi luego ademas tambien pues eso esto aunque sino and but or so because then also that this although')

const numero = (word: Word) => /\d/.test(word.text)

/** Cómo engancha la primera frase. */
function inicio(frase: Frase): number {
  const palabras = frase.words.map((w) => bare(w.text)).filter(Boolean)
  const texto = frase.words.map((w) => w.text).join(' ')
  let puntos = 0
  if (/[¿?]/.test(texto)) puntos += 3
  else if (PREGUNTA.has(palabras[0] ?? '')) puntos += 1.5
  if (COLGADA.has(palabras[0] ?? '')) puntos -= 3
  if (frase.words[0] && isFiller(frase.words[0], frase.words[1])) puntos -= 1.5
  if (frase.words.some(numero)) puntos += 1.5
  puntos += Math.min(3, palabras.filter((p) => GANCHO.has(p)).length * 1.5)
  if (palabras.length >= 3 && palabras.length <= 14) puntos += 1
  if (palabras.length < 3) puntos -= 1
  return puntos
}

/** El título: cómo empieza, corto y sin partir palabras. */
export function tituloDe(words: Word[], most = 44): string {
  let texto = ''
  let entero = true
  for (const w of words) {
    if (texto && texto.length + w.text.length + 1 > most) {
      entero = false
      break
    }
    texto = texto ? `${texto} ${w.text}` : w.text
    if (/[.?!…]$/.test(w.text)) break
  }
  const limpio = texto.replace(/[.,;:]+$/, '').trim()
  const alta = limpio.replace(/\p{L}/u, (letra) => letra.toUpperCase())
  return entero ? alta : `${alta}…`
}

/** Los momentos que mejor funcionan solos, el más fuerte primero y sin pisarse. */
export function mejoresMomentos(words: Word[], { cuantos, segundos, energia }: OpcionesMomentos): Momento[] {
  const frases = frasesDe(words)
  if (!frases.length || cuantos < 1) return []
  const hablado = frases.reduce((s, f) => s + (f.to - f.from), 0)
  const normal = words.length / Math.max(1, hablado)
  const menos = segundos * 0.5
  const mas = segundos * 1.25
  const candidatos: (Momento & { puntos: number })[] = []

  frases.forEach((primera, i) => {
    const gancho = inicio(primera)
    let mejor: (Momento & { puntos: number }) | null = null
    let dichas = 0
    let fuertes = 0
    let callado = 0
    for (let j = i; j < frases.length; j++) {
      const frase = frases[j]
      const dura = frase.to - primera.from
      if (dura > mas) break
      if (j > i) callado += Math.max(0, frase.from - frases[j - 1].to - PAUSA)
      dichas += frase.words.length
      fuertes += frase.words.filter((w) => GANCHO.has(bare(w.text)) || numero(w)).length
      if (dura < menos) continue
      const ultima = frase.words.at(-1)!.text
      const hueco = (frases[j + 1]?.from ?? Infinity) - frase.to
      const final = (/[.!…]["”»)]*$/.test(ultima) ? 1.5 : /\?$/.test(ultima) ? -1 : 0) + (hueco > 0.5 ? 1 : 0)
      const ritmo = Math.min(2, (dichas / dura / normal) * 1.5)
      const puntos = gancho + final + ritmo + Math.min(2, (fuertes / dichas) * 25) - (callado / dura) * 4 - (Math.abs(dura - segundos) / segundos) * 2 + (energia ? Math.min(2, energia(primera.from, frase.to)) : 0)
      if (!mejor || puntos > mejor.puntos) mejor = { from: primera.from, to: frase.to, titulo: tituloDe(primera.words), puntos }
    }
    if (mejor) candidatos.push(mejor)
  })

  // Un video más corto que lo pedido: entero.
  if (!candidatos.length) return [{ from: frases[0].from, to: frases.at(-1)!.to, titulo: tituloDe(frases[0].words) }]

  const elegidos: Momento[] = []
  for (const { from, to, titulo } of candidatos.sort((a, b) => b.puntos - a.puntos)) {
    if (elegidos.length >= cuantos) break
    if (elegidos.every((e) => to <= e.from + 0.01 || from >= e.to - 0.01)) elegidos.push({ from, to, titulo })
  }
  return elegidos
}

/** El tramo que se corta: un poco de aire antes y después, sin comerse la palabra de al lado. */
export function conAire({ from, to }: { from: number; to: number }, words: Word[], total: number): [number, number] {
  const antes = words.findLast((w) => w.to <= from + 0.01)?.to ?? 0
  const despues = words.find((w) => w.from >= to - 0.01)?.from ?? total
  return [Math.max(0, Math.max(antes, from - 0.15)), Math.min(total, Math.min(Math.max(to, despues), to + 0.35))]
}

/** Las palabras de ese tramo, contadas desde que empieza. */
export const palabrasDe = (words: Word[], [a, b]: [number, number]): Word[] =>
  words.filter((w) => w.from >= a - 0.02 && w.from < b - 0.02).map((w) => ({ ...w, from: Math.max(0, w.from - a), to: Math.min(b, w.to) - a }))
