/** Logo de la intro: geometría, colores del degradado de PRO y tiempos. */

/* Composición del logo en unidades del SVG (letra de 100 de alto, mayúsculas de 70). */
export const ANCHO = 800
export const ALTO = 120
export const TEXTO = { x: 125, base: 95, ancho: 490 }
export const ETIQUETA = { x: 640, y: 25, ancho: 154, alto: 70, radio: 14 }
export const ICONO = { y: 8, alto: 104 }

/**
 * Tiempos de la intro (s), como el vidrio líquido del video de referencia: aparece una gota, crece como burbuja que
 * refracta el logo, se estira en una placa de cristal con el borde iridiscente y al final el cristal se desvanece.
 */
export const GOTA = 0.25
export const VIDRIO_FUERA = 2.35
export const FIN_VIDRIO = 3.2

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
