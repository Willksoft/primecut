/**
 * Escena 7 de «Que el trabajo fluya» (19,767 → 23,408): Greenfold Co., ya oscura, en el centro de tres aros de puntos;
 * de su aro de dentro cuelgan tres agentes trabajando («Quote», «Delivery» y «Samples», con su aro de carga) y una cara
 * gira alrededor de la tarjeta. La cámara se aleja, los aros rebotan uno tras otro y el borde morado de la tarjeta se
 * abre; luego, con barridos, la cámara se acerca a cada etiqueta, ya «Done». Al final la de «Quote» se vacía y queda la
 * píldora blanca que sigue en la escena 8.
 *
 * Todo vive en un mismo mundo, los píxeles del cuadro 1190 a 1280×720 (centro de los aros en 639,5, 360), que se queda
 * quieto al acabar el plano general; cada plano es una cámara sobre él: zoom 1 con un barrido a la izquierda, y luego
 * 2,535 sobre cada etiqueta. Medido cuadro a cuadro a 60 por segundo (escena7.json):
 *   A (n1186 a n1237): [cuadro, barrido, radio del aro de dentro, del de en medio, del de fuera, escala de las
 *      etiquetas, centro x e y de la tarjeta, su escala respecto a n1190, centro x e y de la cara, su diámetro];
 *   B, C y D: [cuadro, centro x e y de la etiqueta en pantalla, su escala] y, en D, la cara [x, y, escala].
 * Las etiquetas se dibujan en unidades del primer plano (n1370: 126 px de alto) y se encogen a las del mundo.
 */
import { readFileSync } from 'node:fs'
import { camara } from '../ui.mjs'
import { X, Y, A, F, r4 } from './comun.mjs'
import { dibuja, GREENFOLD, OSCURA } from './escena6.mjs'

const cuadro = (n) => r4(n / 60)
const M = JSON.parse(readFileSync(new URL('./escena7.json', import.meta.url), 'utf8'))
const T6 = cuadro(1185.5)
/** El final: la píldora vacía pasa a la escena 8. */
export const T7 = cuadro(1404.5)
/** El mundo oscuro (fondo, aros y cara) sigue bajo el lavanda de la escena 8 hasta que este lo tapa del todo. */
const FIN_OSCURO = cuadro(1424.5)
const CORTE_B = cuadro(1237.5)
const CORTE_C = cuadro(1275.5)
const CORTE_D = cuadro(1319.5)

// El mundo quieto es el del cuadro 1233 (el plano general ya casi no cambia).
const QUIETO = M.A.find(([n]) => n === 1233)
const [, , R0, R2, R3, K] = QUIETO
const TC = QUIETO[8]
const CX = 639.5
const CY = 360
/** Píxeles del mundo por unidad del primer plano (la etiqueta de n1190 es 0,5115 de la de n1370) y el zoom de los primeros planos. */
const U = r4(0.5115 * K)
const Z = r4(1 / U)
/** La tarjeta: su escala respecto a la de n1180 (en n1190 es 0,4387). */
const ESCALA_TARJETA = 0.4387
/**
 * En los primeros planos los aros, y los nodos que cuelgan del de dentro, son un 3,9 % mayores que en el plano general
 * (los puntos del aro de dentro, pasados al mundo, quedan a 235,6 en vez de 226,7); la tarjeta y las etiquetas no cambian.
 */
const AMPLIA = 1.0394
const R0_CERCA = r4(R0 * AMPLIA)

const enAro = (grados, r) => [CX + r * Math.cos((grados * Math.PI) / 180), CY + r * Math.sin((grados * Math.PI) / 180)]

// ─────────────── La cámara: barrido del plano general y los tres primeros planos ───────────────
const claveCam = (n, x, y, z) => [cuadro(n), X(x), Y(y), r4(z), 'lineal']
/** Una etiqueta (su centro en el mundo) que se ve en (sx, sy) de la pantalla con zoom z: dónde mira la cámara. */
const mira = (n, [wx, wy], sx, sy, z) => claveCam(n, wx - (sx - 640) / z, wy - (sy - 360) / z, z)
const centroEtiqueta = (grados, abajo, radio) => {
  const [nx, ny] = enAro(grados, radio)
  return [nx, ny + (abajo ? 116.5 : -116.5) * U]
}
const DELIVERY = centroEtiqueta(150, true, R0_CERCA)
const SAMPLES = centroEtiqueta(30, true, R0_CERCA)
const QUOTE = centroEtiqueta(-90, false, R0_CERCA)
const ultima = (lista) => lista[lista.length - 1]
const clavesCam = [
  ...M.A.map(([n, dx]) => claveCam(n, 640 - dx, 360, 1)),
  [r4(CORTE_B - 0.0005), ...claveCam(1237, 640 - ultima(M.A)[1], 360, 1).slice(1)],
  ...M.B.map(([n, x, y, s]) => mira(n, DELIVERY, x, y, Z * s)),
  [r4(CORTE_C - 0.0005), ...mira(1275, DELIVERY, ultima(M.B)[1], ultima(M.B)[2], Z * ultima(M.B)[3]).slice(1)],
  ...M.C.map(([n, x, y, s]) => mira(n, SAMPLES, x, y, Z * s)),
  [r4(CORTE_D - 0.0005), ...mira(1319, SAMPLES, ultima(M.C)[1], ultima(M.C)[2], Z * ultima(M.C)[3]).slice(1)],
  ...M.D.map(([n, x, y, s]) => mira(n, QUOTE, x, y, Z * s)),
]
/**
 * Mientras se funde el lavanda de la escena 8, la cámara se aleja despacio alrededor del punto (620, 311) de la
 * pantalla, que no se mueve: su zoom es 1 − 0,00264·d − 0,00012·d² del de n1404 (d, los cuadros desde entonces).
 */
function aleja() {
  const antes = camara(clavesCam).at(cuadro(1404))
  const [fx, fy] = [X(620) - 0.5, Y(311) - 0.5]
  const [mx, my] = [antes.cx + fx / antes.z, antes.cy + fy / antes.z]
  const claves = []
  for (let n = 1405; n <= 1426; n++) {
    const d = n - 1404
    const z = antes.z * (1 - 0.00264 * d - 0.00012 * d * d)
    claves.push([cuadro(n), r4(mx - fx / z), r4(my - fy / z), r4(z), 'lineal'])
  }
  return claves
}
/** La cámara de la escena (la exportan las medidas de los aros en los primeros planos). */
export const cam7 = camara([...clavesCam, ...aleja()])
/** El zoom de la cámara en un cuadro de D (para pasar la cara de la pantalla al mundo). */
const enMundoD = (n, sx, sy) => {
  const fila = M.D.find(([m]) => m === n)
  const z = Z * fila[3]
  const [, cx, cy] = mira(n, QUOTE, fila[1], fila[2], z)
  return [cx * 1280 + (sx - 640) / z, cy * 720 + (sy - 360) / z, z]
}

// ─────────────── Las etiquetas ───────────────
const ALTO = 126
const LETRA = 47
const LETRA_ESTADO = 37.3
const BLANCA = '#fdfdfd'
const TINTA = '#16151f'
const ESTADOS = {
  Working: { fondo: '#fbeedb', tinta: '#93561a' },
  Done: { fondo: '#dbf6e5', tinta: '#12965f' },
}
const NODOS = {
  Working: { halo: '#4c3e43', centro: '#ffffff' },
  Done: { halo: '#0d4f37', centro: '#0de075' },
}

/**
 * Una etiqueta de agente en el mundo: la píldora blanca con su punta hacia el nodo, la baldosa con el icono, el nombre y
 * el estado («Working» con su aro de carga o «Done» con su sello verde), y el nodo del aro. Las medidas van en unidades
 * del primer plano (126 de alto) alrededor del centro de la etiqueta; el grupo la lleva por el plano general (el nodo
 * sigue al aro y la etiqueta se encoge) y la deja quieta después. `apaga`: [cuadro, parte] desde los que se vacía.
 * `cerca`: la de los primeros planos, quieta en el aro ampliado.
 */
function etiqueta(R, ui, { nombre, grados, icono, baldosa, colorIcono, abajo, estado, en, hasta, apaga, cerca }) {
  const radio = cerca ? R0_CERCA : R0
  const [ncx, ncy] = enAro(grados, radio)
  const [ecx, ecy] = centroEtiqueta(grados, abajo, radio)
  const signo = abajo ? 1 : -1
  // El nodo sigue al aro de dentro y la etiqueta se encoge con él durante el plano general; desde n1233 todo queda quieto.
  const mov = cerca
    ? []
    : M.A.map(([n, , r0, , , k]) => {
        const [x, y] = enAro(grados, n >= 1233 ? R0 : r0)
        return [cuadro(n), { dx: X(x - ncx), dy: Y(y - ncy), escala: n >= 1233 ? 1 : r4(k / K) }, 'lineal']
      })
  const g = ui.grupo(`${nombre} · ${estado}`, { en, hasta, cam: cam7, ancla: [X(ncx), Y(ncy)], mov })
  const en_ = (x, y) => ({ x: X(ecx + x * U), y: Y(ecy + y * U) })
  const caja = (w, h) => ({ ancho: A(w * U), alto: A(h * U) })
  /** Se apaga con sus claves [cuadro, opacidad] (el final de la escena 7). */
  const fuera = (parte) => {
    const claves = apaga?.[parte]
    return claves ? { propio: claves.map(([n, o]) => [cuadro(n), { opacidad: o }, 'lineal']) } : {}
  }
  const anchoNombre = ui.anchoTexto(nombre, LETRA / 720, 'poppins-500') * 720
  const anchoEstado = ui.anchoTexto(estado, LETRA_ESTADO / 720, 'poppins-500') * 720
  const pastilla = 22 + 40 + 24 + anchoEstado + 22.5
  const ancho = 22 + 85 + 31 + anchoNombre + 34 + pastilla + 22
  const izq = -ancho / 2
  // El nodo: su halo y el punto, a 116,5 del centro de la etiqueta.
  const nodo = NODOS[estado]
  g.forma('nodo: halo', { forma: 'circle', ...en_(0, signo * -116.5), ...caja(62, 62), color: nodo.halo, ...fuera('nodo') })
  g.forma('nodo', { forma: 'circle', ...en_(0, signo * -116.5), ...caja(30, 30), color: nodo.centro, ...fuera('nodo') })
  // La punta, del lado del nodo (pasa medio píxel bajo la píldora).
  g.forma('punta', { forma: 'triangle', ...en_(0, signo * -(63 + 9)), ...caja(38, 19), color: BLANCA, ...(abajo ? {} : { giro: 180 }), ...fuera('punta') })
  g.forma('píldora', { ...en_(0, 0), ...caja(ancho, ALTO), esquinas: r4(36 / 63), color: BLANCA })
  g.forma('baldosa', { ...en_(izq + 22 + 42.5, 0), ...caja(85, 85), esquinas: 0.45, color: baldosa, ...fuera('baldosa') })
  g.icono('icono', icono, { ...en_(izq + 22 + 42.5, 0), lado: A(40 * U), color: colorIcono, ...fuera('icono') })
  g.texto('nombre', nombre, { izquierda: X(ecx + (izq + 138) * U), y: Y(ecy + (17 - 0.25 * LETRA) * U), letra: A(LETRA * U), color: TINTA, fuente: F, peso: 500, ...fuera('nombre') })
  const pIzq = ancho / 2 - 22 - pastilla
  const e = ESTADOS[estado]
  g.forma('estado', { ...en_(pIzq + pastilla / 2, 0), ...caja(pastilla, 82), esquinas: r4(22 / 41), color: e.fondo, ...fuera('estado') })
  const [ix, iy] = [pIzq + 42, 0]
  if (estado === 'Working') {
    // El aro de carga: el círculo claro y un tercio más oscuro que gira 8° por cuadro.
    g.forma('carga: aro', { forma: 'circle', ...en_(ix, iy), ...caja(34, 34), vacia: true, grosor: A(5 * U), color: '#f5d9ae', ...fuera('estado') })
    g.forma('carga', {
      forma: 'circle', ...en_(ix, iy), ...caja(34, 34), vacia: true, grosor: A(5 * U), color: '#d28d30', valores: { recorteFin: 0.34 },
      animar: { giroForma: [[en, 0], [hasta, r4(480 * (hasta - en))]] }, ...fuera('estado'),
    })
  } else {
    // El sello verde de 16 ondas suaves (el de «verificado») con su visto blanco y grueso.
    g.forma('sello', { forma: 'p-sello-16-3', ...en_(ix, iy), ...caja(42, 42), color: '#0ee075', ...fuera('sello') })
    g.icono('visto', 'icon-check', { ...en_(ix, iy + 1), lado: A(30 * U), grosor: A(4.7 * U), color: '#ffffff', ...fuera('sello') })
  }
  g.texto('estado: texto', estado, { izquierda: X(ecx + (pIzq + 86) * U), y: Y(ecy + (14 - 0.25 * LETRA_ESTADO) * U), letra: A(LETRA_ESTADO * U), color: e.tinta, fuente: F, peso: 500, ...fuera('texto estado') })
  return g
}

/** Los tres agentes, trabajando hasta el primer barrido y hechos después (cada uno en su clip compuesto). */
function agentes(R, ui) {
  const lista = [
    { nombre: 'Quote', grados: -90, icono: 'icon-file-text', baldosa: '#e0e9fd', colorIcono: '#2d6fd9', abajo: false },
    { nombre: 'Delivery', grados: 150, icono: 'icon-truck', baldosa: '#fcdeeb', colorIcono: '#cf2157', abajo: true },
    { nombre: 'Samples', grados: 30, icono: 'icon-box', baldosa: '#ede1fa', colorIcono: '#6215c6', abajo: true },
  ]
  // Al final, «Quote» se vacía en cuatro cuadros (medido en el original): primero el nombre, luego la baldosa, el nodo y
  // la punta, después el fondo del estado y su sello, y por último «Done»; en n1400 solo queda la píldora blanca.
  const APAGA = {
    nombre: [[1396, 1], [1397, 0.5], [1398, 0]],
    baldosa: [[1396.3, 1], [1397, 0.75], [1398, 0.3], [1399, 0.12], [1400, 0]],
    icono: [[1396.5, 1], [1397, 0.9], [1398, 0.55], [1399, 0.3], [1400, 0]],
    nodo: [[1396.5, 1], [1397, 0.9], [1398, 0.55], [1399, 0.25], [1400, 0]],
    punta: [[1396.5, 1], [1397, 0.5], [1398, 0.45], [1399, 0.35], [1400, 0]],
    estado: [[1397.2, 1], [1398, 0.35], [1399, 0.12], [1400, 0]],
    sello: [[1397.3, 1], [1398, 0.7], [1399, 0.3], [1400, 0]],
    'texto estado': [[1398.4, 1], [1399, 0.9], [1399.6, 0]],
  }
  for (const a of lista) {
    R.compuesto(`Agente ${a.nombre}`, () => {
      etiqueta(R, ui, { ...a, estado: 'Working', en: T6, hasta: CORTE_B })
      etiqueta(R, ui, { ...a, estado: 'Done', en: CORTE_B, hasta: T7, cerca: true, apaga: a.nombre === 'Quote' ? APAGA : undefined })
    })
  }
}

// ─────────────── Los aros ───────────────
/** Los puntos sueltos de cada aro (grados; 0 a la derecha y hacia abajo positivo): no giran. */
const PUNTOS = { 'en medio': [75, -159.9, -40.1, -108], fuera: [160.1, -15.1, -132] }

/**
 * Los puntos de los aros van cada 6,6 píxeles del mundo (17,3 en los primeros planos). Con largo 0 cada raya es un punto
 * del grueso del borde, y el hueco va en veces ese grueso. Grosor y opacidad de los puntos de cada aro, medidos: cuanto
 * más fuera, más finos y tenues.
 */
const PASO_PUNTOS = 6.59
const ARO = { centro: [1.4, 0.81], dentro: [1.45, 0.97], 'en medio': [1.25, 0.9], fuera: [1.1, 0.72] }
/** Los radios tenues: diez rayas de puntos (cada 7 píxeles) desde detrás de la tarjeta hasta el aro de fuera. */
const RADIOS = [8, 62, 98, 122.1, 188, 212, 238, 262, 298, 342]
const RADIO_DESDE = 60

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

/**
 * Cada aro rebota a su tiempo en el plano general (su escala es su radio medido entre el del mundo quieto) y en los
 * primeros planos va como en el original, cuadro a cuadro (escena7.json, «cerca»: [cuadro, escala respecto a la mía,
 * desvío del centro en pantalla]): crece despacio alrededor de la etiqueta, y en los barridos se queda atrás. El de
 * dentro de todo («centro») no está en A: su radio va en «centro»; en el plano de «Quote» casi no se ve y sigue al de
 * dentro. El de fuera, como el de en medio.
 */
function movAro(nombre, radio, columna) {
  const radioCentro = tabla(M.centro)
  const general = M.A.map((fila) => {
    const r = nombre === 'centro' ? radioCentro(fila[0]) : fila[columna]
    return [cuadro(fila[0]), { escala: fila[0] >= 1233 ? 1 : r4(r / radio), dx: 0, dy: 0 }, 'lineal']
  })
  const fuente = nombre === 'centro' ? [...M.cerca.centro, ...M.cerca.dentro.filter(([n]) => n >= 1320)] : nombre === 'fuera' ? M.cerca['en medio'] : M.cerca[nombre]
  const cerca = fuente.map(([n, f, dx, dy]) => {
    const { z } = cam7.at(cuadro(n))
    return [cuadro(n), { escala: r4(AMPLIA * f), dx: X(dx / z), dy: Y(dy / z) }, 'lineal']
  })
  return [...general, [r4(CORTE_B - 0.001), { escala: 1, dx: 0, dy: 0 }, 'lineal'], ...cerca]
}

function aros(R, ui) {
  R.compuesto('Aros', () => {
    const datos = [['centro', r4(M.centro.at(-1)[1]), 0], ['dentro', R0, 2], ['en medio', R2, 3], ['fuera', R3, 4]]
    for (const [nombre, radio, columna] of datos) {
      const [grosor, opacidad] = ARO[nombre]
      const g = ui.grupo(`Aro ${nombre}`, { en: T6, hasta: FIN_OSCURO, cam: cam7, ancla: [X(CX), Y(CY)], mov: movAro(nombre, radio, columna) })
      g.forma('aro', { forma: 'circle', x: X(CX), y: Y(CY), ancho: A(2 * radio), alto: A(2 * radio), vacia: true, grosor: A(grosor), color: '#cdc8de', opacidad, valores: { rayaLargo: 0, rayaHueco: r4(PASO_PUNTOS / grosor) } })
      for (const [i, grados] of (PUNTOS[nombre] ?? []).entries()) {
        const [px, py] = enAro(grados, radio)
        g.forma(`punto ${i + 1}`, { forma: 'circle', x: X(px), y: Y(py), ancho: A(6), alto: A(6), color: '#cbc6d8' })
      }
      if (nombre !== 'fuera') continue
      // Los radios llegan al aro de fuera y van con él.
      for (const [i, grados] of RADIOS.entries()) {
        const [x1, y1] = enAro(grados, RADIO_DESDE)
        const [x2, y2] = enAro(grados, radio)
        const [w, h] = [Math.max(1, Math.abs(x2 - x1)), Math.max(1, Math.abs(y2 - y1))]
        const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2]
        const punto = (x, y) => [r4(Math.abs(x2 - x1) < 1 ? 0 : (x - mx) / w), r4(Math.abs(y2 - y1) < 1 ? 0 : (y - my) / h)]
        g.forma(`radio ${i + 1}`, {
          forma: 'free', contornos: [{ puntos: [punto(x1, y1), punto(x2, y2)], cerrada: false }], x: X(mx), y: Y(my), ancho: A(w), alto: A(h),
          vacia: true, grosor: A(1.1), color: '#cdc8de', opacidad: 0.215, valores: { rayaLargo: 0, rayaHueco: r4(7 / 1.1) },
        })
      }
    }
  })
}

// ─────────────── La tarjeta oscura con su borde ───────────────
/** El borde morado se abre desde la tarjeta (separación en píxeles de n1180) y se enciende en cuatro cuadros. */
const SEPARA = [[1193, 4], [1196, 6], [1198, 10], [1200, 12], [1202, 14.5], [1204, 18], [1206, 20.5], [1208, 23], [1210, 25], [1212, 26.5], [1216, 27.5]]
const ENCIENDE = [[1193, 0], [1194, 0.6], [1196, 0.85], [1198, 1]]

function topMatchQuieto(L) {
  L.forma('Top match', { ...L.en(107, 51), ...L.caja(152, 40), esquinas: 1, color: '#16dd76' })
  L.forma('Top match: visto', { forma: 'icon-check', ...L.en(53, 51), ...L.caja(17, 17), color: '#ffffff' })
  L.texto('Top match: texto', 'Top match', { izq: 68.5, base: 56.8, letra: 18.3, peso: 500, color: '#ffffff' })
}

function borde(L) {
  const [w, h, r] = [495, 637, 36.6]
  const ancho = SEPARA.map(([n, s]) => [cuadro(n), A(w + 2 * s)])
  const alto = SEPARA.map(([n, s]) => [cuadro(n), A(h + 2 * s)])
  const esquinas = SEPARA.map(([n, s]) => [cuadro(n), r4((r + s) / ((w + 2 * s) / 2))])
  L.forma('borde', {
    ...L.en(w / 2, h / 2), ...L.caja(w + 8, h + 8), vacia: true, grosor: A(7.5), color: '#7a52e8', color2: '#c24fe0', en: cuadro(1193),
    animar: { ancho, alto, esquinas }, propio: ENCIENDE.map(([n, o]) => [cuadro(n), { opacidad: o }, 'lineal']),
  })
}

function tarjeta(R, ui) {
  // Su centro y escala en el mundo (lo medido en pantalla, sin el barrido) y, desde n1237, quieta.
  const fin = M.A.find(([n]) => n === 1233)
  const quieta = [r4(fin[6] - fin[1]), r4(fin[7]), r4(ESCALA_TARJETA * TC), 1, 0]
  const pista = M.A.map(([n, dx, , , , , tx, ty, c]) => (n >= 1233 ? [n, ...quieta] : [n, r4(tx - dx), r4(ty), r4(ESCALA_TARJETA * c), 1, 0]))
  R.compuesto('Greenfold Co. (oscura)', () => dibuja(ui, { ...GREENFOLD, nombre: 'Greenfold Co.', pista, tema: OSCURA, hasta: T7, cam: cam7, mas: (L) => (topMatchQuieto(L), borde(L)) }))
}

// ─────────────── La cara que gira alrededor de la tarjeta ───────────────
const CARA = 'cara:c05'

function cara(R, ui) {
  // Plano general: la cara pasa por detrás del borde derecho de la tarjeta y baja por su lado (en el mundo, sin el barrido).
  const d0 = 48
  const [x0, y0] = [M.A[0][9] - M.A[0][1], M.A[0][10]]
  const movA = M.A.map(([n, dx, , , , , , , , ax, ay, ad]) => [cuadro(n), { dx: X(ax - dx - x0), dy: Y(ay - y0), escala: r4(ad / d0) }, 'lineal'])
  const a = ui.grupo('Cara', { en: T6, hasta: CORTE_B, cam: cam7, ancla: [X(x0), Y(y0)], mov: movA })
  a.foto('foto', CARA, { x: X(x0), y: Y(y0), d: A(d0), borde: '#ffffff', grosor: A(2.5) })
  // Primer plano de «Quote»: la cara asoma por debajo, sobre la tarjeta.
  const filas = M.D.filter((f) => f.length > 4)
  const enMundo = filas.map(([n, , , , sx, sy, s]) => [n, ...enMundoD(n, sx, sy), s])
  const [, wx0, wy0] = enMundo[0]
  const movD = enMundo.map(([n, wx, wy, z, s]) => [cuadro(n), { dx: X(wx - wx0), dy: Y(wy - wy0), escala: r4((124 * s) / z / d0) }, 'lineal'])
  const d = ui.grupo('Cara', { en: CORTE_D, hasta: FIN_OSCURO, cam: cam7, ancla: [X(wx0), Y(wy0)], mov: movD })
  d.foto('foto', CARA, { x: X(wx0), y: Y(wy0), d: A(d0), borde: '#ffffff', grosor: A(2.5) })
}

// ─────────────── El fondo y los barridos ───────────────
/**
 * Un brillo desenfocado que la cámara amplía: la capa se desenfoca a tamaño de cuadro y luego crece, así que lo que el
 * desenfoque deja fuera del cuadro se perdería y se vería un corte. Se dibuja un tercio de grande y crece ×3: su
 * desenfoque cabe entero y se ve igual.
 */
function brillo(g, parte, { x, y, ancho, alto, desenfoque, ...resto }) {
  const F3 = 3
  g.forma(parte, { forma: 'circle', x: X(x), y: Y(y), ancho: A(ancho / F3), alto: A(alto / F3), escala: F3, propiedades: { desenfoque: r4(desenfoque / F3 / 720) }, ...resto })
}

function fondo(R, ui) {
  R.capa({ tipo: 'forma', nombre: 'Fondo oscuro', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#0a0a10', en: T6, hasta: FIN_OSCURO })
  const g = ui.grupo('Fondo: brillo', { en: T6, hasta: FIN_OSCURO, cam: cam7 })
  brillo(g, 'violeta', { x: 640, y: 380, ancho: 600, alto: 580, desenfoque: 125, color: '#2f2656' })
  brillo(g, 'magenta', { x: 640, y: 600, ancho: 380, alto: 300, desenfoque: 110, color: '#3a1a44', opacidad: 0.7 })
}

/** El arrastre de los barridos: «Movido de lado» o «en vertical» con su fuerza en cada cuadro (píxeles a 720 / 86,4). */
function barridos(R) {
  const arrastre = (nombre, efecto, puntos) =>
    R.capa({
      tipo: 'ajuste', nombre, en: cuadro(puntos[0][0] - 0.5), hasta: cuadro(ultima(puntos)[0] + 0.5),
      efectos: [{ efecto, fuerza: 0 }], animar: { [`fuerza:${efecto}`]: puntos.map(([n, px]) => [cuadro(n), r4(px / 86.4)]) },
    })
  arrastre('Barrido a Delivery', 'a-moved', [[1231, 0], [1233, 3], [1235, 6], [1237, 9], [1238, 9], [1240, 6], [1242, 2], [1244, 0]])
  arrastre('Barrido a Samples', 'a-moved', [[1269, 0], [1271, 3], [1273, 7], [1275, 9], [1276, 9], [1278, 6], [1280, 2], [1282, 0]])
  // El de «Quote» es suave: la etiqueta apenas se emborrona (borde de 4 a 6 píxeles entre n1317 y n1321).
  arrastre('Barrido a Quote', 'a-movedup', [[1312, 0], [1315, 2], [1317, 3.5], [1319, 5.5], [1320, 5.5], [1322, 3], [1324, 1], [1326, 0]])
}

export function escena7(R, ui) {
  fondo(R, ui)
  aros(R, ui)
  cara(R, ui)
  tarjeta(R, ui)
  agentes(R, ui)
  barridos(R)
  return T7
}
