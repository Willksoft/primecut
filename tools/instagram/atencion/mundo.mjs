/**
 * Un «mundo» con cámara para las escenas de «Atención»: cada capa tiene su sitio en el mundo (píxeles de 1280×720: el
 * cuadro con la cámara en reposo), que puede cambiar a saltos —el original mueve el índice de 5 en 5 cuadros, a 12 por
 * segundo— o suave, y una cámara (un zoom alrededor de un punto y un desplazamiento) lo lleva a la pantalla.
 *
 * Se escriben claves solo donde algo cambia, en línea recta entre ellas y sin desenfoque de movimiento. Un salto se
 * escribe con una clave a medio cuadro: así el cuadro de antes y el de después salen exactos aunque los segundos se
 * redondeen.
 *
 * La aplicación dibuja cada capa en un lienzo del tamaño del cuadro en su sitio de base y las claves mueven y escalan
 * ese lienzo: lo que no cabe en el sitio de base se pierde. Por eso una forma se guarda en el centro del cuadro y un
 * texto en su sitio con la cámara en reposo (que siempre cae dentro).
 */
import { cuadro, r4 } from './comun.mjs'

const W = 1280
const H = 720
const r5 = (n) => Math.round(n * 1e5) / 1e5

/** El valor de una lista de saltos [[cuadro, valor], ...] en el cuadro n: el del último que ya empezó (o `antes`). */
export function aSaltos(lista, n, antes) {
  let v = antes
  for (const [m, x] of lista) if (m <= n) v = x
  return v
}

/** El valor en el cuadro n de una lista [[cuadro, valor], ...] en línea recta entre sus puntos (fuera, el del extremo). */
export function entre(lista, n) {
  if (n <= lista[0][0]) return lista[0][1]
  for (let i = 1; i < lista.length; i++) {
    const [m1, v1] = lista[i]
    if (n <= m1) {
      const [m0, v0] = lista[i - 1]
      return v0 + ((v1 - v0) * (n - m0)) / (m1 - m0)
    }
  }
  return lista[lista.length - 1][1]
}

/** Quita las muestras que la recta entre sus vecinas ya explica (posición en píxeles, escala y opacidad). */
function simplifica(muestras) {
  if (muestras.length <= 2) return muestras
  const fuera = (a, b, c) => {
    const f = (c.t - a.t) / (b.t - a.t)
    const lerp = (k) => a[k] + (b[k] - a[k]) * f
    return Math.abs(lerp('x') - c.x) * W > 0.05 || Math.abs(lerp('y') - c.y) * H > 0.05 || Math.abs(lerp('escala') - c.escala) > 1e-4 || Math.abs(lerp('opacidad') - c.opacidad) > 2e-3
  }
  const out = [muestras[0]]
  for (let i = 1; i < muestras.length - 1; i++) if (fuera(out[out.length - 1], muestras[i + 1], muestras[i])) out.push(muestras[i])
  out.push(muestras[muestras.length - 1])
  return out
}

/**
 * `zoom(n)`: la escala de la cámara en el cuadro n, alrededor de `punto` (píxeles); `desplazamiento(n)`: [dx, dy] en
 * píxeles de pantalla.
 */
export function mundo(R, { zoom = () => 1, punto = [W / 2, H / 2], desplazamiento = () => [0, 0] } = {}) {
  /** Dónde se ve un punto del mundo en el cuadro n. */
  function pantalla(n, wx, wy, { conDesplazamiento = true } = {}) {
    const s = zoom(n)
    const [dx, dy] = conDesplazamiento ? desplazamiento(n) : [0, 0]
    return { x: punto[0] + (wx - punto[0]) * s + dx, y: punto[1] + (wy - punto[1]) * s + dy, s }
  }

  /**
   * Una capa del mundo. `spec`: la capa (texto o forma) sin posición ni tiempos. `ancla`: [x, y] en el mundo (para un
   * texto alineado a la izquierda o a la derecha, ese borde; si no, el centro). `desde` y `hasta`: cuadros (se ve del
   * primero al anterior al segundo). `pasos`: [[cuadro, dx, dy]] (desde ese cuadro va desplazada así). `mueve(n)`:
   * { dx, dy, escala, opacidad } de lo que se mueve suave por su cuenta. `opacidades`: [[cuadro, opacidad]] a saltos.
   * `conDesplazamiento: false`: no la lleva el desplazamiento de la cámara (sí su zoom).
   */
  function capa(spec, { ancla, desde, hasta, pasos = [], mueve, opacidades, conDesplazamiento = true }) {
    const borde = spec.alineacion === 'izquierda' ? 'izquierda' : spec.alineacion === 'derecha' ? 'derecha' : 'x'
    const saltos = pasos.map(([m, dx, dy]) => [m, [dx, dy]])
    const lugar = (n) => {
      const [px, py] = aSaltos(saltos, n, [0, 0])
      const m = mueve ? mueve(n) : {}
      return { wx: ancla[0] + px + (m.dx ?? 0), wy: ancla[1] + py + (m.dy ?? 0), m }
    }
    const muestra = (n) => {
      const { wx, wy, m } = lugar(n)
      const p = pantalla(n, wx, wy, { conDesplazamiento })
      const o = (opacidades ? aSaltos(opacidades, n, 1) : 1) * (m.opacidad ?? 1)
      return { x: p.x / W, y: p.y / H, escala: p.s * (m.escala ?? 1), opacidad: o }
    }
    const muestras = []
    let antes = null
    for (let n = desde; n < hasta; n++) {
      const k = { ...muestra(n), t: n }
      // Un salto (más de 3 píxeles o de 0,15 de opacidad de un cuadro al siguiente) llega ya a medio cuadro.
      if (antes && (Math.abs(k.x - antes.x) * W > 3 || Math.abs(k.y - antes.y) * H > 3 || Math.abs(k.opacidad - antes.opacidad) > 0.15)) muestras.push({ ...k, t: n - 0.5 })
      muestras.push(k)
      antes = k
    }
    const claves = simplifica(muestras).map((k) => ({ en: cuadro(k.t), x: r5(k.x), y: r5(k.y), escala: r4(k.escala), opacidad: r4(k.opacidad) }))
    const quieta = claves.length === 1 && Math.abs(claves[0].escala - 1) < 1e-4 && Math.abs(claves[0].opacidad - 1) < 1e-3
    const tiempos = { en: cuadro(desde - 0.5), hasta: cuadro(hasta - 0.5) }
    if (quieta) return R.capa({ ...spec, [borde]: claves[0].x, y: claves[0].y, ...tiempos })
    // El sitio de base: una forma en el centro del cuadro; un texto donde queda con la cámara en reposo.
    const reposo = lugar(hasta - 1)
    const sitio = spec.tipo === 'forma' ? { x: 0.5, y: 0.5 } : { [borde]: r5(reposo.wx / W), y: r5(reposo.wy / H) }
    return R.capa({ ...spec, ...sitio, claves, curva: 'constante', desenfoqueDeClaves: false, ...tiempos })
  }

  return { pantalla, capa }
}
