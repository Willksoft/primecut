/**
 * Escena 11 de «Atención» (cuadros 604 a 775): la esfera de la intención.
 * Sobre un degradado violeta que se encoge y sube hasta quedarse quieto (en el 702), una esfera rosa enorme, borrosa
 * hacia abajo, sube despacio por la derecha. Una retícula fina de líneas blancas se va abriendo (cada línea aparece en
 * su imagen y se desliza hasta su sitio) y las palabras «WHERE FOCUS YOUR LIFE PURPOSE INTENTION UNFOLDS» aparecen de
 * golpe en sus cruces, con la esquina de abajo a la izquierda sobre una línea: FOCUS y UNFOLDS llegan grandes y se
 * encogen, LIFE llega pequeña y crece. Al final todo sube un poco (la esfera menos: está más lejos). Corte seco a la
 * cita en el 776.
 *
 * Va a 16 imágenes por segundo: cada imagen es una clave «mantener» medio cuadro antes de su primer cuadro, quieta
 * hasta la siguiente. Lo medido está en esfera.json: el degradado son bandas de dos colores de un cuadro de referencia
 * (el 724) con cuánto se estira y se desplaza en cada imagen; la esfera, su borde de arriba en cada imagen; la retícula,
 * cada línea en cada imagen; las palabras, su centro y su escala frente al cuadro 724 (seguidas imagen a imagen).
 */
import { readFileSync } from 'node:fs'
import { cuadro, sigue } from './comun.mjs'

const DATOS = JSON.parse(readFileSync(new URL('./esfera.json', import.meta.url), 'utf8'))
/** Primer cuadro de cada imagen del video. */
const G = DATOS.grupos
const INI = G[0]
/** Primer cuadro de la escena 12. */
const FIN = DATOS.fin
const W = 1280
const H = 720
const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Píxeles de 720 de alto → altos del cuadro. */
const px = (p) => r5(p / H)
/** Las capas cambian a mitad de cuadro: así cada cuadro entero cae dentro de una sola imagen. */
const borde = (n) => cuadro(n - 0.5)
/** Una clave por imagen, medio cuadro antes de su primer cuadro, quieta hasta la siguiente («mantener»). */
const claves = (grupos, valor) => ({ claves: grupos.map((g) => ({ en: borde(g), ...valor(g) })), curva: 'mantener', desenfoqueDeClaves: false })
const vida = (desde = INI) => ({ en: borde(desde), hasta: borde(FIN) })
const imagenesDe = (porImagen) => Object.keys(porImagen).map(Number).sort((a, b) => a - b)

const GEIST = 'web:geist:latin:400-600:Geist'

// ─────────────── El degradado violeta ───────────────
/**
 * Como el del contador: las bandas son las filas del cuadro 724 y en cada imagen la textura entera se escala (1/a) y
 * se mueve (la fila y del cuadro muestra la fila a·y + b del 724). Cada banda parte a la escala más pequeña que llega a
 * tener, dentro del cuadro, y sus claves la agrandan y la llevan a su sitio. La primera banda es lo que se ve por encima
 * del 724 al principio, con el color seguido. Cada banda se alarga unas filas por abajo y la siguiente la tapa.
 */
const SOLAPE = 3

function fondo(R) {
  const { bandas, claves: ab } = DATOS.fondo
  const A = Math.max(...Object.values(ab).map(([a]) => a))
  R.compuesto('Intención: degradado violeta', () => {
    R.capa({ tipo: 'forma', nombre: 'Degradado: base', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#4a26b0', ...vida() })
    bandas.forEach(([y0, y1, c0, c1], i) => {
      const fin = y1 + SOLAPE
      const yc = (y0 + fin) / 2
      const alto = (fin - y0) / A
      const partida = Math.min(Math.max(yc / A, alto / 2), H - alto / 2)
      R.capa({
        tipo: 'forma', nombre: `Degradado: banda ${i + 1}`, forma: 'rect', ancho: r5(W / H), alto: px(alto), x: 0.5, y: r5(partida / H),
        relleno: 'degradado', angulo: 90, color: c0, color2: sigue(c0, c1, (fin - y0) / (y1 - y0)), ...vida(),
        ...claves(G, (g) => {
          const [a, b] = ab[g]
          return { y: r5((yc - b) / a / H), escala: r5(A / a) }
        }),
      })
    })
  })
}

// ─────────────── La esfera ───────────────
/**
 * Un círculo de tamaño fijo con su degradado de tres colores (magenta arriba, lila, casi blanco abajo) y un poco de
 * desenfoque propio. Lo que la hace borrosa hacia abajo es una capa de ajuste encima, con «Borroso hacia abajo» medido
 * en pantalla: cuanto más abajo del cuadro, más borroso, se mueva la esfera o no. La retícula y las palabras van encima
 * de ese ajuste y se quedan nítidas.
 */
function esfera(R) {
  const E = DATOS.esfera
  const radio = E.diametro / 2
  R.capa({
    tipo: 'forma', nombre: 'Intención: esfera', forma: 'circle', ancho: E.diametro, alto: E.diametro, x: E.x, y: 0.5,
    color: E.color, relleno: 'degradado', angulo: 90, color3: E.color3, color2: E.color2, propiedades: { desenfoque: E.desenfoque }, ...vida(),
    ...claves(G, (g) => ({ y: r5(E.arriba[g] / 1080 + radio) })),
  })
  R.capa({
    tipo: 'ajuste', nombre: 'Intención: desenfoque hacia abajo', ...vida(),
    efectos: [{ efecto: 'Borroso hacia abajo', fuerza: 0.7, zona: { forma: 'lineal', x: 0.5, y: 0, angulo: 90, desde: 0.56, suavidad: 0.95 } }],
  })
}

// ─────────────── La retícula ───────────────
/** Líneas de 1 px de 1080, blancas al 35 %: cada una aparece en su imagen y se queda o se desliza imagen a imagen. */
function reticula(R) {
  const { h, v, opacidad } = DATOS.lineas
  const grosor = r5(1 / 1080)
  h.forEach((linea, i) => {
    const grupos = imagenesDe(linea)
    R.capa({
      tipo: 'forma', nombre: `Retícula: horizontal ${i + 1}`, forma: 'rect', ancho: r5(W / H), alto: grosor, x: 0.5, y: px(linea[grupos[0]]), color: '#ffffff', ...vida(grupos[0]),
      ...claves(grupos, (g) => ({ y: px(linea[g]), opacidad })),
    })
  })
  v.forEach((linea, i) => {
    const grupos = imagenesDe(linea)
    R.capa({
      tipo: 'forma', nombre: `Retícula: vertical ${i + 1}`, forma: 'rect', ancho: grosor, alto: 1, x: r5(linea[grupos[0]] / W), y: 0.5, color: '#ffffff', ...vida(grupos[0]),
      ...claves(grupos, (g) => ({ x: r5(linea[g] / W), opacidad })),
    })
  })
}

// ─────────────── Las palabras ───────────────
/**
 * Geist fina (200), blanca, sujeta por su borde izquierdo. `x`, `y`, `S0` y `espaciado` son los de la capa que calca el
 * cuadro 724; en cada imagen, lo seguido da el centro de la tinta (cx, cy) y la escala s frente al 724, y el sitio de la
 * capa se aleja del centro en proporción: sitio = centro + s · (sitio724 − centro724).
 */
function palabras(R) {
  for (const [texto, p] of Object.entries(DATOS.palabras)) {
    const grupos = imagenesDe(p.pista)
    const [cx0, cy0] = p.centro724
    const sitio = (g) => {
      const [cx, cy, s] = p.pista[g]
      return { x: r5((cx + s * (p.x - cx0)) / W), y: r5((cy + s * (p.y - cy0)) / H), escala: r5(s) }
    }
    const primero = sitio(grupos[0])
    R.capa({
      tipo: 'texto', nombre: `Intención: ${texto}`, texto, fuente: GEIST, peso: 200, letra: px(p.S0), color: '#ffffff', alineacion: 'izquierda',
      izquierda: primero.x, y: primero.y, ...(p.espaciado ? { valores: { espaciado: p.espaciado } } : {}), ...vida(grupos[0]),
      ...claves(grupos, sitio),
    })
  }
}

export function intencion(R) {
  fondo(R)
  esfera(R)
  reticula(R)
  palabras(R)
}
