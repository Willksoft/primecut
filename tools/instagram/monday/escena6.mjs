/**
 * Escena 6 de «Que el trabajo fluya» (17,39 → 19,758): sobre el fondo acanalado, que se desenfoca, pasan de derecha a
 * izquierda cuatro tarjetas de proveedores como en un carrusel: Cubeform, Peakwrap, Greenfold Co. y Ringloop. La del
 * centro va delante, más grande y opaca; las de los lados, más pequeñas y medio transparentes. Greenfold se queda en el
 * centro con «Top match» y al final se encoge de golpe hacia la escena 7.
 *
 * Medido cuadro a cuadro a 60 por segundo (escena6.json, [cuadro, centro x, centro y, escala, opacidad, desenfoque]):
 * el centro y la escala de cada tarjeta, seguida con su propia imagen; su opacidad, contra el fondo ajustado; el
 * desenfoque al entrar, por lo ancho de su borde; y por fuera de lo seguido, su borde al entrar y al salir. Cada tarjeta
 * se dibuja en los píxeles de su cuadro de plantilla (Cubeform n1080, Peakwrap n1104, Greenfold n1180, Ringloop n1184).
 *
 * Cada tarjeta va en un clip compuesto que lleva su opacidad: se funde entera, como una sola imagen. El cuerpo blanco
 * lleva además un hueco donde va la foto, por si alguien la saca del compuesto.
 */
import { readFileSync } from 'node:fs'
import { X, Y, A, F, r4 } from './comun.mjs'
import { fotoCubeform, fotoGreenfold, fotoPeakwrap, fotoRingloop, redondo } from './escena6-fotos.mjs'

/** El segundo de un cuadro de 60. */
const cuadro = (n) => r4(n / 60)
/** El corte a la escena 7. */
export const T6 = cuadro(1185.5)

const PISTAS = JSON.parse(readFileSync(new URL('./escena6.json', import.meta.url), 'utf8'))
const BLANCO = '#fdfdfe'
const TINTA = '#1d1c25'
const GRIS = '#97959f'
const VALOR = '#2b2a33'
const ESTRELLA = '#f4c22b'
/** Los colores de una tarjeta: la clara del carrusel y la oscura de la escena 7. */
export const CLARA = { cuerpo: BLANCO, tinta: TINTA, gris: GRIS, valor: VALOR, insignia: '#fbfbfe' }
export const OSCURA = { cuerpo: '#1a1729', tinta: '#fbfbfd', gris: '#8e8a9d', valor: '#eeecf6', insignia: '#241f38' }
/** Un color de texto de la tarjeta clara pasado a otro tema. */
const enTema = (color, tema) => (color === GRIS ? tema.gris : color === VALOR ? tema.valor : color === undefined || color === TINTA ? tema.tinta : color)

/**
 * El lienzo de una tarjeta: dibuja en sus píxeles de plantilla (`ox`, `oy`, la esquina de arriba a la izquierda en el
 * cuadro) con lo que lleven todas sus capas (`extra`: el desenfoque al entrar, que acaba en `finBorroso`; lo que
 * aparece después no lo lleva).
 */
function lienzo(g, ox, oy, extra, finBorroso) {
  const con = (spec) => (spec.en !== undefined && spec.en >= finBorroso ? spec : { ...extra, ...spec })
  const en = (x, y) => ({ x: X(ox + x), y: Y(oy + y) })
  const caja = (w, h) => ({ ancho: A(w), alto: A(h) })
  const forma = (parte, spec) => g.forma(parte, con(spec))
  /** Una figura de uno o varios contornos en píxeles: se mete en su caja con los tiradores y el trazo dentro. */
  const figura = (parte, contornos, { grosor = 0, ...op } = {}) => {
    const xs = []
    const ys = []
    for (const c of contornos)
      c.puntos.forEach(([x, y], i) => {
        const t = c.tiradores?.[i]
        xs.push(x, ...(t ? [x + t[0], x + t[2]] : []))
        ys.push(y, ...(t ? [y + t[1], y + t[3]] : []))
      })
    const m = grosor / 2 + 0.5
    const [x0, x1, y0, y1] = [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...ys) - m, Math.max(...ys) + m]
    const [w, h, cx, cy] = [x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2]
    const uno = (c) => ({
      puntos: c.puntos.map(([x, y]) => [r4((x - cx) / w), r4((y - cy) / h)]),
      ...(c.tiradores ? { tiradores: c.tiradores.map((t) => (t ? [r4(t[0] / w), r4(t[1] / h), r4(t[2] / w), r4(t[3] / h)] : null)) } : {}),
      cerrada: c.cerrada !== false,
    })
    // Con un solo contorno van sus puntos tal cual (se editan con la pluma); con varios, «contornos».
    const dibujo = contornos.length === 1 ? uno(contornos[0]) : { contornos: contornos.map(uno) }
    return forma(parte, { forma: 'free', ...dibujo, suave: false, ...en(cx, cy), ...caja(w, h), ...(grosor ? { grosor: A(grosor) } : {}), ...op })
  }
  const poligono = (parte, puntos, op = {}) => figura(parte, [{ puntos, cerrada: true }], op)
  const elipse = (parte, cx, cy, rx, ry, op = {}) => forma(parte, { forma: 'circle', ...en(cx, cy), ...caja(2 * rx, 2 * ry), ...op })
  /** Un texto por su línea de base (`base`) y su borde izquierdo (`izq`) o derecho (`der`). */
  const texto = (parte, t, { izq, der, base, letra, peso = 400, color = TINTA, ...op }) =>
    g.texto(parte, t, con({ ...(der !== undefined ? { derecha: X(ox + der) } : { izquierda: X(ox + izq) }), y: Y(oy + base - 0.25 * letra), letra: A(letra), color, fuente: F, peso, ...op }))
  const foto = (parte, archivo, x, y, d, op = {}) => g.foto(parte, archivo, con({ ...en(x, y), d: A(d), ...op }))
  return { en, caja, forma, figura, poligono, elipse, texto, foto }
}

/**
 * Una tarjeta con su movimiento medido: el cuerpo blanco con el hueco de la foto, la ventana de la foto (con su color
 * de fondo; se le puede poner una foto propia), el dibujo del producto, la insignia de arriba a la derecha, la cara, el
 * nombre, el país y la valoración; `d.mas(L)` le añade lo que lleve de más. Va entera en un clip compuesto con su nombre
 * (sus capas no gastan pistas del proyecto).
 */
function tarjeta(R, ui, d) {
  // La opacidad va en el compuesto: la tarjeta se funde entera, como en el video (si no, la foto se vería más opaca
  // que el cuerpo blanco, por ir una capa encima de otra).
  const claves = PISTAS[d.clave].map(([n, , , , opacidad]) => ({ en: cuadro(n), opacidad }))
  return R.compuesto(d.nombre, () => dibuja(ui, d), { claves, curva: 'constante' })
}

export function dibuja(ui, d) {
  const pista = d.pista ?? PISTAS[d.clave]
  const tema = d.tema ?? CLARA
  const [ox, oy, w, h] = d.caja
  const ancla = [ox + w / 2, oy + h / 2]
  const mov = pista.map(([n, cx, cy, s]) => [cuadro(n), { dx: X(cx - ancla[0]), dy: Y(cy - ancla[1]), escala: s }, 'lineal'])
  const g = ui.grupo(d.nombre, { en: cuadro(pista[0][0] - 0.5), hasta: d.hasta ?? T6, ancla: [X(ancla[0]), Y(ancla[1])], mov, ...(d.cam ? { cam: d.cam } : {}) })
  // Entra desenfocada y se enfoca en unos cuadros (el desenfoque, en píxeles a 720). El de una capa se aplica antes de
  // su escala: para tantos píxeles en pantalla, se divide por la escala.
  const nitida = pista.findIndex(([, , , , , sigma]) => sigma === 0)
  const desenfoque = pista.slice(0, nitida + 1).map(([n, , , s, , sigma]) => [cuadro(n), r4(sigma / (720 * s))])
  const extra = desenfoque.length > 1 ? { propiedades: { desenfoque: desenfoque[0][1] }, propiedadClaves: { desenfoque } } : {}
  const L = lienzo(g, ox, oy, extra, desenfoque.at(-1)[0])
  const [vx0, vy0, vx1, vy1, vr] = d.ventana
  L.figura('tarjeta', [redondo(0, 0, w, h, d.radio), redondo(vx0, vy0, vx1, vy1, vr)], { color: tema.cuerpo, huecos: true })
  // La ventana pasa medio píxel por debajo del cuerpo para que no quede una raya entre los dos.
  const [fw, fh] = [vx1 - vx0 + 1, vy1 - vy0 + 1]
  L.forma('foto', { ...L.en((vx0 + vx1) / 2, (vy0 + vy1) / 2), ...L.caja(fw, fh), esquinas: r4((vr + 0.5) / (Math.min(fw, fh) / 2)), color: d.fondoFoto[0], color2: d.fondoFoto[1], relleno: 'degradado', angulo: 90 })
  d.dibujo(L)
  const { cx, cy, lado, radio } = d.insignia
  L.forma('insignia', { ...L.en(cx, cy), ...L.caja(lado, lado), esquinas: r4(radio / (lado / 2)), color: tema.insignia })
  d.icono(L, cx, cy)
  const [cara, fx, fy, fd] = d.cara
  L.foto('cara', cara, fx, fy, fd, d.textosEn ? { en: d.textosEn.cara } : {})
  for (const [parte, t, spec] of d.textos) L.texto(parte, t, { ...spec, color: enTema(spec.color, tema), ...(d.textosEn?.[parte] !== undefined ? { en: d.textosEn[parte] } : {}) })
  const [sx, sy, sl] = d.estrella
  L.forma('estrella', { forma: 'star', ...L.en(sx, sy), ...L.caja(sl, sl), color: ESTRELLA })
  d.mas?.(L)
  return L
}

/** El triángulo, el aro o la hoja de la insignia. */
const triangulo = (color, w, hgt, dy = 0) => (L, cx, cy) => L.forma('insignia: icono', { forma: 'triangle', ...L.en(cx, cy + dy), ...L.caja(w, hgt), color })
const aro = (color, d, grosor) => (L, cx, cy) => L.forma('insignia: icono', { forma: 'circle', vacia: true, grosor: A(grosor), ...L.en(cx, cy), ...L.caja(d, d), color })
const hojita = (color) => (L, cx, cy) =>
  L.forma('insignia: icono', {
    forma: 'free', puntos: [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]], tiradores: [[0.12, 0.3, 0.12, -0.3], [-0.2, 0, 0.2, 0], [-0.12, -0.3, -0.12, 0.3], [0.2, 0, -0.2, 0]],
    cerrada: true, suave: false, ...L.en(cx, cy), ...L.caja(25, 13.5), giro: -45, color,
  })

/** Lo que se ve de Cubeform al principio: primero la valoración y luego, uno tras otro, los textos y la cara. */
const CUBEFORM_EN = { Rating: cuadro(1062), Germany: cuadro(1064), Cubeform: cuadro(1065), cara: cuadro(1066) }

/** La píldora «Top match» de Greenfold crece desde su centro (107, 51) a partir del cuadro 1124. */
const PILDORA = [[1124, 0.39], [1125, 0.54], [1126, 0.6], [1127, 0.64], [1128, 0.7], [1129, 0.74], [1130, 0.75], [1131, 0.79], [1132, 0.8], [1133, 0.84], [1134, 0.86], [1136, 0.88], [1138, 0.9], [1140, 0.93], [1142, 0.95], [1145, 0.975], [1150, 0.99], [1160, 1]]

/** «Top match»: la píldora verde crece desde su centro; el visto y el texto se acercan a él al encoger. */
function topMatch(L) {
  const [pcx, pcy] = [107, 51]
  const crece = (x, y) => PILDORA.map(([n, s]) => [cuadro(n), { dx: X(-(1 - s) * (x - pcx)), dy: Y(-(1 - s) * (y - pcy)), escala: s }, 'lineal'])
  const enPildora = cuadro(1123.5)
  L.forma('Top match', { ...L.en(pcx, pcy), ...L.caja(152, 40), esquinas: 1, color: '#16dd76', en: enPildora, propio: crece(pcx, pcy) })
  L.forma('Top match: visto', { forma: 'icon-check', ...L.en(53, 51), ...L.caja(17, 17), color: '#ffffff', en: enPildora, propio: crece(53, 51) })
  L.texto('Top match: texto', 'Top match', { izq: 68.5, base: 56.8, letra: 18.3, peso: 500, color: '#ffffff', en: enPildora, propio: crece(68.5, 52.2) })
}

/** Greenfold Co. en sus píxeles de n1180 (la escena 7 la vuelve a usar, oscura). */
export const GREENFOLD = {
  caja: [391, 42, 495, 637], radio: 36.6, ventana: [15, 14, 480, 370, 20], fondoFoto: ['#e0fbe9', '#d4f3dc'],
  dibujo: fotoGreenfold, insignia: { cx: 428, cy: 51, lado: 66, radio: 17 }, icono: hojita('#12b863'),
  cara: ['cara:c09', 52, 427, 58], estrella: [418, 592.5, 14],
  textos: [
    ['Greenfold Co.', 'Greenfold Co.', { izq: 98, base: 423.5, letra: 30.5, peso: 500 }],
    ['Netherlands', 'Netherlands', { izq: 99, base: 453.5, letra: 19.2, color: GRIS }],
    ['Unit price', 'Unit price', { izq: 23, base: 508.5, letra: 22.6, color: GRIS }],
    ['precio', '€0.38', { der: 472, base: 508.5, letra: 22.6, peso: 500, color: VALOR }],
    ['Ships in', 'Ships in', { izq: 23, base: 553.3, letra: 22.6, color: GRIS }],
    ['plazo', '5 days', { der: 472, base: 553.3, letra: 22.6, peso: 500, color: VALOR }],
    ['Rating', 'Rating', { izq: 24, base: 598.5, letra: 22.6, color: GRIS }],
    ['valoración', '4.9', { der: 472, base: 598.5, letra: 22.6, peso: 500, color: VALOR }],
  ],
}

export function escena6(R, ui) {
  // Cubeform (n1080): entra la primera, se queda delante y sale por la izquierda (hasta el cuadro 1138).
  tarjeta(R, ui, {
    clave: 'cube', nombre: 'Cubeform', caja: [375, 122, 406, 478], radio: 30, ventana: [13.5, 13.5, 391.5, 317.5, 17], fondoFoto: ['#dfe9f6', '#d2e2f8'],
    hasta: cuadro(1138.5), dibujo: fotoCubeform, insignia: { cx: 345, cy: 60.5, lado: 65, radio: 17 },
    icono: (L, cx, cy) => L.forma('insignia: icono', { forma: 'icon-box', ...L.en(cx, cy), ...L.caja(33, 33), color: '#2f6fdc' }),
    cara: ['cara:c02', 41.5, 368.75, 47], estrella: [333.75, 431, 13], textosEn: CUBEFORM_EN,
    textos: [
      ['Cubeform', 'Cubeform', { izq: 79, base: 365.5, letra: 24.9, peso: 500 }],
      ['Germany', 'Germany', { izq: 80, base: 390.5, letra: 16.2, color: GRIS }],
      ['Rating', 'Rating', { izq: 20, base: 436.8, letra: 20.8, color: GRIS }],
      ['valoración', '4.8', { der: 384, base: 438.5, letra: 22, peso: 500, color: VALOR }],
    ],
  })
  // Peakwrap (n1104): entra por la derecha, pasa por el centro y se queda a la izquierda.
  tarjeta(R, ui, {
    clave: 'peak', nombre: 'Peakwrap', caja: [426, 118, 412, 486], radio: 30.4, ventana: [13.5, 13.8, 397, 322.5, 17.3], fondoFoto: ['#f9efd6', '#f8e4b3'],
    dibujo: fotoPeakwrap, insignia: { cx: 350, cy: 61.5, lado: 65, radio: 17.3 }, icono: triangulo('#b39b1e', 22.5, 17, 2.5),
    cara: ['cara:c11', 46.25, 374.5, 48.5], estrella: [340.75, 438, 13.5],
    textos: [
      ['Peakwrap', 'Peakwrap', { izq: 84, base: 370.5, letra: 25.2, peso: 500 }],
      ['Portugal', 'Portugal', { izq: 84, base: 396.5, letra: 15.9, color: GRIS }],
      ['Rating', 'Rating', { izq: 23, base: 443.7, letra: 20.9, color: GRIS }],
      ['valoración', '4.7', { der: 390, base: 445.5, letra: 22.3, peso: 500, color: VALOR }],
    ],
  })
  // Ringloop (n1184): la última, se queda a la derecha.
  tarjeta(R, ui, {
    clave: 'ring', nombre: 'Ringloop', caja: [915, 149, 360, 424], radio: 26.6, ventana: [12.5, 11, 345, 281.5, 15], fondoFoto: ['#dccff8', '#d6c6f4'],
    dibujo: fotoRingloop, insignia: { cx: 305, cy: 53, lado: 57.5, radio: 15 }, icono: aro('#7a3fd0', 17, 4.2),
    cara: ['cara:c12', 40, 327, 42], estrella: [295.5, 381.75, 11.5],
    textos: [
      ['Ringloop', 'Ringloop', { izq: 74, base: 323.5, letra: 21.7, peso: 500 }],
      ['Denmark', 'Denmark', { izq: 74, base: 346, letra: 14.2, color: GRIS }],
      ['Rating', 'Rating', { izq: 19, base: 387, letra: 18.7, color: GRIS }],
      ['valoración', '4.8', { der: 338.5, base: 388.5, letra: 19.5, peso: 500, color: VALOR }],
    ],
  })
  // Greenfold Co. (n1180): más grande y con tres filas; se queda en el centro, se marca como «Top match» y al final se
  // encoge de golpe (n1181 a n1185) hacia la escena 7.
  tarjeta(R, ui, { ...GREENFOLD, clave: 'green', nombre: 'Greenfold Co.', mas: topMatch })
  return T6
}
