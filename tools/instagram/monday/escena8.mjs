/**
 * Escena 8 de «Que el trabajo fluya» (23,408 → 25,008): la píldora vacía de «Quote» baja y crece mientras el mundo
 * oscuro se aleja y se funde en un fondo lavanda; dentro brotan el círculo verde de la cámara, «Status sync» y tres
 * caras. La flecha arrastra el círculo a la derecha: deja una pista de azul marino a carmesí, el círculo se vuelve
 * blanco con un teléfono colgado y asoma «Cancelled». Al soltarlo todo se encoge hacia el punto verde de monday, la
 * pista se recoge y el fondo pasa a gris claro (la escena 9 sigue con ese punto).
 *
 * Medido cuadro a cuadro a 60 por segundo (escena8.json). La píldora es la unidad: 1 = su alto, 0 = su centro, y mide
 * 4,268 de largo. Se dibuja a 160 píxeles por unidad con el centro en (639,5, 392) y su grupo la lleva a lo medido:
 *   P: [cuadro, alto, centro y] (el centro x es siempre 639,5);
 *   F: el final, desde el círculo: [cuadro, centro x e y del círculo, píxeles por unidad];
 *   K: el círculo (diámetro y x, en unidades); T: el borde izquierdo de la pista al recogerse; O: opacidades;
 *   C: el borde izquierdo de la C de «Cancelled»; flecha: punta, escala y giro; fondo: el color base y seis manchas
 *   [x, y, radio, color, opacidad en el centro y a 0,55 del radio] del cuadro 1450 con cómo se mueven
 *   [cuadro, dx, dy, escala, opacidad].
 */
import { readFileSync } from 'node:fs'
import { interfaz } from '../ui.mjs'
import { X, Y, A, F, r4 } from './comun.mjs'
import { T7 } from './escena7.mjs'
import { fondoGris } from './escena9.mjs'

const cuadro = (n) => r4(n / 60)
const M = JSON.parse(readFileSync(new URL('./escena8.json', import.meta.url), 'utf8'))
/** El final: el punto verde pasa a la escena 9. */
export const T8 = cuadro(1500.5)

/** Un valor de una tabla [cuadro, valor] en el cuadro n (en línea recta entre medidas; quieto fuera). */
function tabla(filas) {
  return (n) => {
    if (n <= filas[0][0]) return filas[0][1]
    for (let i = 1; i < filas.length; i++) {
      const [a, b] = [filas[i - 1], filas[i]]
      if (n <= b[0]) return a[1] + ((b[1] - a[1]) * (n - a[0])) / (b[0] - a[0])
    }
    return filas[filas.length - 1][1]
  }
}
/** Claves de opacidad propias de una capa. */
const opacidad = (filas) => filas.map(([n, o]) => [cuadro(n), { opacidad: o }, 'lineal'])

// ─────────────── La píldora y sus unidades ───────────────
const REF = 160
const CX = 639.5
const CY = 392
const LARGO = 4.268
/** El centro de cada extremo redondo de la píldora (donde está el círculo al principio y al final). */
const EXTREMO = 1.634
const BLANCA = '#fdfdfd'
/** Un punto de la píldora (u, v en unidades) en el mundo, y una caja en unidades. */
const en = (u, v = 0) => ({ x: X(CX + REF * u), y: Y(CY + REF * v) })
const caja = (w, h = w) => ({ ancho: A(REF * w), alto: A(REF * h) })
/** El espacio entre letras de los textos de la píldora (en em). */
const ESPACIADO = -0.02
/** El diámetro del círculo ya asentado (el blanco mide 86,3 con la píldora de 109,5). */
const CIRCULO = 0.79

const xCirculo = tabla(M.K.x)
const izqPista = tabla(M.T)
/** Lo que la pista sobresale de la píldora blanca por cada lado (píxeles a 160 por unidad). */
const MAS = 0.75
/** Un desenfoque medido en píxeles a 160 por unidad, como lo pide la aplicación (en altos del cuadro). */
const desenfoque = (filas) => filas.map(([n, px]) => [cuadro(n), r4(px / 720)])

/**
 * La pista: una píldora entera con el degradado quieto (de azul marino a carmesí), que una máscara redonda descubre
 * desde su borde izquierdo hasta medio alto más allá del centro del círculo. La capa se dibuja en el centro del cuadro a
 * 160 por unidad (ahí está su máscara: x = 640 + 160·u) y las claves la llevan a su sitio.
 */
function pista(g) {
  const cuadros = []
  for (let n = 1431; n <= 1495; n++) cuadros.push(n)
  const tramo = (n) => {
    const der = xCirculo(n) + 0.5
    return [Math.min(izqPista(n), der - 1), der]
  }
  const mascaraX = cuadros.map((n) => {
    const [i, d] = tramo(n)
    return [cuadro(n), r4((640 + (REF / 2) * (i + d)) / 1280)]
  })
  // Pasa un poco de la píldora (MAS píxeles a cada lado): si no, el borde suavizado de la blanca asomaría por debajo
  // como un filo claro.
  const mascaraAncho = cuadros.map((n) => {
    const [i, d] = tramo(n)
    return [cuadro(n), r4((REF * (d - i) + 2 * MAS) / 1280)]
  })
  g.forma('pista', {
    ...en(0), ancho: A(REF * LARGO + 2 * MAS), alto: A(REF + 2 * MAS), esquinas: 1, color: '#261b6a', color3: '#7a1943', color2: '#c41747', relleno: 'angulo', angulo: 0,
    mascara: { forma: 'rect', x: mascaraX[0][1], y: 0.5, ancho: mascaraAncho[0][1], alto: r4((REF + 2 * MAS) / 720), redondez: 100, difuminado: 0 },
    animar: { mascaraX, mascaraAncho },
    en: cuadro(1430.5), hasta: cuadro(1495), propio: opacidad(M.O.pista),
  })
}

/** La píldora con todo lo de dentro, en un grupo que baja, crece y al final se encoge hacia el punto verde. */
function pildora(R, ui) {
  const mov = [
    ...M.P.filter(([n]) => n < 1476).map(([n, h, cy]) => [cuadro(n), { dx: 0, dy: Y(cy - CY), escala: r4(h / REF) }, 'lineal']),
    ...M.F.map(([n, kx, ky, s]) => [cuadro(n), { dx: X(kx - EXTREMO * s - CX), dy: Y(ky - CY), escala: r4(s / REF) }, 'lineal']),
  ]
  const g = ui.grupo('Status sync', { en: T7, hasta: T8, ancla: [X(CX), Y(CY)], mov })
  // La píldora blanca: la pista la tapa entera antes de recogerse, y ya no vuelve.
  g.forma('píldora', { ...en(0), ...caja(LARGO, 1), esquinas: 1, color: BLANCA, hasta: cuadro(1477.5) })
  // «Status sync» y las tres caras aparecen con el círculo y se van al empezar a arrastrarlo: el texto sube un poco
  // enfocándose y luego resbala a la derecha; las caras crecen enfocándose, una tras otra, y se encogen al irse.
  // Poppins normal con las letras algo juntas (−0,02 em, como en el original); su tinta empieza en x = −0,997.
  const LETRA = 0.3208
  const S = M.sync
  g.texto('texto', 'Status sync', {
    izquierda: X(CX + REF * (-0.997 - 0.057 * LETRA)), y: Y(CY + REF * (0.1095 - 0.25 * LETRA)), letra: A(REF * LETRA), espaciado: ESPACIADO, color: '#201e29', fuente: F, peso: 400,
    en: cuadro(S[0][0]), hasta: cuadro(S[S.length - 1][0]),
    propio: S.map(([n, o, , du, dv]) => [cuadro(n), { opacidad: o, dx: X(REF * du), dy: Y(REF * dv) }, 'lineal']),
    propiedadClaves: { desenfoque: desenfoque(S.map(([n, , px]) => [n, px])) },
  })
  const caras = [['cara:c02', 1.167], ['cara:c11', 1.444], ['cara:c12', 1.72]]
  for (const [i, [foto, u]] of caras.entries()) {
    const c = M.caras[i]
    g.foto(`cara ${i + 1}`, foto, {
      ...en(u), d: A(REF * 0.299), borde: '#ffffff', grosor: A(2.5), en: cuadro(c[0][0]), hasta: cuadro(c[c.length - 1][0]),
      propio: c.map(([n, o, , k]) => [cuadro(n), { opacidad: o, escala: k }, 'lineal']),
      propiedadClaves: { desenfoque: desenfoque(c.map(([n, , px]) => [n, px])) },
    })
  }
  pista(g)
  // «Cancelled», blanco: solo se ve sobre la pista. Resbala un poco a la derecha mientras aparece.
  const LETRA_C = 0.3602
  const QUIETA = -1.53
  // La tinta de la C empieza 0,043 em a la derecha de su origen.
  const origen = (u) => u - 0.043 * LETRA_C
  g.texto('Cancelled', 'Cancelled', {
    izquierda: X(CX + REF * origen(QUIETA)), y: Y(CY + REF * (0.119 - 0.25 * LETRA_C)), letra: A(REF * LETRA_C), espaciado: ESPACIADO, color: BLANCA, fuente: F, peso: 400,
    en: cuadro(1443.5), hasta: cuadro(1483), propio: [...opacidad(M.O.cancelled), ...M.C.map(([n, u]) => [cuadro(n), { dx: X(REF * (u - QUIETA)) }, 'lineal'])],
  })
  // El círculo: brota verde con la cámara, la flecha lo arrastra y se vuelve blanco con el teléfono colgado; al final
  // el blanco se va y queda el verde de monday.
  const circulo = { forma: 'circle', ...en(-EXTREMO), ...caja(CIRCULO) }
  const crece = M.K.d.map(([n, d]) => [cuadro(n), { escala: r4(Math.max(0.001, d / CIRCULO)) }, 'lineal'])
  const desliza = M.K.x.map(([n, u]) => [cuadro(n), { dx: X(REF * (u + EXTREMO)) }, 'lineal'])
  g.forma('círculo verde', { ...circulo, color: '#3cd678', en: cuadro(1406.5), hasta: cuadro(1448), propio: [...crece, ...desliza] })
  g.icono('cámara', 'icon-video', { ...en(-EXTREMO), lado: A(REF * 0.372), grosor: A(REF * 0.0247), color: '#ffffff', en: cuadro(1406.5), hasta: cuadro(1447), propio: [...crece, ...desliza, ...opacidad(M.O['cámara'])] })
  g.forma('punto verde', { ...circulo, color: '#10c270', en: cuadro(1448), propio: desliza })
  g.forma('círculo blanco', { ...circulo, color: '#fafafc', en: cuadro(1443), propio: [...desliza, ...opacidad(M.O.blanco)] })
  // El teléfono colgado es el icono «colgar» de Material (escena8.json: colgar), relleno, un pelo por debajo del centro.
  const TELEFONO = 0.46
  g.forma('teléfono', {
    forma: 'free', contornos: M.colgar.contornos, ...en(-EXTREMO, 0.013), ...caja(TELEFONO, TELEFONO / M.colgar.proporcion), color: '#c41a46',
    en: cuadro(1446.5), hasta: cuadro(1487.5), propio: [...desliza, ...opacidad(M.O['teléfono'])],
  })
}

// ─────────────── El fondo ───────────────
/** Las manchas son enormes y se mueven: se dibujan a un cuarto y crecen ×4 (si no, el borde del cuadro las cortaría). */
const CUARTO = 4

function fondo(R, ui) {
  const { base, manchas, mov } = M.fondo
  // El lavanda se funde en línea recta sobre el mundo oscuro entre n1404 y n1424.
  const claves = [[1404, 0], [1424, 1]].map(([n, o]) => ({ en: cuadro(n), opacidad: o }))
  const FIN = cuadro(1495.5)
  R.compuesto('Fondo lavanda', () => {
    R.capa({ tipo: 'forma', nombre: 'Fondo lavanda: base', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: base, en: T7, hasta: FIN })
    const g = ui.grupo('Fondo lavanda', { en: T7, hasta: FIN })
    manchas.forEach(([x, y, r, color, a0, a3], k) => {
      const hex = (a) => color + Math.round(Math.min(1, a) * 255).toString(16).padStart(2, '0')
      const propio = mov[k].map(([n, dx, dy, s, o]) => [cuadro(n), { dx: X(dx), dy: Y(dy), escala: r4(s), opacidad: r4(Math.min(1, o)) }, 'lineal'])
      g.forma(`mancha ${k + 1}`, {
        forma: 'circle', x: X(x), y: Y(y), ancho: A((2 * r) / CUARTO), alto: A((2 * r) / CUARTO), escala: CUARTO,
        color: hex(a0), color3: hex(a3), color2: `${color}00`, relleno: 'radial', propio,
      })
    })
  }, { claves, curva: 'constante' })
  // El gris claro de la escena 9 (con su rejilla de puntos) lo tapa poco a poco.
  fondoGris(ui)
}

// ─────────────── La flecha ───────────────
/** La del original: negra, con la cabeza ancha y la cola corta, y el borde blanco por fuera (6,7 px a escala 1). */
function flecha(ui) {
  const { punta, escala, giro, forma, borde } = M.flecha
  ui.cursor('Flecha', punta.map(([n, x, y]) => [cuadro(n), X(x), Y(y), 'lineal']), {
    en: cuadro(1402.5), hasta: cuadro(1479.5), alto: A(Math.max(...forma.map(([, y]) => y))), forma, bordeFuera: A(borde),
    escalas: escala.map(([n, s]) => [cuadro(n), s, 'lineal']),
    giros: giro.map(([n, gr]) => [cuadro(n), gr, 'lineal']),
  })
}

export function escena8(R) {
  // Aquí todo va muy deprisa: se mira cada cuadro.
  const ui = interfaz(R, { estela: false, paso: 1 / 60 })
  fondo(R, ui)
  pildora(R, ui)
  flecha(ui)
  return T8
}
