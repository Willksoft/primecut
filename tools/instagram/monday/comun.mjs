/**
 * Lo que comparten las escenas de «Que el trabajo fluya» (reel DfRvOf2BdO5): las medidas del cuadro de 1280×720 en
 * fracciones y las entradas de los textos.
 */
import { POPPINS } from '../lib.mjs'

export const r4 = (n) => Math.round(n * 10000) / 10000
/** De píxeles de un cuadro de 1280×720 a fracciones: x del ancho, y del alto, tamaños en altos. */
export const X = (px) => r4(px / 1280)
export const Y = (py) => r4(py / 720)
export const A = (p) => r4(p / 720)
export const F = POPPINS

/** Aparece (fundido) en `en` y tarda `dura`. */
export const aparece = (en, dura = 0.08) => ({ en, entrada: 'fade|all|forward', tiempoAnim: dura })

/** Se escribe a trozos (letra a letra o palabra a palabra) a un ritmo fijo, cada trozo fundiéndose en `funde`. */
export const escribe = (como, trozos, en, cada, funde) => ({
  en,
  entrada: `fade|${como}|forward`,
  tiempoAnim: r4(cada * (trozos - 1) + funde),
  ajustes: { entrada: { escalonado: cada, curva: 'linear' } },
})

/** Cuántas letras cuentan al escribir (los espacios no ocupan tiempo). */
export const letras = (texto) => [...texto].filter((c) => c.trim()).length

/**
 * `escribe` para una capa que acaba en `hasta`. La aplicación acorta la entrada a la mitad de la capa; si la capa es
 * más corta que el doble de su entrada, empieza antes (nunca antes de `minimo`, el principio de su grupo) y espera
 * invisible («retraso») hasta `en`.
 */
export function escribeHasta(como, trozos, en, cada, funde, hasta, minimo = 0) {
  const spec = escribe(como, trozos, en, cada, funde)
  const desde = r4(Math.max(minimo, Math.min(en, hasta - 2 * spec.tiempoAnim - 0.02)))
  if (desde >= en) return spec
  return { ...spec, en: desde, ajustes: { entrada: { ...spec.ajustes.entrada, retraso: r4(en - desde) } } }
}

/**
 * Parte un texto que se escribe letra a letra en pedazos de `caben` letras como mucho (repartidas por igual), para que
 * la entrada de cada uno quepa en su capa. Devuelve [pedazo, letras escritas antes].
 */
export function pedazos(texto, caben) {
  const n = letras(texto)
  const cuantos = Math.max(1, Math.ceil(n / Math.max(1, caben)))
  const out = []
  let pedazo = ''
  let antes = 0
  let cuenta = 0
  for (const c of texto) {
    pedazo += c
    if (c.trim()) cuenta++
    // Se corta tras la letra que completa su parte (los pedazos difieren en una letra como mucho).
    if (out.length < cuantos - 1 && cuenta === Math.round((n * (out.length + 1)) / cuantos)) {
      out.push([pedazo, antes])
      antes = cuenta
      pedazo = ''
    }
  }
  if (pedazo) out.push([pedazo, antes])
  return out
}

/**
 * Claves de un movimiento que se mide a saltos: [segundo, valor] de una sola propiedad del grupo (dx, dy, escala…),
 * en línea recta entre medidas.
 */
export const claves = (campo, puntos, curva = 'lineal') => puntos.map(([t, v]) => [t, { [campo]: v }, curva])

/**
 * Pasa por los puntos medidos [segundo, valor, valor…] con una curva suave que no se pasa de largo (la cúbica monótona
 * de Fritsch y Carlson, con los tiempos de verdad) y la devuelve cada `paso` segundos: lo que se mide a saltos queda
 * con la velocidad continua, sin un quiebro en cada medida ni rebotes que el video no tiene.
 */
export function suaviza(puntos, paso = 1 / 30) {
  const n = puntos.length
  if (n < 3) return puntos
  const campos = puntos[0].length
  // Pendiente de cada tramo y, en cada punto, la tangente: cero si cambia de sentido; si no, la media armónica pesada.
  const h = puntos.slice(1).map((p, i) => p[0] - puntos[i][0])
  const tangentes = puntos.map(() => new Array(campos).fill(0))
  for (let k = 1; k < campos; k++) {
    const d = h.map((hi, i) => (puntos[i + 1][k] - puntos[i][k]) / hi)
    tangentes[0][k] = d[0]
    tangentes[n - 1][k] = d[n - 2]
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) continue
      const [w1, w2] = [2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]]
      tangentes[i][k] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    }
  }
  const out = []
  for (let i = 0; i < n - 1; i++) {
    const pasos = Math.max(1, Math.round(h[i] / paso))
    for (let s = 0; s < pasos; s++) {
      const u = s / pasos
      const [h00, h10, h01, h11] = [2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u, -2 * u ** 3 + 3 * u ** 2, u ** 3 - u ** 2]
      out.push(puntos[i].map((v, k) => (k === 0 ? r4(v + u * h[i]) : r4(h00 * v + h10 * h[i] * tangentes[i][k] + h01 * puntos[i + 1][k] + h11 * h[i] * tangentes[i + 1][k]))))
    }
  }
  out.push(puntos[n - 1])
  return out
}

/**
 * Una función del tiempo que pasa por los puntos medidos [segundo, valor] con la curva de `suaviza`: para calcular a
 * partir de varias medidas (cada una a su ritmo) las claves de una capa. Antes del primero y después del último se
 * queda quieta.
 */
export function enElTiempo(puntos) {
  const d = suaviza(puntos, 1 / 120)
  return (t) => {
    if (t <= d[0][0]) return d[0][1]
    for (let i = 1; i < d.length; i++) {
      if (t > d[i][0]) continue
      const [a, va] = d[i - 1]
      const [b, vb] = d[i]
      return b > a ? va + ((vb - va) * (t - a)) / (b - a) : vb
    }
    return d[d.length - 1][1]
  }
}

/** Los segundos de `desde` a `hasta` cada `paso` (por defecto, cada cuadro de 60). */
export const cuadros = (desde, hasta, paso = 1 / 60) => {
  const out = []
  for (let i = 0; desde + i * paso <= hasta + 1e-6; i++) out.push(r4(desde + i * paso))
  return out
}

/** Una trayectoria medida en píxeles [segundo, centro x, centro y, escala] como movimiento de un grupo anclado en `ancla`. */
export const trayectoria = (puntos, ancla = [640, 360]) =>
  puntos.map(([t, cx, cy, s]) => [t, { dx: X(cx - ancla[0]), dy: Y(cy - ancla[1]), ...(s !== undefined ? { escala: s } : {}) }, 'lineal'])
