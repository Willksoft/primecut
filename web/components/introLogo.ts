/** Logo de la intro: geometría, colores del degradado de PRO y tiempos. */

/* Composición del logo en unidades del SVG (letra de 100 de alto, mayúsculas de 70). */
export const ANCHO = 800
export const ALTO = 120
export const TEXTO = { x: 125, base: 95, ancho: 490 }
export const ETIQUETA = { x: 640, y: 25, ancho: 154, alto: 70, radio: 14 }
export const ICONO = { y: 8, alto: 104 }

/** Tiempos de la intro (s): el revelado descubre el logo, luego llega la onda y al final queda el nombre. */
export const INICIO_REVELADO = 0.3
export const DURACION_REVELADO = 2.0
export const PULSO = 2.7
/** Cuánto dura la onda gravitacional (s). */
export const DURACION_ONDA = 3.0

/** Degradado de la etiqueta PRO. */
export const DEGRADADO: [number, string][] = [
  [0, '#c9b8ff'],
  [0.22, '#9fd8ff'],
  [0.4, '#b8ffe4'],
  [0.55, '#ffe9b0'],
  [0.72, '#ffc2ea'],
  [0.88, '#b9a6ff'],
  [1, '#c9b8ff'],
]
