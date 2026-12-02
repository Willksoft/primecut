/**
 * Reel DdTzvl0i1s7 (agente inmobiliaria con subtítulos de moda, 27 s, 9:16): leyenda fija de letra estrecha con cuenta atrás,
 * cursivas gruesas con didona (blanca, amarilla, lavanda con brillo, morada, roja), palabras giradas de lado, una tarjeta de
 * cristal morado con el calendario, un teléfono con un perfil y un zoom desenfocado. Sin personas.
 */
import { PLAYFAIR_X, POPPINS, letra, reel } from './lib.mjs'

const OSWALD = letra('oswald', 300, 600, 'Oswald')
const HEAVY = letra('poppins', 400, 800, 'Poppins')
const LIGHT = letra('poppins', 300, 700, 'Poppins')

const R = reel({
  codigo: 'DdTzvl0i1s7',
  nombre: 'Calendarios y mastermind: subtítulos en cursiva',
  nota: '9:16, 27 s: leyenda estrecha con cuenta atrás, cursivas gruesas con didona, palabras de lado, calendario de cristal morado y teléfono, y zoom desenfocado, sin personas',
  poster: 18.4,
  tf: 1.5,
  estilos: {
    // Leyenda fija de arriba: sans estrecha y ligera, muy apretada.
    leyenda: { fuente: OSWALD, color: '#ffffff', espaciado: -0.01, entrada: 'fade', salida: 'fade', tiempoAnim: 0.15, propiedades: { sombra: { color: '#00000060', suavidad: 0.012, y: 0.003 } } },
    cuenta: { fuente: HEAVY, negrita: true, color: '#ffffff', entrada: 'pop', salida: 'fade', tiempoAnim: 0.12 },
    // Cursiva fina blanca.
    cursivaFina: { fuente: LIGHT, cursiva: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.003 } } },
    // Cursiva muy gruesa con didona, blanca.
    didonaBlanca: { fuente: PLAYFAIR_X, negrita: true, cursiva: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000050', suavidad: 0.014, y: 0.005 } } },
    // Cursiva gruesa amarilla («calendars»).
    amarilla: { fuente: HEAVY, negrita: true, cursiva: true, degradado: ['#ffcb1f', '#e08a00'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.004 } } },
    // Cursiva gruesa lavanda con brillo («September»).
    lavanda: { fuente: HEAVY, negrita: true, cursiva: true, degradado: ['#ffc4ff', '#e48ae8'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { resplandor: { color: '#ff9af0', suavidad: 0.025 } } },
    // Morada gruesa en cursiva («AGENT»), medio transparente.
    morada: { fuente: HEAVY, negrita: true, cursiva: true, mayusculas: true, color: '#6a1a8a', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    // Roja gruesa en cursiva («Awesome», «top»).
    roja: { fuente: HEAVY, negrita: true, cursiva: true, color: '#d81a1a', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000030', suavidad: 0.012, y: 0.004 } } },
    rojaTop: { fuente: HEAVY, negrita: true, color: '#c8102e', entrada: 'blur', salida: 'fade', tiempoAnim: 0.25 },
    // Palabras que giran de lado («Mark», «Your»).
    lado: { fuente: LIGHT, cursiva: true, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.003 } } },
    calendario: { fuente: HEAVY, negrita: true, color: '#ffffff', entrada: 'fade', salida: 'fade', tiempoAnim: 0.2 },
  },
})

R.escenasAutomaticas(0.3)
const { txt } = R

// --- Leyenda fija de arriba (de 0 a 17 s) y cuenta atrás de «Wait for the Results»
txt('Leyenda: tres líneas', 'This is how a Realtor\'s\nRaw footage Looks Like 👀\n(Do you think we can make it Work)', 0.2, 16.9, 0.5, 0.115, 0.03, 'leyenda', { entrelineado: 1.05 })
txt('Leyenda: Wait for the Results', 'Wait for the Results 🤝', 7.0, 16.9, 0.42, 0.215, 0.03, 'leyenda')
for (let n = 9; n >= 0; n--) txt(`Cuenta atrás: ${n}`, String(n), 7.0 + (9 - n), 8.0 + (9 - n), 0.72, 0.215, 0.034, 'cuenta')

// --- «this is Emily» con el teléfono
txt('Cursiva fina: this is', 'this is', 16.6, 17.7, 0.4, 0.765, 0.04, 'cursivaFina')
txt('Didona blanca: Emily', 'Emily', 16.65, 17.7, 0.55, 0.8, 0.095, 'didonaBlanca')
R.capa({ tipo: 'forma', nombre: 'Teléfono de perfil: cuerpo', forma: 'rect', ancho: 0.2, alto: 0.3, esquinas: 0.1, x: 0.24, y: 0.2, giro: -6, color: '#16181d', borde: '#3a3d46', grosor: 0.003, en: 16.6, hasta: 18.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3, propiedades: { sombra: { color: '#00000066', suavidad: 0.03, y: 0.02 } } })
R.capa({ tipo: 'forma', nombre: 'Teléfono de perfil: foto', forma: 'circle', ancho: 0.05, alto: 0.05, x: 0.17, y: 0.135, giro: -6, color: '#f2d4b4', en: 16.65, hasta: 18.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3 })
R.capa({ tipo: 'forma', nombre: 'Teléfono de perfil: botón', forma: 'rect', ancho: 0.15, alto: 0.025, esquinas: 0.4, x: 0.24, y: 0.21, giro: -6, color: '#2a6cf0', en: 16.65, hasta: 18.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3 })
// --- «Mark Your calendars for September 30th»
txt('Lado: Mark', 'Mark', 17.4, 19.9, 0.12, 0.38, 0.065, 'lado', { giro: -90 })
txt('Lado: Your', 'Your', 17.8, 19.9, 0.86, 0.38, 0.065, 'lado', { giro: 90 })
txt('Amarilla: calendars', 'calendars', 18.2, 19.4, 0.5, 0.72, 0.07, 'amarilla')
R.capa({ tipo: 'forma', nombre: 'Calendario: tarjeta de cristal', forma: 'rect', ancho: 0.36, alto: 0.27, esquinas: 0.14, x: 0.55, y: 0.17, color: '#c04fe0', color2: '#5a2a8a', relleno: 'degradado', angulo: 60, material: { tipo: 'cristal', color: '#c04fe0', color2: '#ffffff' }, en: 18.0, hasta: 20.2, entrada: 'blur|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3 })
txt('Calendario: SEP', 'SEP', 18.1, 20.2, 0.45, 0.115, 0.03, 'calendario')
txt('Calendario: 2026', '2026', 18.1, 20.2, 0.66, 0.1, 0.032, 'calendario')
txt('Calendario: fechas', '1   2   3   4\n5   6   7   8   9   10  11\n12  13  14  15  16  17  18\n19  20  21  22  23  24  25\n26  27  28  29  30', 18.15, 20.2, 0.55, 0.19, 0.018, { fuente: LIGHT, color: '#ffffff', entrada: 'fade', salida: 'fade', tiempoAnim: 0.3 }, { entrelineado: 1.5 })
txt('Cursiva fina: for', 'for', 19.3, 20.3, 0.3, 0.745, 0.05, 'cursivaFina')
txt('Lavanda: September', 'September', 19.35, 20.3, 0.5, 0.785, 0.07, 'lavanda')
txt('Cursiva fina: 30th', '30th', 19.45, 20.3, 0.66, 0.825, 0.06, 'cursivaFina')
// --- «our local AGENT mastermind»
txt('Didona blanca: our', 'our', 20.0, 20.4, 0.5, 0.74, 0.06, 'didonaBlanca')
txt('Didona blanca: local', 'local', 20.4, 21.3, 0.58, 0.79, 0.065, 'didonaBlanca')
txt('Morada: AGENT', 'AGENT', 20.5, 22.2, 0.5, 0.22, 0.095, 'morada')
txt('Didona blanca: mastermind', 'mastermind', 20.6, 22.2, 0.5, 0.285, 0.062, 'didonaBlanca')
txt('Didona blanca: it', 'it', 22.9, 23.2, 0.5, 0.78, 0.06, 'didonaBlanca')
txt('Cursiva fina: you\'re', 'you\'re', 22.0, 23.0, 0.43, 0.17, 0.07, 'didonaBlanca')
txt('Cursiva fina: gonna', 'gonna', 22.3, 23.0, 0.7, 0.365, 0.06, 'cursivaFina')
// --- «All this Awesome information from top producers»
txt('Cursiva fina: All this', 'All this', 23.2, 24.2, 0.58, 0.205, 0.07, 'cursivaFina')
txt('Roja: Awesome', 'Awesome', 23.25, 24.2, 0.55, 0.26, 0.08, 'roja')
txt('Didona blanca: information', 'information', 24.2, 24.9, 0.55, 0.56, 0.06, 'didonaBlanca')
txt('Roja top: top', 'top', 24.7, 26.5, 0.45, 0.225, 0.15, 'rojaTop', { fusion: 'multiply' })
txt('Cursiva fina: from', 'from', 24.8, 26.5, 0.2, 0.335, 0.05, 'cursivaFina')
txt('Didona blanca: producers', 'producers', 24.8, 26.5, 0.48, 0.545, 0.065, 'didonaBlanca')

// --- Transiciones medidas a 10 cuadros por segundo
// Zoom desenfocado: la cámara se lanza hacia el vestido y entra el plano de la terraza (16,0 a 16,6 s).
R.transicion('zoom desenfocado hacia delante', 16.3, { dur: 0.7, efectos: ['a-dolly', 'a-zoomblur'], fuerza: 1 })

R.listo()
