/**
 * Escena 10 de «Atención» (cuadros 538 a 603): el contador del día.
 * Sobre un degradado violeta que se encoge y sube (lavanda arriba, azul noche abajo), una tarjeta negra llega inclinada,
 * con la parte de arriba hacia delante, y se endereza: un reloj de arena, «Attention Balance», «[ DAILY»,
 * «AVAILABLE TODAY» y un reloj que cuenta hacia atrás desde 24:00:00. La tarjeta crece hacia abajo y caen, una tras
 * otra, tres sub-tarjetas (Entertainment, Knowledge, Creativity) que giran sobre su borde de arriba con perspectiva,
 * claras al llegar y oscuras al asentarse. Cuatro cruces en las esquinas. Corte seco a la escena 11 en el 604.
 *
 * Lo medido está en temporizador.json: el degradado son 21 bandas de dos colores sacadas de un cuadro de referencia,
 * con la escala y el desplazamiento de cada imagen; los bordes de arriba y abajo de la tarjeta; lo que marca el reloj.
 * La inclinación es «Inclinar hacia atrás» (a-tilt3d) en una capa de ajuste dentro de cada compuesto, con el eje del
 * giro en el centro del cuadro: el ángulo de cada imagen sale del alto medido.
 */
import { readFileSync } from 'node:fs'
import { cuadro, cruz } from './comun.mjs'

const DATOS = JSON.parse(readFileSync(new URL('./temporizador.json', import.meta.url), 'utf8'))
/** Primer cuadro de cada imagen del video (24 por segundo). */
const G = DATOS.grupos
const INI = G[0]
/** Primer cuadro de la escena 11. */
const FIN = DATOS.fin
const W = 1280
const H = 720
const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Píxeles de 720 de alto → altos del cuadro. */
const px = (p) => r5(p / H)
const siguiente = (g) => G[G.indexOf(g) + 1] ?? FIN
/** Las capas cambian a mitad de cuadro: así cada cuadro entero cae dentro de una sola imagen. */
const borde = (n) => cuadro(n - 0.5)
/** Dos claves por imagen (al empezar y medio cuadro antes de la siguiente): cada imagen se queda quieta. */
const quieta = (grupos, valor) => grupos.flatMap((g, i) => [[i === 0 ? borde(g) : cuadro(g), valor(g)], [borde(siguiente(g)), valor(g)]])
/** Claves de posición u opacidad que se quedan quietas en cada imagen, con la curva que no resbala entre una y otra. */
const claves = (grupos, valor) => ({ claves: quieta(grupos, (g) => g).map(([en, g]) => ({ en, ...valor(g) })), curva: 'constante', desenfoqueDeClaves: false })
const vida = { en: borde(INI), hasta: borde(FIN) }

const GEIST = 'web:geist:latin:400-600:Geist'
const GEIST_MONO = 'web:geist-mono:latin:400-500:Geist Mono'

// ─────────────── El degradado violeta ───────────────
/**
 * Las bandas son las filas de un cuadro de referencia; en cada imagen la textura entera se escala (1/a) y se mueve:
 * la fila y del cuadro muestra la fila a·y + b de la referencia. Cada banda lleva sus claves. Una capa con claves se
 * pinta primero en su sitio de partida, dentro del cuadro, y luego se mueve y se escala: lo que quede fuera en ese
 * sitio se pierde, y a lo ancho no pasa del cuadro. Por eso cada banda parte encogida a la escala más pequeña que
 * llega a tener (la de la última imagen), metida en el cuadro y a todo su ancho, y sus claves solo la agrandan.
 * Cada banda se alarga unas filas por abajo (con su degradado seguido) y la siguiente la tapa: sin eso, los bordes
 * suaves de las dos dejan ver una raya del fondo al agrandarse. Debajo, el azul noche llena lo que no cubren.
 */
const SOLAPE = 3
/** El color que sigue la recta de c0 a c1 (t = 1 es c1; más allá, se prolonga). */
function sigue(c0, c1, t) {
  const v = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2].map((i) => Math.round(Math.max(0, Math.min(255, v(c0, i) + (v(c1, i) - v(c0, i)) * t))).toString(16).padStart(2, '0')).join('')}`
}

function fondo(R) {
  const { noche, bandas, claves: ab } = DATOS.fondo
  const A = Math.max(...Object.values(ab).map(([a]) => a))
  R.compuesto('Contador: degradado violeta', () => {
    R.capa({ tipo: 'forma', nombre: 'Degradado: azul noche', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: noche, ...vida })
    bandas.forEach(([y0, y1, c0, c1], i) => {
      const fin = y1 + SOLAPE
      const yc = (y0 + fin) / 2
      const alto = (fin - y0 + 1) / A
      const partida = Math.min(Math.max(yc / A, alto / 2), H - alto / 2)
      R.capa({
        tipo: 'forma', nombre: `Degradado: banda ${i + 1}`, forma: 'rect', ancho: r5(W / H), alto: px(alto), x: 0.5, y: r5(partida / H),
        relleno: 'degradado', angulo: 90, color: c0, color2: sigue(c0, c1, (fin - y0 + 1) / (y1 - y0 + 1)), ...vida,
        ...claves(G, (g) => {
          const [a, b] = ab[g]
          return { y: r5((yc - b) / a / H), escala: r5(A / a) }
        }),
      })
    })
  })
}

// ─────────────── La tarjeta del contador ───────────────
const CARTA = { izq: 352.55, der: 927.4, radio: 10.5, color: '#0a0a0a' }
/** Alto de la tarjeta antes de crecer (con la inclinación se ve más baja). */
const ALTO0 = 230.5
/** Dentro del compuesto la tarjeta va centrada en el eje del giro: su borde de arriba cae aquí. */
const ARRIBA0 = 360 - ALTO0 / 2
/** Distancia de la cámara de «Inclinar hacia atrás»: 3 altos del cuadro. */
const CAMARA = 3 * H

/**
 * Un efecto de capa gira el cuadro entero alrededor de la fila 360, en el sitio de la capa dentro de su compuesto (lo
 * mueve el compuesto después): cada capa de un grupo lleva el mismo efecto con las mismas claves y el grupo gira junto
 * alrededor de esa fila. Con «Inclinación 3D» en −1, lo de arriba viene hacia delante; tal cual, lo de abajo.
 */
/** Filas que se ven de una tarjeta de alto `h` centrada en el eje, inclinada `t` radianes con lo de arriba delante. */
function proyecta(t, h) {
  const m = h / 2
  return [360 - (m * Math.cos(t) * CAMARA) / (CAMARA - m * Math.sin(t)), 360 + (m * Math.cos(t) * CAMARA) / (CAMARA + m * Math.sin(t))]
}
/** Alto que se ve de un panel de alto `h` colgado del eje (su borde de arriba), con lo de abajo hacia delante. */
const colgado = (t, h) => (h * Math.cos(t) * CAMARA) / (CAMARA - h * Math.sin(t))
/** El ángulo que da un alto visto (por bisección; más inclinado, más bajo se ve). */
function angulo(visto, alto) {
  let lo = 0
  let hi = 1.3
  for (let i = 0; i < 60; i++) {
    const t = (lo + hi) / 2
    if (alto(t) > visto) lo = t
    else hi = t
  }
  return (lo + hi) / 2
}

/** Para cada imagen: inclinación (radianes), alto de la tarjeta y cuánto baja el compuesto (píxeles). */
const TARJETA = Object.fromEntries(
  G.map((g) => {
    const [T, B] = DATOS.tarjeta[g]
    const medido = B - T
    // Hasta la 553 llega inclinada con lo de arriba hacia delante; desde la 556 ya está derecha y crece.
    const t = g < 556 && medido < ALTO0 ? angulo(medido, (x) => {
      const [a, b] = proyecta(x, ALTO0)
      return b - a
    }) : 0
    const [a, b] = proyecta(t, ALTO0)
    return [g, { t, alto: t > 0 ? ALTO0 : Math.max(ALTO0, medido), baja: t > 0 ? (T + B) / 2 - (a + b) / 2 : T - ARRIBA0, T }]
  }),
)

/** «Inclinar hacia atrás» en una capa, con su fuerza en cada imagen (y 0 desde la imagen siguiente a la última). */
function inclina(grupos, fuerza, ajuste) {
  const fin = siguiente(grupos.at(-1))
  const lista = fin < FIN ? [...grupos, fin] : grupos
  return {
    efectos: [{ efecto: 'a-tilt3d', fuerza: 0, ajustes: { rx: ajuste } }],
    animar: { 'fuerza:a-tilt3d': { curva: 'constante', claves: quieta(lista, (g) => (g === fin ? 0 : r5(fuerza(g)))) } },
  }
}

/**
 * La tarjeta llega a oscuras y se enciende en unas imágenes (medido en el reloj, que pasa de 174 a 250, y en el cuerpo,
 * que pasa de 2,5 a 10): un velo negro sobre todo lo de la tarjeta y otro solo sobre su cuerpo, que se apagan.
 */
const VELO_TODO = { 538: 0.304, 541: 0.096, 543: 0.056, 546: 0.032, 548: 0.024, 551: 0.012, 553: 0.008 }
const VELO_CUERPO = { 538: 0.62, 541: 0.28, 543: 0.1, 546: 0.07, 548: 0.08, 551: 0.09, 553: 0.01 }

/** El reloj de arena del icono: arriba y abajo rectos, la cintura en el medio. */
const ARENA = [
  [-0.5, -0.5], [0.5, -0.5], [0.5, -0.22], [0.3, -0.08], [0.2, 0], [0.3, 0.08], [0.5, 0.22], [0.5, 0.5],
  [-0.5, 0.5], [-0.5, 0.22], [-0.3, 0.08], [-0.2, 0], [-0.3, -0.08], [-0.5, -0.22],
]

function tarjeta(R) {
  const cx = (CARTA.izq + CARTA.der) / 2
  const ancho = CARTA.der - CARTA.izq
  /** Lo de dentro va medido desde el borde de arriba de la tarjeta. */
  const yy = (rel) => r5((ARRIBA0 + rel) / H)
  // Lo que vive mientras llega inclinada lleva la inclinación (lo de arriba hacia delante) hasta enderezarse.
  const inclinadas = G.filter((g) => TARJETA[g].t > 0)
  const llega = inclina(inclinadas, (g) => TARJETA[g].t / 0.65, -1)
  const texto = (nombre, t, { fuente = GEIST, peso = 400, E, color, izquierda, rel, espaciado, extra = llega }) =>
    R.capa({
      tipo: 'texto', nombre, texto: t, fuente, peso, letra: px(E), color, alineacion: 'izquierda', izquierda: r5(izquierda / W), y: yy(rel),
      ...(espaciado ? { valores: { espaciado } } : {}), ...vida, ...extra,
    })
  R.compuesto(
    'Contador: tarjeta',
    () => {
      // El cuerpo: dos rectángulos iguales; el de abajo baja cuando la tarjeta crece (juntos se ven como uno).
      const cuerpo = { tipo: 'forma', forma: 'rect', ancho: px(ancho), alto: px(ALTO0), x: r5(cx / W), y: r5(360 / H), color: CARTA.color, esquinas: r5((2 * CARTA.radio) / ALTO0), ...vida, ...llega }
      R.capa({ ...cuerpo, nombre: 'Tarjeta: cuerpo' })
      R.capa({ ...cuerpo, nombre: 'Tarjeta: cuerpo, parte de abajo', ...claves(G, (g) => ({ y: r5((ARRIBA0 + TARJETA[g].alto - ALTO0 / 2) / H) })) })
      // Mientras llega, a oscuras: un velo negro sobre el cuerpo y otro (al final) sobre todo lo de la tarjeta.
      const velo = (nombre, opacidad) =>
        R.capa({ ...cuerpo, nombre, color: '#000000', en: borde(INI), hasta: borde(siguiente(inclinadas.at(-1))), ...claves(inclinadas, (g) => ({ opacidad: opacidad[g] ?? 0 })) })
      velo('Tarjeta: velo del cuerpo al llegar', VELO_CUERPO)
      // Cabecera: el icono con su reloj de arena, «Attention Balance» y «[ DAILY».
      R.capa({ tipo: 'forma', nombre: 'Tarjeta: caja del icono', forma: 'rect', ancho: px(28), alto: px(28.5), x: r5(392.6 / W), y: yy(36.2), relleno: 'degradado', angulo: 90, color: '#1a1a1a', color2: '#3c3c3c', esquinas: r5(12 / 28), ...vida, ...llega })
      R.capa({
        tipo: 'forma', nombre: 'Tarjeta: reloj de arena', forma: 'free', contornos: [{ puntos: ARENA, cerrada: true }], ancho: px(11.5), alto: px(17), x: r5(393.2 / W), y: yy(36.2),
        relleno: 'degradado', angulo: 90, color: '#cbc5f6', color2: '#ece0f2', color3: '#bdb6ee', ...vida, ...llega,
      })
      texto('Tarjeta: Attention', 'Attention', { E: 12.45, color: '#a8a8a8', izquierda: 417.4, rel: 36.6 })
      texto('Tarjeta: Balance', 'Balance', { peso: 500, E: 12.45, color: '#e2e2e2', izquierda: 474.4, rel: 36.6 })
      texto('Tarjeta: DAILY', '[ DAILY', { fuente: GEIST_MONO, E: 11.2, color: '#707070', izquierda: 848.3, rel: 36.3 })
      R.capa({ tipo: 'forma', nombre: 'Tarjeta: raya', forma: 'rect', ancho: px(522), alto: px(1), x: r5(640 / W), y: yy(61.06), color: '#1e1e1e', ...vida, ...llega })
      texto('Tarjeta: AVAILABLE TODAY', 'AVAILABLE TODAY', { fuente: GEIST_MONO, E: 10.3, color: '#626262', izquierda: 377.5, rel: 89.8, espaciado: 0.05 })
      // El reloj: un texto por imagen, con lo que marca en ella (y su inclinación, fija en esa imagen). Sus cifras son de
      // ancho fijo, como en el original: así no baila al cambiar.
      for (const g of G) {
        const { t } = TARJETA[g]
        const fin = siguiente(g)
        // La aplicación no guarda una capa de un solo cuadro: esa empieza uno antes, transparente hasta su imagen.
        const vidaReloj =
          fin - g < 2
            ? { en: borde(g - 1), hasta: borde(fin), claves: [{ en: borde(g - 1), opacidad: 0 }, { en: borde(g), opacidad: 0 }, { en: cuadro(g), opacidad: 1 }, { en: borde(fin), opacidad: 1 }], curva: 'constante', desenfoqueDeClaves: false }
            : { en: borde(g), hasta: borde(fin) }
        const extra = { ...vidaReloj, cifras: 0.6, ...(t > 0 ? { efectos: [{ efecto: 'a-tilt3d', fuerza: r5(t / 0.65), ajustes: { rx: -1 } }] } : {}) }
        texto(`Tarjeta: reloj ${DATOS.reloj[g]}`, DATOS.reloj[g], { E: 71.7, color: '#fafafa', izquierda: 378.2, rel: 144, espaciado: 0.008, extra })
      }
      velo('Tarjeta: velo al llegar', VELO_TODO)
    },
    claves(G, (g) => ({ y: r5(0.5 + TARJETA[g].baja / H) })),
  )
}

// ─────────────── Las sub-tarjetas ───────────────
/** Borde de arriba de las sub-tarjetas, medido desde el de la tarjeta; su alto. */
const SUB_ARRIBA = 201.81
const SUB_ALTO = 124
/**
 * Cada una cae girando sobre su borde de arriba, con lo de abajo hacia delante, y llega con un velo claro que se apaga
 * (opacidad por imagen, del color medido de su fondo). `entra`: en las dos primeras imágenes, sus bordes de arriba y
 * abajo medidos (desde el borde de arriba de la tarjeta); en la tercera, ya casi derecha, los grados.
 */
const SUBS = [
  {
    nombre: 'Entertainment', izq: 379, der: 550, fondo: '#0d0d10', icono: 'icon-play', lado: 12, letra: 10.45, color: '#e0e0e0', titulo: 390.6, flecha: 532, caja: 406.5,
    entra: { 566: [202.5, 287], 568: [201.8, 319.8], 571: 11 }, velo: { 566: 0.256, 568: 0.186, 571: 0.128, 573: 0.058 },
  },
  {
    nombre: 'Knowledge', izq: 554.75, der: 725.75, fondo: '#101010', icono: 'icon-book-open', lado: 15, letra: 10.45, color: '#e0e0e0', titulo: 566.5, flecha: 709, caja: 583,
    entra: { 571: [201.5, 303.5], 573: [201.9, 322.9], 576: 10 }, velo: { 571: 0.247, 573: 0.176, 576: 0.117, 578: 0.046 },
  },
  {
    nombre: 'Creativity', izq: 730.5, der: 901.5, fondo: '#101010', icono: 'icon-asterisk', lado: 20, letra: 13, color: '#f0f0f0', titulo: 743.2, flecha: 885.5, caja: 760,
    entra: { 576: [201.5, 306.5], 578: [201.7, 323.2], 581: 9 }, velo: { 576: 0.218, 578: 0.167, 581: 0.088, 583: 0.017 },
  },
]
/** «Inclinar hacia atrás» con el ángulo multiplicado: llega a 0,65 × 1,5 radianes (56°) con la fuerza entera. */
const GIRO_SUB = 1.5

function subTarjeta(R, s) {
  const giros = Object.keys(s.entra).map(Number)
  const desde = giros[0]
  const grupos = G.filter((g) => g >= desde)
  const vidaS = { en: borde(desde), hasta: borde(FIN) }
  // Inclinación y borde de arriba sin inclinar de cada imagen.
  // El borde de arriba es la bisagra: va en el eje y no se mueve al girar.
  const pose = Object.fromEntries(
    grupos.map((g) => {
      const T = TARJETA[g].T
      const dato = s.entra[g]
      if (Array.isArray(dato)) return [g, { t: angulo(dato[1] - dato[0], (x) => colgado(x, SUB_ALTO)), arriba: T + dato[0] }]
      return [g, { t: dato ? (dato * Math.PI) / 180 : 0, arriba: T + SUB_ARRIBA }]
    }),
  )
  const cae = inclina(giros, (g) => pose[g].t / (0.65 * GIRO_SUB), GIRO_SUB)
  // Dentro del compuesto el borde de arriba va en la fila 360; el compuesto lo lleva a su sitio en cada imagen.
  const yy = (rel) => r5((360 + rel) / H)
  const ancho = s.der - s.izq
  const cx = r5((s.izq + s.der) / 2 / W)
  const caja = { x: r5(s.caja / W), y: yy(95) }
  const capa = (spec) => R.capa({ ...spec, ...vidaS, ...cae })
  R.compuesto(
    `Contador: sub-tarjeta ${s.nombre}`,
    () => {
      capa({ tipo: 'forma', nombre: `${s.nombre}: borde`, forma: 'rect', ancho: px(ancho), alto: px(SUB_ALTO), x: cx, y: yy(SUB_ALTO / 2), color: '#161616', esquinas: r5(4 / SUB_ALTO) })
      capa({ tipo: 'forma', nombre: `${s.nombre}: fondo`, forma: 'rect', ancho: px(ancho - 2), alto: px(SUB_ALTO - 2), x: cx, y: yy(SUB_ALTO / 2), color: s.fondo, esquinas: r5(2 / (SUB_ALTO - 2)) })
      capa({ tipo: 'forma', nombre: `${s.nombre}: caja del icono`, forma: 'rect', ancho: px(34), alto: px(34), ...caja, relleno: 'degradado', angulo: 90, color: '#1f1f21', color2: '#18181a', esquinas: 0.35 })
      capa({
        tipo: 'forma', nombre: `${s.nombre}: velo al llegar`, forma: 'rect', ancho: px(ancho), alto: px(SUB_ALTO), x: cx, y: yy(SUB_ALTO / 2), color: '#ffe8fa', esquinas: r5(4 / SUB_ALTO),
        ...claves(grupos, (g) => ({ opacidad: s.velo[g] ?? 0 })),
      })
      capa({ tipo: 'forma', nombre: `${s.nombre}: icono`, forma: s.icono, ancho: px(s.lado), alto: px(s.lado), ...caja, color: '#e6e6e6' })
      capa({ tipo: 'texto', nombre: `${s.nombre}: título`, texto: s.nombre, fuente: GEIST, peso: 500, letra: px(s.letra), color: s.color, alineacion: 'izquierda', izquierda: r5(s.titulo / W), y: yy(18.3) })
      capa({ tipo: 'forma', nombre: `${s.nombre}: flecha`, forma: 'icon-arrow-up-right', ancho: px(17.5), alto: px(17.5), x: r5(s.flecha / W), y: yy(16.6), color: '#909090' })
    },
    claves(grupos, (g) => ({ y: r5(0.5 + (pose[g].arriba - 360) / H) })),
  )
}

export function contador(R) {
  fondo(R)
  const cruces = [[37.5, 32.5], [1236.8, 32.5], [37.5, 688.6], [1236.8, 688.6]]
  cruces.forEach(([x, y], i) => cruz(R, `Contador: cruz ${i + 1}`, { x, y, lado: 17, grueso: 1.3, color: '#ece6f8', en: INI - 0.5, hasta: FIN - 0.5, opacidad: 0.85 }))
  tarjeta(R)
  for (const s of SUBS) subTarjeta(R, s)
}
