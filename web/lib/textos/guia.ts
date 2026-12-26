/** Lo que dice el personaje del agente mientras se baja por la portada (components/Guia.tsx). */
import type { Idioma } from '../i18n'

export type Parada = {
  /** La sección de la portada, por su selector. */
  donde: string
  lado: 'izquierda' | 'derecha'
  /** A qué altura se queda si hay sitio a los lados (0 arriba, 1 abajo). */
  alto: number
  gesto: 'contento' | 'guina' | 'sorpresa' | 'enamora' | 'celebra' | 'mira'
  /** Cómo se queda después del gesto. */
  animo?: 'pregunta'
}

/** Las paradas del vuelo, en el orden de la portada. Sus frases van en el mismo orden. */
export const paradas: Parada[] = [
  { donde: '.portada', lado: 'derecha', alto: 0.62, gesto: 'celebra' },
  { donde: '#modulos', lado: 'izquierda', alto: 0.34, gesto: 'sorpresa' },
  { donde: '#animaciones', lado: 'derecha', alto: 0.44, gesto: 'contento' },
  { donde: '#usos', lado: 'izquierda', alto: 0.62, gesto: 'guina' },
  { donde: '#plantillas', lado: 'derecha', alto: 0.28, gesto: 'enamora' },
  { donde: '#demo', lado: 'izquierda', alto: 0.5, gesto: 'mira' },
  { donde: '#en-accion', lado: 'derecha', alto: 0.36, gesto: 'contento' },
  { donde: '#avanzado', lado: 'izquierda', alto: 0.6, gesto: 'sorpresa' },
  { donde: '#agentes', lado: 'derecha', alto: 0.3, gesto: 'celebra' },
  { donde: '#comparativa', lado: 'izquierda', alto: 0.46, gesto: 'guina' },
  { donde: '#descargar', lado: 'derecha', alto: 0.4, gesto: 'enamora' },
  { donde: '#preguntas-titulo', lado: 'izquierda', alto: 0.64, gesto: 'mira', animo: 'pregunta' },
  { donde: '.banda-final', lado: 'derecha', alto: 0.34, gesto: 'celebra' },
]

type Frase = { texto: string; enlace?: { texto: string; a: string } }

const es: { boton: string; callar: string; frases: Frase[] } = {
  boton: 'Pedir una sugerencia',
  callar: 'No más sugerencias',
  frases: [
    { texto: '¡Hola! Soy tu agente. Baja y te lo enseño.' },
    { texto: '940 piezas, y todas llevan tu marca.' },
    { texto: '¿Cuál te gusta? Entra en tu video con un clic.' },
    { texto: '¿Prisa? Empieza por una plantilla.', enlace: { texto: 'Ver plantillas', a: '#plantillas' } },
    { texto: 'Ponle tu logo y ya es tuya.', enlace: { texto: 'Probar una', a: '/demo' } },
    { texto: 'Mueve el cabezal, sin miedo.' },
    { texto: 'Mira qué fácil se hace.' },
    { texto: 'Texto detrás de ti, sin pantalla verde.' },
    { texto: '¡Aquí salgo yo! Dime qué video quieres.', enlace: { texto: 'Conectar tu IA', a: '/conectar' } },
    { texto: 'Compara tú. Yo no digo nada.' },
    { texto: 'Es gratis. ¿Empezamos?' },
    { texto: '¿Alguna duda?', enlace: { texto: 'Todas las respuestas', a: '/preguntas' } },
    { texto: '¡Nos vemos dentro!' },
  ],
}

const en: typeof es = {
  boton: 'Get a suggestion',
  callar: 'No more suggestions',
  frases: [
    { texto: 'Hi! I’m your agent. Scroll down and I’ll show you.' },
    { texto: '940 pieces, and all of them carry your brand.' },
    { texto: 'Which one do you like? One click and it’s in your video.' },
    { texto: 'In a hurry? Start with a template.', enlace: { texto: 'See templates', a: '#plantillas' } },
    { texto: 'Add your logo and it’s yours.', enlace: { texto: 'Try one', a: '/demo' } },
    { texto: 'Go on, move the playhead.' },
    { texto: 'See how easy it is.' },
    { texto: 'Text behind you, no green screen.' },
    { texto: 'This is me! Tell me what video you want.', enlace: { texto: 'Connect your AI', a: '/conectar' } },
    { texto: 'You compare. I’m not saying a word.' },
    { texto: 'It’s free. Shall we start?' },
    { texto: 'Any questions?', enlace: { texto: 'All the answers', a: '/preguntas' } },
    { texto: 'See you inside!' },
  ],
}

export const guia: Record<Idioma, typeof es> = { es, en }
