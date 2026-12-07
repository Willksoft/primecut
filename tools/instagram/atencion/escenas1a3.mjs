/**
 * Escenas 1 a 3 de «Atención» (cuadros 0 a 125):
 *  1. «Every» gigante (Helvetica Neue Light, solo asoma «Eve») que se descubre de abajo arriba sobre negro: un velo
 *     negro en degradado que sube frenando; al final las letras suben un poco.
 *  2. «Every» y luego «Every day» que se enfocan (de negrita borrosa a fina nítida) entre cruces que se abren, sobre un
 *     «day» enorme, cursivo y borroso casi invisible y dos luces.
 *  3. Lo mismo sobre blanco con «Thousand» → «Thousand things».
 * Medido cuadro a cuadro (60 por segundo) en píxeles de 1280×720.
 */
import { cuadro, forma, capas, cruz, SANS, X, Y, A, r4 } from './comun.mjs'

/** Primer cuadro de las escenas 2, 3 y 4. */
export const T1 = cuadro(33)
export const T2 = cuadro(83)
export const T3 = cuadro(126)

/** Claves de una capa quieta en (x, y) que cambia de escala, opacidad y desenfoque: [[cuadro, escala, opacidad]]. */
const claves = (x, y, filas) => filas.map(([n, escala, opacidad]) => ({ en: cuadro(n), x, y, escala, opacidad }))

// ─────────────── Escena 1 ───────────────
function escena1(R) {
  const letras = forma('every')
  // Al final suben un poco, cada vez más deprisa (borde de abajo de la «E», en píxeles).
  const sube = [[0, 0], [20, 0], [22, -0.6], [24, -1.6], [26, -3.2], [28, -5.3], [30, -8.8], [32, -14.4], [33, -18.6]]
  R.capa({ ...letras, en: 0, hasta: T1, claves: sube.map(([n, dy]) => ({ en: cuadro(n), x: letras.x, y: r4(letras.y + dy / 720) })), curva: 'constante', desenfoqueDeClaves: false })
  // El velo: negro del todo hasta ARRIBA y transparente desde ABAJO; empieza 440 píxeles más abajo y sube frenando.
  const ARRIBA = 95
  const ABAJO = 480
  const baja = [[0, 440], [2, 287], [4, 222], [6, 177], [8, 140], [10, 110], [12, 85], [14, 66], [16, 50], [18, 36], [20, 27], [23, 18], [26, 10], [29, 5], [32, 0]]
  // Las dos capas se dibujan centradas (la aplicación pinta cada capa en un lienzo del tamaño del cuadro antes de
  // moverla: lo que no cabe en él se pierde) y sus claves las llevan a su sitio.
  const velo = (nombre, spec, yDe) =>
    R.capa({ tipo: 'forma', nombre, forma: 'rect', ancho: 2, x: 0.5, y: 0.5, ...spec, en: 0, hasta: T1, claves: baja.map(([n, d]) => ({ en: cuadro(n), x: 0.5, y: yDe(d) })), curva: 'constante', desenfoqueDeClaves: false })
  velo('Every gigante: velo', { alto: A(ABAJO - ARRIBA), color: '#000000ff', color2: '#00000000', relleno: 'degradado', angulo: 90 }, (d) => Y((ARRIBA + ABAJO) / 2 + d))
  // Lo de encima del degradado, negro del todo (700 píxeles: cabe en el cuadro y tapa hasta arriba al empezar).
  velo('Every gigante: velo arriba', { alto: A(700), color: '#000000' }, (d) => Y(ARRIBA + 2 - 350 + d))
}

// ─────────────── El «day» de fondo ───────────────
/**
 * El «day» enorme y borroso del fondo, calcado del cuadro 84 con agent/utilidades/calcar-forma.py (ninguna tipografía
 * lo encaja del todo): una forma libre del tamaño del cuadro, en su sitio. Se ve con un desenfoque de 0,0106.
 */
const dayDeFondo = () => forma('day')
const DESENFOQUE_DAY = 0.0106

/**
 * Un texto que se enfoca: entra en negrita y borroso y pasa a fino y nítido (dos capas que se cruzan). `fases`:
 * [[cuadro, escala, desenfoque de la negrita, opacidad de la fina]]; la negrita se apaga a la vez que la fina se enciende.
 */
function enfoca(R, nombre, texto, { x, base, letra, color, en, hasta, fases, colorClaves }) {
  const ALTO_MEDIO = 0.3
  const y = Y(base - ALTO_MEDIO * letra)
  const comun = { tipo: 'texto', texto, x: X(x), y, letra: A(letra), fuente: SANS, alineacion: 'centro', color, en: cuadro(en), hasta: cuadro(hasta), curva: 'constante', desenfoqueDeClaves: false }
  const fina = fases.map(([n, escala, , opacidad]) => [n, escala, opacidad])
  const negrita = fases.map(([n, escala, , opacidad]) => [n, escala, r4(1 - opacidad)])
  const borroso = fases.map(([n, , desenfoque]) => [cuadro(n), desenfoque])
  const extra = colorClaves ? { colorClaves: { color: colorClaves.map(([n, c]) => [cuadro(n), c]) } } : {}
  R.capa({ ...comun, nombre: `${nombre}: negrita`, peso: 600, claves: claves(X(x), y, negrita), propiedades: { desenfoque: fases[0][2] }, propiedadClaves: { desenfoque: borroso }, ...extra })
  R.capa({ ...comun, nombre: `${nombre}: fina`, peso: 300, claves: claves(X(x), y, fina), propiedades: { desenfoque: fases[0][2] }, propiedadClaves: { desenfoque: borroso }, ...extra })
}

// ─────────────── Escena 2 ───────────────
function escena2(R) {
  // Las luces del fondo (arriba a la derecha, abajo a la izquierda y el barrido blanco que lleva a la escena 3),
  // ajustadas al video con agent/utilidades/ajustar-fondo.py.
  const luces = capas('fondo2')
  R.compuesto('Every day: luces', () => luces.forEach((c) => R.capa({ ...c, en: T1, hasta: T2 })))
  const day = dayDeFondo()
  // Blanco casi transparente, algo más fuerte abajo (7 niveles arriba, 9 abajo); llega un poco grande y se asienta.
  R.capa({
    ...day, nombre: 'Every day: day de fondo', color: '#ffffff07', color3: '#ffffff08', color2: '#ffffff09', relleno: 'degradado', angulo: 90, en: T1, hasta: T2, propiedades: { desenfoque: DESENFOQUE_DAY },
    claves: [{ en: T1, x: day.x, y: day.y, escala: 1.08 }, { en: cuadro(45), x: day.x, y: day.y, escala: 1 }], curva: 'frena',
  })
  // Al final una luz blanca sube por las letras desde abajo (la misma forma con un degradado que se enciende).
  R.capa({
    ...day, nombre: 'Every day: luz en el day', color: '#ffffff00', color3: '#ffffff00', color2: '#ffffffff', relleno: 'degradado', angulo: 90, en: cuadro(70), hasta: T2, propiedades: { desenfoque: DESENFOQUE_DAY },
    claves: [[70, 0], [76, 0.05], [79, 0.15], [81, 0.45], [83, 0.8]].map(([n, o]) => ({ en: cuadro(n), x: day.x, y: day.y, opacidad: o })), curva: 'constante', desenfoqueDeClaves: false,
  })
  // «Every» llega grande y se asienta; a los 45 cuadros pasa a «Every day», que se enfoca hasta el 72.
  enfoca(R, 'Every', 'Every', {
    x: 640, base: 369.4, letra: 35.3, color: '#d8d8d8', en: 33, hasta: 45,
    fases: [[33, 1.24, 0.004, 0], [35, 1.12, 0.004, 0], [37, 1.05, 0.0035, 0], [39, 1.02, 0.0035, 0], [43, 1, 0.0035, 0], [45, 1, 0.0035, 0]],
  })
  enfoca(R, 'Every day', 'Every day', {
    x: 640, base: 369.4, letra: 35.3, color: '#eaeaea', en: 45, hasta: 83,
    fases: [[45, 1, 0.0035, 0], [52, 1, 0.003, 0.05], [58, 1, 0.002, 0.3], [64, 1, 0.001, 0.65], [72, 1, 0, 1], [83, 1, 0, 1]],
  })
  // Seis cruces: las de dentro se abren dos veces (al entrar «day» y al enfocarse); las demás aparecen y se quedan.
  const dentro = [[33, 133, 0.42], [44, 133, 0.42], [46, 146, 0.4], [54, 147, 0.4], [57, 187.5, 0.4], [66, 187.5, 0.52], [75, 187.5, 0.6], [81, 187.5, 0.78], [83, 187.5, 0.78]]
  for (const lado of [-1, 1]) {
    cruz(R, `Every day: cruz ${lado < 0 ? 'izquierda' : 'derecha'}`, { x: 640 + lado * 133, y: 360, en: 33, hasta: 83, claves: dentro.map(([n, d, o]) => [n, { x: 640 + lado * d, opacidad: o }]) })
    cruz(R, `Every day: cruz media ${lado < 0 ? 'izquierda' : 'derecha'}`, { x: 640 + lado * 345, y: 360, en: 45, hasta: 83, claves: [[45, { opacidad: 0 }], [50, { x: 640 + lado * 345, opacidad: 0.25 }], [58, { x: 640 + lado * 384, opacidad: 0.25 }], [83, { x: 640 + lado * 384, opacidad: 0.3 }]] })
    cruz(R, `Every day: cruz lejana ${lado < 0 ? 'izquierda' : 'derecha'}`, { x: 640 + lado * 593, y: 360, en: 45, hasta: 83, claves: [[45, { opacidad: 0 }], [50, { opacidad: 0.22 }], [83, { opacidad: 0.3 }]] })
  }
}

// ─────────────── Escena 3 ───────────────
function escena3(R) {
  R.capa({ tipo: 'forma', nombre: 'Thousand things: blanco', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#f8f8f9', en: T2, hasta: T3 })
  const luces = capas('fondo3')
  R.compuesto('Thousand things: luces', () => luces.forEach((c) => R.capa({ ...c, en: T2, hasta: T3 })))
  // Negro en degradado (40 niveles arriba, 15 abajo), quieto; se apaga del 84 al 105.
  const day = dayDeFondo()
  R.capa({
    ...day, nombre: 'Thousand things: day de fondo', color: '#00000028', color3: '#0000001c', color2: '#0000000f', relleno: 'degradado', angulo: 90, en: T2, hasta: T3, propiedades: { desenfoque: DESENFOQUE_DAY },
    claves: [[83, 1], [84, 1], [87, 0.6], [90, 0.38], [93, 0.27], [96, 0.17], [99, 0.08], [102, 0.02], [105, 0]].map(([n, o]) => ({ en: cuadro(n), x: day.x, y: day.y, opacidad: o })), curva: 'constante', desenfoqueDeClaves: false,
  })
  const gris = [[83, '#8a8a8a'], [96, '#5a5a5a'], [100, '#303030'], [106, '#151515']]
  enfoca(R, 'Thousand', 'Thousand', {
    x: 641, base: 371.7, letra: 44, color: '#8a8a8a', en: 83, hasta: 96, colorClaves: gris,
    fases: [[83, 0.89, 0.004, 0], [88, 0.92, 0.0035, 0], [93, 0.96, 0.003, 0], [96, 0.97, 0.003, 0]],
  })
  enfoca(R, 'Thousand things', 'Thousand things', {
    x: 641, base: 371.7, letra: 44, color: '#5a5a5a', en: 96, hasta: 126, colorClaves: gris,
    fases: [[96, 0.97, 0.003, 0.2], [98, 0.98, 0.002, 0.6], [100, 0.99, 0.001, 0.9], [102, 1, 0, 1], [126, 1, 0, 1]],
  })
  for (const lado of [-1, 1]) {
    cruz(R, `Thousand things: cruz ${lado < 0 ? 'izquierda' : 'derecha'}`, { x: 640 + lado * 250, y: 360, color: '#8c8c8c', en: 95, hasta: 126, claves: [[95, { opacidad: 0 }], [100, { opacidad: 0.5 }], [110, { opacidad: 0.75 }], [126, { opacidad: 0.75 }]] })
  }
}

export function escenas1a3(R) {
  escena1(R)
  escena2(R)
  escena3(R)
  return T3
}
