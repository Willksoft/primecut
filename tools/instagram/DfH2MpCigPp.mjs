/**
 * Reel DfH2MpCigPp (vídeo de marketing inmobiliario, 46 s, 9:16): subtítulos de moda con una sans gruesa en rosa, blanco, morado y
 * carmesí, palabras finas junto a otras muy gruesas, verde y magenta con degradado, subtítulos pequeños en mayúsculas muy
 * separadas, tarjetas de publicaciones inclinadas, y transiciones de zoom desenfocado, barrido y sol con destello. Sin personas.
 */
import { POPPINS, letra, reel } from './lib.mjs'

const HEAVY = letra('poppins', 400, 800, 'Poppins')
const LIGHT = letra('poppins', 300, 700, 'Poppins')

const R = reel({
  codigo: 'DfH2MpCigPp',
  nombre: 'Marketing con vídeo: subtítulos de moda',
  nota: '9:16, 46 s: subtítulos finos y gruesos en rosa, morado, carmesí y verde con degradado, mayúsculas pequeñas separadas, tarjetas inclinadas y transiciones de zoom, barrido y sol, sin personas',
  poster: 2.4,
  tf: 1.5,
  estilos: {
    rosa: { fuente: HEAVY, negrita: true, color: '#ff4fe3', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16, propiedades: { sombra: { color: '#6a0a6a40', suavidad: 0.012, y: 0.004 } } },
    blanco: { fuente: HEAVY, negrita: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.004 } } },
    fino: { fuente: LIGHT, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.16, propiedades: { sombra: { color: '#00000035', suavidad: 0.012, y: 0.003 } } },
    finoGris: { fuente: LIGHT, color: '#d8d8dc', entrada: 'blur', salida: 'fade', tiempoAnim: 0.16 },
    cian: { fuente: HEAVY, negrita: true, degradado: ['#2de0ff', '#0aa0e8'], entrada: 'blur-right', salida: 'fade', tiempoAnim: 0.22 },
    marron: { fuente: HEAVY, negrita: true, degradado: ['#5a2c12', '#b86a1c'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    carmesi: { fuente: HEAVY, negrita: true, mayusculas: true, degradado: ['#e0143c', '#a0102a'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16 },
    magenta: { fuente: HEAVY, negrita: true, mayusculas: true, color: '#e8208c', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16 },
    morado: { fuente: HEAVY, negrita: true, mayusculas: true, degradado: ['#9a4fe0', '#6a30b8'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    carmesiRosa: { fuente: HEAVY, negrita: true, mayusculas: true, degradado: ['#e0143c', '#ff4f9a'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    verde: { fuente: HEAVY, negrita: true, degradado: ['#3aa84a', '#1f7a2a'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    magentaBrillo: { fuente: HEAVY, negrita: true, degradado: ['#ff6ae8', '#d438d0'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { resplandor: { color: '#ff5ae8', suavidad: 0.02 } } },
    gris: { fuente: HEAVY, negrita: true, degradado: ['#ffffff', '#c8c8cc'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000050', suavidad: 0.014, y: 0.005 } } },
    // Subtítulo pequeño: mayúsculas muy separadas, blancas, con un velo oscuro suave detrás.
    mayusculas: { fuente: HEAVY, negrita: true, mayusculas: true, color: '#ffffff', espaciado: 0.3, entrada: 'blur', salida: 'fade', tiempoAnim: 0.18, propiedades: { sombra: { color: '#000000aa', suavidad: 0.02, y: 0.004 } } },
  },
})

R.escenasAutomaticas(0.25)
const { txt } = R

// --- Entrada: «Sell Homes … With video Marketing … You need to do Videos … Like this»
txt('Rosa: Sell', 'Sell', 1.0, 2.3, 0.3, 0.46, 0.075, 'rosa')
txt('Blanco: Homes', 'Homes', 1.1, 2.3, 0.5, 0.525, 0.09, 'blanco')
txt('Fino: And you', 'And you', 1.2, 2.3, 0.64, 0.435, 0.032, 'finoGris')
txt('Blanco: Want to', 'Want to', 1.3, 2.3, 0.66, 0.468, 0.034, 'blanco')
txt('Fino: With video', 'With video', 2.3, 3.2, 0.52, 0.445, 0.04, 'finoGris')
txt('Cian: Marketing', 'Marketing', 2.35, 3.2, 0.5, 0.505, 0.08, 'cian')
txt('Fino: You need to do', 'You need to do', 3.0, 4.0, 0.4, 0.12, 0.03, 'fino')
txt('Marrón: Videos', 'Videos', 3.05, 4.0, 0.55, 0.155, 0.075, 'marron')
txt('Marrón: Like', 'Like', 3.3, 4.2, 0.3, 0.355, 0.075, 'marron')
txt('Marrón: this', 'this', 3.4, 4.2, 0.62, 0.36, 0.075, { ...{ fuente: HEAVY, negrita: true, degradado: ['#5a2c12', '#b86a1c'], entrada: 'blur', salida: 'blur', tiempoAnim: 0.4 } })
// --- Subtítulos pequeños (los que van siguiendo la voz)
txt('Mayúsculas: BACK IN 2024', 'BACK IN 2024', 9.4, 10.6, 0.5, 0.575, 0.016, 'mayusculas')
txt('Mayúsculas: WE WERE LITERALLY', 'WE WERE LITERALLY', 10.6, 12.0, 0.5, 0.575, 0.016, 'mayusculas')
txt('Mayúsculas: THE SAME MUSIC,', 'THE SAME MUSIC,', 13.0, 14.6, 0.5, 0.575, 0.016, 'mayusculas')
txt('Mayúsculas: CHARACTERS.', 'CHARACTERS.', 17.9, 19.0, 0.5, 0.575, 0.016, 'mayusculas')
txt('Mayúsculas: WHEN EVERYBODY', 'WHEN EVERYBODY', 29.2, 30.8, 0.5, 0.575, 0.016, 'mayusculas')
txt('Mayúsculas: IT\'S EASY.', 'IT\'S EASY.', 37.2, 38.5, 0.5, 0.575, 0.016, 'mayusculas')
txt('Mayúsculas: WHEN YOUR CLIENTS', 'WHEN YOUR CLIENTS', 44.0, 45.6, 0.5, 0.575, 0.016, 'mayusculas')
// --- «DO NOT buy your first HOUSE or girlfriend … DO THIS»
txt('Carmesí: DO', 'DO', 19.0, 21.0, 0.4, 0.17, 0.045, 'carmesi')
txt('Magenta: NOT', 'NOT', 19.1, 21.0, 0.57, 0.17, 0.045, 'magenta')
txt('Fino: buy your first', 'buy your first', 19.1, 21.0, 0.42, 0.205, 0.044, 'fino')
txt('Morado: HOUSE', 'HOUSE', 19.5, 21.0, 0.5, 0.28, 0.085, 'morado')
txt('Fino: or girlfriend', 'or girlfriend', 20.2, 21.0, 0.5, 0.41, 0.033, 'fino')
txt('Carmesí rosa: DO THIS', 'DO THIS', 21.0, 22.0, 0.55, 0.22, 0.07, 'carmesiRosa')
// --- «This year / Real estate / It was about relationships»
txt('Fino: This', 'This', 22.2, 23.3, 0.33, 0.275, 0.06, 'fino')
txt('Blanco: year', 'year', 22.3, 23.3, 0.52, 0.335, 0.09, 'gris')
txt('Fino gris: Real', 'Real', 23.3, 24.3, 0.2, 0.25, 0.05, 'finoGris')
txt('Blanco gris: estate', 'estate', 23.4, 24.3, 0.52, 0.335, 0.095, 'gris')
txt('Fino: It was', 'It was', 24.3, 25.3, 0.4, 0.3, 0.048, 'fino')
txt('Blanco: about', 'about', 24.4, 25.3, 0.64, 0.31, 0.03, 'blanco')
txt('Verde: relationships', 'relationships', 24.45, 25.3, 0.5, 0.34, 0.058, 'verde')
txt('Blanco: Selling', 'Selling', 25.3, 26.4, 0.3, 0.445, 0.05, 'blanco')
txt('Fino: your', 'your', 25.35, 26.4, 0.33, 0.47, 0.024, 'fino')
txt('Fino: isn\'t', 'isn\'t', 25.5, 26.4, 0.62, 0.455, 0.03, 'finoGris')
txt('Magenta brillo: Home', 'Home', 25.4, 26.4, 0.55, 0.468, 0.075, 'magentaBrillo')
txt('Fino: online', 'online', 26.4, 27.4, 0.5, 0.5, 0.04, 'fino')

// --- Tarjetas de publicaciones (elemento): tres cartas inclinadas con foto y borde blanco
for (const [i, [x, giro, y]] of [[0.27, -8, 0.24], [0.5, 0, 0.26], [0.73, 7, 0.23]].entries())
  R.capa({
    tipo: 'forma',
    nombre: `Tarjetas de publicaciones: tarjeta ${i + 1}`,
    forma: 'rect',
    ancho: 0.17,
    alto: 0.21,
    esquinas: 0.12,
    x,
    y,
    giro,
    color: '#f2a56a',
    color2: '#3a5a8a',
    relleno: 'degradado',
    angulo: 90,
    borde: '#ffffff',
    grosor: 0.004,
    en: 25.3 + i * 0.1,
    hasta: 27.4,
    entrada: 'pop|all|forward',
    salida: 'fade|all|forward',
    tiempoAnim: 0.3,
    propiedades: { sombra: { color: '#00000050', suavidad: 0.02, y: 0.01 } },
  })
// --- Carta «SOLD»
R.capa({ tipo: 'forma', nombre: 'Carta vendida: tarjeta', forma: 'rect', ancho: 0.2, alto: 0.15, esquinas: 0.08, x: 0.72, y: 0.69, color: '#6a7a6a', color2: '#2a3a2a', relleno: 'degradado', angulo: 90, borde: '#ffffff', grosor: 0.003, en: 24.3, hasta: 25.2, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
txt('Carta vendida: SOLD', 'SOLD', 24.35, 25.2, 0.72, 0.66, 0.03, { fuente: HEAVY, negrita: true, color: '#ffffff', espaciado: 0.1, entrada: 'fade', salida: 'fade', tiempoAnim: 0.2 })

// --- Transiciones medidas a 10 cuadros por segundo
R.transicion('zoom desenfocado', 4.35, { dur: 0.5, efectos: ['a-zoomblur', 'a-dolly'], fuerza: 1 })
R.transicion('barrido veloz', 5.45, { dur: 0.55, efectos: ['a-moved', 'a-zoomblur'], fuerza: 1 })
// Sol con destello: un lucero blanco sobre la imagen que crece y se apaga, con zoom.
R.transicion('sol con destello', 7.05, { dur: 0.7, efectos: ['a-dolly', 'a-zoomblur'], fuerza: 0.8, brillo: 0.4 })
R.capa({ tipo: 'forma', nombre: 'Transición sol con destello: lucero', forma: 'star', ancho: 0.4, alto: 0.4, x: 0.68, y: 0.14, color: '#ffffff', en: 6.7, hasta: 7.5, claves: [{ en: 6.7, escala: 0.4, opacidad: 0 }, { en: 7.05, escala: 1.3, opacidad: 1 }, { en: 7.5, escala: 0.6, opacidad: 0 }], propiedades: { resplandor: { color: '#ffffff', suavidad: 0.05 } } })

R.listo()
