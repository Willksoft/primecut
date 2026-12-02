/**
 * Reel DfPekOWy-NO (consejos de compra de casa, 44 s, 9:16): mayúsculas gruesas con degradado horizontal de granate a morado y
 * naranja, rojo oscuro macizo, blanco con didona y sombra, verde fosforito desenfocado, palabras finas al lado, cápsulas de
 * cristal con texto y desenfoques totales como transiciones; cierre azul marino con marco dorado. Sin personas (los datos de
 * contacto del cierre van con marcas de ejemplo).
 */
import { MONTSERRAT, PLAYFAIR, letra, reel } from './lib.mjs'

const MONT_H = letra('montserrat', 300, 800, 'Montserrat')
const MONT_L = letra('montserrat', 300, 600, 'Montserrat')
const SOMBRA = { sombra: { color: '#00000060', suavidad: 0.014, y: 0.005 } }

const R = reel({
  codigo: 'DfPekOWy-NO',
  nombre: 'Compra de casa: mayúsculas con degradado',
  nota: '9:16, 44 s: mayúsculas gruesas con degradado granate a morado y naranja, rojo oscuro, blanco con didona, verde fosforito, cápsulas de cristal, desenfoques totales y cierre con marco dorado, sin personas',
  poster: 12.3,
  tf: 1.5,
  estilos: {
    // Degradado horizontal de granate, morado y naranja: la firma del video.
    vino: { fuente: MONT_H, negrita: true, mayusculas: true, degradado: ['#a0402a', '#5a1650', '#b8662a'], anguloDegradado: 90, entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: SOMBRA },
    // Rojo oscuro macizo («HOUSE», «YES», «PEACE», «CASE»).
    rojoOscuro: { fuente: MONT_H, negrita: true, mayusculas: true, color: '#a0140f', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18, propiedades: SOMBRA },
    // Rojo vivo («CANNOT»).
    rojo: { fuente: MONT_H, negrita: true, mayusculas: true, color: '#e8201a', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18, propiedades: SOMBRA },
    // Blanco con didona (las palabras que se leen: «UNCOVER», «SHOWING», «PROBLEM»).
    didona: { fuente: PLAYFAIR, negrita: true, mayusculas: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000070', suavidad: 0.016, y: 0.006 } } },
    // Blanco grueso («SAVE»).
    blanco: { fuente: MONT_H, negrita: true, mayusculas: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18, propiedades: { sombra: { color: '#00000050', suavidad: 0.014, y: 0.005 } } },
    // Verde fosforito («HUNDRED»), con desenfoque de movimiento.
    verde: { fuente: MONT_H, negrita: true, mayusculas: true, color: '#2cff1c', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    // Didona roja oscura («CONSTRUCTION», «EQUAL»).
    didonaRoja: { fuente: PLAYFAIR, negrita: true, mayusculas: true, color: '#8a1410', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: SOMBRA },
    // Palabra fina blanca.
    fina: { fuente: MONT_L, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.16, propiedades: { sombra: { color: '#00000050', suavidad: 0.012, y: 0.004 } } },
    // Cápsula de cristal: texto fino sobre una pastilla translúcida.
    capsula: { fuente: MONT_L, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.2 },
    // Cierre.
    cierreDorado: { fuente: MONT_L, mayusculas: true, color: '#c9a86a', espaciado: 0.08, entrada: 'fade', salida: 'fade', tiempoAnim: 0.3 },
    cierreNombre: { fuente: PLAYFAIR, negrita: true, mayusculas: true, color: '#ffffff', entrada: 'fade', salida: 'fade', tiempoAnim: 0.3 },
    cierreFino: { fuente: MONT_L, mayusculas: true, color: '#c8c8d4', espaciado: 0.18, entrada: 'fade', salida: 'fade', tiempoAnim: 0.3 },
  },
})

R.escenasAutomaticas(0.3)
const { txt } = R

txt('Fina: Buying a', 'Buying a', 0.7, 1.9, 0.28, 0.325, 0.03, 'fina')
txt('Vino: HOUSE', 'HOUSE', 0.8, 1.9, 0.5, 0.365, 0.06, 'vino')
txt('Vino: INSPECTION', 'INSPECTION', 2.8, 4.9, 0.5, 0.36, 0.05, 'vino')
txt('Fina: to', 'to', 3.1, 4.0, 0.5, 0.455, 0.03, 'fina')
txt('Blanco: SAVE', 'SAVE', 3.15, 3.9, 0.5, 0.5, 0.07, 'blanco')
txt('Fina: a few', 'a few', 3.9, 4.9, 0.5, 0.46, 0.03, 'fina')
txt('Verde: HUNDRED', 'HUNDRED', 3.95, 4.9, 0.5, 0.5, 0.062, 'verde')
txt('Fina: dollars', 'dollars', 4.2, 4.9, 0.62, 0.53, 0.04, 'fina')
txt('Fina: your', 'your', 5.0, 6.0, 0.22, 0.34, 0.03, 'fina')
txt('Vino: SELF', 'SELF', 5.05, 6.0, 0.28, 0.375, 0.075, 'vino')
txt('Fina: will', 'will', 6.1, 7.1, 0.45, 0.34, 0.03, 'fina')
txt('Vino: THANK', 'THANK', 6.15, 7.1, 0.5, 0.385, 0.065, 'vino')
txt('Fina: you', 'you', 6.4, 7.1, 0.6, 0.43, 0.035, 'fina')
txt('Fina: pretty', 'pretty', 7.2, 10.0, 0.5, 0.33, 0.032, 'fina')
txt('Rojo oscuro: HOUSE', 'HOUSE', 7.25, 10.0, 0.5, 0.375, 0.06, 'rojoOscuro')
txt('Fina: doesn\'t', 'doesn\'t', 7.6, 8.2, 0.5, 0.47, 0.035, 'fina')
txt('Fina: its', 'its', 8.2, 10.0, 0.32, 0.465, 0.025, 'fina')
txt('Didona: PROBLEM', 'PROBLEM', 8.25, 10.0, 0.5, 0.5, 0.055, 'didona')
txt('Fina: free', 'free', 8.6, 10.0, 0.7, 0.53, 0.025, 'fina')
txt('Fina: the', 'the', 10.0, 11.3, 0.3, 0.29, 0.032, 'fina')
txt('Rojo oscuro: INSPECTION', 'INSPECTION', 10.05, 11.3, 0.52, 0.325, 0.05, 'rojoOscuro')
txt('Fina: can', 'can', 10.4, 11.3, 0.3, 0.485, 0.03, 'fina')
txt('Didona: UNCOVER', 'UNCOVER', 10.45, 11.3, 0.58, 0.51, 0.06, 'didona')
txt('Fina: things', 'things', 10.6, 11.3, 0.62, 0.545, 0.025, 'fina')
txt('Rojo: CANNOT', 'CANNOT', 11.9, 13.0, 0.5, 0.245, 0.062, 'rojo')
txt('Fina: see', 'see', 12.0, 13.0, 0.62, 0.285, 0.03, 'fina')
txt('Fina: during a', 'during a', 12.1, 13.0, 0.5, 0.4, 0.03, 'fina')
txt('Didona: SHOWING', 'SHOWING', 12.15, 13.0, 0.5, 0.435, 0.062, 'didona')
txt('Fina: and', 'and', 13.8, 15.5, 0.5, 0.31, 0.032, 'fina')
txt('Rojo oscuro: YES', 'YES', 13.85, 15.5, 0.5, 0.36, 0.075, 'rojoOscuro')
txt('Fina: even new', 'even new', 14.0, 15.5, 0.5, 0.465, 0.03, 'fina')
txt('Didona roja: CONSTRUCTION', 'CONSTRUCTION', 14.05, 15.5, 0.5, 0.5, 0.045, 'didonaRoja')
txt('Fina: does not', 'does not', 16.6, 18.0, 0.5, 0.28, 0.035, 'fina')
txt('Didona roja: EQUAL', 'EQUAL', 16.65, 18.0, 0.5, 0.33, 0.075, 'didonaRoja')
txt('Vino: PERFECT', 'PERFECT', 16.9, 18.0, 0.3, 0.48, 0.05, 'vino')
txt('Fina: house', 'house', 17.1, 18.0, 0.52, 0.51, 0.04, 'fina')
txt('Fina: Mistakes', 'Mistakes', 18.3, 19.5, 0.5, 0.5, 0.04, 'fina')
txt('Fina: bonus', 'bonus', 20.0, 21.0, 0.5, 0.46, 0.035, 'fina')
txt('Fina: problems', 'problems', 21.0, 22.0, 0.5, 0.46, 0.035, 'fina')
txt('Fina: leverage', 'leverage', 22.0, 23.0, 0.5, 0.46, 0.035, 'fina')
txt('Fina: something', 'something', 27.0, 28.0, 0.5, 0.46, 0.035, 'fina')
txt('Fina: best', 'best', 29.0, 31.0, 0.55, 0.36, 0.03, 'fina')
txt('Rojo oscuro: CASE best', 'CASE', 29.05, 31.0, 0.55, 0.4, 0.06, 'rojoOscuro')
txt('Vino: EVERYTHING', 'EVERYTHING', 29.6, 31.2, 0.55, 0.39, 0.045, 'vino')
txt('Fina: looks great', 'looks  great', 29.7, 31.2, 0.55, 0.42, 0.032, 'fina')
txt('Fina: you get', 'you get', 31.4, 32.4, 0.2, 0.31, 0.03, 'fina')
txt('Rojo oscuro: PEACE', 'PEACE', 31.45, 32.4, 0.35, 0.355, 0.062, 'rojoOscuro')
txt('Fina: of mind', 'of mind', 31.6, 32.4, 0.65, 0.385, 0.032, 'fina')
txt('Fina: worst', 'worst', 32.4, 33.3, 0.47, 0.23, 0.04, 'fina')
txt('Rojo oscuro: CASE', 'CASE', 32.45, 33.3, 0.5, 0.275, 0.085, 'rojoOscuro')
txt('Fina: you find', 'you find', 33.4, 34.3, 0.5, 0.2, 0.04, 'fina')
txt('Vino: MAJOR', 'MAJOR', 33.45, 34.3, 0.5, 0.255, 0.07, 'vino')
txt('Fina: find a', 'find a', 34.4, 35.1, 0.62, 0.2, 0.035, 'fina')
txt('Vino: MAJOR 2', 'MAJOR', 34.45, 35.1, 0.52, 0.255, 0.065, 'vino')
txt('Didona: PROBLEM 2', 'PROBLEM', 34.5, 35.1, 0.56, 0.49, 0.06, 'didona')
txt('Vino: BEFORE', 'BEFORE', 35.15, 36.1, 0.5, 0.325, 0.065, 'vino')
txt('Fina: you', 'you', 35.3, 36.1, 0.58, 0.38, 0.03, 'fina')
txt('Didona: OWN', 'OWN', 35.35, 36.1, 0.3, 0.485, 0.06, { ...{ fuente: PLAYFAIR, negrita: true, mayusculas: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 } })
txt('Fina: a', 'a', 36.5, 37.3, 0.5, 0.46, 0.03, 'fina')
txt('Fina: an', 'an', 37.5, 38.4, 0.5, 0.46, 0.03, 'fina')
txt('Fina: now', 'now', 38.4, 39.4, 0.5, 0.46, 0.03, 'fina')

// --- Cápsulas de cristal («Price Reduction», «Repairs», «Seller Concession»)
for (const [i, [nombre, y, x, de, a]] of [['Repairs', 0.5, 0.5, 24.0, 27.0], ['Price Reduction', 0.43, 0.55, 24.3, 27.0], ['Seller Concession', 0.365, 0.57, 25.0, 27.0]].entries()) {
  R.capa({ tipo: 'forma', nombre: `Cápsula de cristal ${i + 1}: pastilla`, forma: 'rect', ancho: 0.26 + i * 0.03, alto: 0.05, esquinas: 0.5, x, y, color: '#2a2a3acc', borde: '#ffffff80', grosor: 0.002, en: de, hasta: a, entrada: 'blur|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3 })
  txt(`Cápsula de cristal ${i + 1}: texto`, nombre, de + 0.05, a, x, y, 0.028, 'capsula')
}

// --- Cierre: tarjeta azul marino con marco dorado (datos de ejemplo)
R.capa({ tipo: 'forma', nombre: 'Guía: cierre azul marino', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: '#0e0f1e', en: 41.2, hasta: R.total })
R.capa({ tipo: 'forma', nombre: 'Cierre con marco: marco', forma: 'rect', ancho: 0.44, alto: 0.18, x: 0.5, y: 0.42, vacia: true, borde: '#c9a86a', grosor: 0.003, en: 41.3, hasta: R.total, entrada: 'wipe|all|forward', tiempoAnim: 0.4 })
txt('Cierre con marco: etiqueta', 'AGENTE INMOBILIARIO\nTU CIUDAD', 41.4, R.total, 0.5, 0.36, 0.018, 'cierreDorado', { entrelineado: 1.0 })
txt('Cierre con marco: nombre', 'TU NOMBRE\nAPELLIDO', 41.5, R.total, 0.5, 0.42, 0.034, 'cierreNombre', { entrelineado: 1.0 })
txt('Cierre con marco: web', 'WWW.TUSITIO.COM', 41.6, R.total, 0.5, 0.485, 0.014, 'cierreFino')
txt('Cierre con marco: teléfono', '000 · 000 · 0000', 41.7, R.total, 0.5, 0.88, 0.028, 'cierreFino')

// --- Transiciones medidas a 10 cuadros por segundo
// Desenfoque total con luz: la imagen se vuelve una mancha clara y vuelve nítida (11,2 a 11,7 s).
R.transicion('desenfoque con luz', 11.45, { dur: 0.6, efectos: ['a-focus'], brillo: 0.45, velo: 0.35 })
// Desenfoque total sin luz (18 a 18,6 s y 35,7 a 36,2 s).
R.transicion('desenfoque total', 18.3, { dur: 0.6, efectos: ['a-focus'], fuerza: 1 })
R.transicion('desenfoque de salida', 35.95, { dur: 0.5, efectos: ['a-focus', 'a-zoomblur'], fuerza: 1 })

R.listo()
