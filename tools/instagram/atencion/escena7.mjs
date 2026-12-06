/**
 * Escena 7 de «Atención» (cuadros 342 a 411): la web de anuncios sobre una aurora.
 * Corte seco a una foto de aurora boreal con una web blanca encima: pestañas (OVERVIEW … EXPORT REPORT), cabecera
 * «Attention Monetization / Data», tres paneles con foto (PROMOTED, SPONSORED con un reloj, AD IMPRESSIONS), «Ad Revenue»
 * grande y las cifras «$1.84M» y «+12.6%». Va a 24 imágenes por segundo (cada una dura 2 o 3 cuadros de 60): la web se
 * acerca despacio, el bloque de abajo a la izquierda entra desde el borde, el panel del reloj crece, las cifras se separan
 * y al final la web se ensancha (lo de la izquierda a la izquierda y lo de la derecha a la derecha). Corte a la escena 8.
 * Medido cuadro a cuadro en píxeles de 1280×720 (anuncios.mov.json): la caja de la web y de cada pestaña, los tres
 * paneles y el centro de los textos que mandan en cada bloque. Cada cosa está como en el cuadro 395 y sus claves la
 * llevan a su sitio en cada imagen, con la escala de la web (el alto de la tarjeta respecto al del cuadro 395).
 */
import { existsSync, readFileSync } from 'node:fs'
import { cuadro, capas, SANS, r4 } from './comun.mjs'

const INI = 342
/** Primer cuadro de la escena 8. */
const FIN = 412
const W = 1280
const H = 720
const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Píxeles de 720 de alto → altos del cuadro. */
const px = (p) => r5(p / 720)
const PLEX = 'web:ibm-plex-mono:latin:400-700:IBM Plex Mono'
const M = JSON.parse(readFileSync(new URL('./anuncios.mov.json', import.meta.url), 'utf8'))
/** Cuadro en que empieza cada imagen y la que hace de referencia (la del cuadro 395). */
const G = M.grupos
const REF = G.indexOf(394)
const vida = { en: cuadro(INI - 0.5), hasta: cuadro(FIN - 0.5) }
const S = M.escala
/**
 * Cada imagen se queda quieta: una clave cuando empieza (la primera, cuando empieza la capa) y otra igual medio cuadro
 * antes de la siguiente. La curva «constante» de la aplicación es velocidad constante, no «mantener»: con una sola clave
 * por imagen todo se deslizaría entre una y otra.
 */
const quieta = (valor) => G.flatMap((_, i) => [[i === 0 ? vida.en : cuadro(G[i]), valor(i)], [cuadro((G[i + 1] ?? FIN) - 0.5), valor(i)]])
/** Lo mismo para claves de posición: `pose(i)` → { x, y, escala… }. */
const quietas = (pose) => quieta(pose).map(([en, p]) => ({ en, ...p }))

// ─────────────── Movimiento ───────────────
/**
 * Claves de algo que está como en el cuadro 395 y se sujeta a un punto que se mueve (`punto(i)` → [x, y] en la imagen
 * `i`): lo de alrededor guarda su distancia a ese punto, escalada como la web (o con `escala(i)`). El compuesto escala
 * alrededor del centro del cuadro: se compensa con el desplazamiento.
 */
function clavesDe(punto, escala = (i) => S[i]) {
  const [rx, ry] = punto(REF)
  const sr = escala(REF)
  return quietas((i) => {
    const [x, y] = punto(i)
    const s = escala(i) / sr
    return { x: r5(0.5 + (x - W / 2 - (rx - W / 2) * s) / W), y: r5(0.5 + (y - H / 2 - (ry - H / 2) * s) / H), escala: r4(s) }
  })
}

/** Un compuesto con lo que haga `hacer`, sujeto a `punto`. */
function sujeto(R, nombre, punto, hacer, escala) {
  R.compuesto(nombre, hacer, { claves: clavesDe(punto, escala), curva: 'constante', desenfoqueDeClaves: false })
}

/** Una caja [x0, y0, x1, y1] por imagen → un rectángulo que la sigue (centro con claves; ancho y alto animados). */
function caja(R, nombre, cajas, color, extra = {}) {
  const c = cajas.map(([x0, y0, x1, y1]) => [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0])
  const [, , w0, h0] = c[REF]
  R.capa({
    tipo: 'forma', nombre, forma: 'rect', ancho: px(w0), alto: px(h0), color, x: 0.5, y: 0.5, ...vida, ...extra,
    claves: quietas((i) => ({ x: r5(c[i][0] / W), y: r5(c[i][1] / H) })), curva: 'constante', desenfoqueDeClaves: false,
    animar: {
      ancho: { curva: 'constante', claves: quieta((i) => px(c[i][2])) },
      alto: { curva: 'constante', claves: quieta((i) => px(c[i][3])) },
    },
  })
}

/** Un texto como en el cuadro 395. `ref`: x del borde por el que se sujeta (según `alineacion`); `y`: la mitad de las mayúsculas. */
function texto(R, nombre, t, { fuente = SANS, peso = 400, E, color, alineacion = 'izquierda', ref, y, espaciado, escalaX, mascara }) {
  const valores = { ...(escalaX ? { escalaX } : {}), ...(espaciado ? { espaciado } : {}) }
  R.capa({
    tipo: 'texto', nombre, texto: t, fuente, peso, letra: px(E), color, alineacion, [alineacion === 'centro' ? 'x' : alineacion]: r5(ref / W), y: r5(y / H), ...vida,
    ...(Object.keys(valores).length ? { valores } : {}),
    ...(mascara ?? {}),
  })
}

/** Un aro pequeño (el «○» bajo el nombre de cada panel). */
const aro = (R, nombre, x, y, color) =>
  R.capa({ tipo: 'forma', nombre, forma: 'circle', vacia: true, grosor: px(0.95), ancho: px(5.4), alto: px(5.4), color, x: r5(x / W), y: r5(y / H), ...vida })

// ─────────────── Puntos que mandan ───────────────
const T = M.tarjeta
const P = M.pestanas
const sigue = (k) => (i) => M.sigue[k][i]
/** Esquinas de los paneles: arriba a la izquierda y abajo a la izquierda. */
const arriba = (k) => (i) => [M[k][i][0], M[k][i][1]]
const abajo = (k) => (i) => [M[k][i][0], M[k][i][3]]

// ─────────────── La web ───────────────
/** La tarjeta blanca y la barra de pestañas (la de REVENUE es la tarjeta). */
function tarjeta(R) {
  caja(R, 'Anuncios: tarjeta', T.map(([x0, , x1, y1, yt]) => [x0, yt, x1, y1]), '#ffffff')
  // Alto de cada pestaña en el cuadro 395 (la barra empieza 0,7 por debajo de lo medido).
  const pest = (nombre, a, b, alto, color) =>
    caja(R, `Anuncios: pestaña ${nombre}`, G.map((_, i) => [a(i), T[i][4] + 0.7 * S[i], b(i), T[i][4] + (0.7 + alto) * S[i]]), color)
  const borde = (k) => (i) => P[i][k]
  pest('OVERVIEW', (i) => T[i][0], borde(0), 21.6, '#252727')
  pest('USERS', borde(0), borde(1), 18.3, '#6d6d6d')
  pest('ENGAGEMENT', borde(1), borde(2), 27.6, '#8e8e8e')
  pest('ADS y REPORTS', borde(2), borde(3), 18.3, '#6d6d6d')
  // La raya entre ADS y REPORTS.
  const sep = (i) => P[i][2] + 0.398 * (P[i][3] - P[i][2])
  pest('ADS, raya', (i) => sep(i) - 0.5, (i) => sep(i) + 0.5, 18.3, '#7d7d7d')
  pest('LAST 30 DAYS', borde(4), borde(5), 18.3, '#272526')
  pest('EXPORT REPORT', borde(5), (i) => T[i][2], 18.3, '#ec2823')
  // Sus nombres: monoespaciada pequeña; se sujetan al borde izquierdo de su pestaña (REVENUE y LAST, al centro).
  const nombre = (t, punto, o) => sujeto(R, `Anuncios: ${t}`, punto, () => texto(R, `Anuncios: ${t}`, t, { fuente: PLEX, peso: 500, E: 5.75, ...o }))
  const yt = (i) => T[i][4]
  nombre('OVERVIEW', (i) => [T[i][0], yt(i)], { color: '#bdbdbd', ref: 229.33, y: 63.67, espaciado: 0.19 })
  nombre('USERS', (i) => [P[i][0], yt(i)], { color: '#b9b9b9', ref: 365.33, y: 62.33, espaciado: 0.09 })
  nombre('ENGAGEMENT', (i) => [P[i][1], yt(i)], { color: '#c2c2c2', ref: 499.33, y: 62.33, espaciado: 0.08 })
  nombre('ADS', (i) => [P[i][2], yt(i)], { color: '#b9b9b9', ref: 627, y: 62.33, espaciado: 0.08 })
  nombre('REPORTS', (i) => [sep(i), yt(i)], { color: '#b9b9b9', ref: 665.33, y: 62.33, espaciado: 0.07 })
  nombre('REVENUE', (i) => [(P[i][3] + P[i][4]) / 2, yt(i)], { color: '#7a7a7a', alineacion: 'centro', ref: 780.67, y: 62.33, espaciado: 0.02 })
  nombre('LAST 30 DAYS', (i) => [(P[i][4] + P[i][5]) / 2, yt(i)], { color: '#a9a8ab', alineacion: 'centro', ref: 887.67, y: 62.33, espaciado: 0.06 })
  nombre('⤓ EXPORT REPORT', (i) => [P[i][5], yt(i)], { color: '#ff9c8e', ref: 938.67, y: 62.85, espaciado: 0.1 })
}

/** La cabecera: «Attention Monetization», «Data» y la raya de debajo. */
function cabecera(R) {
  const fino = { E: 6.4, peso: 500, color: '#2e2e2e' }
  sujeto(R, 'Anuncios: Attention Monetization', sigue('monet'), () => texto(R, 'Anuncios: Attention Monetization', 'Attention Monetization', { ...fino, ref: 243.33, y: 99.5 }))
  sujeto(R, 'Anuncios: Data', sigue('data'), () => texto(R, 'Anuncios: Data', 'Data', { ...fino, ref: 572, y: 99.4 }))
  caja(R, 'Anuncios: raya', M.raya.map(([x0, y, x1]) => [x0, y - 0.5, x1, y + 0.5]), '#979797')
}

/** Los tres paneles con su foto (muestras de la biblioteca en lugar de las del video) y sus rótulos. */
function paneles(R) {
  // Las fotos de muestra son más oscuras que las del video: van medio transparentes sobre el gris claro del panel.
  caja(R, 'Anuncios: PROMOTED, fondo', M.promoted, '#f4f4f4')
  caja(R, 'Anuncios: PROMOTED', M.promoted, '#f4f4f4', { foto: 'muestra:cuidado-piel', opacidad: 0.5, propiedades: { saturacion: -1, brillo: 0.35, contraste: -0.1 } })
  caja(R, 'Anuncios: SPONSORED', M.sponsored, '#2e2e34', { color2: '#3b3b45', relleno: 'degradado', angulo: 20 })
  sujeto(R, 'Anuncios: reloj', (i) => [(M.sponsored[i][0] + M.sponsored[i][2]) / 2, (M.sponsored[i][1] + M.sponsored[i][3]) / 2], () => reloj(R), (i) => M.sponsored[i][2] - M.sponsored[i][0])
  caja(R, 'Anuncios: AD IMPRESSIONS, fondo', M.impresiones, '#e6e6e6')
  caja(R, 'Anuncios: AD IMPRESSIONS', M.impresiones, '#e6e6e6', { foto: 'muestra:audifonos', opacidad: 0.45, propiedades: { brillo: 0.4, contraste: -0.2, saturacion: -1 } })
  const rotulo = (nombre, punto, hacer) => sujeto(R, `Anuncios: ${nombre}`, punto, hacer)
  const titulo = { peso: 600, E: 8.3, espaciado: 0.06 }
  const codigo = { fuente: PLEX, E: 5.75, espaciado: 0.04 }
  rotulo('PROMOTED, nombre', arriba('promoted'), () => {
    texto(R, 'Anuncios: PROMOTED, nombre', 'PROMOTED', { ...titulo, color: '#1f1f1f', ref: 254.67, y: 148 })
    aro(R, 'Anuncios: PROMOTED, aro', 257.33, 155.6, '#4a4a4a')
  })
  rotulo('PROMOTED, código', abajo('promoted'), () => texto(R, 'Anuncios: PROMOTED, código', '¶ AD-1039', { ...codigo, color: '#3f3f3f', ref: 256, y: 308.5 }))
  rotulo('SPONSORED, nombre', arriba('sponsored'), () => {
    texto(R, 'Anuncios: SPONSORED, nombre', 'SPONSORED', { ...titulo, color: '#cacace', ref: 585.33, y: 147 })
    aro(R, 'Anuncios: SPONSORED, aro', 587.67, 158.33, '#bdbdc3')
  })
  rotulo('SPONSORED, formato', abajo('sponsored'), () => texto(R, 'Anuncios: SPONSORED, formato', 'FORMAT B', { ...codigo, color: '#a9aab2', ref: 584.67, y: 423.33 }))
  rotulo('AD IMPRESSIONS, nombre', arriba('impresiones'), () => {
    texto(R, 'Anuncios: AD IMPRESSIONS, nombre', 'AD IMPRESSIONS', { ...titulo, color: '#1f1f1f', ref: 585.33, y: 467.6 })
    aro(R, 'Anuncios: AD IMPRESSIONS, aro', 588.33, 475, '#5a5a5a')
  })
  rotulo('AD IMPRESSIONS, código', abajo('impresiones'), () => texto(R, 'Anuncios: AD IMPRESSIONS, código', '¶ AD-9184', { ...codigo, color: '#3f3f3f', ref: 586.67, y: 613.9 }))
}

/** Recorta un polígono convexo [[x, y]] a una caja (Sutherland–Hodgman). */
function recorta(poligono, [x0, y0, x1, y1]) {
  const lados = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]], [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]]
  let out = poligono
  for (const [dentro, corte] of lados) {
    const entra = out
    out = []
    entra.forEach((p, i) => {
      const q = entra[(i + 1) % entra.length]
      if (dentro(p)) out.push(p)
      if (dentro(p) !== dentro(q)) out.push(corte(p, q))
    })
  }
  return out
}

/**
 * El reloj del panel SPONSORED, dibujado (no hay foto de un reloj en la biblioteca), como en el cuadro 395: la correa
 * lila en diagonal que se sale del panel (recortada a él), la caja gris girada, la pantalla negra con un brillo morado,
 * la corona y el botón. Crece con el panel.
 */
function reloj(R) {
  const panel = M.sponsored[REF]
  const [px0, py0, px1, py1] = panel
  const [cx, cy, w, h] = [(px0 + px1) / 2, (py0 + py1) / 2, px1 - px0, py1 - py0]
  const sitio = { x: r5(cx / W), y: r5(cy / H), ...vida }
  // La correa: una banda de 68 de ancho que entra por arriba en x 913 y sale por abajo en x 728 (a unos 59°).
  const [ax, ay, bx, by] = [913.5, 132, 728, 439]
  const largo = Math.hypot(bx - ax, by - ay)
  const [ux, uy] = [(bx - ax) / largo, (by - ay) / largo]
  const [nx, ny] = [-uy, ux]
  const banda = [[-200, -34], [largo + 200, -34], [largo + 200, 34], [-200, 34]].map(([t, s]) => [ax + ux * t + nx * s, ay + uy * t + ny * s])
  const correa = recorta(banda, panel)
  R.capa({
    tipo: 'forma', nombre: 'Anuncios: reloj, correa', forma: 'free', ancho: px(w), alto: px(h), color: '#4f4e60', color2: '#6c6b80', relleno: 'degradado', angulo: 300, ...sitio,
    contornos: [{ puntos: correa.map(([x, y]) => [r5((x - cx) / w), r5((y - cy) / h)]) }],
  })
  // La caja va a lo largo de la correa, girada 31° a la derecha (el giro positivo va como las agujas del reloj). Las
  // piezas se colocan en sus ejes: u hacia la derecha de la caja y v hacia arriba (a lo largo de la correa), desde su centro.
  const [ccx, ccy, giro] = [780, 262, 31]
  const g = (giro * Math.PI) / 180
  const en = (u, v) => [ccx + u * Math.cos(g) + v * Math.sin(g), ccy + u * Math.sin(g) - v * Math.cos(g)]
  const pieza = (nombre, u, v, ancho, alto, color, extra = {}) => {
    const [x, y] = en(u, v)
    R.capa({ tipo: 'forma', nombre: `Anuncios: reloj, ${nombre}`, forma: 'rect', ancho: px(ancho), alto: px(alto), giro, color, x: r5(x / W), y: r5(y / H), ...vida, ...extra })
  }
  pieza('sombra', 6, -8, 112, 204, '#121216', { esquinas: 0.24, opacidad: 0.55, propiedades: { desenfoque: 0.014 } })
  pieza('caja', 0, 0, 104, 196, '#9a9aa0', { esquinas: 0.22, color2: '#56565c', relleno: 'degradado', angulo: 120 })
  pieza('canto', 43, 0, 16, 172, '#626268', { esquinas: 0.4, color2: '#4a4a50', relleno: 'degradado', angulo: 0 })
  pieza('pantalla', -8, 0, 80, 180, '#101014', { esquinas: 0.2 })
  pieza('brillo', -30, -14, 18, 100, '#5a48b8', { esquinas: 0.5, opacidad: 0.5, propiedades: { desenfoque: 0.008 } })
  pieza('corona', 50, 46, 26, 30, '#5c5c62', { esquinas: 0.45, color2: '#3c3c42', relleno: 'degradado', angulo: 90 })
  pieza('botón', 47, -26, 10, 40, '#505056', { esquinas: 0.5 })
}

/** «ATTENTION TO», «Ad Revenue», el texto de debajo y «Details ↗»: un bloque que se sujeta a «Details». */
function bloque(R) {
  // Al principio el bloque asoma por el borde izquierdo de la web: cada texto lleva una máscara que deja ver solo lo que
  // queda a la derecha de ese borde (la máscara va en el sitio del texto: se pasa a él con lo que hace el compuesto).
  const claves = clavesDe(sigue('details'))
  // Las claves van de dos en dos (cada imagen quieta): la 2·i es la de la imagen i.
  const borde = quieta((i) => {
    const k = claves[2 * i]
    const off = (k.x - 0.5) * W
    return r5((W / 2 + (T[i][0] - W / 2 - off) / k.escala) / W)
  })
  const mascara = { mascara: { forma: 'half', x: borde[0][1], y: 0.5, giro: -90 }, animar: { mascaraX: { curva: 'constante', claves: borde } } }
  R.compuesto('Anuncios: Ad Revenue', () => {
    const t = (nombre, cadena, o) => texto(R, `Anuncios: ${nombre}`, cadena, { ...o, mascara })
    t('ATTENTION TO', 'ATTENTION TO', { fuente: PLEX, E: 6.7, peso: 500, color: '#4a4a4a', ref: 243.33, y: 421.9, espaciado: 0.13 })
    t('Ad', 'Ad', { peso: 300, E: 46.8, color: '#161616', ref: 242.2, y: 463.9 })
    t('Revenue', 'Revenue', { peso: 300, E: 46.8, color: '#161616', ref: 242.2, y: 509.2 })
    const cuerpo = { E: 7.3, peso: 500, color: '#2f2f2f' }
    t('texto 1', 'Monetizing user attention', { ...cuerpo, ref: 243.33, y: 600 })
    t('texto 2', 'through targeted ads,', { ...cuerpo, ref: 243.33, y: 610.67 })
    t('texto 3', 'across experiences.', { ...cuerpo, ref: 243.33, y: 621.33 })
    t('Details', 'Details ↗', { E: 7.2, peso: 500, color: '#2e2e2e', ref: 462.2, y: 622 })
  }, { claves, curva: 'constante', desenfoqueDeClaves: false })
}

/** Las cifras: «TOTAL REVENUE», «Total revenue  $1.84M» y «Change, 30 days  +12.6%» (se separan a media escena). */
function cifras(R) {
  const cifra = { fuente: PLEX, E: 22.3, color: '#1b1b1b' }
  const pequeno = { E: 6.6, peso: 500, color: '#333333' }
  sujeto(R, 'Anuncios: total', sigue('precio'), () => {
    texto(R, 'Anuncios: TOTAL REVENUE', 'TOTAL REVENUE', { fuente: PLEX, E: 5.75, peso: 500, color: '#4d4d4d', ref: 767.33, y: 455, espaciado: 0.157 })
    texto(R, 'Anuncios: Total revenue', 'Total revenue', { ...pequeno, ref: 768, y: 594.1 })
    texto(R, 'Anuncios: $1.84M', '$1.84M', { ...cifra, ref: 772.2, y: 616.2 })
  })
  sujeto(R, 'Anuncios: cambio', sigue('cambio'), () => {
    texto(R, 'Anuncios: Change, 30 days', 'Change, 30 days', { ...pequeno, ref: 898, y: 593.8 })
    texto(R, 'Anuncios: +12.6%', '+12.6%', { ...cifra, ref: 902.9, y: 616.4 })
  })
}

// ─────────────── Fondo ───────────────
/**
 * Las luces ajustadas llevan un color cada dos cuadros; en el video la aurora también va a 24 por segundo: cada luz
 * toma el color medido dentro de cada imagen y lo mantiene hasta la siguiente.
 */
function sostenida(capa) {
  if (!capa.colorClaves) return capa
  const colorClaves = Object.fromEntries(Object.entries(capa.colorClaves).map(([nombre, lista]) => {
    const toma = (i) => {
      const [a, b] = [G[i] / 60 - 1e-6, (G[i + 1] ?? FIN) / 60 - 1e-6]
      const dentro = lista.find(([t]) => t >= a && t < b)
      return (dentro ?? lista.reduce((m, c) => (Math.abs(c[0] - a) < Math.abs(m[0] - a) ? c : m)))[1]
    }
    return [nombre, quieta(toma)]
  }))
  return { ...capa, colorClaves }
}

/** La aurora: un azul noche casi negro y las luces ajustadas al video (anuncios.capas.json, con ajustar-fondo). */
export function fondoAnuncios(R) {
  R.capa({ tipo: 'forma', nombre: 'Anuncios: fondo', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#001513', ...vida })
  // Son 96 luces y en un compuesto caben 64 a la vez: van en dos.
  if (existsSync(new URL('./fondo7.capas.json', import.meta.url))) {
    const luces = capas('fondo7').map(sostenida)
    const mitad = Math.ceil(luces.length / 2)
    R.compuesto('Anuncios: luces', () => luces.slice(0, mitad).forEach((c) => R.capa({ ...c, ...vida })))
    R.compuesto('Anuncios: luces 2', () => luces.slice(mitad).forEach((c) => R.capa({ ...c, ...vida })))
  }
}

/** La escena entera, encima de su fondo. */
export function anuncios(R) {
  fondoAnuncios(R)
  tarjeta(R)
  cabecera(R)
  paneles(R)
  bloque(R)
  cifras(R)
}
