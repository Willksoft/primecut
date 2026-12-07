/**
 * La marca de Prime Cut Pro, la misma de la web (web/lib/logo.ts y web/app/globals.css): el isotipo de seis
 * pétalos alrededor de un centro y los colores del degradado holográfico. La usan el logo de la interfaz
 * (components/Logo.tsx), las piezas de la promo y el icono de la aplicación (assets/logo.svg y
 * tools/make-icon.py, que lo generan a partir del mismo trazo).
 */

export const VISTA_LOGO = { ancho: 420, alto: 481 } as const

export const TRAZO_LOGO =
  'M3 131Q3 122 11 117.9L38 104.1Q46 100 53.9 104.3L112.1 135.7Q120 140 119.8 149L118.2 204Q118 213 109.1 211.5L11.9 195.5Q3 194 3 185Z M127.6 55Q128 46 135.8 41.5L199.2 4.5Q207 0 215 4L235 14Q243 18 240 26.5L193 159.5Q190 168 181.4 165.2L131.6 148.8Q123 146 123.4 137Z M334.2 81.9Q340 75 347.8 79.5L412.2 116.5Q420 121 420 130L420 143Q420 152 412.7 157.3L305.3 235.2Q298 240.5 290.7 235.3L244.3 202.2Q237 197 242.8 190.1Z M3 296Q3 287 11.9 285.5L109.1 269.5Q118 268 118.2 277L119.8 332Q120 341 112.1 345.3L53.9 376.7Q46 381 38 376.9L11 363.1Q3 359 3 350Z M123.4 344Q123 335 131.6 332.2L181.4 315.8Q190 313 193 321.5L240 454.5Q243 463 235 467L215 477Q207 481 199.2 476.5L135.8 439.5Q128 435 127.6 426Z M242.8 290.9Q237 284 244.3 278.8L290.7 245.7Q298 240.5 305.3 245.8L412.7 323.7Q420 329 420 338L420 351Q420 360 412.2 364.5L347.8 401.5Q340 406 334.2 399.1Z'

/** Cada pétalo por separado, para dibujarlos a línea a la vez. */
export const PETALOS = TRAZO_LOGO.split(' M').map((d, i) => (i ? `M${d}` : d))

/** Lo que mide el pétalo más largo (en unidades del trazo): un trazo discontinuo de este largo lo dibuja entero. */
export const LARGO_PETALO = 500

/**
 * Cómo va el isotipo dentro de su ficha de 260 (la del icono de la aplicación), como en el icono de la web: el 59 %
 * del alto de la ficha y centrado. Se aplica con translate(x, y) y scale(escala).
 */
export const EN_FICHA = { x: 63.7, y: 54.6, escala: 0.3136, radio: 54 } as const

/**
 * El degradado holográfico de la marca (--holo en styles/00-base.css, el mismo de la web) con sus paradas, para los
 * lienzos: la etiqueta «Pro» de la intro y la de las piezas de la promo.
 */
export const DEGRADADO_HOLO: [number, string][] = [
  [0, '#c9b8ff'],
  [0.22, '#9fd8ff'],
  [0.4, '#b8ffe4'],
  [0.55, '#ffe9b0'],
  [0.72, '#ffc2ea'],
  [0.88, '#b9a6ff'],
  [1, '#c9b8ff'],
]

/**
 * Los tonos del degradado de los iconos: los de --holo más saturados (en un trazo de dos píxeles los pasteles se
 * pierden). Con tema claro van más hondos para que se lean sobre blanco.
 */
export const TONOS_ICONO = [
  ['#7b5cf0', '#a98bff'],
  ['#1b95d6', '#5fd3ff'],
  ['#0f9e78', '#6effc8'],
  ['#c98a00', '#ffd76a'],
  ['#d2468e', '#ff86d6'],
  ['#6a4bd8', '#9d7bff'],
] as const
