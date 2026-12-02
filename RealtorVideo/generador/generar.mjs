/**
 * Generador de «RealtorVideo/Recreado.primecut»: la recreación en capas de «video de ejemplo.mp4»
 * (agente inmobiliaria con textos cinéticos) usando como toma el clip «Person_walking_showing_property…».
 *
 *   node RealtorVideo/generador/generar.mjs            escribe salida/capas.json y lo aplica al proyecto
 *   node RealtorVideo/generador/generar.mjs --solo     solo escribe salida/capas.json
 *   node RealtorVideo/generador/generar.mjs --fondo    además quita el fondo de la toma (con la aplicación; unos minutos)
 *
 * Los tiempos son los del ejemplo (30 fps, medidos con cuadros a 0,1 s y a cuadro en las entradas).
 * Todos los textos que en el ejemplo pasan por detrás de la persona se llaman «Detrás: …»: cuando la
 * aplicación sepa recortar a la persona, basta ponerlos «detrás de la persona».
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
const FIN = 40.84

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
  serifRosa: { fuente: PLAY, negrita: true, cursiva: true, degradado: ['#dcb3b9', '#f5e4ea'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: SOMBRA },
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

// ================================================================ PLANOS
// Plano A (0 a 3,7): primer plano, el foco llega desde borroso.
plano('Plano 1: primer plano', 0, 3.73, 0.5, {
  s: 1.95, s2: 2.15, cara: [0.5, 0.4], cara2: [0.5, 0.34],
  extra: { propiedadClaves: { desenfoque: [[0, 0.03], [0.25, 0]] } },
})
// Plano C (3,73 a 12,47): ella camina hacia la cámara, plano general.
plano('Plano 2: caminando, general', 3.73, 12.47, 0, { s: 1.0, s2: 1.12, cara: [0.5, 0.34] })
// Plano D (12,47 a 15,13): plano medio, quieta.
plano('Plano 3: medio, a cámara', 12.47, 15.13, 3.0, { s: 2.1, s2: 2.3, cara: [0.5, 0.3] })
// Plano E (15,13 a 17,0): caminando, plano medio.
plano('Plano 4: caminando, medio', 15.13, 17.0, 5.5, { s: 1.7, s2: 1.95, cara: [0.5, 0.27] })
// Plano F (17,0 a 21,5): ella se acerca, la cámara empuja.
plano('Plano 5: se acerca', 17.0, 21.55, 5.3, { s: 1.5, s2: 2.4, cara: [0.5, 0.3] })
// Plano G (21,55 a 24,93): plano medio de pie.
plano('Plano 6: medio de pie', 21.55, 24.93, 1.0, { s: 2.0, s2: 2.3, cara: [0.5, 0.27] })
// Plano H (24,93 a 27,77): sentada mirando abajo (aquí: gira la cabeza y gesticula).
plano('Plano 7: sentada, medio', 24.93, 27.77, 4.0, { s: 1.7, s2: 1.85, cara: [0.45, 0.36] })
// Plano I (27,77 a 31,85): detalle de manos con el móvil (aquí: la tablet), cámara lenta.
plano('Plano 8: detalle de manos', 27.77, 31.85, 0.3, { s: 3.5, s2: 3.8, cara: [0.4, 0.6], punto: [0.36, 0.53], vel: 0.5, extra: { propiedades: { desenfoque: 0.004 } } })
// Plano J (31,85 a 37,5): general, ella camina hacia la cámara (cámara lenta).
plano('Plano 9: caminando, general', 31.85, 37.5, 4.0, { s: 1.0, s2: 1.06, cara: [0.5, 0.34], vel: 0.7 })
// Plano K (37,5 a 38,47): empuje rápido hacia ella.
plano('Plano 10: empuje', 37.5, 38.47, 7.0, { s: 2.4, s2: 3.0, cara: [0.5, 0.3] })
// Plano L (38,47 a 40,84): sentada, al teléfono (aquí: gesticula).
plano('Plano 11: sentada, cierre', 38.47, FIN, 0.8, { s: 2.2, s2: 2.4, cara: [0.45, 0.3] })

// ================================================================ ESCENA 1 (0 a 3,7)
ligera('Most', 0.1, 0.95, 0.3, 0.19, 0.062, { entrada: 'blur-left' })
txt('Palabra: people', 'people', 0.3, 1.1, 0.53, 0.25, 0.115, 'negrita')
atras('think', 0.5, 0.95, 0.72, 0.325, 0.07, 'serifRosa', { color: undefined, degradado: ['#f9c9dc', '#ef9bbd'] })
atras('Luxury', 1.05, 2.95, 0.52, 0.258, 0.124, 'serifRosa')
atras('Means', 1.55, 2.95, 0.52, 0.315, 0.072, 'ligera', { fuente: POP_R, cursiva: false })
ligera('it', 3.05, 3.72, 0.26, 0.19, 0.06, { mov: [[3.05, 0.3, 0.17], [3.7, 0.24, 0.2]] })
txt('Palabra: doesn\'t', 'doesn\'t', 3.15, 3.72, 0.44, 0.255, 0.1, 'negrita', { mov: [[3.15, 0.46, 0.235], [3.7, 0.43, 0.27]] })

// Cápsula de cristal rosa con «$$$» y «A HIGH PRICETAG»
L.push({
  tipo: 'forma', nombre: 'Cápsula: cristal rosa', forma: 'rect', ancho: 0.44, alto: 0.085, esquinas: 1,
  material: { tipo: 'cristal', color: '#f4a3c0', color2: '#fbe2ec', desenfoque: 0.02 }, borde: '#ffffffc8', grosor: 0.0035,
  en: 1.4, hasta: 3.72, x: 0.5, y: 0.58,
  propiedades: { sombra: { color: '#00000026', suavidad: 0.02, y: 0.01 } },
  claves: [
    { en: 1.4, y: 0.86, escalaY: 0.45, opacidad: 0 }, { en: 1.5, y: 0.77, escalaY: 0.7, opacidad: 1 }, { en: 1.6, y: 0.71, escalaY: 0.8 }, { en: 1.7, y: 0.67, escalaY: 0.9 }, { en: 1.8, y: 0.64, escalaY: 0.95 },

    { en: 2.0, y: 0.61, escalaY: 1 },
    { en: 2.45, y: 0.58 },
    { en: 3.0, y: 0.43 }, { en: 3.1, y: 0.52 }, { en: 3.2, y: 0.6 }, { en: 3.3, y: 0.57 }, { en: 3.4, y: 0.51 }, { en: 3.5, y: 0.5 }, { en: 3.6, y: 0.54, escala: 0.82 },
  ],
})
L.push({
  tipo: 'forma', nombre: 'Cápsula: ficha $$$', forma: 'rect', ancho: 0.1, alto: 0.04, esquinas: 1, color: '#ffffffd9', borde: '#ffffff', grosor: 0.002,
  en: 1.4, hasta: 3.72, x: 0.59, y: 0.58, seg: 'Cápsula: cristal rosa',
  claves: [{ en: 1.4, x: 0.12 }, { en: 1.6, x: 0.17 }, { en: 1.9, x: 0.47 }, { en: 2.4, x: 0.59 }],
  curva: 'frena',
})
L.push({ tipo: 'texto', nombre: 'Cápsula: precio', texto: '$$$', en: 1.4, hasta: 3.72, x: 0.59, y: 0.58, letra: 0.028, fuente: POP_R, negrita: true, color: '#e07aa0', seg: 'Cápsula: ficha $$$' })
txt('Cápsula: A HIGH', 'A HIGH', 2.0, 3.72, 0.435, 0.656, 0.02, 'negrita', { mayusculas: true, seg: 'Cápsula: cristal rosa', entrada: 'blur', tiempoAnim: 0.15 })
txt('Cápsula: PRICETAG', 'PRICETAG', 2.0, 3.72, 0.605, 0.656, 0.02, 'serifRosa', { color: BLANCO, degradado: undefined, mayusculas: true, seg: 'Cápsula: cristal rosa', entrada: 'blur', tiempoAnim: 0.15 })

// ================================================================ ESCENA 2 (3,73 a 12,47)
ligera('every', 3.95, 4.18, 0.57, 0.43)
ligera('client', 4.15, 4.58, 0.52, 0.43)
ligera('comes', 4.55, 4.92, 0.5, 0.41)
ligera('to me', 4.9, 5.17, 0.5, 0.4)
ligera('at a', 5.15, 5.38, 0.5, 0.4)
ligera('turning', 5.4, 6.45, 0.39, 0.49, 0.05, { mov: [[5.4, 0.35, 0.585], [6.0, 0.39, 0.49]] })
txt('Palabra: point', 'point', 5.5, 6.45, 0.5, 0.56, 0.17, 'serifRosa', { degradado: ['#ffffff', '#f9e3ec'], entrada: 'blur-tall', mov: [[5.5, 0.52, 0.78], [5.75, 0.5, 0.57], [6.45, 0.5, 0.55]] })

// Tarjetas de cristal con foto y pie
function tarjeta(n, foto, pie1, pie2, en, hasta, extra = {}) {
  const g = `Tarjeta ${n}`
  const cx = 0.505
  L.push({
    tipo: 'forma', nombre: `${g}: foto`, forma: 'rect', ancho: 0.354, alto: 0.233, esquinas: 0.14, foto, en, hasta, x: cx, y: 0.25,
    borde: '#ffffff8c', grosor: 0.0025, propiedades: { sombra: { color: '#00000040', suavidad: 0.02, y: 0.012 } },
    claves: [
      { en, y: 0.08, escala: 0.94, opacidad: 0, bezier: [0.16, 1, 0.3, 1] },
      { en: r(en + 0.18), y: 0.145, escala: 0.97, opacidad: 1, bezier: [0.34, 1.4, 0.64, 1] },
      { en: r(en + 0.45), y: 0.25, escala: 1 },
    ],
    curva: 'frena', ...extra,
  })
  L.push({
    tipo: 'forma', nombre: `${g}: píldora`, forma: 'rect', ancho: 0.19, alto: 0.036, esquinas: 1, en, hasta, x: cx, y: 0.367,
    material: { tipo: 'desenfocado', color: '#ffffff', interior: 0.35, desenfoque: 0.02 }, borde: '#ffffffd0', grosor: 0.002, seg: `${g}: foto`,
    claves: [{ en, opacidad: 0 }, { en: r(en + 0.4), opacidad: 1 }],
  })
  txt(`${g}: pie`, pie1, en, hasta, cx - 0.05, 0.367, 0.012, 'ligera', { fuente: POP_R, cursiva: false, seg: `${g}: foto`, entrada: 'fade', tiempoAnim: 0.3 })
  txt(`${g}: pie fuerte`, pie2, en, hasta, cx + 0.06, 0.367, 0.012, 'negrita', { cursiva: true, seg: `${g}: foto`, entrada: 'fade', tiempoAnim: 0.3 })
}
tarjeta(1, 'muestra:amigos-cafeteria', 'a growing', 'family', 6.4, 8.22, { salida: 'fade' })
tarjeta(2, 'muestra:sala-moderna', 'a fresh', 'start', 8.12, 9.02, { claves: [{ en: 8.12, opacidad: 0 }, { en: 8.3, opacidad: 1 }], curva: 'suave', salida: 'blur-tall|all|forward', tiempoAnim: 0.25 })

ligera('and', 9.05, 9.28, 0.5, 0.57)
ligera('a life', 9.32, 9.68, 0.52, 0.47, 0.05, { mov: [[9.32, 0.53, 0.48], [9.6, 0.5, 0.45]] })
ligera('that', 9.65, 9.87, 0.5, 0.44)
ligera('looked', 9.85, 10.48, 0.5, 0.425)
ligera('completely', 10.3, 11.08, 0.67, 0.29, 0.05, { mov: [[10.3, 0.68, 0.27], [10.8, 0.67, 0.305]] })
atras('different', 10.85, 11.58, 0.5, 0.36, 0.1, 'serifRosa', { degradado: ['#fc82fb', '#f8b4f8'], propiedades: { resplandor: { color: '#ff7de0', alcance: 0.02, intensidad: 1.4 } }, mov: [[10.85, 0.5, 0.385], [11.4, 0.48, 0.335]] })
ligera('than it did', 11.25, 11.68, 0.55, 0.3, 0.045)
ligera('a year', 11.75, 12.08, 0.5, 0.43)
ligera('ago', 12.05, 12.47, 0.5, 0.44)

// ================================================================ ESCENA 3 (12,47 a 15,13)
ligera('and ', 12.75, 12.97, 0.5, 0.435)
ligera('whatever', 13.15, 13.47, 0.46, 0.44)
ligera('the reason', 13.5, 14.07, 0.5, 0.435)
ligera('it carries', 14.15, 14.68, 0.24, 0.255, 0.045)
txt('Palabra: weight', 'weight', 14.5, 15.1, 0.48, 0.32, 0.116, 'negrita', { propiedades: { ...SOMBRA, resplandor: { color: '#ffffff', alcance: 0.012, intensidad: 1.2 } } })

// ================================================================ ESCENA 4 (15,13 a 17,0)
ligera('every ', 15.35, 15.93, 0.5, 0.49, 0.05, { mov: [[15.35, 0.54, 0.47], [15.9, 0.49, 0.5]] })
atras('client gets', 15.6, 16.4, 0.48, 0.51, 0.05, 'negritaCursiva', { degradado: ['#ffffff', '#e8a8c4'], mov: [[15.6, 0.4, 0.52], [16.1, 0.48, 0.5], [16.3, 0.5, 0.465]] })
ligera('my full', 16.1, 17.02, 0.69, 0.2, 0.045, { mov: [[16.1, 0.63, 0.16], [16.3, 0.69, 0.195], [16.9, 0.69, 0.21]] })
txt('Palabra: Effort', 'Effort', 16.2, 17.02, 0.48, 0.255, 0.142, 'serifRosa')

// ================================================================ ESCENA 5 (17,0 a 21,55)
atras('The', 17.1, 21.5, 0.43, 0.47, 0.035, 'ligera', { cursiva: false, fuente: POP_R })
atras('same', 17.1, 21.5, 0.52, 0.495, 0.056, 'negritaCursiva')
const pequena = (t, en, hasta) => txt(`Palabra: ${t}`, t, en, hasta, 0.52, 0.535, 0.022, 'ligera', { opacidad: 0.7 })
pequena('research', 17.5, 18.25)
pequena('negotiation', 18.85, 19.45)
pequena('strategy', 19.5, 20.15)
pequena('market knowledge', 20.8, 21.45)

function panel(nombre, foto, etiqueta, en, hasta, y0, w0, h, ymid, wmid, y1, w1, extra = {}) {
  L.push({
    tipo: 'forma', nombre: `Panel ${nombre}: foto`, forma: 'rect', ancho: w0, alto: h, esquinas: 0.06, foto, en, hasta, x: 0.5, y: y0,
    borde: '#ffffffb0', grosor: 0.002, propiedades: { sombra: { color: '#00000033', suavidad: 0.015, y: 0.008 } },
    claves: extra.claves ?? [{ en, y: y0, escalaX: 1 }, { en: r(en + 0.6), y: ymid, escalaX: wmid / w0 }, { en: 20.8, y: ymid, escalaX: wmid / w0 }, { en: 21.0, y: y1, escalaX: w1 / w0 }],
    curva: 'frena', ...extra.resto,
  })
  txt(`Panel ${nombre}: título`, etiqueta, en, hasta, 0.5, y0, 0.04, 'negritaCursiva', { color: '#ffffffb0', contorno: '#ffffff', grosorContorno: 0.002, seg: `Panel ${nombre}: foto`, entrada: 'blur', espaciado: 0.02 })
}
panel('RESEARCH', 'muestra:usuario-portatil', 'RESEARCH', 17.65, 21.5, 0.383, 0.343, 0.1, 0.335, 0.445, 0.366, 0.36, {
  claves: [
    { en: 17.65, y: 0.4, opacidad: 0 }, { en: 18.0, y: 0.383, escalaX: 1, opacidad: 1 }, { en: 18.4, y: 0.383, escalaX: 1 }, { en: 18.7, y: 0.335, escalaX: 1.3, escalaY: 1.2 },
    { en: 20.8, y: 0.335, escalaX: 1.3 }, { en: 21.0, y: 0.366, escalaX: 1.05, escalaY: 1 },
  ],
  resto: { propiedadClaves: { saturacion: [[18.4, 0], [18.75, -1]] } },
})
panel('NEGOTIATION', 'muestra:agente-atencion-hombre', 'NEGOTIATION', 18.8, 21.5, 0.215, 0.343, 0.1, 0.2, 0.445, 0.25, 0.36, {
  claves: [
    { en: 18.8, y: 0.17, opacidad: 0, escalaX: 1 }, { en: 19.15, y: 0.2, opacidad: 1, escalaX: 1.3, escalaY: 1.2, bezier: [0.16, 1, 0.3, 1] }, { en: 20.55, y: 0.2, escalaX: 1.3 }, { en: 21.0, y: 0.25, escalaX: 1.05, escalaY: 1 },
  ],
  resto: { propiedadClaves: { saturacion: [[19.3, 0], [20.6, -1]] } },
})
panel('MARKET KNOWLEDGE', 'muestra:calle-cafeterias', 'MARKET KNOWLEDGE', 20.85, 21.5, 0.165, 0.343, 0.06, 0.165, 0.36, 0.165, 0.36, {
  claves: [{ en: 20.85, y: 0.13, opacidad: 0 }, { en: 21.05, y: 0.165, opacidad: 1, escalaX: 1.05 }],
})

// ================================================================ ESCENA 6 (21,55 a 24,93)
atras('The ', 21.85, 22.92, 0.19, 0.18, 0.072, 'negrita', { fuente: POP_R })
atras('price', 21.85, 22.92, 0.33, 0.255, 0.102, 'negrita', { mov: [[21.85, 0.25, 0.29], [22.2, 0.33, 0.25]] })
atras('tag', 21.95, 22.92, 0.72, 0.265, 0.102, 'negrita', { mov: [[21.95, 0.74, 0.4], [22.2, 0.72, 0.265]] })
ligera('may change', 22.35, 22.92, 0.6, 0.19, 0.04)
ligera('but', 23.1, 23.78, 0.27, 0.37, 0.045, { mov: [[23.1, 0.27, 0.43], [23.4, 0.27, 0.356]] })
txt('Palabra: the care', 'the care', 23.2, 24.28, 0.47, 0.31, 0.08, 'lila')
txt('Palabra: that I', 'that I', 23.7, 24.28, 0.67, 0.27, 0.055, 'negrita')
ligera('put in', 23.82, 24.28, 0.3, 0.35, 0.045)
atras('Doesn\'t', 24.15, 24.88, 0.5, 0.26, 0.115, 'serifRosa', { degradado: ['#fbd2e3', '#ec9fc0'], mov: [[24.15, 0.5, 0.31], [24.5, 0.5, 0.26], [24.85, 0.5, 0.275]] })

// ================================================================ ESCENA 7 (24,93 a 27,77)
txt('Palabra: thats what', 'thats what', 24.97, 26.08, 0.52, 0.33, 0.064, 'lila', { mov: [[24.97, 0.4, 0.1], [25.22, 0.5, 0.27], [25.6, 0.52, 0.333], [26.0, 0.52, 0.335]] })
ligera('sets me', 25.3, 25.98, 0.5, 0.5, 0.045, { mov: [[25.3, 0.47, 0.47], [25.7, 0.52, 0.54]] })
txt('Palabra: apart', 'apart', 25.55, 26.08, 0.5, 0.565, 0.075, 'ligera', { fuente: POP_L, cursiva: false, opacidad: 0.8 })
ligera('deals', 26.55, 26.97, 0.5, 0.54, 0.04)
ligera('I\'ve closed', 26.95, 27.78, 0.5, 0.505, 0.042)

// Visor de fotos: marco con esquinas, la foto central y dos grises a los lados
L.push({
  tipo: 'forma', nombre: 'Visor: foto central', forma: 'rect', ancho: 0.13, alto: 0.14, esquinas: 0.08, foto: 'muestra:sala-moderna', en: 26.3, hasta: 27.4, x: 0.5, y: 0.22,
  propiedades: { resplandor: { color: '#ffffff', alcance: 0.02, intensidad: 1.3 } },
  claves: [{ en: 26.3, y: 0.24, escala: 0.55, opacidad: 0, bezier: [0.16, 1, 0.3, 1] }, { en: 26.55, y: 0.21, escala: 1, opacidad: 1 }, { en: 27.0, y: 0.22, escala: 1.2 }, { en: 27.4, escala: 1.25, opacidad: 0 }],
})
for (const [lado, dx, giro, foto] of [['izquierda', -0.25, -7, 'muestra:espacio-trabajo'], ['derecha', 0.25, 7, 'muestra:calle-cafeterias']]) {
  L.push({
    tipo: 'forma', nombre: `Visor: foto ${lado}`, forma: 'rect', ancho: 0.1, alto: 0.11, esquinas: 0.08, foto, en: 26.72, hasta: 27.4, x: 0.5 + dx, y: 0.22, giro,
    borde: '#ffffffa0', grosor: 0.002, propiedades: { saturacion: -1 },
    claves: [{ en: 26.72, x: 0.5, opacidad: 0, giro: 0 }, { en: 27.0, x: 0.5 + dx, opacidad: 1, giro }, { en: 27.4, opacidad: 0 }],
    curva: 'frena',
  })
}
for (const [esq, px, py, pts] of [
  ['arriba izquierda', -1, -1, [[-0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]]],
  ['arriba derecha', 1, -1, [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5]]],
  ['abajo izquierda', -1, 1, [[-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]],
  ['abajo derecha', 1, 1, [[0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]],
]) {
  L.push({
    tipo: 'forma', nombre: `Visor: esquina ${esq}`, forma: 'free', puntos: pts, cerrada: false, vacia: true, borde: '#ffffff', grosor: 0.003, ancho: 0.02, alto: 0.02,
    en: 26.35, hasta: 27.4, x: 0.5 + px * 0.055, y: 0.22 + py * 0.062, seg: 'Visor: foto central',
    propiedades: { resplandor: { color: '#ffffff', alcance: 0.012, intensidad: 1.5 } },
  })
}

// ================================================================ ESCENA 8 (27,77 a 31,85)
atras('but the', 27.88, 30.08, 0.53, 0.17, 0.055, 'ligera', { mov: [[27.88, 0.5, 0.17], [28.1, 0.55, 0.17], [28.2, 0.54, 0.17]] })
atras('Clients', 28.1, 30.08, 0.43, 0.24, 0.1, 'serifRecta', { mov: [[28.1, 0.52, 0.33], [28.3, 0.43, 0.25], [28.8, 0.42, 0.21], [30.0, 0.42, 0.2]] })
const quien = (t, en, hasta) => txt(`Palabra: ${t}`, t, en, hasta, 0.35, 0.27, 0.05, 'negritaCursiva', { fuente: POP_L, entrada: 'blur-left' })
quien('who text', 28.45, 29.02)
quien('me six', 29.0, 29.47)
quien('months', 29.45, 29.77)
quien('later', 29.75, 30.15)

// Notificación de Instagram flotando sobre el móvil
/** El icono de Instagram con formas: cuadrado de degradado, aro de la lente y punto. */
function iconoInstagram(nombre, en, hasta, x, y, t, extra = {}, padre) {
  const base = { tipo: 'forma', nombre, forma: 'rect', ancho: t, alto: t, esquinas: 0.3, color: '#fdc830', color2: '#e1306c', color3: '#5b3fd8', relleno: 'degradado', angulo: 45, en, hasta, x, y, ...extra }
  if (padre) base.seg = padre
  L.push(base)
  L.push({ tipo: 'forma', nombre: `${nombre}: lente`, forma: 'circle', ancho: t * 0.5, alto: t * 0.5, vacia: true, borde: '#ffffff', grosor: t * 0.07, en, hasta, x, y, seg: nombre, ...(extra.giro ? { giro: extra.giro } : {}) })
  L.push({ tipo: 'forma', nombre: `${nombre}: punto`, forma: 'circle', ancho: t * 0.1, alto: t * 0.1, color: '#ffffff', en, hasta, x: x + t * 0.22, y: y - t * 0.22, seg: nombre })
}
iconoInstagram('Instagram: icono', 28.4, 29.6, 0.4, 0.43, 0.05, {
  claves: [{ en: 28.4, x: 0.4, y: 0.44, escala: 0.4, opacidad: 0 }, { en: 28.6, y: 0.43, escala: 1.1, opacidad: 1 }, { en: 29.0, x: 0.38, y: 0.42, escala: 1 }, { en: 29.5, x: 0.33, y: 0.43, escala: 0.55, opacidad: 0.7 }],
})
L.push({
  tipo: 'forma', nombre: 'Instagram: tarjeta', forma: 'rect', ancho: 0.17, alto: 0.06, esquinas: 0.45, giro: -12,
  material: { tipo: 'desenfocado', color: '#ffffff', interior: 0.4, desenfoque: 0.015 }, borde: '#ffffff80', grosor: 0.002,
  en: 29.45, hasta: 31.8, x: 0.37, y: 0.41,
  claves: [{ en: 29.45, x: 0.34, y: 0.43, escalaX: 0.35, opacidad: 0 }, { en: 29.8, x: 0.36, y: 0.415, escalaX: 0.8, opacidad: 1 }, { en: 30.5, x: 0.37, y: 0.405, escalaX: 1 }, { en: 31.6, escalaX: 1, opacidad: 1 }, { en: 31.78, opacidad: 0, escalaX: 0.9 }],
  curva: 'frena',
})
iconoInstagram('Instagram: icono pequeño', 29.5, 31.78, 0.3, 0.42, 0.026, { giro: -12 }, 'Instagram: tarjeta')
txt('Instagram: nombre', 'maria_homes', 29.7, 31.78, 0.38, 0.4, 0.011, 'negrita', { giro: -12, seg: 'Instagram: tarjeta', entrada: 'fade' })
txt('Instagram: mensaje', 'Hi! I saw your listing.\nIs it still available?', 29.8, 31.78, 0.39, 0.415, 0.0095, 'ligera', { cursiva: false, giro: -12, seg: 'Instagram: tarjeta', entrada: 'fade' })

// ================================================================ ESCENA 9 (31,85 a 37,5)
ligera('There are', 32.0, 32.92, 0.5, 0.425, 0.035, { mov: [[32.0, 0.44, 0.35], [32.4, 0.5, 0.43]] })
txt('Palabra: thousands', 'thousands', 32.05, 32.95, 0.5, 0.46, 0.063, 'serifRosa', { mov: [[32.05, 0.5, 0.35], [32.4, 0.5, 0.465], [32.8, 0.5, 0.44]], salida: 'wipe' })
L.push({
  tipo: 'forma', nombre: 'Bloque rosa: edificio', forma: 'rect', ancho: 0.16, alto: 0.2, esquinas: 0.04, color: '#eaa6c5',
  en: 33.55, hasta: 35.57, x: 0.45, y: 0.25, opacidad: 0.78,
  propiedades: { resplandor: { color: '#f6c3d8', alcance: 0.014, intensidad: 1 } },
  claves: [{ en: 33.55, opacidad: 0, y: 0.3 }, { en: 33.8, opacidad: 0.78, y: 0.25 }, { en: 35.4, opacidad: 0.78 }, { en: 35.57, opacidad: 0 }],
})
txt('Palabra: AGENTS', 'AGENTS', 33.0, 35.47, 0.5, 0.29, 0.065, 'serifRosa', { color: BLANCO, degradado: ['#ffffff', '#fbe7ef'] })
ligera('choose', 34.35, 34.78, 0.5, 0.435)
ligera('one', 34.75, 35.17, 0.5, 0.42)
ligera('that will', 35.15, 35.57, 0.5, 0.4)
ligera('give', 35.55, 35.72, 0.5, 0.4)
ligera('you', 35.7, 35.97, 0.5, 0.4)
ligera('same', 35.95, 37.42, 0.38, 0.265, 0.045, { mov: [[35.95, 0.37, 0.21], [36.3, 0.38, 0.26], [37.4, 0.38, 0.265]] })
atras('high', 36.15, 37.47, 0.48, 0.3, 0.085, 'lila', { mov: [[36.15, 0.44, 0.27], [36.8, 0.49, 0.3]] })
atras('level', 36.45, 37.4, 0.72, 0.35, 0.06, 'negrita', { mov: [[36.45, 0.7, 0.31], [36.8, 0.72, 0.356]] })
ligera('of care', 36.7, 37.4, 0.5, 0.4, 0.045, { mov: [[36.7, 0.5, 0.37], [37.1, 0.5, 0.44]] })

// ================================================================ ESCENA 10 (37,5 a 38,47)
ligera('at', 37.35, 37.58, 0.46, 0.25)
ligera('at any', 37.55, 38.47, 0.67, 0.19, 0.055, { mov: [[37.55, 0.52, 0.25], [37.9, 0.67, 0.19]] })
atras('price ', 37.5, 38.47, 0.5, 0.25, 0.11, 'lila', { mov: [[37.5, 0.3, 0.31], [37.85, 0.4, 0.26], [38.1, 0.5, 0.25]] })
txt('Palabra: point ', 'point', 37.85, 38.47, 0.5, 0.515, 0.12, 'serifRosa', { degradado: ['#ffffff', '#f6d6e4'] })

// ================================================================ ESCENA 11 (38,47 a 40,84)
L.push({
  tipo: 'forma', nombre: 'Llamada: cápsula', forma: 'rect', ancho: 0.39, alto: 0.11, esquinas: 0.45,
  material: { tipo: 'cristal', color: '#cfe3ea', color2: '#ffffff', desenfoque: 0.02 }, borde: '#ffffffd0', grosor: 0.003,
  en: 38.47, hasta: FIN, x: 0.5, y: 0.265,
  propiedades: { sombra: { color: '#00000030', suavidad: 0.02, y: 0.01 } },
  claves: [{ en: 38.47, y: 0.2, escala: 0.75, opacidad: 0, bezier: [0.16, 1, 0.3, 1] }, { en: 38.9, y: 0.26, escala: 1, opacidad: 1 }, { en: 39.0, y: 0.265 }],
})
L.push({
  tipo: 'forma', nombre: 'Llamada: bloque rosa', forma: 'rect', ancho: 0.12, alto: 0.1, esquinas: 0.45, color: '#f8d5e2', seg: 'Llamada: cápsula',
  en: 38.47, hasta: FIN, x: 0.31, y: 0.265,
})
L.push({ tipo: 'texto', nombre: 'Llamada: icono', texto: '☎', en: 38.5, hasta: FIN, x: 0.285, y: 0.265, letra: 0.06, color: '#ffffff', fuente: 'sys:Segoe UI Symbol', seg: 'Llamada: cápsula' })
txt('Llamada: nombre', 'Maya Cole', 38.5, FIN, 0.53, 0.24, 0.018, 'ligera', { cursiva: false, seg: 'Llamada: cápsula', entrada: 'fade' })
txt('Llamada: número', '(555) 010-0199', 38.5, FIN, 0.52, 0.275, 0.03, 'negrita', { fuente: POP_R, negrita: true, cursiva: true, seg: 'Llamada: cápsula', entrada: 'fade' })
const tel = (t, en, hasta, y) => ligera(t, en, hasta, 0.5, y, 0.035)
tel('call me', 38.85, 39.2, 0.505)
tel('if you\'re', 39.18, 39.5, 0.49)
tel('ready', 39.45, 39.72, 0.475)
tel('to', 39.7, 39.87, 0.47)
tel('take', 39.85, 40.12, 0.47)
ligera('that', 40.1, 40.22, 0.5, 0.47, 0.035, { nombre: 'Palabra: that (final)' })
tel('next', 40.2, 40.52, 0.465)
tel('step', 40.5, FIN, 0.47)

// ================================================================ CAMBIOS DE PLANO (arriba de todo)
corte('Cambio: destello y zoom', 2.88, 3.3, ['a-dolly'], { propiedadClaves: { brillo: [[2.88, 0], [3.0, 0.55], [3.25, 0]] }, propiedades: { brillo: 0 } })
corte('Cambio: zoom giratorio', 3.55, 3.95, ['a-zoomblur', 'a-fisheye'])
corte('Cambio: empuje', 12.35, 12.6, ['a-dolly'])
corte('Cambio: barrido de lado 1', 14.98, 15.3, ['a-moved'])
corte('Cambio: barrido de lado 2', 16.9, 17.2, ['a-moved'])
corte('Cambio: barrido y remolino', 21.4, 21.78, ['a-moved', 'a-swirl'])
L.push({ tipo: 'ajuste', nombre: 'Cambio: destello', en: 24.3, hasta: 24.55, pista: 41, propiedades: { brillo: 0 }, propiedadClaves: { brillo: [[24.3, 0], [24.42, 0.5], [24.55, 0]] } })
corte('Cambio: ojo de pez', 24.75, 25.15, ['a-fisheye', 'a-zoomblur'])
corte('Cambio: giro y volteo', 27.6, 27.95, ['a-dolly', 'a-moved'])
corte('Cambio: zoom borroso 1', 31.65, 32.0, ['a-zoomblur'])
corte('Cambio: zoom borroso 2', 37.38, 37.65, ['a-zoomblur'])
corte('Cambio: barrido final', 38.3, 38.65, ['a-dolly', 'a-moved'])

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
// La voz original del ejemplo: se queda como sonido del proyecto (fuera del repositorio, como los videos de Instagram).
// Se saca con: node agent/cli.ts audio "RealtorVideo/video de ejemplo.mp4" "<Documentos>/Prime Cut Pro/Sonidos/Audio original/Agente inmobiliaria.m4a"
const VOZ = join(homedir(), 'Documents', 'Prime Cut Pro', 'Sonidos', 'Audio original', 'Agente inmobiliaria.m4a')
if (existsSync(VOZ)) L.push({ tipo: 'sonido', nombre: 'Sonido: voz original', archivo: VOZ.replaceAll('\\', '/'), en: 0, hasta: FIN, volumen: 1 })
else console.warn(`Falta la voz original (${VOZ}): el proyecto queda sin sonido.`)

// Lo que en el ejemplo pasa por detrás de la persona: sale detrás de ella una vez recortada (Quitar fondo).
for (const c of L) if (c.nombre?.startsWith('Detrás: ')) c.detras = true

mkdirSync(join(aqui, 'salida'), { recursive: true })
const archivo = join(aqui, 'salida', 'capas.json')
writeFileSync(archivo, JSON.stringify(agrupar(L).map(normalizar), null, 1))
console.log(`${L.length} capas escritas en ${archivo}`)
if (!process.argv.includes('--solo')) {
  const proyecto = join(carpeta, 'Recreado.primecut')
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
