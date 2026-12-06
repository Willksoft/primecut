/**
 * Escenas 8 y 9 de «Atención» (cuadros 412 a 537): el coche visto desde arriba.
 * Sobre gris muy oscuro, dos pares de arcos de luz se abren hacia los lados (son los brillos del morro y de la cola de un
 * coche negro) mientras en el centro se escribe «What», «What You», «What You Have» en IBM Plex Mono. La luz recorre el
 * coche (techo, retrovisores, faros) hasta que se ve entero, gris y luminoso; el fondo se aclara hasta el blanco, el
 * coche queda como una radiografía oscura, el texto pasa a «Priceless» y entra un HUD de plano técnico (Index / 07, Scan,
 * esquinas, cotas «L 4,610 mm» y «W 1,990 mm», regla, REF y FRAME). Al final el coche gira y se desenfoca; corte a la 10.
 *
 * El coche es un render 3D: no se pega del video, se dibuja con formas. Cada imagen clave está calcada por tonos con
 * agent/utilidades/calcar-tonos.py (coche.calcos.json: un fondo y de 3 a 16 formas «free» con huecos, cada una con su
 * color y su desenfoque). El video va a 24 imágenes por segundo: hasta la 449 cada imagen tiene su calco; desde la 452
 * se funden dos calcos clave con el peso medido para cada imagen (el de encima con opacidad w), con dos claves por
 * imagen para que no se deslice entre una y otra. Los textos y el HUD son capas normales, editables.
 */
import { readFileSync } from 'node:fs'
import { cuadro, SANS } from './comun.mjs'

const INI = 412
/** Primer cuadro de la escena 10. */
const FIN = 538
const W = 1280
const H = 720
const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Píxeles de 720 de alto → altos del cuadro. */
const px = (p) => r5(p / 720)
const PLEX = 'web:ibm-plex-mono:latin:400-700:IBM Plex Mono'
const { calcos: CALCOS, pesos: PESOS } = JSON.parse(readFileSync(new URL('./coche.calcos.json', import.meta.url), 'utf8'))

/** Primer cuadro de cada imagen del video (24 por segundo: 2 o 3 cuadros de 60 cada una). */
const G = [
  412, 414, 417, 419, 422, 424, 427, 429, 432, 434, 437, 439, 442, 444, 447, 449, 452, 454, 457, 459, 462, 464, 467, 469,
  472, 474, 477, 479, 482, 484, 487, 489, 492, 494, 497, 499, 502, 504, 507, 509, 512, 514, 517, 519, 522, 524, 527, 529,
  532, 534, 537,
]
const siguiente = (g) => G[G.indexOf(g) + 1] ?? FIN
/** Las capas cambian a mitad de cuadro: así cada cuadro entero cae dentro de una sola imagen. */
const borde = (n) => cuadro(n - 0.5)

/**
 * Claves que mantienen cada imagen quieta: una al empezar (la primera, cuando empieza la capa) y otra igual medio cuadro
 * antes de la siguiente. La curva «constante» de la aplicación es velocidad constante, no «mantener».
 * `valor(g)` → el valor en la imagen que empieza en `g`; `grupos`: las imágenes en que vive la capa.
 */
const quieta = (grupos, valor) => grupos.flatMap((g, i) => [[i === 0 ? borde(g) : cuadro(g), valor(g)], [borde(siguiente(g)), valor(g)]])

// ─────────────── El coche (calcos) ───────────────
/** Un calco: su fondo (todo el cuadro) y sus tonos, en un compuesto que vive de `desde` a `hasta` (cuadros). */
function calco(R, n, desde, hasta, opacidades) {
  const { fondo, capas } = CALCOS[n]
  const vida = { en: borde(desde), hasta: borde(hasta) }
  R.compuesto(
    `Coche: calco ${n}`,
    () => {
      R.capa({ tipo: 'forma', nombre: `Coche ${n}: fondo`, forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: fondo, ...vida })
      for (const c of capas) {
        R.capa({ tipo: 'forma', forma: 'free', huecos: true, ancho: r5(W / H), alto: 1, x: 0.5, y: 0.5, ...c, nombre: `Coche ${n}: ${c.nombre}`, ...vida })
      }
    },
    opacidades ? { claves: opacidades.map(([en, o]) => ({ en, opacidad: o })), curva: 'constante', desenfoqueDeClaves: false } : {},
  )
}

function coche(R) {
  // Hasta la 449, una imagen calcada por imagen del video.
  for (const g of G.filter((g) => g < 452)) calco(R, g, g, siguiente(g))
  // Desde la 452, claves fundidas: la de abajo entera y la siguiente encima con el peso medido.
  const claves = [...new Set(Object.values(PESOS).flatMap(([a, b]) => [a, b]))].sort((x, y) => x - y)
  const tramo = G.filter((g) => g >= 452)
  claves.forEach((k, i) => {
    const antes = claves[i - 1]
    const despues = claves[i + 1] ?? FIN
    // Encima de la anterior mientras entra (peso w), y entera desde su imagen hasta la siguiente clave.
    const grupos = tramo.filter((g) => (antes !== undefined && g > antes && g < k) || (g >= k && g < despues))
    const peso = (g) => (g >= k ? 1 : PESOS[g][2])
    // La aplicación no guarda capas de menos de 0,02 s: la última imagen (un solo cuadro) sigue uno más, bajo la escena 10.
    calco(R, k, grupos[0], despues === FIN && despues - grupos[0] < 2 ? FIN + 1 : despues, quieta(grupos, peso))
  })
  // Una franja oscura en el borde derecho del video (se ve cuando el fondo se aclara).
  R.capa({ tipo: 'forma', nombre: 'Coche: borde derecho', forma: 'rect', ancho: px(7), alto: 1.2, x: r5(1276.5 / W), y: 0.5, color: '#1e1e1e', en: borde(INI), hasta: borde(FIN) })
}

// ─────────────── El texto del centro ───────────────
/** Tamaño de la letra (píxeles de 720) y estrechado: IBM Plex Mono algo condensada. */
const LETRA = 32.6
const ESTRECHO = 0.9
/** La mitad de las mayúsculas, en píxeles de 720. */
const YT = 362.6

function texto(R, nombre, t, { desde, hasta, izquierda, centro, y = YT, escala = 1, estrecho = ESTRECHO, peso = 400, colores }) {
  const grupos = G.filter((g) => g >= desde && g < hasta)
  R.capa({
    tipo: 'texto', nombre, texto: t, fuente: PLEX, peso, letra: px(LETRA * escala),
    ...(centro !== undefined ? { alineacion: 'centro', x: r5(centro / W) } : { alineacion: 'izquierda', izquierda: r5(izquierda / W) }),
    y: r5(y / H), color: colores(grupos[0]), valores: { escalaX: estrecho },
    en: borde(desde), hasta: borde(hasta),
    colorClaves: { color: quieta(grupos, colores) },
  })
}

/** Color del texto en cada imagen (medido): claro sobre lo oscuro, se apaga cuando el coche se ilumina. */
const TONO = {
  412: 221, 432: 218, 437: 218, 439: 216, 442: 217, 444: 215, 447: 207, 452: 208, 472: 196, 474: 179, 477: 160, 479: 145,
  482: 128, 484: 113, 487: 118, 489: 122, 492: 123, 494: 123, 497: 112,
  502: 144, 504: 155, 507: 158, 509: 158, 512: 157, 514: 167, 517: 166, 522: 165, 527: 166, 529: 165, 532: 153, 534: 150, 537: 151,
}
const gris = (v) => `#${Math.round(v).toString(16).padStart(2, '0').repeat(3)}`
const tono = (g) => gris(TONO[Math.max(...Object.keys(TONO).map(Number).filter((k) => k <= g))])

function textos(R) {
  // «What» entra estrecho y pequeño y se abre en cuatro imágenes (escala del alto y estrechado medidos).
  const entra = [[412, 0.8, 0.78], [414, 1, 0.88], [417, 1, 0.92], [419, 1, 0.97]]
  for (const [g, escala, estrecho] of entra) {
    texto(R, `Coche: What (${g})`, 'What', { desde: g, hasta: siguiente(g), centro: 640, escala, estrecho: ESTRECHO * estrecho, colores: tono })
  }
  texto(R, 'Coche: What', 'What', { desde: 422, hasta: 424, centro: 640, colores: tono })
  texto(R, 'Coche: What You', 'What You', { desde: 424, hasta: 432, izquierda: 563.9, colores: tono })
  texto(R, 'Coche: What You Have', 'What You Have', { desde: 432, hasta: 499, izquierda: 522.4, colores: tono })
  texto(R, 'Coche: Priceless', 'Priceless', { desde: 502, hasta: FIN, izquierda: 563.6, y: 361.4, colores: tono })
}

// ─────────────── El HUD de plano técnico ───────────────
/** Una raya de (x0, y0) a (x1, y1) en píxeles, de `grueso` píxeles; con `opacidad`, translúcida. */
function raya(R, nombre, x0, y0, x1, y1, color, vida, grueso = 1, opacidad) {
  const horizontal = Math.abs(y1 - y0) < Math.abs(x1 - x0)
  R.capa({
    tipo: 'forma', nombre, forma: 'rect', color, ...vida,
    ancho: px(horizontal ? Math.abs(x1 - x0) : grueso), alto: px(horizontal ? grueso : Math.abs(y1 - y0)),
    x: r5((x0 + x1) / 2 / W), y: r5((y0 + y1) / 2 / H),
    ...(opacidad !== undefined ? { opacidad } : {}),
  })
}

function rotulo(R, nombre, t, { fuente = SANS, peso = 400, E, color, izquierda, derecha, centro, y, vida, giro, espaciado, opacidad }) {
  const sitio = derecha !== undefined ? { alineacion: 'derecha', derecha: r5(derecha / W) } : centro !== undefined ? { alineacion: 'centro', x: r5(centro / W) } : { alineacion: 'izquierda', izquierda: r5(izquierda / W) }
  R.capa({ tipo: 'texto', nombre, texto: t, fuente, peso, letra: px(E), color, ...sitio, y: r5(y / H), ...vida, ...(giro ? { giro } : {}), ...(espaciado ? { valores: { espaciado } } : {}), ...(opacidad !== undefined ? { opacidad } : {}) })
}

/**
 * El HUD: rótulos arriba y abajo, cuatro esquinas alrededor del coche, dos cotas con su medida, una barra de progreso y
 * reglas en los bordes. Entra con el fondo claro (opacidad medida por imagen) y se queda hasta el corte.
 */
function hud(R) {
  const desde = 497
  const vida = { en: borde(desde), hasta: borde(FIN) }
  // Todo el HUD es negro translúcido: su tinta sigue al fondo (medida sin umbral en 512, 520 y 528; un gris opaco se
  // aclara de más cuando el fondo pasa de gris a blanco). Lo de arriba es más oscuro que lo de abajo. Las rayas caen a
  // medio píxel, repartidas entre dos filas o columnas, como en el original.
  const NEGRO = '#000000'
  const ABAJO = 0.41
  const MARCAS = 0.32
  const grupos = G.filter((g) => g >= desde)
  const entra = { 497: 0.8, 499: 0.87, 502: 0.9 }
  // El hueco de la medida del largo es una pastilla gris clara que se enciende mientras el fondo se aclara (medida por imagen).
  const pastilla = { 504: 0, 507: 0.16, 509: 0.31, 512: 0.48, 514: 0.64, 517: 0.8, 519: 0.9 }
  R.compuesto(
    'Coche: HUD',
    () => {
      // Arriba: «□ Index / 07», «⛶ Scan» y «>> Chassis / TopView.Orthographic )».
      R.capa({ tipo: 'forma', nombre: 'HUD: icono index', forma: 'rect', vacia: true, grosor: px(1), ancho: px(6.5), alto: px(6.5), x: r5(41.5 / W), y: r5(33.5 / H), color: NEGRO, opacidad: 0.57, ...vida })
      rotulo(R, 'HUD: Index / 07', 'Index / 07', { E: 10.4, color: NEGRO, opacidad: 0.57, izquierda: 50.5, y: 33.6, vida, espaciado: 0.04 })
      R.capa({ tipo: 'forma', nombre: 'HUD: icono scan', forma: 'rect', vacia: true, grosor: px(1.3), ancho: px(9), alto: px(9), esquinas: 0.15, x: r5(625 / W), y: r5(33.5 / H), color: NEGRO, opacidad: 0.36, ...vida })
      raya(R, 'HUD: icono scan, raya', 622.5, 33.5, 627.5, 33.5, NEGRO, vida, 1.2, 0.36)
      rotulo(R, 'HUD: Scan', 'Scan', { E: 10.4, color: NEGRO, opacidad: 0.535, izquierda: 635.6, y: 33.6, vida, espaciado: 0.04 })
      rotulo(R, 'HUD: Chassis', '>> Chassis', { E: 8.6, color: NEGRO, opacidad: 0.54, derecha: 1241.5, y: 27.6, vida })
      rotulo(R, 'HUD: TopView', 'TopView.Orthographic )', { E: 8.4, color: NEGRO, opacidad: 0.53, derecha: 1241.5, y: 38, vida })
      // Las cuatro esquinas alrededor del coche.
      const esquina = (nombre, x, y, dx, dy) => {
        raya(R, `HUD: esquina ${nombre}, lado`, x, y, x + dx * 12, y, NEGRO, vida, 1, MARCAS)
        raya(R, `HUD: esquina ${nombre}, alto`, x, y, x, y + dy * 12, NEGRO, vida, 1, MARCAS)
      }
      esquina('arriba izquierda', 154.5, 106.5, 1, 1)
      esquina('arriba derecha', 1132.5, 106.5, -1, 1)
      esquina('abajo izquierda', 154.5, 612.5, 1, -1)
      esquina('abajo derecha', 1132.5, 612.5, -1, -1)
      // Cota del largo: la raya va entera y la tapa la pastilla de la medida.
      raya(R, 'HUD: cota largo', 162, 648, 1128, 648, NEGRO, vida, 1, 0.15)
      raya(R, 'HUD: cota largo, tope izquierdo', 162.9, 643.8, 162.9, 651.8, NEGRO, vida, 1, 0.19)
      raya(R, 'HUD: cota largo, tope derecho', 1126.5, 643.8, 1126.5, 651.8, NEGRO, vida, 1, 0.19)
      R.capa({
        tipo: 'forma', nombre: 'HUD: pastilla de la medida', forma: 'rect', color: '#f4f4f4', ancho: px(66), alto: px(10), x: r5(644.5 / W), y: r5(647.6 / H), ...vida,
        claves: quieta(grupos, (g) => pastilla[g] ?? (g < 504 ? 0 : 1)).map(([en, o]) => ({ en, opacidad: o })), curva: 'constante', desenfoqueDeClaves: false,
      })
      rotulo(R, 'HUD: L 4,610 mm', 'L  4,610 mm', { fuente: PLEX, E: 7.7, color: NEGRO, opacidad: 0.46, centro: 645.4, y: 647.5, vida })
      // Cota del ancho, en vertical y entera: la medida girada va a su derecha, sin pastilla.
      raya(R, 'HUD: cota ancho', 1180, 150, 1180, 573.5, NEGRO, vida, 1, 0.13)
      raya(R, 'HUD: cota ancho, tope de arriba', 1176, 150, 1184, 150, NEGRO, vida, 1, 0.23)
      raya(R, 'HUD: cota ancho, tope de abajo', 1176, 573.2, 1184, 573.2, NEGRO, vida, 1, 0.23)
      rotulo(R, 'HUD: W 1,990 mm', 'W  1,990 mm', { fuente: PLEX, E: 7.7, color: NEGRO, opacidad: 0.46, centro: 1185.3, y: 414.3, vida, giro: 90 })
      // Abajo: referencia, barra de progreso y coordenadas.
      rotulo(R, 'HUD: REF', 'REF  SR-07 / TOP', { fuente: PLEX, E: 7.4, color: NEGRO, opacidad: ABAJO, izquierda: 37, y: 682.5, vida })
      rotulo(R, 'HUD: SCALE', 'SCALE  1 : 20', { fuente: PLEX, E: 7.4, color: NEGRO, opacidad: ABAJO, izquierda: 37, y: 693, vida })
      raya(R, 'HUD: barra', 533, 686.5, 747, 686.5, NEGRO, vida, 1, 0.103)
      raya(R, 'HUD: barra, hecho', 533, 686.5, 607, 686.5, NEGRO, vida, 1, 0.243)
      rotulo(R, 'HUD: 35%', '35%', { fuente: PLEX, E: 7, color: NEGRO, opacidad: 0.35, izquierda: 754.5, y: 686.4, vida })
      rotulo(R, 'HUD: XYZ', 'X 0.000   Y 0.000   Z 1.180', { fuente: PLEX, E: 7, color: NEGRO, opacidad: ABAJO, derecha: 1241.5, y: 682.5, vida })
      rotulo(R, 'HUD: FRAME', 'FRAME  0412 / 1200', { fuente: PLEX, E: 7, color: NEGRO, opacidad: ABAJO, derecha: 1241.5, y: 693, vida })
      // Reglas: marcas cada 80 píxeles abajo y en los lados.
      for (let k = 0; k < 16; k++) raya(R, `HUD: regla de abajo ${k + 1}`, 37.5 + 80 * k, 705, 37.5 + 80 * k, 712, NEGRO, vida, 1.6, 0.76)
      for (let k = 0; k < 7; k++) raya(R, `HUD: regla izquierda ${k + 1}`, 5, 160 + 80 * k, 10, 160 + 80 * k, NEGRO, vida, 1, MARCAS)
      for (let k = 0; k < 8; k++) raya(R, `HUD: regla derecha ${k + 1}`, 1265, 80 + 80 * k, 1270, 80 + 80 * k, NEGRO, vida, 1, MARCAS)
    },
    { claves: quieta(grupos, (g) => entra[g] ?? 1).map(([en, o]) => ({ en, opacidad: o })), curva: 'constante', desenfoqueDeClaves: false },
  )
}

export function cocheEscena(R) {
  coche(R)
  textos(R)
  hud(R)
}
