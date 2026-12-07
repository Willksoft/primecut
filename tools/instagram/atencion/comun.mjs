/**
 * Lo común de «Atención» (DgiCZtVyj1s, 16:9 a 60 cuadros): medidas en píxeles de un cuadro de 1280×720 (X, Y, A),
 * el segundo de cada cuadro y las letras del video.
 */
import { readFileSync } from 'node:fs'

export { r4, X, Y, A } from '../monday/comun.mjs'

/** El segundo en que empieza el cuadro `n` (a 60 por segundo). */
export const cuadro = (n) => Math.round((n / 60) * 1e4) / 1e4

/** Las letras del video: una grotesca fina y estrecha (Inter Tight) y una monoespaciada (JetBrains Mono). */
export const SANS = 'web:inter-tight:latin:300-500:Inter Tight'
export const MONO = 'web:jetbrains-mono:latin:400-700:JetBrains Mono'

/** Una capa hecha con agent/utilidades/texto-a-forma.py (letras gigantes como forma). */
export const forma = (archivo) => JSON.parse(readFileSync(new URL(`./${archivo}.capa.json`, import.meta.url), 'utf8'))
/** Las capas de un fondo ajustado con agent/utilidades/ajustar-fondo.py (una base y sus luces). */
export const capas = (archivo) => JSON.parse(readFileSync(new URL(`./${archivo}.capas.json`, import.meta.url), 'utf8'))

/** El color que sigue la recta de c0 a c1 (t = 1 es c1; más allá, se prolonga). */
export function sigue(c0, c1, t) {
  const v = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2].map((i) => Math.round(Math.max(0, Math.min(255, v(c0, i) + (v(c1, i) - v(c0, i)) * t))).toString(16).padStart(2, '0')).join('')}`
}

/** Claves de un valor a lo largo de cuadros: [[cuadro, valor], ...] → [[segundo, valor], ...]. */
export const enSegundos = (pares) => pares.map(([n, v, ...resto]) => [cuadro(n), v, ...resto])

/**
 * Una cruz «+» fina (dos trazos), centrada en (x, y) en píxeles, de `lado` píxeles. `claves`: [[cuadro, {x?, y?, opacidad?}]].
 */
export function cruz(R, nombre, { x, y, lado = 9, grueso = 1.4, color = '#ffffff', en, hasta, opacidad = 1, claves }) {
  const capa = {
    tipo: 'forma', nombre, forma: 'free', vacia: true, grosor: Math.round((grueso / 720) * 1e5) / 1e5, color,
    contornos: [
      { puntos: [[-0.5, 0], [0.5, 0]], cerrada: false },
      { puntos: [[0, -0.5], [0, 0.5]], cerrada: false },
    ],
    ancho: Math.round((lado / 720) * 1e4) / 1e4, alto: Math.round((lado / 720) * 1e4) / 1e4,
    x: Math.round((x / 1280) * 1e4) / 1e4, y: Math.round((y / 720) * 1e4) / 1e4, en: cuadro(en), hasta: cuadro(hasta), opacidad,
  }
  if (claves) {
    capa.claves = claves.map(([n, k]) => ({
      en: cuadro(n), x: Math.round(((k.x ?? x) / 1280) * 1e4) / 1e4, y: Math.round(((k.y ?? y) / 720) * 1e4) / 1e4, opacidad: k.opacidad ?? opacidad,
    }))
    capa.curva = 'constante'
    capa.desenfoqueDeClaves = false
  }
  return R.capa(capa)
}
