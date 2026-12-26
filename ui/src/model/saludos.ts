/**
 * Lo que dice la mascota al volver a un video y lo que contesta (components/Saludo.tsx). Cambia con la hora, con los días
 * que hace que no se la ve y con el video que se abre.
 */
import type { Gesto } from './mascotas.ts'

export interface Respuesta {
  texto: string
  gesto: Gesto
  /** Lo que contesta ella. */
  dice?: string
  /** En vez de contestar, abre la pantalla del agente. */
  abre?: boolean
}

export interface Saludo {
  hola: string
  pregunta: string
  respuestas: Respuesta[]
}

interface Momento {
  /** La hora del día, de 0 a 23. */
  hora: number
  /** Días desde la última vez; null si es la primera. */
  dias: number | null
  /** Cómo se llama la mascota, ya en el idioma de la interfaz. */
  nombre: string
  /** El video que se abre, si tiene nombre. */
  video?: string
  /** Traduce cada texto (i18n/lang.ts). */
  t: (texto: string) => string
  azar?: () => number
}

const porLaHora = (hora: number) => (hora < 5 ? 'Qué tarde es' : hora < 12 ? 'Buenos días' : hora < 20 ? 'Buenas tardes' : 'Buenas noches')

const VAMOS: Respuesta = { texto: 'Vamos', gesto: 'celebra', dice: '¡A por ello!' }
const AYUDA: Respuesta = { texto: 'Ayúdame', gesto: 'contento', abre: true }

/** Cada pregunta con sus respuestas. */
const PREGUNTAS = {
  presenta: { pregunta: 'Pásame el ratón por encima y verás. ¿Hacemos un video?', respuestas: [VAMOS, AYUDA] },
  comoEstas: {
    pregunta: '¿Cómo estás hoy?',
    respuestas: [
      { texto: 'Genial', gesto: 'celebra', dice: '¡Se nota! A crear se ha dicho.' },
      { texto: 'Normal', gesto: 'guina', dice: 'Pues vamos a alegrar el día.' },
      { texto: 'Con sueño', gesto: 'duerme', dice: 'Yo también. Vamos despacio.' },
    ],
  },
  tarde: {
    pregunta: '¿No tienes sueño?',
    respuestas: [
      { texto: 'Un poco', gesto: 'duerme', dice: 'Lo dejamos bonito y a dormir.' },
      { texto: 'Qué va', gesto: 'celebra', dice: '¡Así me gusta!' },
    ],
  },
  crear: {
    pregunta: '¿Qué creamos hoy?',
    respuestas: [
      { texto: 'Algo bonito', gesto: 'enamora', dice: 'Contigo, siempre.' },
      { texto: 'Dame ideas', gesto: 'contento', abre: true },
    ],
  },
} satisfies Record<string, { pregunta: string; respuestas: Respuesta[] }>

export function saludar({ hora, dias, nombre, video, t, azar = Math.random }: Momento): Saludo {
  const uno = <T>(lista: readonly T[]): T => lista[Math.min(lista.length - 1, Math.floor(azar() * lista.length))]
  const decir = (hola: string, { pregunta, respuestas }: { pregunta: string; respuestas: Respuesta[] }): Saludo => ({
    hola,
    pregunta: t(pregunta),
    respuestas: respuestas.map((r) => ({ ...r, texto: t(r.texto), ...(r.dice ? { dice: t(r.dice) } : {}) })),
  })
  if (dias === null) return decir(`${t('Hola, soy')} ${nombre}`, PREGUNTAS.presenta)
  const hola = dias >= 4 ? t('¡Cuánto tiempo!') : uno([t(porLaHora(hora)), t(porLaHora(hora)), t('¡Hola otra vez!'), t('¡Qué bueno verte!')])
  if (hora < 5) return decir(t(porLaHora(hora)), PREGUNTAS.tarde)
  const seguir = video ? [{ pregunta: `¿Seguimos con «${video}»?`, respuestas: [VAMOS, AYUDA] }] : []
  return decir(hola, uno([PREGUNTAS.comoEstas, ...seguir, PREGUNTAS.crear]))
}
