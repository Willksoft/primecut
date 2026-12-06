/**
 * Las fotos de producto de las tarjetas de la escena 6 de «Que el trabajo fluya», dibujadas con formas editables (el
 * catálogo no tiene fotos de embalaje): cajas de cartón, rollos de papel kraft con papel de panal, cajas con bandejas de
 * pulpa y una hoja, y cintas de embalar con cordel. Cada tarjeta deja su ventana lista para poner una foto propia.
 *
 * Todo va en píxeles de la tarjeta en su cuadro de plantilla (el origen, su esquina de arriba a la izquierda); `L` es el
 * lienzo de la tarjeta (escena6.mjs): poligono, elipse, figura y forma.
 */
import { r4 } from './comun.mjs'

/** Lo que se acerca un tirador a un cuarto de círculo de radio 1. */
const K = 0.5523

/** Gira el punto (x, y) alrededor de (cx, cy) `g` grados (a favor del reloj en la pantalla). */
const gira = (x, y, cx, cy, g) => {
  const a = (g * Math.PI) / 180
  const [dx, dy] = [x - cx, y - cy]
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]
}

/** Un óvalo como contorno de una figura (puntos y tiradores en píxeles), girado `g` grados. */
export function ovalo(cx, cy, rx, ry, g = 0) {
  const [kx, ky] = [K * rx, K * ry]
  // Derecha, abajo, izquierda y arriba, con sus tiradores de entrada y salida.
  const base = [
    [[cx + rx, cy], [0, -ky, 0, ky]],
    [[cx, cy + ry], [kx, 0, -kx, 0]],
    [[cx - rx, cy], [0, ky, 0, -ky]],
    [[cx, cy - ry], [-kx, 0, kx, 0]],
  ]
  const vec = (x, y) => gira(x, y, 0, 0, g)
  return {
    puntos: base.map(([[x, y]]) => gira(x, y, cx, cy, g)),
    tiradores: base.map(([, [a, b, c, d]]) => [...vec(a, b), ...vec(c, d)]),
    cerrada: true,
  }
}

/** Un rectángulo de esquinas redondeadas (radio `r`) como contorno, en píxeles. */
export function redondo(x0, y0, x1, y1, r) {
  const k = K * r
  return {
    puntos: [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]],
    tiradores: [[-k, 0, 0, 0], [0, 0, k, 0], [0, -k, 0, 0], [0, 0, 0, k], [k, 0, 0, 0], [0, 0, -k, 0], [0, k, 0, 0], [0, 0, 0, -k]],
    cerrada: true,
  }
}

/** ¿Está (x, y) dentro del polígono? (rayo hacia la derecha). */
function dentro(poligono, x, y) {
  let si = false
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i]
    const [xj, yj] = poligono[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) si = !si
  }
  return si
}

/**
 * Las celdas de un papel de panal: rombos en filas alternas, giradas `giro` grados, que caben enteras (con `margen`) en
 * el polígono. `crece` agranda las celdas hacia abajo a la izquierda (lo que está más cerca).
 */
function celdas(poligono, { paso = 11, fila = 9, ancho = 7.6, alto = 5.6, giro = -32, margen = 2.5, crece = 0.25 } = {}) {
  const xs = poligono.map((p) => p[0])
  const ys = poligono.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
  const radio = Math.hypot(x1 - x0, y1 - y0) / 2
  const out = []
  for (let j = -Math.ceil(radio / fila); j <= Math.ceil(radio / fila); j++) {
    for (let i = -Math.ceil(radio / paso) - 1; i <= Math.ceil(radio / paso) + 1; i++) {
      const u = (i + (Math.abs(j % 2) === 1 ? 0.5 : 0)) * paso
      const [x, y] = gira(mx + u, my + j * fila, mx, my, giro)
      // Más cerca (abajo a la izquierda), algo más grandes.
      const f = 1 + crece * ((y - my) / (y1 - y0) - (x - mx) / (x1 - x0))
      const [a, b] = [(ancho * f) / 2, (alto * f) / 2]
      const rombo = [[-a, 0], [0, -b], [a, 0], [0, b]].map(([p, q]) => gira(x + p, y + q, x, y, giro))
      const holgado = [[-a - margen, 0], [0, -b - margen], [a + margen, 0], [0, b + margen]].map(([p, q]) => gira(x + p, y + q, x, y, giro))
      if (holgado.every(([p, q]) => dentro(poligono, p, q))) out.push({ puntos: rombo.map(([p, q]) => [r4(p), r4(q)]), cerrada: true })
    }
  }
  return out
}

/** Un cilindro de pie (cinta, ovillo): cuerpo, base redonda y tapa de arriba. */
function cilindro(L, nombre, { cx, arriba, abajo, rx, ry, cuerpo, tapa }) {
  L.figura(`${nombre}: cuerpo`, [{ puntos: [[cx - rx, arriba], [cx + rx, arriba], [cx + rx, abajo], [cx, abajo + ry], [cx - rx, abajo]], tiradores: [null, null, [0, 0, 0, K * ry], [K * rx, 0, -K * rx, 0], [0, K * ry, 0, 0]], cerrada: true }], cuerpo)
  if (tapa) L.elipse(`${nombre}: tapa`, cx, arriba, rx, ry, tapa)
}

/** Cubeform: tres cajas de cartón apiladas sobre azul claro (la luz viene de la izquierda). */
export function fotoCubeform(L) {
  const ARRIBA = '#eac7a4'
  const FRENTE = { color: '#e8bd99', color2: '#ddae89', relleno: 'degradado', angulo: 90 }
  const LADO = { color: '#ab7a58', color2: '#936444', relleno: 'degradado', angulo: 0 }
  const CINTA = { color: '#d5a37d' }
  const caja = (nombre, arriba, frente, lado, cintas = []) => {
    L.poligono(`${nombre}: arriba`, arriba, { color: ARRIBA })
    L.poligono(`${nombre}: frente`, frente, FRENTE)
    L.poligono(`${nombre}: lado`, lado, LADO)
    cintas.forEach((c, i) => L.poligono(`${nombre}: cinta ${i + 1}`, c, CINTA))
  }
  caja('Caja grande', [[33, 161], [124, 148], [370, 167], [165, 207]], [[33, 161], [165, 207], [165, 317], [36, 284]], [[165, 207], [370, 167], [370, 283], [165, 317]], [
    [[83, 178], [100, 183.5], [100, 219], [83, 214]],
    [[83, 271], [100, 277], [100, 308], [83, 302]],
  ])
  // La sombra de la caja mediana sobre la grande, a la derecha.
  L.poligono('Caja grande: sombra', [[236, 184], [346, 162], [370, 167], [165, 207]], { color: '#8d6245' })
  caja('Caja mediana', [[86, 79], [150, 71], [346, 91], [236, 101]], [[86, 79], [236, 101], [236, 184], [88, 157]], [[236, 101], [346, 91], [346, 162], [236, 184]], [[[152, 90], [170, 93], [170, 130], [152, 127]]])
  caja('Caja pequeña', [[139, 15], [226, 11], [293, 14], [206, 19]], [[139, 15], [206, 19], [206, 95], [139, 86]], [[206, 19], [293, 14], [293, 83], [206, 95]])
}

/** Peakwrap: dos rollos de papel kraft y tres trozos de papel de panal sobre crema. */
export function fotoPeakwrap(L) {
  const rollo = (nombre, cuerpo, [cx, cy, rx, ry], [hx, hy, hrx, hry]) => {
    L.poligono(`${nombre}: cuerpo`, cuerpo, { color: '#e4bf95', color2: '#b67e4e', relleno: 'degradado', angulo: 90 })
    L.elipse(`${nombre}: canto`, cx, cy, rx, ry, { color: '#a66c3e', color2: '#d6a676', relleno: 'radial' })
    L.elipse(`${nombre}: hueco`, hx, hy, hrx, hry, { color: '#3a1e08', color2: '#6e4526', relleno: 'radial' })
  }
  rollo('Rollo de atrás', [[63, 92], [294, 37], [304, 40], [308, 52], [308, 154], [63, 212]], [63, 152, 37, 60], [63, 153.5, 16, 25.5])
  rollo('Rollo de delante', [[148, 111], [397, 60], [397, 178], [148, 221]], [148.5, 166, 37, 54.5], [148, 169, 18, 27])
  // El papel de panal, en tres trozos: uno casi plano abajo a la izquierda (por sus huecos se ve el papel de debajo), un
  // rizo grande en medio con la boca abajo a la izquierda y otro a la derecha (por sus huecos se ve su cara de dentro, en
  // sombra). Las celdas son rombos que crecen hacia lo que está más cerca; abajo a la derecha sigue la esquina redonda de
  // la ventana de la foto.
  const PLANO = [[42, 262], [52, 252], [68, 246], [92, 245], [114, 243], [132, 239], [150, 252], [158, 282], [150, 312], [138, 322.5], [70, 322.5], [48, 306], [40, 284]]
  L.poligono('Panal plano', PLANO, { color: '#dfab74', color2: '#c58e57', relleno: 'degradado', angulo: 90 })
  L.figura('Panal plano: celdas', celdas(PLANO, { paso: 12, fila: 8.6, ancho: 10.2, alto: 6.8, giro: -12, margen: 1.2, crece: 0.3 }), { color: '#f0d7a8', color2: '#d9b07a', relleno: 'degradado', angulo: 90 })
  const RIZO = [[124, 242], [146, 230], [166, 219], [186, 209], [205, 197.5], [225, 187], [244, 175.7], [264, 162], [283, 149.7], [303, 137], [322.6, 125.7], [340, 118], [357, 112.7], [383, 112.7], [397, 118], [397, 158], [368, 178], [338, 204], [312, 232], [290, 260], [270, 290], [252, 322.5], [190, 322.5], [160, 306], [134, 282], [122, 262]]
  L.poligono('Panal rizo', RIZO, { color: '#e8b983', color2: '#c3874f', relleno: 'degradado', angulo: 90 })
  L.figura('Panal rizo: celdas', celdas(RIZO, { paso: 13, fila: 9.4, ancho: 11.3, alto: 7.7, giro: -33, margen: 1.2, crece: 0.45 }), { color: '#6f4120', color2: '#9a6233', relleno: 'degradado', angulo: 90 })
  const DERECHO = [[256, 322.5], [266, 300], [282, 272], [302, 245], [326, 218], [352, 194], [378, 175], [397, 165], [397, 305], [392, 317.5], [380, 322.5]]
  L.poligono('Panal derecho', DERECHO, { color: '#e6b47c', color2: '#c78c53', relleno: 'degradado', angulo: 90 })
  L.figura('Panal derecho: celdas', celdas(DERECHO, { paso: 13.5, fila: 9.8, ancho: 11.7, alto: 8.1, giro: -52, margen: 1.2, crece: 0.4 }), { color: '#74451f', color2: '#9c6434', relleno: 'degradado', angulo: 90 })
  // Los bordes cortados del papel, más claros, a lo largo de lo de arriba de cada rizo.
  L.figura('Panal: bordes', [
    { puntos: RIZO.slice(0, 15), cerrada: false },
    { puntos: DERECHO.slice(0, 8), cerrada: false },
  ], { vacia: true, grosor: 2, color: '#f3cf9c' })
}

/** Greenfold: dos cajas, una bandeja de pulpa de frente, otra inclinada con seis huecos y una hoja, sobre verde menta. */
export function fotoGreenfold(L) {
  // La caja grande de abajo: la cara de la izquierda, iluminada; la de la derecha, en sombra; arriba asoma su tapa.
  L.poligono('Caja de abajo: arriba', [[52, 126.5], [118, 108], [334, 112], [324, 137], [211, 163]], { color: '#e4b98c' })
  L.poligono('Caja de abajo: izquierda', [[52, 126.5], [211, 163], [211, 292], [52, 262]], { color: '#edc69e', color2: '#e0b488', relleno: 'degradado', angulo: 90 })
  L.poligono('Caja de abajo: derecha', [[211, 163], [324, 137], [324, 268], [211, 292]], { color: '#97613a', color2: '#8a552b', relleno: 'degradado', angulo: 0 })
  // La caja pequeña de arriba, girada: la cara de la izquierda en luz, la de delante en sombra con su muesca.
  L.poligono('Caja de arriba: tapa', [[100, 31], [223.5, 19.5], [316.5, 47.5], [175, 54]], { color: '#e3b987', color2: '#d8ab7a', relleno: 'degradado', angulo: 90 })
  L.poligono('Caja de arriba: izquierda', [[100, 31], [175, 54], [175, 148], [100, 120.5]], { color: '#e9bd8c', color2: '#e4b584', relleno: 'degradado', angulo: 90 })
  L.poligono('Caja de arriba: frente', [[175, 54], [316.5, 47.5], [316.5, 132.5], [175, 148]], { color: '#9d6739', color2: '#915c30', relleno: 'degradado', angulo: 0 })
  L.figura('Caja de arriba: muesca', [{ puntos: [[226, 53], [248.2, 77.5], [270.5, 51]], tiradores: [[0, 0, 0, 13.5], [-12.4, 0, 12.4, 0], [0, 13.5, 0, 0]], cerrada: true }], { color: '#a9754a' })
  L.poligono('Caja de arriba: filo de la muesca', [[226, 52.5], [270.5, 50.5], [269.5, 54.5], [227, 56.5]], { color: '#5e3a1d' })
  L.poligono('Caja de arriba: sombra', [[175, 147], [316.5, 131.5], [316.5, 135.5], [175, 151.5]], { color: '#4a2c1499' })
  // Detrás de la bandeja inclinada asoma otra.
  L.poligono('Bandeja de atrás', [[421, 205], [450, 199], [462, 207], [462, 300], [440, 306], [419, 300]], { color: '#d6b797', color2: '#b5967a', relleno: 'degradado', angulo: 0 })
  // La bandeja inclinada: el canto de abajo, el borde claro y los seis huecos (dos columnas y tres filas), cada uno en
  // sombra arriba (su pared) y claro abajo (su fondo).
  const corta = (pts, f = 0.06) =>
    pts.flatMap((p, i) => {
      const [a, b] = [pts[(i - 1 + pts.length) % pts.length], pts[(i + 1) % pts.length]]
      return [[p[0] + (a[0] - p[0]) * f, p[1] + (a[1] - p[1]) * f], [p[0] + (b[0] - p[0]) * f, p[1] + (b[1] - p[1]) * f]]
    })
  L.poligono('Bandeja inclinada: canto', corta([[259, 283], [416, 310], [412, 331], [255, 300]], 0.1), { color: '#d0b194', color2: '#b6977a', relleno: 'degradado', angulo: 90 })
  L.poligono('Bandeja inclinada', corta([[342, 113], [467, 126], [416, 310], [259, 283]]), { color: '#ecd0b7', color2: '#e3c4a9', relleno: 'degradado', angulo: 90 })
  const [iTL, iTR, iBR, iBL] = [[350, 122], [458, 134], [409, 300], [268, 275]]
  const en = (u, v) => [0, 1].map((k) => r4((1 - u) * (1 - v) * iTL[k] + u * (1 - v) * iTR[k] + u * v * iBR[k] + (1 - u) * v * iBL[k]))
  const FILAS = [[0.02, 0.29], [0.33, 0.67], [0.71, 0.98]]
  const COLUMNAS = [[0.03, 0.47], [0.53, 0.97]]
  FILAS.forEach(([v0, v1], f) =>
    COLUMNAS.forEach(([u0, u1], c) =>
      L.poligono(`Bandeja inclinada: hueco ${f * 2 + c + 1}`, corta([en(u0, v0), en(u1, v0), en(u1, v1), en(u0, v1)], 0.16), { color: '#a98361', color2: '#d5b799', relleno: 'degradado', angulo: 90 }),
    ),
  )
  // La bandeja de delante: su pared (iluminada a la izquierda, con dos pies), el borde y lo de dentro, en sombra.
  L.poligono('Bandeja de delante: pared', [[30, 262], [250, 276], [238, 340], [232, 347], [196, 346], [192, 338], [186, 338], [182, 346], [100, 341], [96, 333], [90, 333], [86, 340], [54, 336], [46, 326]], { color: '#e6caaa', color2: '#ab8f6b', relleno: 'degradado', angulo: 0 })
  L.poligono('Bandeja de delante: borde', corta([[26, 253], [40, 237], [192, 228], [263, 259], [248, 277], [32, 265]], 0.12), { color: '#ecd1b6', color2: '#e1c3a6', relleno: 'degradado', angulo: 90 })
  L.poligono('Bandeja de delante: dentro', corta([[44, 251], [54, 243.5], [190, 235.5], [245, 259.5], [237, 267], [48, 258.5]], 0.12), { color: '#a37752', color2: '#b98f69', relleno: 'degradado', angulo: 90 })
  // La hoja, delante de todo: una lente verde con su nervio.
  const ARCOS = [[0.1267, 0.3176, 0.1267, -0.3176], [-0.1911, 0, 0.1911, 0], [-0.1267, -0.3176, -0.1267, 0.3176], [0.1911, 0, -0.1911, 0]]
  L.forma('Hoja', { forma: 'free', puntos: [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]], tiradores: ARCOS, cerrada: true, suave: false, ...L.en(276, 345), ...L.caja(160, 68), giro: 15, color: '#3f7a0c', color2: '#7aab52', relleno: 'degradado', angulo: 20 })
  L.forma('Hoja: nervio', { ...L.en(278, 346), ...L.caja(136, 1.6), giro: 15.5, color: '#9cc874' })
}

/** Ringloop: tres cintas apiladas, una cinta kraft tumbada, un ovillo de cordel y un cordel enrollado, sobre lavanda. */
export function fotoRingloop(L) {
  // Las tres cintas apiladas, de abajo arriba: transparente, marrón y ámbar (con su hueco).
  cilindro(L, 'Cinta transparente', { cx: 103.5, arriba: 165, abajo: 228, rx: 68.5, ry: 11, cuerpo: { color: '#f4ebee', color2: '#a99380', relleno: 'degradado', angulo: 0 } })
  cilindro(L, 'Cinta marrón', { cx: 103, arriba: 112, abajo: 172, rx: 68, ry: 11, cuerpo: { color: '#dfc0b2', color2: '#9f6e4f', relleno: 'degradado', angulo: 0 }, tapa: { color: '#c9a18a' } })
  L.elipse('Cinta marrón: hueco', 103, 113, 54, 8.5, { color: '#c3b0ad' })
  cilindro(L, 'Cinta ámbar', { cx: 127, arriba: 47, abajo: 116, rx: 58, ry: 10, cuerpo: { color: '#e6cca4', color2: '#b58955', relleno: 'degradado', angulo: 0 }, tapa: { color: '#d6b07e' } })
  L.elipse('Cinta ámbar: cartón', 127, 47.5, 47, 8, { color: '#b79a83' })
  L.elipse('Cinta ámbar: hueco', 127, 48.5, 43, 7, { color: '#8a6a5b' })
  // El ovillo de cordel, de pie a la derecha, con sus vueltas.
  cilindro(L, 'Ovillo', { cx: 283.5, arriba: 80, abajo: 206, rx: 43.5, ry: 8, cuerpo: { color: '#c9a58d', color2: '#957263', relleno: 'degradado', angulo: 0 }, tapa: { color: '#b3907a' } })
  const vueltas = []
  for (let y = 88; y <= 204; y += 6.5) vueltas.push({ puntos: [[241, y], [326, y + 5]], tiradores: [[0, 0, 26, 7], [-26, 6, 0, 0]], cerrada: false })
  L.figura('Ovillo: vueltas', vueltas, { vacia: true, grosor: 1.3, color: '#7a5a4e99' })
  // La cinta kraft tumbada: su cara (con el hueco) mira arriba a la derecha y el cuerpo va hacia abajo a la izquierda.
  const [fx, fy] = [236, 132]
  const [ux, uy] = [Math.cos((142 * Math.PI) / 180), Math.sin((142 * Math.PI) / 180)]
  const largo = 44
  L.elipse('Cinta kraft: fondo', fx + ux * largo, fy + uy * largo, 27, 62, { giro: -38, color: '#bf9576' })
  L.forma('Cinta kraft: cuerpo', { ...L.en(fx + (ux * largo) / 2, fy + (uy * largo) / 2), ...L.caja(largo, 124), giro: -38, color: '#dcb497', color2: '#c39878', relleno: 'degradado', angulo: 90 })
  L.elipse('Cinta kraft: cara', fx, fy, 27, 62, { giro: -38, color: '#e2bfa3', color2: '#d2a88a', relleno: 'radial' })
  L.elipse('Cinta kraft: hueco', fx + 1.5, fy + 1, 19.5, 47, { giro: -38, color: '#4f362d', color2: '#7a5949', relleno: 'radial' })
  // El cordel enrollado delante: muchas vueltas de óvalo y la punta suelta que da la vuelta.
  const claro = []
  const oscuro = []
  for (let i = 0; i < 10; i++) claro.push(ovalo(190 + (i % 3) * 2.2 - 2, 229 + (i % 4) * 1.6 - 2, 53 + (i % 5) * 1.3, 28 + (i % 3) * 1.4, -3 + (i % 4)))
  for (let i = 0; i < 6; i++) oscuro.push(ovalo(191 + (i % 2) * 2.5 - 1, 231 + (i % 3) * 1.8 - 1.5, 50 + (i % 3) * 2, 25 + (i % 2) * 2.5, -2 + i))
  L.figura('Cordel: vueltas oscuras', oscuro, { vacia: true, grosor: 2.2, color: '#8b6d5e' })
  L.figura('Cordel: vueltas', claro, { vacia: true, grosor: 2.4, color: '#b7977f' })
  L.figura('Cordel: punta', [{ puntos: [[240, 243], [292, 249], [320, 258], [306, 270], [262, 275], [196, 274], [138, 271]], cerrada: false }], { vacia: true, grosor: 2.4, color: '#b39279', suave: true })
}
