/**
 * Generador de «RealtorVideo/Recreado-su-voz.primecut»: el video de ejemplo («video de ejemplo.mp4») rehecho con la toma
 * «Person_walking_showing_property…», con SU PROPIO audio y lo que ella dice como texto (transcrito con la aplicación),
 * y con los efectos, transiciones, estilos y piezas del ejemplo (palabras sueltas, serif rosa, resplandor magenta,
 * cápsula y tarjeta de cristal, cambios de plano con desenfoque de movimiento, textos por detrás de ella).
 *
 *   node RealtorVideo/generador/voz-propia.mjs            crea el proyecto si falta y le aplica las capas
 *   node RealtorVideo/generador/voz-propia.mjs --fondo    además quita el fondo de la toma (con la aplicación; unos minutos)
 *
 * Dónde está ella en la toma (medido con el recorte): cabeza en y≈0,30, de x≈0,29 a 0,65. Los textos y las tarjetas van
 * en el cielo (arriba) para no taparla; los textos «Detrás: …» pasan por detrás de su cabeza cuando se solapan.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const carpeta = resolve(aqui, '..')
const raiz = resolve(carpeta, '..')
const TOMA = join(carpeta, 'Person_walking_showing_property_…_20261010230857.mp4').replaceAll('\\', '/')
const FIN = 10.0
const PROYECTO = join(carpeta, 'Recreado-su-voz.primecut')

// Letras: sans geométrica (Poppins) y didona con cursiva (Playfair Display).
const POP_L = 'web:poppins:latin:300-700:Poppins'
const POP_R = 'web:poppins:latin:400-700:Poppins'
const PLAY = 'web:playfair-display:latin:400-700:Playfair Display'

const ROSA = '#f4a6c3'
const ROSA_CLARO = '#f9d3e2'
const BLANCO = '#ffffff'
const SOMBRA = { sombra: { color: '#00000038', suavidad: 0.012, y: 0.004 } }

const TF = 1.6 // lo que mide de más la letra del ejemplo que lo que pide «letra»
const L = []
const r = (n) => Math.round(n * 1000) / 1000

// ---------------------------------------------------------------- textos
/** Estilos de texto del video (cada uno una vez; el color y el tamaño van en cada capa). */
const ESTILOS = {
  // Sans ligera cursiva, blanca: las palabras pequeñas que van pasando.
  ligera: { fuente: POP_L, cursiva: true, color: BLANCO, entrada: 'blur', salida: 'fade', tiempoAnim: 0.12, propiedades: SOMBRA },
  // Sans negrita, blanca: las palabras grandes.
  negrita: { fuente: POP_R, negrita: true, color: BLANCO, entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16, propiedades: SOMBRA },
  // Sans negrita cursiva, blanca («same»).
  negritaCursiva: { fuente: POP_R, negrita: true, cursiva: true, color: BLANCO, entrada: 'blur', salida: 'fade', tiempoAnim: 0.14, propiedades: SOMBRA },
  // Sans negrita con degradado lila y rosa («high», «price», «thats what», «the care»).
  lila: { fuente: POP_R, negrita: true, degradado: ['#f7e4f2', '#c9a9e3'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16, propiedades: SOMBRA },
  // Didona cursiva: las palabras que mandan («Luxury», «Effort»…). Medido en el ejemplo: rosa empolvado arriba (#ddb5bb) y casi blanco abajo (#f3e0e6), opaco (el color no cambia con el fondo que tiene detrás).
  serifRosa: { fuente: PLAY, negrita: true, cursiva: true, degradado: ['#d598ae', '#f4d3df'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: SOMBRA },
  // Didona derecha («Clients»).
  serifRecta: { fuente: PLAY, negrita: true, degradado: ['#dcb5bb', '#f0d9de'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: SOMBRA },
}

/** Un texto del video. `mov`: [[segundo, x, y], …] para lo que se desliza. */
function txt(nombre, texto, en, hasta, x, y, letra, estilo, extra = {}) {
  const { mov, ...resto } = extra
  const capa = { tipo: 'texto', nombre, texto, en: r(en), hasta: r(hasta), x, y, letra: r(letra * TF), alineacion: 'centro', ...ESTILOS[estilo], ...resto }
  // «efecto|unidad|orden»: todo el texto a la vez.
  for (const k of ['entrada', 'salida']) if (typeof capa[k] === 'string' && !capa[k].includes('|')) capa[k] += '|all|forward'
  if (mov) capa.claves = mov.map(([t, mx, my]) => ({ en: r(t), x: mx, y: my }))
  L.push(capa)
  return capa
}
const ligera = (t, en, hasta, x, y, letra = 0.05, extra = {}) => txt(`Palabra: ${t}`, t, en, hasta, x, y, r(letra * 0.72), 'ligera', extra)
const atras = (t, ...a) => txt(`Detrás: ${t}`, t, ...a)

// ---------------------------------------------------------------- tomas (los «planos»)
/** Coloca el punto (sx, sy) de la toma en (tx, ty) del cuadro con la escala s. */
const poner = (sx, sy, tx, ty, s) => ({ x: r(tx - s * (sx - 0.5)), y: r(ty - s * (sy - 0.5)), escala: s })
const CARA = [0.5, 0.34] // dónde queda la cara de la toma (fracción del cuadro de la toma)

function plano(nombre, en, hasta, desde, opciones) {
  const { cara = [0.5, 0.27], s = 1, s2, vel = 1, punto = CARA, extra = {} } = opciones
  const p = poner(punto[0], punto[1], cara[0], cara[1], s)
  const capa = { tipo: 'video', nombre, archivo: TOMA, en, hasta, desde, volumen: 0, velocidad: vel, pista: 1, x: p.x, y: p.y, escala: s, ...extra }
  if (s2) {
    const q = poner(punto[0], punto[1], opciones.cara2?.[0] ?? cara[0], opciones.cara2?.[1] ?? cara[1], s2)
    capa.claves = [{ en, x: p.x, y: p.y, escala: s }, { en: hasta, x: q.x, y: q.y, escala: s2 }]
    capa.curva = 'suave'
    delete capa.escala
  }
  L.push(capa)
}

// ---------------------------------------------------------------- cambios de plano (con desenfoque de movimiento)
function corte(nombre, t0, t1, efectos, extra = {}) {
  const tm = r((t0 + t1) / 2)
  L.push({
    tipo: 'ajuste', nombre, en: t0, hasta: t1, pista: 40,
    efectos: efectos.map((id) => ({ efecto: id, fuerza: 1 })),
    animar: Object.fromEntries(efectos.map((id) => [`fuerza:${id}`, [[t0, 0], [tm, 1], [t1, 0]]])),
    ...extra,
  })
}

// ================================================================ PLANOS (a los cortes de la frase)
// Ella mide (recorte): cabeza arriba en y≈0,30, de x≈0,29 a 0,65, hasta abajo; cabeza en x≈0,47. La cara de la toma es (0,47; 0,33).
// Como en el ejemplo: las palabras grandes van DETRÁS, con su base en lo alto de la cabeza y los hombros (ella las tapa en
// parte); las pequeñas, DELANTE, bajo la barbilla (nunca sobre la cara); los paneles, pegados encima de la cabeza.
//   plano general (cara en 0,33): cabeza arriba 0,30, barbilla 0,39  → grande 0,28 · detrás pequeño 0,315 · delante 0,435
//   plano medio   (cara en 0,42): cabeza arriba 0,375, barbilla 0,51 → grande 0,355 · detrás pequeño 0,385 · delante 0,555
const CARA_TOMA = [0.47, 0.33]
const voz = { volumen: 1 }
const GRANDE = { general: 0.28, medio: 0.355 }
const CHICO = { general: 0.315, medio: 0.385 }
const DELANTE = { general: 0.435, medio: 0.555 }
plano('Plano 1: general', 0, 1.45, 0, { s: 1.0, s2: 1.05, punto: CARA_TOMA, cara: [0.47, 0.33], extra: voz })
plano('Plano 2: medio', 1.45, 3.45, 1.45, { s: 1.5, s2: 1.66, punto: CARA_TOMA, cara: [0.5, 0.42], extra: voz })
plano('Plano 3: general', 3.45, 5.15, 3.45, { s: 1.0, s2: 1.06, punto: CARA_TOMA, cara: [0.47, 0.33], extra: voz })
plano('Plano 4: medio', 5.15, 6.66, 5.15, { s: 1.55, s2: 1.72, punto: CARA_TOMA, cara: [0.5, 0.42], extra: voz })
plano('Plano 5: general', 6.66, 8.2, 6.66, { s: 1.0, s2: 1.06, punto: CARA_TOMA, cara: [0.47, 0.33], extra: voz })
plano('Plano 6: medio', 8.2, FIN, 8.2, { s: 1.5, s2: 1.7, punto: CARA_TOMA, cara: [0.5, 0.42], extra: voz })

// Delante, pequeñas: una por una, bajo la barbilla (como «client», «comes», «to me» del ejemplo).
const d = (t, en, hasta, plano, letra = 0.06, extra = {}) => ligera(t, en, hasta, 0.5, DELANTE[plano], letra, extra)

// ================================================================ «Anytime I see a fence like this,»  (plano general → medio)
d('Anytime', 0.87, 1.15, 'general', 0.06, { entrada: 'blur-left' })
d('I see a', 1.11, 1.5, 'general')
atras('fence', 1.46, 2.62, 0.5, GRANDE.medio, 0.125, 'serifRosa', { mov: [[1.46, 0.5, GRANDE.medio + 0.035], [1.8, 0.5, GRANDE.medio], [2.62, 0.5, GRANDE.medio - 0.01]] })
d('like', 1.73, 2.0, 'medio')
d('this,', 1.98, 2.4, 'medio', 0.07)

// ================================================================ «it just makes me want to put on my»
d('it just', 2.33, 2.5, 'medio')
d('makes me', 2.47, 2.7, 'medio')
d('want', 2.67, 3.1, 'medio', 0.07, { mov: [[2.67, 0.5, DELANTE.medio + 0.02], [3.1, 0.5, DELANTE.medio - 0.01]] })
d('to put on my', 3.07, 3.5, 'medio', 0.055)

// ================================================================ «cowgirl hat»  (plano general)
atras('cowgirl', 3.45, 4.35, 0.5, GRANDE.general, 0.1, 'serifRosa', {
  degradado: ['#fc82fb', '#f8b4f8'], propiedades: { resplandor: { color: '#ff7de0', alcance: 0.02, intensidad: 1.4 } },
  mov: [[3.45, 0.5, GRANDE.general + 0.03], [4.0, 0.48, GRANDE.general]],
})
atras('hat', 3.96, 4.35, 0.72, CHICO.general, 0.06, 'serifRosa', { color: BLANCO, degradado: ['#ffffff', '#f9e3ec'] })

// ================================================================ «and show you my newest listing.»
d('and show', 4.19, 4.55, 'general')
d('you my', 4.53, 4.85, 'general')
// «newest» empieza en el plano general y sigue en el medio: baja con el corte, escondido bajo el cambio de plano.
atras('newest', 4.83, 5.88, 0.5, GRANDE.general, 0.1, 'negrita', { mov: [[4.83, 0.5, GRANDE.general + 0.02], [5.0, 0.5, GRANDE.general], [5.3, 0.5, GRANDE.medio]] })
// «listing.» detrás del hombro, a la derecha (como «level» en el ejemplo): se lee y la cabeza lo tapa solo un poco.
atras('listing.', 5.15, 5.88, 0.79, 0.43, 0.068, 'serifRosa', { color: undefined, degradado: ['#d598ae', '#f4d3df'], mov: [[5.15, 0.75, 0.47], [5.6, 0.79, 0.43]] })

// Cápsula de cristal rosa «JUST LISTED»: arriba, sin tapar a nadie.
L.push({
  tipo: 'forma', nombre: 'Cápsula: cristal rosa', forma: 'rect', ancho: 0.3, alto: 0.06, esquinas: 1,
  material: { tipo: 'cristal', color: '#f4a3c0', color2: '#fbe2ec', desenfoque: 0.02 }, borde: '#ffffffc8', grosor: 0.003,
  en: 5.2, hasta: 6.45, x: 0.5, y: 0.1,
  propiedades: { sombra: { color: '#00000026', suavidad: 0.02, y: 0.01 } },
  claves: [{ en: 5.2, y: 0.02, escalaY: 0.45, opacidad: 0 }, { en: 5.3, y: 0.075, escalaY: 0.7, opacidad: 1 }, { en: 5.42, y: 0.096, escalaY: 0.95 }, { en: 5.55, y: 0.1, escalaY: 1 }],
})
L.push({
  tipo: 'forma', nombre: 'Cápsula: ficha NEW', forma: 'rect', ancho: 0.075, alto: 0.03, esquinas: 1, color: '#ffffffd9', borde: '#ffffff', grosor: 0.002,
  en: 5.2, hasta: 6.45, x: 0.665, y: 0.1, seg: 'Cápsula: cristal rosa',
  claves: [{ en: 5.2, x: 0.45 }, { en: 5.45, x: 0.665 }], curva: 'frena',
})
L.push({ tipo: 'texto', nombre: 'Cápsula: NEW', texto: 'NEW', en: 5.2, hasta: 6.45, x: 0.665, y: 0.1, letra: 0.022, fuente: POP_R, negrita: true, color: '#e07aa0', seg: 'Cápsula: ficha NEW' })
txt('Cápsula: JUST', 'JUST', 5.45, 6.45, 0.325, 0.1, 0.018, 'negrita', { mayusculas: true, seg: 'Cápsula: cristal rosa', entrada: 'blur', tiempoAnim: 0.15 })
txt('Cápsula: LISTED', 'LISTED', 5.45, 6.45, 0.475, 0.1, 0.018, 'serifRosa', { color: BLANCO, degradado: undefined, mayusculas: true, seg: 'Cápsula: cristal rosa', entrada: 'blur', tiempoAnim: 0.15 })

// ================================================================ «The moment you turn in,»  (medio → general)
d('The', 5.87, 6.1, 'medio')
d('moment', 6.07, 6.45, 'medio')
d('you', 6.42, 6.68, 'medio')
// «turning point» del ejemplo: «turn» pequeño delante y «in» grande detrás, en lo alto de la cabeza.
ligera('turn', 6.66, 7.12, 0.36, DELANTE.general, 0.055, { mov: [[6.66, 0.33, DELANTE.general + 0.03], [7.0, 0.36, DELANTE.general]] })
atras('in', 6.7, 7.12, 0.6, GRANDE.general, 0.13, 'serifRosa', { degradado: ['#ffffff', '#f9e3ec'], entrada: 'blur-tall', mov: [[6.7, 0.6, GRANDE.general + 0.08], [6.95, 0.6, GRANDE.general + 0.01], [7.12, 0.6, GRANDE.general]] })

// ================================================================ «this long, beautiful driveway»  (plano general → medio)
d('this', 7.1, 7.34, 'general')
atras('long,', 7.32, 7.7, 0.5, CHICO.general, 0.07, 'negrita')
atras('beautiful', 7.68, 8.88, 0.5, GRANDE.general, 0.1, 'serifRosa', { mov: [[7.68, 0.5, GRANDE.general + 0.03], [8.05, 0.5, GRANDE.general], [8.35, 0.5, GRANDE.medio]] })
atras('driveway', 8.23, 9.36, 0.5, CHICO.medio + 0.02, 0.085, 'negrita', { mov: [[8.23, 0.5, CHICO.medio + 0.06], [8.6, 0.5, CHICO.medio + 0.02]] })

// Tarjeta de cristal con foto y pie, encima de las palabras (no cae sobre su cara)
{
  const g = 'Tarjeta: carretera'
  const cx = 0.5
  L.push({
    tipo: 'forma', nombre: `${g}: foto`, forma: 'rect', ancho: 0.25, alto: 0.165, esquinas: 0.14, foto: 'muestra:carretera-otono', en: 8.3, hasta: 9.36, x: cx, y: 0.17,
    borde: '#ffffff8c', grosor: 0.0025, propiedades: { sombra: { color: '#00000040', suavidad: 0.02, y: 0.012 } },
    claves: [
      { en: 8.3, y: 0.02, escala: 0.94, opacidad: 0, bezier: [0.16, 1, 0.3, 1] },
      { en: 8.48, y: 0.15, escala: 0.97, opacidad: 1, bezier: [0.34, 1.4, 0.64, 1] },
      { en: 8.75, y: 0.17, escala: 1 },
    ],
    curva: 'frena', salida: 'fade',
  })
  L.push({
    tipo: 'forma', nombre: `${g}: píldora`, forma: 'rect', ancho: 0.15, alto: 0.03, esquinas: 1, en: 8.3, hasta: 9.36, x: cx, y: 0.245,
    material: { tipo: 'desenfocado', color: '#ffffff', interior: 0.35, desenfoque: 0.02 }, borde: '#ffffffd0', grosor: 0.002, seg: `${g}: foto`,
    claves: [{ en: 8.3, opacidad: 0 }, { en: 8.7, opacidad: 1 }],
  })
  txt(`${g}: pie`, 'a long', 8.3, 9.36, cx - 0.075, 0.245, 0.011, 'ligera', { fuente: POP_R, cursiva: false, seg: `${g}: foto`, entrada: 'fade', tiempoAnim: 0.3 })
  txt(`${g}: pie fuerte`, 'driveway', 8.3, 9.36, cx + 0.06, 0.245, 0.011, 'negrita', { cursiva: true, seg: `${g}: foto`, entrada: 'fade', tiempoAnim: 0.3 })
}

// ================================================================ «welcomes you home.»
d('welcomes', 8.82, 9.26, 'medio')
d('you', 9.24, 9.4, 'medio')
atras('home.', 9.38, FIN, 0.5, GRANDE.medio, 0.125, 'serifRosa', { mov: [[9.38, 0.5, GRANDE.medio + 0.035], [9.7, 0.5, GRANDE.medio]] })

// ================================================================ CAMBIOS DE PLANO (arriba de todo)
corte('Cambio: zoom giratorio', 1.3, 1.62, ['a-zoomblur', 'a-fisheye'])
corte('Cambio: destello y zoom', 3.3, 3.62, ['a-dolly'], { propiedadClaves: { brillo: [[3.3, 0], [3.4, 0.5], [3.62, 0]] }, propiedades: { brillo: 0 } })
corte('Cambio: barrido de lado', 5.0, 5.32, ['a-moved'])
corte('Cambio: zoom borroso', 6.5, 6.82, ['a-zoomblur'])
corte('Cambio: empuje y barrido', 8.05, 8.37, ['a-dolly', 'a-moved'])

// ---------------------------------------------------------------- grupos: lo que va con otra capa
/** Dónde está una capa en el segundo t (sus claves, rellenando lo que falta con lo anterior). */
function postura(capa, t) {
  let k = { en: capa.en, x: capa.x ?? 0.5, y: capa.y ?? 0.5, escala: 1, opacidad: 1 }
  const lista = [{ ...k }]
  for (const c of capa.claves ?? []) {
    k = { ...k, ...Object.fromEntries(['x', 'y', 'escala', 'opacidad'].filter((a) => c[a] !== undefined).map((a) => [a, c[a]])), en: c.en }
    lista.push({ ...k })
  }
  if (t <= lista[0].en) return lista[0]
  for (let i = 1; i < lista.length; i++) {
    if (t <= lista[i].en) {
      const a = lista[i - 1]
      const b = lista[i]
      const f = b.en === a.en ? 1 : (t - a.en) / (b.en - a.en)
      return Object.fromEntries(['x', 'y', 'escala', 'opacidad'].map((q) => [q, a[q] + (b[q] - a[q]) * f]))
    }
  }
  return lista[lista.length - 1]
}
/**
 * «seg»: la capa va con otra (la que se llama así), se mueve y crece con ella. Se escribe con su sitio de
 * reposo; aquí salen las claves. Lo que la capa ya tenga en «claves» es su propio movimiento (x, y de reposo).
 */
function agrupar(capas) {
  const base = (c) => ({ x: c.x ?? 0.5, y: c.y ?? 0.5 })
  for (const c of capas) {
    if (!c.seg) continue
    const padre = capas.find((p) => p.nombre === c.seg)
    if (!padre) throw new Error(`«${c.nombre}» sigue a «${c.seg}», que no existe`)
    const pb = base(padre)
    const propias = c.claves ?? []
    const tiempos = [...new Set([c.en, c.hasta, ...(padre.claves ?? []).map((k) => k.en), ...propias.map((k) => k.en)].filter((t) => t >= c.en && t <= c.hasta))].sort((a, b) => a - b)
    const propio = (t) => {
      const k = postura({ en: c.en, x: c.x, y: c.y, claves: propias }, t)
      return { x: k.x, y: k.y }
    }
    c.claves = tiempos.map((t) => {
      const p = postura(padre, t)
      const o = propio(t)
      return { en: r(t), x: r(p.x + (o.x - pb.x) * p.escala), y: r(p.y + (o.y - pb.y) * p.escala), escala: r(p.escala), opacidad: r(p.opacidad) }
    })
    if (c.entrada || padre.claves?.every((k) => k.opacidad === undefined)) c.claves.forEach((k) => delete k.opacidad)
    c.curva = padre.curva ?? 'suave'
    delete c.seg
    c.x = r(pb.x + (base(c).x - pb.x))
  }
  return capas
}

// ---------------------------------------------------------------- salida
/** Las claves solo llevan x, y, escala, giro y opacidad: escalaX y escalaY van en «animar». */
function normalizar(capa) {
  const c = JSON.parse(JSON.stringify(capa))
  for (const k of ['escalaX', 'escalaY']) {
    const con = (c.claves ?? []).filter((q) => q[k] !== undefined)
    if (!con.length) continue
    c.animar = { ...(c.animar ?? {}), [k]: con.map((q) => [q.en, q[k]]) }
    for (const q of con) delete q[k]
  }
  return c
}
// Lo que en el ejemplo pasa por detrás de la persona: sale detrás de ella una vez recortada (Quitar fondo).
for (const c of L) if (c.nombre?.startsWith('Detrás: ')) c.detras = true

mkdirSync(join(aqui, 'salida'), { recursive: true })
const archivo = join(aqui, 'salida', 'capas-voz.json')
writeFileSync(archivo, JSON.stringify(agrupar(L).map(normalizar), null, 1))
console.log(`${L.length} capas escritas en ${archivo}`)
if (!process.argv.includes('--solo')) {
  const proyecto = PROYECTO
  if (!existsSync(proyecto)) {
    execFileSync('node', [join(raiz, 'agent', 'cli.ts'), 'nuevo', proyecto, '--nombre', 'Recreado con su voz', '--formato', '9:16', '--segundos', String(FIN)], { cwd: raiz, encoding: 'utf8' })
    execFileSync('node', [join(raiz, 'agent', 'cli.ts'), 'ajustes', proyecto, '--fps', '30'], { cwd: raiz, encoding: 'utf8' })
  }
  const salida = execFileSync('node', [join(raiz, 'agent', 'cli.ts'), 'capas', proyecto, archivo, '--reemplazar'], { cwd: raiz, encoding: 'utf8' })
  console.log(salida)
  relativizar(proyecto)
  // Quitar el fondo de la toma (una sola vez; los demás planos reutilizan el recorte) para que lo «Detrás: …» pase por detrás.
  // Hace falta la aplicación compilada (PRIMECUT_APP) y tarda unos minutos.
  if (process.argv.includes('--fondo')) {
    const estado = JSON.parse(execFileSync('node', [join(raiz, 'agent', 'cli.ts'), 'fondo', proyecto, 'estado'], { cwd: raiz, encoding: 'utf8' }))
    for (const clip of estado.clips.filter((c) => c.capa !== undefined)) {
      console.log(`Quitando el fondo del plano ${clip.capa}…`)
      execFileSync('node', [join(raiz, 'agent', 'cli.ts'), 'fondo', proyecto, 'analizar', '--capa', String(clip.capa), '--minutos', '30'], { cwd: raiz, encoding: 'utf8' })

    }
    // El análisis guarda rutas completas: se vuelven relativas a la carpeta del proyecto (la toma y el recorte van con él).
    relativizar(proyecto)
  }
}

/** La toma se nombra desde la carpeta del proyecto (la aplicación y los agentes lo entienden), no con la ruta de este equipo. */
export function relativizar(proyecto) {
  const datos = JSON.parse(readFileSync(proyecto, 'utf8'))
  datos.media = datos.media.map((m) => (resolve(m).startsWith(carpeta) ? relative(dirname(proyecto), m).replaceAll('\\', '/') : m))
  writeFileSync(proyecto, JSON.stringify(datos))
}
