/** Logo de la intro: geometría, colores del degradado de PRO y tiempos. */

/* Composición del logo en unidades del SVG (letra de 100 de alto, mayúsculas de 70). */
export const ANCHO = 800
export const ALTO = 120
export const TEXTO = { x: 125, base: 95, ancho: 490 }
export const ETIQUETA = { x: 640, y: 25, ancho: 154, alto: 70, radio: 14 }
export const ICONO = { y: 8, alto: 104 }

/**
 * Tiempos de la intro (s), como el vidrio líquido del video de referencia: aparece una gota y crece como una burbuja que
 * refracta el logo hasta ocupar toda la ventana; luego el logo se aleja y vuela a su sitio en la cabecera.
 */
export const GOTA = 0.3
export const VIDRIO_FUERA = 2.6
export const FIN_VIDRIO = 2.9
/** Cuándo empieza el vuelo del logo a la cabecera y cuánto dura (alejarse y desplazarse). */
export const VUELO = 3.3
export const DURACION_VUELO = 1.6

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
