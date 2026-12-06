/**
 * Piezas de interfaz para recrear anuncios de aplicaciones a partir de un reel (ver lib.mjs): tarjetas, pastillas,
 * textos, fotos redondas, iconos y un cursor, agrupados con nombre («Grupo: parte», para que la biblioteca saque cada
 * grupo como elemento), y una CÁMARA que recorre la escena. La cámara y los movimientos de cada grupo se calculan aquí y
 * se escriben como fotogramas clave de cada capa: el proyecto queda en capas sueltas y editables, sin trucos.
 *
 * Coordenadas «del mundo»: las mismas que las de la pantalla con la cámara en reposo (centro 0,5 0,5 y zoom 1). x es
 * fracción del ancho, y del alto; tamaños en fracciones del alto, como en primecut_capas.
 */
import { readFileSync } from 'node:fs'

/** Lo que avanza cada letra de las tipografías medidas, en «em» (medidas-letra.py). */
const LETRAS = JSON.parse(readFileSync(new URL('./letras.json', import.meta.url), 'utf8'))
const r3 = (n) => Math.round(n * 1000) / 1000
const r4 = (n) => Math.round(n * 10000) / 10000

/** Curva cúbica de Bézier como las de CSS (x1, y1, x2, y2): devuelve el avance (0 a 1) para un tiempo (0 a 1). */
export function bezier([x1, y1, x2, y2]) {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sx = (t) => ((ax * t + bx) * t + cx) * t
  const sy = (t) => ((ay * t + by) * t + cy) * t
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx
  return (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x
      const d = dx(t)
      if (Math.abs(e) < 1e-7 || Math.abs(d) < 1e-7) break
      t -= e / d
    }
    // Si Newton no basta, bisección.
    if (!(t >= 0 && t <= 1) || Math.abs(sx(t) - x) > 1e-5) {
      let [lo, hi] = [0, 1]
      t = x
      for (let i = 0; i < 40; i++) {
        const v = sx(t)
        if (Math.abs(v - x) < 1e-7) break
        if (v < x) lo = t
        else hi = t
        t = (lo + hi) / 2
      }
    }
    return sy(t)
  }
}

/** Curvas con nombre: «frena» es la entrada típica de las interfaces (sale rápido y se posa). */
export const CURVAS = {
  lineal: [0, 0, 1, 1],
  suave: [0.42, 0, 0.58, 1],
  frena: [0.16, 1, 0.3, 1],
  posa: [0.22, 1, 0.36, 1],
  arranca: [0.64, 0, 0.78, 0],
  rapida: [0.7, 0, 0.3, 1],
  vuelve: [0.34, 1.56, 0.64, 1],
}
const curva = (c) => bezier(Array.isArray(c) ? c : (CURVAS[c ?? 'suave'] ?? CURVAS.suave))

/**
 * Una pista de valores con claves [segundo, valor, curva hasta la siguiente]. Antes de la primera y después de la última
 * se queda quieta.
 */
export function pista(claves) {
  const k = [...claves].sort((a, b) => a[0] - b[0])
  return (t) => {
    if (!k.length) return undefined
    if (t <= k[0][0]) return k[0][1]
    for (let i = 0; i < k.length - 1; i++) {
      const [a, b] = [k[i], k[i + 1]]
      if (t <= b[0]) {
        const p = b[0] > a[0] ? curva(a[2])((t - a[0]) / (b[0] - a[0])) : 1
        return a[1] + (b[1] - a[1]) * p
      }
    }
    return k[k.length - 1][1]
  }
}

/** Los segundos en que una lista de claves cambia algo (para no muestrear lo que está quieto). */
const tramos = (claves) => {
  const k = [...claves].sort((a, b) => a[0] - b[0])
  const out = []
  for (let i = 0; i < k.length - 1; i++) if (k[i + 1][1] !== k[i][1]) out.push([k[i][0], k[i + 1][0]])
  return out
}

/**
 * Una cámara: claves [segundo, centroX, centroY, zoom, curva]. El zoom 2 enseña la mitad de la escena al doble de
 * tamaño; el centro es el punto del mundo que queda en mitad de la pantalla.
 */
export function camara(claves = [[0, 0.5, 0.5, 1]]) {
  const cx = pista(claves.map(([t, x, , , c]) => [t, x, c]))
  const cy = pista(claves.map(([t, , y, , c]) => [t, y, c]))
  const z = pista(claves.map(([t, , , zoom, c]) => [t, zoom, c]))
  const mueve = [...tramos(claves.map(([t, x]) => [t, x])), ...tramos(claves.map(([t, , y]) => [t, y])), ...tramos(claves.map(([t, , , zz]) => [t, zz]))]
  return { at: (t) => ({ cx: cx(t), cy: cy(t), z: z(t) }), mueve }
}
export const QUIETA = camara()

/**
 * La misma cámara para algo más cerca (k > 1: se desplaza y crece más) o más lejos (k < 1), contada desde la cámara en
 * reposo `ref` (donde se miden las coordenadas del mundo). Da la profundidad sin capas 3D.
 */
export function paralaje(cam, k, ref = { cx: 0.5, cy: 0.5, z: 1 }) {
  const at = (t) => {
    const c = cam.at(t)
    return { cx: ref.cx + (c.cx - ref.cx) * k, cy: ref.cy + (c.cy - ref.cy) * k, z: ref.z * (c.z / ref.z) ** k }
  }
  return { at, mueve: cam.mueve }
}

/**
 * El movimiento de un grupo alrededor de su ancla: claves [segundo, { dx, dy, escala, opacidad, giro, giro3D,
 * inclinacion3D, profundidad }, curva]. Lo que una clave no diga sigue como en la anterior (al principio: 0, 0, 1, 1, 0
 * y nada de 3D). `giro3D` (alrededor del eje vertical) e `inclinacion3D` (del horizontal) giran el grupo entero como una
 * sola pieza alrededor de su ancla, con perspectiva de verdad; `profundidad` lo aleja (en altos del cuadro).
 */
function movimiento(claves = []) {
  const campos = ['dx', 'dy', 'escala', 'opacidad', 'giro', 'giro3D', 'inclinacion3D', 'profundidad']
  const reposo = { dx: 0, dy: 0, escala: 1, opacidad: 1, giro: 0, giro3D: 0, inclinacion3D: 0, profundidad: 0 }
  const orden = [...claves].sort((a, b) => a[0] - b[0])
  // Cada propiedad va por su cuenta, con las claves que la dicen y la curva de cada una hasta su siguiente: así se
  // mezclan sin estorbarse un crecer, un resbalar y un giro con tiempos distintos.
  const propias = Object.fromEntries(campos.map((f) => [f, orden.filter(([, v]) => v[f] !== undefined).map(([t, v, c]) => [t, v[f], c])]))
  const pistas = Object.fromEntries(campos.map((f) => [f, propias[f].length ? pista(propias[f]) : () => reposo[f]]))
  const mueve = campos.flatMap((f) => tramos(propias[f]))
  const en3D = ['giro3D', 'inclinacion3D', 'profundidad'].some((f) => propias[f].some(([, v]) => v))
  return { at: (t) => Object.fromEntries(campos.map((f) => [f, pistas[f](t)])), mueve, en3D }
}

/**
 * Quita las muestras que la recta entre las que quedan ya explica. Cada tramo se alarga mientras la recta desde la
 * última guardada explique todas las de en medio (no solo la vecina: en un movimiento suave, como un zoom que frena
 * despacio, cada muestra está cerca de la recta hasta la siguiente y se perderían todas). `tol`: x e y (fracciones del
 * cuadro), escala, opacidad y grados.
 */
function simplificar(muestras, tol = { p: 0.0004, e: 0.001, o: 0.01, g: 0.3 }) {
  if (muestras.length <= 2) return muestras
  const lejos = (a, b, c) => {
    const f = (b.en - a.en) / (c.en - a.en)
    const lerp = (k) => a[k] + (c[k] - a[k]) * f
    return (
      Math.abs(lerp('x') - b.x) > tol.p ||
      Math.abs(lerp('y') - b.y) > tol.p ||
      Math.abs(lerp('escala') - b.escala) > tol.e * Math.max(1, b.escala) ||
      Math.abs(lerp('opacidad') - b.opacidad) > tol.o ||
      Math.abs(lerp('giro') - b.giro) > tol.g ||
      (b.z !== undefined && (Math.abs(lerp('z') - b.z) > tol.p || Math.abs(lerp('g3') - b.g3) > tol.g || Math.abs(lerp('i3') - b.i3) > tol.g))
    )
  }
  const out = [muestras[0]]
  let ancla = 0
  for (let i = 2; i < muestras.length; i++) {
    const [a, c] = [muestras[ancla], muestras[i]]
    // Un tramo muy largo se corta igual (para no mirar miles de muestras en cada paso).
    let cabe = i - ancla <= 900
    for (let j = ancla + 1; j < i && cabe; j++) cabe = !lejos(a, muestras[j], c)
    if (!cabe) {
      out.push(muestras[i - 1])
      ancla = i - 1
    }
  }
  out.push(muestras[muestras.length - 1])
  return out
}

const rad = (g) => (g * Math.PI) / 180

/**
 * Las herramientas de interfaz sobre un reel (el objeto que devuelve `reel()` de lib.mjs). `paso` es cada cuánto se
 * mira el movimiento al escribir las claves (a 60 cuadros, 1/30 s basta: entre clave y clave va en línea recta).
 */
export function interfaz(R, { paso = 1 / 30, estela } = {}) {
  const W = R.W
  /** Con `estela: false` lo que se mueve va nítido (sin desenfoque de movimiento), como en los anuncios de interfaz. */
  const nitido = (spec) => (estela === false && spec.desenfoqueDeClaves === undefined ? { desenfoqueDeClaves: false } : {})

  /**
   * La aplicación dibuja cada capa a su tamaño y después la escala como una imagen: lo que la cámara o su grupo acercan
   * se emborrona (×2,5 en un primer plano). Si una capa se ve mayor que como está dibujada, se dibuja ya a ese tamaño
   * (sus medidas por P) y sus claves la encogen lo mismo: queda en el mismo sitio y nítida. Solo si al dibujarla así cabe
   * entera en el cuadro, y nunca con lo que no se sabe agrandar (máscaras, 3D, desenfoques, propiedades…).
   */
  const MEDIDAS = ['ancho', 'alto', 'letra', 'grosor']
  const SIN_MEDIDA = new Set([
    ...MEDIDAS, 'tipo', 'nombre', 'forma', 'texto', 'x', 'y', 'izquierda', 'derecha', 'color', 'color2', 'color3', 'relleno', 'angulo', 'foto', 'borde', 'esquinas',
    'fuente', 'peso', 'espaciado', 'alineacion', 'en', 'hasta', 'escala', 'opacidad', 'giro', 'vacia', 'valores', 'entrada', 'salida', 'tiempoAnim', 'pista',
    'desenfoqueDeClaves', 'contornos', 'puntos', 'tiradores', 'cerrada', 'animar', 'claves', 'curva', 'propio',
  ])
  const VALORES_SIN_MEDIDA = new Set(['rayaLargo', 'rayaHueco', 'recorteFin', 'recorteInicio'])
  const ANIMAR = new Set(['ancho', 'alto', 'esquinas', 'giroForma', 'recorteFin', 'recorteInicio'])
  function aumento(spec, mayor, menor, girada) {
    if (mayor < 1.08) return 1
    // Un degradado radial no tiene bordes que afinar.
    if (spec.relleno === 'radial') return 1
    if (Object.keys(spec).some((k) => !SIN_MEDIDA.has(k))) return 1
    if (spec.valores && Object.keys(spec.valores).some((k) => !VALORES_SIN_MEDIDA.has(k))) return 1
    if (spec.animar && Object.keys(spec.animar).some((k) => !ANIMAR.has(k))) return 1
    let cabe
    if (spec.tipo === 'texto') {
      if (typeof spec.letra !== 'number' || typeof spec.texto !== 'string') return 1
      const lineas = spec.texto.split('\n')
      const id = JSON.stringify(spec.fuente ?? '').toLowerCase().includes('poppins') ? `poppins-${spec.peso ?? 500}` : ''
      // Con margen: el bloque de texto se parte a 0,9 del ancho y nunca se sale del cuadro (lo empujaría).
      const largo = Math.max(...lineas.map((l) => anchoTexto(l, spec.letra, id, spec.espaciado ?? 0))) * (id ? 1.04 : 1.15)
      cabe = Math.min((0.8 * W) / largo, 0.26 / spec.letra, 0.7 / (1.25 * spec.letra * lineas.length))
    } else if (spec.tipo === 'forma') {
      if (typeof spec.ancho !== 'number' || typeof spec.alto !== 'number') return 1
      const mayorDe = (base, anima) => Math.max(base, ...clavesDe(anima).map((c) => c[1]))
      let [w, h] = [mayorDe(spec.ancho, spec.animar?.ancho), mayorDe(spec.alto, spec.animar?.alto)].map((v) => v + (spec.grosor ?? 0))
      if (girada || spec.giro) w = h = Math.hypot(w, h)
      cabe = Math.min((0.96 * W) / w, 0.96 / h)
    } else return 1
    // Encogida a menos de la mitad, la imagen pierde detalle (se salta píxeles): lo que pasa casi toda su vida pequeña y
    // solo un momento grande (un cursor que entra enorme) se agranda poco.
    const P = Math.min(mayor, 2 * menor, cabe, 4)
    return P >= 1.08 ? r4(P) : 1
  }
  /** Las claves [segundo, valor, curva] de una propiedad animada (una lista, o { curva, claves }). */
  const clavesDe = (anima) => (Array.isArray(anima) ? anima : (anima?.claves ?? []))
  /** La capa con sus medidas por P (se dibuja P veces mayor). */
  function agranda(spec, P) {
    if (P === 1) return spec
    const out = { ...spec }
    for (const k of MEDIDAS) if (typeof out[k] === 'number') out[k] = r4(out[k] * P)
    if (spec.animar) {
      out.animar = { ...spec.animar }
      for (const k of ['ancho', 'alto']) {
        const anima = spec.animar[k]
        if (!anima) continue
        const claves = clavesDe(anima).map(([t, v, ...c]) => [t, r4(v * P), ...c])
        out.animar[k] = Array.isArray(anima) ? claves : { ...anima, claves }
      }
    }
    return out
  }

  /**
   * Pone una capa con su posición del mundo: si la cámara o su grupo se mueven mientras dura, escribe las claves de
   * pantalla (posición, tamaño, opacidad y giro). `escala`, `opacidad` y `giro` de la capa son los de partida.
   * `propio` es el movimiento de la capa DENTRO de su grupo (las mismas claves que el del grupo: dx, dy, escala,
   * opacidad y giro): un barrido que crece desde un borde, un cursor de texto que avanza, una etiqueta que resbala…
   * El grupo la sigue llevando (y girando en 3D) como a las demás.
   */
  function pon(spec, { cam = QUIETA, grupo, ancla = [0.5, 0.5], pivote } = {}) {
    const { en, hasta } = spec
    const mov = grupo ?? movimiento()
    const propio = spec.propio ? movimiento(spec.propio) : null
    // Un texto sujeto por un borde se coloca con ese borde («izquierda» o «derecha»): es el punto que se mueve y crece.
    const borde = spec.izquierda !== undefined ? 'izquierda' : spec.derecha !== undefined ? 'derecha' : 'x'
    const base = { x: spec[borde] ?? 0.5, y: spec.y ?? 0.5, escala: spec.escala ?? 1, opacidad: spec.opacidad ?? 1, giro: spec.giro ?? 0 }
    const quieto = { dx: 0, dy: 0, escala: 1, opacidad: 1, giro: 0 }
    const pose = (t) => {
      const m = mov.at(t)
      const q = propio ? propio.at(t) : quieto
      const c = cam.at(t)
      // Lo propio, dentro del grupo; luego el grupo, alrededor de su ancla; y la cámara, alrededor del centro de la
      // pantalla.
      const wx = ancla[0] + (base.x + q.dx - ancla[0]) * m.escala + m.dx
      const wy = ancla[1] + (base.y + q.dy - ancla[1]) * m.escala + m.dy
      const p = {
        en: r3(t),
        x: 0.5 + (wx - c.cx) * c.z,
        y: 0.5 + (wy - c.cy) * c.z,
        escala: r4(base.escala * q.escala * m.escala * c.z),
        opacidad: r3(Math.max(0, Math.min(1, base.opacidad * q.opacidad * m.opacidad))),
        giro: r3(base.giro + q.giro + m.giro),
      }
      if (!mov.en3D) return { ...p, x: r4(p.x), y: r4(p.y) }
      // En 3D el grupo gira como una sola pieza alrededor de su ancla: el centro de cada capa va adonde lo lleva el giro
      // (con su profundidad) y la capa se inclina lo mismo que el grupo. La perspectiva la pone la aplicación, con la
      // misma cuenta que ella (solid3d.ts: primero la inclinación, luego el giro; z positivo es más lejos).
      // El eje del giro: el `pivote` (un punto quieto del mundo) o, sin él, el ancla del grupo con lo que se desplace.
      const ax = 0.5 + ((pivote ? pivote[0] : ancla[0] + m.dx) - c.cx) * c.z
      const ay = 0.5 + ((pivote ? pivote[1] : ancla[1] + m.dy) - c.cy) * c.z
      const [dX, dY] = [(p.x - ax) * W, p.y - ay]
      const [a, b] = [rad(m.giro3D), rad(m.inclinacion3D)]
      const X = Math.cos(a) * dX
      const Y = Math.cos(b) * dY + Math.sin(b) * Math.sin(a) * dX
      const Z = Math.sin(b) * dY - Math.cos(b) * Math.sin(a) * dX
      return { ...p, x: r4(ax + X / W), y: r4(ay + Y), z: r4(m.profundidad + Z), g3: r3(m.giro3D), i3: r3(m.inclinacion3D) }
    }
    /** Lo de 3D de las muestras va en «animar» (profundidad, giro e inclinación de cada capa). */
    const tres = (muestras) =>
      mov.en3D
        ? { animar: { ...spec.animar, profundidad: muestras.map((k) => [k.en, k.z]), giro3D: muestras.map((k) => [k.en, k.g3]), inclinacion3D: muestras.map((k) => [k.en, k.i3]) } }
        : {}
    const plana = ({ z: _z, g3: _g3, i3: _i3, ...k }) => k
    const activos = [...cam.mueve, ...mov.mueve, ...(propio ? propio.mueve : [])].filter(([a, b]) => b > en && a < hasta)
    const { escala: _e, opacidad: _o, giro: _g, izquierda: _i, derecha: _d, x: _x, propio: _p, ...resto } = spec
    // La posición guardada es donde se dibuja la capa antes de moverla: tiene que caber entera en el cuadro (un texto
    // pegado al borde se mete dentro, y una forma en el borde se corta), así que se parte del centro, o del lado
    // izquierdo o derecho si el texto se sujeta por ahí.
    const partida = { x: borde === 'izquierda' ? 0.06 : borde === 'derecha' ? 0.94 : 0.5, y: 0.5 }
    if (!activos.length) {
      const p = pose(Math.max(en, 0))
      // Vista más grande que dibujada: se dibuja a su tamaño en pantalla, desde la partida, y una clave la encoge.
      const P = mov.en3D ? 1 : aumento(spec, p.escala, p.escala, Math.abs(p.giro) > 0.05)
      if (P > 1) {
        const clave = { en: r3(en), x: p.x, y: p.y, escala: r4(p.escala / P), opacidad: p.opacidad, giro: p.giro }
        return R.capa({ ...agranda(resto, P), [borde]: partida.x, y: partida.y, claves: [clave], ...nitido(spec) })
      }
      const quieta = { ...resto, [borde]: p.x, y: p.y }
      if (Math.abs(p.escala - 1) > 0.0005 || Math.abs(p.opacidad - 1) > 0.005 || Math.abs(p.giro) > 0.05) Object.assign(quieta, { claves: [{ en: r3(en), x: p.x, y: p.y, escala: p.escala, opacidad: p.opacidad, giro: p.giro }], ...nitido(spec) })
      if (mov.en3D) quieta.valores = { ...spec.valores, profundidad: p.z, giro3D: p.g3, inclinacion3D: p.i3 }
      return R.capa(quieta)
    }
    // Muestras: en las claves de verdad y cada «paso» mientras algo se mueve.
    const tiempos = new Set([r3(en), r3(hasta)])
    for (const [a, b] of activos) {
      const [desde, fin] = [Math.max(en, a), Math.min(hasta, b)]
      tiempos.add(r3(desde))
      tiempos.add(r3(fin))
      for (let t = desde; t < fin; t += paso) tiempos.add(r3(t))
    }
    const muestras = simplificar([...tiempos].sort((a, b) => a - b).map(pose))
    // Las claves dicen dónde está en cada momento; si se ve más grande que como se dibuja, se dibuja P veces mayor y
    // las claves la encogen lo mismo.
    // La escala más pequeña cuenta solo mientras se ve (no la de una capa que crece desde cero, ni la de su primer o
    // último instante, que en un corte de cámara cae entre dos cuadros).
    const vistas = muestras.filter((k) => k.opacidad > 0.05 && k.escala > 0.05 && k.en > en + 0.02 && k.en < hasta - 0.02).map((k) => k.escala)
    const P = mov.en3D || !vistas.length ? 1 : aumento(spec, Math.max(...vistas), Math.min(...vistas), muestras.some((k) => Math.abs(k.giro) > 0.05))
    const claves = muestras.map(plana).map((k) => (P > 1 ? { ...k, escala: r4(k.escala / P) } : k))
    return R.capa({ ...agranda(resto, P), [borde]: partida.x, y: partida.y, claves, curva: 'constante', ...tres(muestras), ...nitido(spec) })
  }

  /**
   * Un grupo de capas con nombre («Nombre: parte»), su tramo, su cámara y su movimiento (claves alrededor del ancla).
   * Cada método añade una capa en coordenadas del mundo.
   */
  function grupo(nombre, { en, hasta, cam = QUIETA, ancla = [0.5, 0.5], mov = [], pista, pivote } = {}) {
    const m = movimiento(mov)
    // Una parte nunca empieza antes que su grupo ni acaba después: si asomara a la escena anterior, coincidiría con sus
    // capas y subiría por encima de todas ellas (las pistas se llenarían y el orden de apilado se rompería).
    const comun = (parte, extra) => ({ nombre: `${nombre}: ${parte}`, en: r3(Math.max(en, extra.en ?? en)), hasta: r3(Math.min(hasta, extra.hasta ?? hasta)), ...(pista !== undefined ? { pista } : {}) })
    const poner = (spec) => pon(spec, { cam, grupo: m, ancla, pivote })
    return {
      nombre,
      /** Una forma: rect por defecto (esquinas de 0 a 1, 1 = píldora). */
      forma(parte, spec) {
        return poner({ tipo: 'forma', forma: 'rect', ...spec, ...comun(parte, spec) })
      },
      /** Un texto: centrado en x, o sujeto por su borde con «izquierda» o «derecha» (crece hacia el otro lado). */
      texto(parte, texto, spec) {
        const alineacion = spec.izquierda !== undefined ? 'izquierda' : spec.derecha !== undefined ? 'derecha' : 'centro'
        return poner({ tipo: 'texto', texto, alineacion, ...spec, ...comun(parte, spec) })
      },
      /** Una foto recortada en círculo (o en la forma que se pida). */
      foto(parte, foto, spec) {
        const { d = 0.08, ...rest } = spec
        return poner({ tipo: 'forma', forma: 'circle', ancho: d, alto: d, color: '#ffffff', foto, ...rest, ...comun(parte, spec) })
      },
      /** Un icono de línea del catálogo (forma «icon-…»). */
      icono(parte, icono, spec) {
        const { lado = 0.03, ...rest } = spec
        return poner({ tipo: 'forma', forma: icono, ancho: lado, alto: lado, ...rest, ...comun(parte, spec) })
      },
      /** Una pieza del catálogo. */
      pieza(parte, pieza, spec) {
        return poner({ tipo: 'pieza', pieza, ...spec, ...comun(parte, spec) })
      },
      /** Cualquier capa ya escrita (se le pone el nombre y el tramo del grupo si no los trae). */
      capa(parte, spec) {
        return poner({ ...spec, ...comun(parte, spec) })
      },
    }
  }

  /**
   * La flecha del ratón (negra con borde blanco, como la de macOS): su punta sigue el recorrido [segundo, x, y, curva]
   * en coordenadas de pantalla (no le afecta la cámara). `alto` es su tamaño en fracciones del alto del cuadro.
   * `giros` y `escalas` son claves [segundo, valor, curva]: gira (grados, a favor del reloj) y crece alrededor de la
   * punta, que no se mueve del recorrido; `opacidades` igual, para que aparezca o se vaya.
   */
  function cursor(nombre, recorrido, { en, hasta, alto = 0.05, color = '#111111', borde = '#ffffff', pista: lane, clics = [], giros = [], escalas = [], opacidades = [], forma, bordeFuera } = {}) {
    // `forma`: otra silueta [[x, y]…] con la punta en (0, 0), x a la derecha e y hacia abajo (en cualquier unidad: se
    // ajusta a `alto`). `bordeFuera`: el grosor del borde (en altos del cuadro) por fuera de la silueta, como el de
    // macOS; sin él, el borde va centrado en la silueta.
    const caja = forma ? [Math.max(...forma.map(([x]) => x)), Math.max(...forma.map(([, y]) => y))] : null
    const ancho = r4(caja ? (alto * caja[0]) / caja[1] : alto * 0.66)
    const px = pista(recorrido.map(([t, x, , c]) => [t, x, c]))
    const py = pista(recorrido.map(([t, , y, c]) => [t, y, c]))
    const giro = giros.length ? pista(giros) : () => 0
    const crece = escalas.length ? pista(escalas) : () => 1
    const opacidad = opacidades.length ? pista(opacidades) : () => 1
    const tiempos = new Set([r3(en), r3(hasta)])
    const k = [...recorrido].sort((a, b) => a[0] - b[0])
    for (let i = 0; i < k.length - 1; i++) {
      if (k[i + 1][1] === k[i][1] && k[i + 1][2] === k[i][2]) continue
      for (let t = Math.max(en, k[i][0]); t < Math.min(hasta, k[i + 1][0]); t += paso) tiempos.add(r3(t))
      tiempos.add(r3(Math.min(hasta, Math.max(en, k[i + 1][0]))))
    }
    for (const [a, b] of [...tramos(giros), ...tramos(escalas), ...tramos(opacidades)]) {
      for (let t = Math.max(en, a); t <= Math.min(hasta, b) + 1e-9; t += paso) tiempos.add(r3(Math.min(t, hasta)))
      // También el final del tramo: un salto (una clave a la milésima de la anterior) no cabe en ningún paso.
      if (b > en && b < hasta) tiempos.add(r3(b))
    }
    // Cada clic encoge la flecha un instante.
    const clic = pista(clics.flatMap((t) => [[t - 0.08, 1, 'suave'], [t, 0.82, 'suave'], [t + 0.12, 1]]))
    for (const t of clics) for (const d of [-0.08, -0.04, 0, 0.06, 0.12]) if (t + d > en && t + d < hasta) tiempos.add(r3(t + d))
    // La punta va arriba a la izquierda de su caja: el centro queda medio ancho a la derecha y medio alto abajo, girado
    // y crecido con la flecha (en altos del cuadro, y la x se pasa a anchos).
    const pose = (t) => {
      const s = crece(t) * (clics.length ? clic(t) : 1)
      const a = (giro(t) * Math.PI) / 180
      const [dx, dy] = [(ancho / 2) * s, (alto / 2) * s]
      return { en: t, x: r4(px(t) + (dx * Math.cos(a) - dy * Math.sin(a)) / W), y: r4(py(t) + dx * Math.sin(a) + dy * Math.cos(a)), escala: r4(s), opacidad: r3(opacidad(t)), giro: r3(giro(t)) }
    }
    const muestras = simplificar([...tiempos].sort((a, b) => a - b).map(pose))
    // Puntos de la flecha dentro de su caja (de -0,5 a 0,5): punta arriba a la izquierda.
    const puntos = caja
      ? forma.map(([x, y]) => [r3(x / caja[0] - 0.5), r3(y / caja[1] - 0.5)])
      : [[0, 0], [0, 0.8], [0.22, 0.62], [0.36, 0.96], [0.5, 0.9], [0.36, 0.57], [0.64, 0.57]].map(([x, y]) => [r3(x / 0.64 - 0.5), r3(y / 0.96 - 0.5)])
    const capa = (parte, pintura) =>
      R.capa({
        tipo: 'forma',
        nombre: `${nombre}: ${parte}`,
        forma: 'free',
        puntos,
        ancho,
        alto,
        ...pintura,
        en: r3(en),
        hasta: r3(hasta),
        // Se dibuja en el centro y las claves la llevan a su sitio: en el borde quedaría cortada.
        x: 0.5,
        y: 0.5,
        claves: muestras,
        curva: 'constante',
        ...(estela === false ? { desenfoqueDeClaves: false } : {}),
        ...(lane !== undefined ? { pista: lane } : {}),
      })
    if (!bordeFuera) return capa('flecha', { color, borde, grosor: r4(alto * 0.06) })
    // El borde por fuera: la silueta del color del borde con un trazo del doble (la mitad cae fuera, con esquinas
    // redondas) y encima la flecha sin borde.
    capa('borde', { color: borde, borde, grosor: r4(2 * bordeFuera) })
    return capa('flecha', { color })
  }

  /**
   * Ancho de un texto de una línea en fracciones del ALTO (como `ancho` de una forma), para hacer pastillas y burbujas a
   * su medida. Con el id de una letra medida (letras.json, se mide con medidas-letra.py) es exacto; si no, aproximado.
   * La aplicación dibuja la letra con el lado corto en los cuadros verticales: eso también cuenta.
   */
  const anchoTexto = (texto, letra, fuente, espaciado = 0) => {
    const tabla = LETRAS[fuente]
    const letras = [...texto]
    const em = tabla ? letras.reduce((s, c) => s + (tabla[c] ?? tabla.n ?? 0.56), 0) : letras.length * 0.56
    return letra * Math.min(1, 1.2 * W) * (em + espaciado * letras.length)
  }

  return { pon, grupo, cursor, camara, anchoTexto, W }
}
