/**
 * Lo común de «Having an idea» (DgkliPZBSxq, 9:16 a 60 cuadros): medidas en píxeles de un cuadro de 1080×1920, el
 * segundo de cada cuadro, la letra del video y la flor de luz (la pieza propia de flor-de-luz.js).
 */
import { readFileSync } from 'node:fs'

export const r4 = (v) => Math.round(v * 1e4) / 1e4
/** El segundo en que se ve el cuadro `n` (a 60 por segundo). Una capa empieza y acaba medio cuadro antes y después. */
export const cuadro = (n) => r4(n / 60)
export const X = (px) => r4(px / 1080)
export const Y = (px) => r4(px / 1920)
/** Inter Tight seminegrita (600), la del video. */
export const SANS = 'web:inter-tight:latin:400-600:Inter Tight'
/** El guion de la flor de luz: una pieza propia con sus ajustes («controles» en cada capa). */
export const FLOR = readFileSync(new URL('./flor-de-luz.js', import.meta.url), 'utf8')
/** La flor de color (degradado y estrella hueca) y los brillos de las esquinas del fondo crema. */
export const FLOR_COLOR = readFileSync(new URL('./flor-de-color.js', import.meta.url), 'utf8')
export const BRILLOS = readFileSync(new URL('./brillos-esquinas.js', import.meta.url), 'utf8')
export const CREMA = '#f1ede3'

/**
 * Las filas [cuadro, valor] imprescindibles: quita las que caen en línea recta entre sus vecinas con un error menor que
 * `tolerancia` (Douglas-Peucker). Sirve para que una lista de claves quepa en un ajuste de texto (500 caracteres).
 */
export function simplificar(filas, tolerancia) {
  if (filas.length <= 2) return filas
  const [n0, v0] = filas[0]
  const [n1, v1] = filas[filas.length - 1]
  let peor = 0
  let donde = 0
  for (let i = 1; i < filas.length - 1; i++) {
    const [n, v] = filas[i]
    const recta = v0 + ((v1 - v0) * (n - n0)) / (n1 - n0)
    if (Math.abs(v - recta) > peor) {
      peor = Math.abs(v - recta)
      donde = i
    }
  }
  if (peor <= tolerancia) return [filas[0], filas[filas.length - 1]]
  return [...simplificar(filas.slice(0, donde + 1), tolerancia).slice(0, -1), ...simplificar(filas.slice(donde), tolerancia)]
}

/**
 * Claves que llevan una pieza pintada con su «Centro» en (x0, y0) a otro sitio cuadro a cuadro: [[cuadro, x, y]] en px.
 */
export const mover = (tabla, x0, y0) => tabla.map(([n, x, y]) => ({ en: cuadro(n), x: r4(0.5 + (x - x0) / 1080), y: r4(0.5 + (y - y0) / 1920) }))

/**
 * «Radios en el tiempo» de una flor cuya capa empieza medio cuadro antes de `primero`: [[cuadro, radio en px,
 * desenfoque?]] → el tiempo desde que empieza la capa, el radio en altos del cuadro y, si se da, el desenfoque.
 */
export const radios = (tabla, primero) =>
  tabla.map(([n, r, d]) => `${r4((n - primero + 0.5) / 60)}:${r4(r / 1920)}${d === undefined ? '' : `:${d}`}`).join(' ')

/**
 * Claves que llevan una pieza (pintada con su «Centro» en `y0`) a otra altura cuadro a cuadro: [[cuadro, y en px,
 * opacidad?]]. Sin opacidad, la de la capa.
 */
export const correr = (tabla, y0) =>
  tabla.map(([n, y, opacidad]) => ({ en: cuadro(n), x: 0.5, y: r4(0.5 + (y - y0) / 1920), ...(opacidad === undefined ? {} : { opacidad }) }))

/** Una capa de la flor de luz con sus ajustes; sin «claves» que la corran, quieta. */
export function flor(R, nombre, { en, hasta, controles, claves, opacidad }) {
  return R.capa({
    tipo: 'pieza', pieza: 'propia', nombre, codigo: FLOR, en, hasta, controles, estela: 0,
    ...(opacidad === undefined ? {} : { opacidad }),
    ...(claves ? { claves, curva: 'constante', desenfoqueDeClaves: false } : {}),
  })
}
