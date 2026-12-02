/**
 * Reel Df0CJt9SN8Y (agente inmobiliario, 38 s, 9:16): subtítulos cinéticos de palabra en palabra con una sans geométrica muy gruesa
 * en blanco, rojo, naranja y azul con degradado y sombra, fuego detrás de «top», el logotipo de Instagram y una cámara
 * como elementos, un tachado rojo, barridos con desenfoque y barras de color como transiciones. Sin personas.
 */
import { POPPINS, letra, reel } from './lib.mjs'

const HEAVY = letra('poppins', 400, 800, 'Poppins')
const SOMBRA = { sombra: { color: '#0a2a5a55', suavidad: 0.014, y: 0.006 } }

const R = reel({
  codigo: 'Df0CJt9SN8Y',
  nombre: 'Lanzar tu casa, no solo listarla',
  nota: '9:16, 38 s: subtítulos cinéticos en blanco, rojo, naranja y azul con degradado, fuego, logotipo y cámara, tachado y transiciones de barrido, sin personas',
  poster: 5.2,
  tf: 1.5,
  estilos: {
    // Blanco muy grueso: las palabras que mandan.
    blanco: { fuente: HEAVY, negrita: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.14, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.004 } } },
    // Palabra suelta: blanca, mediana, sin adorno (las que pasan una a una).
    palabra: { fuente: HEAVY, negrita: true, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.1, propiedades: { sombra: { color: '#00000050', suavidad: 0.014, y: 0.005 } } },
    // Blanco fino («your home», «campaign»).
    fino: { fuente: POPPINS, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.14, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.004 } } },
    // Rojo muy grueso («don't», «really»).
    rojo: { fuente: HEAVY, negrita: true, color: '#ff2a12', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.15, propiedades: { sombra: { color: '#7a0a0055', suavidad: 0.014, y: 0.006 } } },
    // Naranja con degradado («launch», «tier», «demand»).
    naranja: { fuente: HEAVY, negrita: true, degradado: ['#ffb300', '#ff6a00'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.15, propiedades: SOMBRA },
    // Azul con degradado y sombra («list», «marketing», «MLS», «multiple»).
    azul: { fuente: HEAVY, negrita: true, degradado: ['#18d4ff', '#1a6dff'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.15, propiedades: { sombra: { color: '#0a3a8a66', suavidad: 0.016, y: 0.008 } } },
    // Aguamarina brillante («3,000»).
    aguamarina: { fuente: HEAVY, negrita: true, degradado: ['#3ee8ff', '#1aa0ff'], entrada: 'blur', salida: 'fade', tiempoAnim: 0.18, propiedades: { resplandor: { color: '#4bd7ff', suavidad: 0.02 }, sombra: { color: '#0a3a8a66', suavidad: 0.016, y: 0.008 } } },
    // «top»: blanco enorme con fuego naranja detrás.
    fuego: { fuente: HEAVY, negrita: true, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.2, propiedades: { resplandor: { color: '#ff7a00', suavidad: 0.05 } } },
    // Contorno fino blanco («campaign»).
    contorno: { fuente: POPPINS, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.14, contorno: '#ffffff', grosorContorno: 0.01 },
  },
})

R.escenasAutomaticas(0.18)
const { txt } = R

// --- «We don't just list your home, We launch it!»
txt('Blanco: We', 'We', 0.35, 2.0, 0.27, 0.385, 0.055, 'blanco')
txt('Rojo: don\'t', 'don\'t', 0.45, 2.0, 0.42, 0.435, 0.11, 'rojo')
txt('Blanco: just', 'just', 0.55, 2.0, 0.66, 0.42, 0.05, 'blanco')
txt('Azul: list', 'list', 0.95, 2.0, 0.5, 0.52, 0.085, 'azul')
txt('Fino: your home', 'your home', 1.05, 2.0, 0.47, 0.625, 0.035, 'fino')
txt('Blanco: We launch', 'We', 2.0, 3.1, 0.52, 0.4, 0.058, 'blanco')
txt('Naranja: launch', 'launch', 2.05, 3.1, 0.52, 0.455, 0.085, 'naranja')
txt('Blanco: it!', 'it!', 2.3, 3.1, 0.68, 0.5, 0.045, 'blanco')
// --- «for top long goes top starts»
txt('Palabra: for', 'for', 3.1, 3.9, 0.5, 0.52, 0.035, 'palabra')
txt('Fuego: top', 'top', 3.4, 6.1, 0.5, 0.4, 0.15, 'fuego')
txt('Palabra: long', 'long', 3.9, 4.6, 0.5, 0.545, 0.04, 'palabra')
txt('Palabra: goes', 'goes', 4.7, 5.9, 0.5, 0.52, 0.04, 'palabra')
txt('Palabra: starts', 'starts', 6.1, 6.9, 0.5, 0.52, 0.04, 'palabra')
// --- «top tier marketing campaign»
txt('Blanco: top', 'top', 6.9, 8.0, 0.5, 0.405, 0.075, 'blanco')
txt('Naranja: tier', 'tier', 6.95, 8.0, 0.5, 0.45, 0.085, 'naranja')
txt('Azul: marketing', 'marketing', 7.0, 8.0, 0.5, 0.515, 0.062, 'azul')
txt('Contorno: campaign', 'campaign', 7.1, 8.0, 0.55, 0.545, 0.04, 'contorno')
txt('Palabra: your', 'your', 9.0, 9.9, 0.5, 0.52, 0.04, 'palabra')
txt('Palabra: up', 'up', 9.9, 10.6, 0.5, 0.52, 0.04, 'palabra')
// --- Cámara: «photography»
txt('Palabra: photography', 'photography', 10.6, 11.6, 0.5, 0.52, 0.045, 'blanco')
// --- Instagram: «reels media the»
txt('Palabra: reels', 'reels', 11.7, 12.5, 0.5, 0.52, 0.05, 'blanco')
txt('Palabra: media', 'media', 12.5, 13.3, 0.5, 0.52, 0.05, 'blanco')
txt('Palabra: the', 'the', 13.3, 14.4, 0.5, 0.52, 0.05, 'blanco')
// --- «we don't just list on MLS»
txt('Blanco: we', 'we', 14.6, 17.0, 0.4, 0.385, 0.04, 'blanco')
txt('Rojo: don\'t MLS', 'don\'t', 14.7, 17.0, 0.5, 0.435, 0.11, 'rojo')
txt('Blanco: just list on', 'just list on', 14.8, 17.0, 0.6, 0.5, 0.05, 'blanco')
txt('Azul: MLS', 'MLS', 14.9, 17.0, 0.5, 0.59, 0.12, 'azul')
txt('Palabra: will', 'will', 17.0, 17.3, 0.5, 0.52, 0.04, 'palabra')
// --- «multiple times / platforms», «more exposure»
txt('Azul: multiple', 'multiple', 17.4, 20.1, 0.5, 0.51, 0.08, 'azul')
txt('Blanco: times', 'times', 17.45, 18.5, 0.5, 0.56, 0.075, 'blanco')
txt('Blanco: platforms', 'platforms', 18.5, 20.1, 0.5, 0.565, 0.07, 'blanco')
txt('Fino: more', 'more', 20.2, 21.1, 0.5, 0.52, 0.04, 'fino')
txt('Azul: exposure', 'exposure', 20.25, 21.1, 0.5, 0.53, 0.07, 'azul')
txt('Blanco: more means', 'means', 21.1, 22.0, 0.45, 0.55, 0.08, 'blanco')
txt('Naranja: demand', 'demand', 21.15, 22.0, 0.45, 0.575, 0.085, 'naranja')
txt('Palabra: And', 'And', 22.1, 22.8, 0.5, 0.54, 0.04, 'palabra')
txt('Palabra: we\'re', 'we\'re', 22.9, 23.8, 0.5, 0.54, 0.04, 'palabra')
// --- «over 3,000 buyers in our database»
txt('Fino: over', 'over', 24.4, 26.2, 0.5, 0.36, 0.045, 'fino')
txt('Aguamarina: 3,000', '3,000', 24.5, 26.2, 0.5, 0.43, 0.12, 'aguamarina')
txt('Blanco: buyers', 'buyers', 24.7, 26.2, 0.7, 0.5, 0.05, 'blanco')
txt('Palabra: our', 'our', 25.2, 26.2, 0.5, 0.53, 0.04, 'palabra')
txt('Blanco: matching', 'matching', 26.2, 27.2, 0.5, 0.54, 0.075, 'blanco')
txt('Palabra: with', 'with', 27.2, 28.1, 0.5, 0.52, 0.045, 'palabra')
txt('Palabra: know', 'know', 28.1, 29.0, 0.5, 0.52, 0.045, 'palabra')
txt('Palabra: in', 'in', 29.0, 29.8, 0.5, 0.52, 0.045, 'palabra')
// --- «old school magnets yard signs» (tachado)
txt('Blanco: old school', 'old school', 29.8, 32.9, 0.5, 0.44, 0.07, 'blanco')
txt('Blanco: magnets', 'magnets', 29.9, 32.9, 0.48, 0.49, 0.07, 'blanco')
txt('Blanco: yard signs', 'yard signs', 30.0, 32.9, 0.55, 0.545, 0.075, 'blanco')
R.capa({ tipo: 'forma', nombre: 'Tachado rojo: línea', forma: 'rect', ancho: 0.4, alto: 0.012, x: 0.5, y: 0.49, giro: 8, color: '#ff2a12', en: 31.0, hasta: 32.9, entrada: 'wipe|all|forward', tiempoAnim: 0.18 })
txt('Palabra: selling', 'selling', 33.0, 33.9, 0.5, 0.52, 0.045, 'palabra')
txt('Palabra: talk', 'talk', 33.9, 34.7, 0.5, 0.52, 0.045, 'palabra')
txt('Azul: launching', 'launching', 34.8, 36.1, 0.5, 0.55, 0.07, 'azul')
txt('Blanco: your home', 'your home', 34.9, 36.1, 0.5, 0.585, 0.045, 'blanco')
txt('Rojo: really', 'really', 35.2, 36.1, 0.45, 0.43, 0.13, 'rojo')
txt('Palabra: get', 'get', 36.9, R.total, 0.5, 0.52, 0.045, 'palabra')

// --- Logotipo de Instagram (elemento) bajo «reels», «media» y «the»
const IG = 0.36
R.capa({ tipo: 'forma', nombre: 'Instagram: cuadro', forma: 'rect', ancho: IG, alto: IG, esquinas: 0.3, x: 0.5, y: 0.5, color: '#7b3fe4', color2: '#ffb12b', color3: '#ff2d8e', relleno: 'degradado', angulo: 50, en: 11.7, hasta: 14.4, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
R.capa({ tipo: 'forma', nombre: 'Instagram: anillo', forma: 'circle', ancho: IG * 0.56, alto: IG * 0.56, vacia: true, borde: '#ffffff', grosor: 0.016, x: 0.5, y: 0.5, en: 11.75, hasta: 14.4, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
R.capa({ tipo: 'forma', nombre: 'Instagram: punto', forma: 'circle', ancho: IG * 0.09, alto: IG * 0.09, x: 0.5 + IG * 0.2, y: 0.5 - IG * 0.2, color: '#ffffff', en: 11.8, hasta: 14.4, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
// --- Cámara (elemento) bajo «photography»
R.capa({ tipo: 'forma', nombre: 'Cámara: cuerpo', forma: 'rect', ancho: 0.36, alto: 0.25, esquinas: 0.12, x: 0.5, y: 0.5, color: '#0e0e10', en: 10.6, hasta: 11.6, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000066', suavidad: 0.03, y: 0.02 } } })
R.capa({ tipo: 'forma', nombre: 'Cámara: objetivo', forma: 'circle', ancho: 0.2, alto: 0.2, x: 0.5, y: 0.5, color: '#22252b', borde: '#4a4f58', grosor: 0.012, en: 10.65, hasta: 11.6, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.2 })
txt('Cámara: SONY', 'SONY', 10.7, 11.6, 0.43, 0.405, 0.016, { fuente: POPPINS, negrita: true, color: '#d9d9de', espaciado: 0.1, entrada: 'fade', salida: 'fade', tiempoAnim: 0.2 })

// --- Transiciones medidas a 10 cuadros por segundo
// Barrido veloz: la imagen se estira hacia un lado con desenfoque y entra el siguiente plano (7,9 s y 21,7 s).
R.transicion('barrido veloz', 8.0, { dur: 0.5, efectos: ['a-moved', 'a-zoomblur'], fuerza: 1 })
R.transicion('barrido con giro', 21.75, { dur: 0.55, efectos: ['a-moved', 'a-spinblur'], fuerza: 1 })
// Barras de color: franjas azul y naranja cruzan el cuadro (20,3 a 21,0 s).
for (const [i, [color, y, t0]] of [['#18b8ff', 0.5, 20.3], ['#ff7a00', 0.57, 20.4], ['#1a6dff', 0.43, 20.5]].entries())
  R.capa({
    tipo: 'forma',
    nombre: `Transición barras de color: franja ${i + 1}`,
    forma: 'rect',
    ancho: 0.62,
    alto: 0.045,
    x: 0.5,
    y,
    color,
    en: t0,
    hasta: t0 + 0.6,
    claves: [{ en: t0, x: -0.4, opacidad: 0 }, { en: t0 + 0.2, x: 0.5, opacidad: 1 }, { en: t0 + 0.6, x: 1.4, opacidad: 0 }],
  })

R.listo()
