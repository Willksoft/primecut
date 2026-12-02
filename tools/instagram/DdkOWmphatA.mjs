/**
 * Reel DdkOWmphatA (agencia de video para agentes inmobiliarios, 26,7 s, 9:16): subtítulos grandes de sans geométrica con
 * palabras clave en rojo, amarillo lima y gris plateado, tachado rojo, palabras que quedan detrás de la persona,
 * llamada entrante de cristal, collage de fotos en blanco y negro, rótulos de móvil, desenfoques y zooms como transiciones.
 * Sin personas.
 */
import { OUTFIT, POPPINS, letra, reel } from './lib.mjs'

const POP_L = letra('poppins', 300, 600, 'Poppins')
const POP_H = letra('poppins', 600, 800, 'Poppins')
const SOMBRA = { sombra: { color: '#00000040', suavidad: 0.012, y: 0.004 } }

const R = reel({
  codigo: 'DdkOWmphatA',
  nombre: 'Agencia de video: subtítulos con palabras clave',
  nota: '9:16, 27 s: subtítulos de sans geométrica con palabras clave rojas, lima y plateadas, tachado, llamada de cristal, collage en blanco y negro y desenfoques, sin personas',
  poster: 13.2,
  tf: 1.5,
  estilos: {
    // Palabra que acompaña: blanca, ligera.
    ligera: { fuente: POP_L, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16, propiedades: SOMBRA },
    // Blanca firme.
    blanca: { fuente: POP_H, negrita: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.16, propiedades: SOMBRA },
    // Clave en rojo vivo.
    roja: { fuente: POP_H, negrita: true, color: '#ff1a10', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18, propiedades: SOMBRA },
    // Clave en amarillo lima.
    lima: { fuente: POP_H, negrita: true, color: '#d8e320', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18, propiedades: SOMBRA },
    // Palabra gigante en gris plateado («more», «better»).
    plata: { fuente: POP_H, negrita: true, degradado: ['#e8e8ec', '#8c8c94'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: SOMBRA },
    // Rótulo de la llamada.
    llamada: { fuente: POP_L, color: '#ffffffd0', entrada: 'fade', salida: 'fade', tiempoAnim: 0.2 },
  },
})

R.escenasAutomaticas(0.3)
const { txt } = R

// --- «You know that agent that sells way more than you»
txt('Lima: You', 'You', 0.5, 1.4, 0.4, 0.305, 0.04, 'lima')
txt('Lima: know', 'know', 0.5, 1.4, 0.5, 0.34, 0.075, 'lima')
txt('Ligera: that agent', 'that agent', 0.55, 1.4, 0.52, 0.385, 0.045, 'ligera')
txt('Roja: in your market', 'in your market', 1.0, 1.7, 0.5, 0.52, 0.04, 'roja')
txt('Ligera: that', 'that', 1.4, 3.4, 0.4, 0.22, 0.045, 'ligera')
txt('Roja: sells', 'sells', 1.45, 3.4, 0.5, 0.265, 0.07, 'roja')
txt('Ligera: way', 'way', 1.5, 3.4, 0.5, 0.315, 0.05, 'ligera')
txt('Plata: more', 'more', 1.6, 3.4, 0.5, 0.37, 0.14, 'plata')
txt('Ligera: than', 'than', 2.3, 3.9, 0.5, 0.52, 0.06, 'ligera')
txt('Lima: you', 'you', 2.4, 3.9, 0.5, 0.56, 0.1, 'lima')
// --- «They're not actually better than you» con tachado
txt('Ligera: They\'re not', 'They\'re not', 3.3, 4.4, 0.5, 0.31, 0.05, 'ligera')
txt('Lima: actually', 'actually', 3.4, 4.4, 0.5, 0.345, 0.07, 'lima')
txt('Ligera: better', 'better', 3.5, 4.4, 0.55, 0.385, 0.05, 'ligera')
R.capa({ tipo: 'forma', nombre: 'Tachado: raya roja', forma: 'rect', ancho: 0.3, alto: 0.004, x: 0.5, y: 0.35, giro: 12, color: '#ff1a10', en: 3.7, hasta: 4.6, entrada: 'wipe|all|forward', tiempoAnim: 0.18 })
// --- «They just show up every week on video»
txt('Ligera: They just', 'They just', 5.0, 7.0, 0.42, 0.305, 0.05, 'ligera')
txt('Roja: show', 'show', 5.05, 7.0, 0.5, 0.35, 0.095, 'roja')
txt('Ligera: up', 'up', 5.1, 7.0, 0.58, 0.405, 0.05, 'ligera')
txt('Lima: every week', 'every\nweek', 5.5, 7.0, 0.3, 0.6, 0.05, 'lima', { entrelineado: 0.9 })
txt('Ligera: on video', 'on video', 6.0, 7.0, 0.46, 0.63, 0.04, 'blanca')
// --- Llamada entrante de cristal: «Seller Incoming Call»
R.capa({ tipo: 'forma', nombre: 'Llamada entrante: tarjeta de cristal', forma: 'rect', ancho: 0.34, alto: 0.2, esquinas: 0.12, x: 0.5, y: 0.12, color: '#ffffff30', material: { tipo: 'liquido', color: '#ffffff' }, en: 7.9, hasta: 9.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
R.capa({ tipo: 'forma', nombre: 'Llamada entrante: foto', forma: 'circle', ancho: 0.08, alto: 0.08, x: 0.5, y: 0.075, color: '#d8d8dc', borde: '#ffffff', grosor: 0.003, en: 7.95, hasta: 9.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
txt('Llamada entrante: Seller', 'Seller', 7.95, 9.0, 0.5, 0.14, 0.022, { ...{ fuente: POP_H, negrita: true, color: '#ffffff', entrada: 'fade', salida: 'fade', tiempoAnim: 0.2 } })
txt('Llamada entrante: Incoming Call', 'Incoming Call', 7.95, 9.0, 0.5, 0.162, 0.016, 'llamada')
R.capa({ tipo: 'forma', nombre: 'Llamada entrante: rechazar', forma: 'circle', ancho: 0.04, alto: 0.04, x: 0.43, y: 0.185, color: '#ff3b30', en: 8.0, hasta: 9.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
R.capa({ tipo: 'forma', nombre: 'Llamada entrante: aceptar', forma: 'circle', ancho: 0.04, alto: 0.04, x: 0.57, y: 0.185, color: '#34c759', en: 8.0, hasta: 9.0, entrada: 'pop|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.25 })
txt('Roja: calls', 'calls', 8.3, 9.2, 0.5, 0.64, 0.07, 'roja')
txt('Blanca: them first', 'them first', 8.4, 9.2, 0.5, 0.685, 0.04, 'blanca')
// --- «not better than you, they're…»
txt('Blanca: not', 'not', 9.0, 9.6, 0.65, 0.3, 0.065, 'blanca')
txt('Plata: better', 'better', 9.5, 10.5, 0.45, 0.14, 0.13, 'plata')
txt('Ligera: than you', 'than you', 9.5, 10.5, 0.45, 0.2, 0.07, 'ligera')
txt('Blanca: they\'re', 'they\'re', 9.5, 10.2, 0.62, 0.62, 0.09, 'blanca')
txt('Ligera: it\'s', 'it\'s', 10.2, 10.9, 0.34, 0.25, 0.05, 'ligera')
txt('Roja: better', 'better', 10.6, 11.9, 0.38, 0.22, 0.08, 'roja')
txt('Ligera: than you 2', 'than you', 10.65, 11.9, 0.38, 0.265, 0.06, 'ligera')
txt('Ligera: the', 'the', 10.7, 11.2, 0.38, 0.285, 0.04, 'ligera')
txt('Lima: already', 'already', 11.4, 12.4, 0.5, 0.265, 0.07, 'lima')
txt('Blanca: feels like', 'feels like', 11.5, 12.4, 0.5, 0.31, 0.06, 'blanca')
txt('Ligera: they', 'they', 11.7, 12.4, 0.35, 0.65, 0.04, 'ligera')
txt('Lima: know', 'know', 11.75, 12.4, 0.5, 0.67, 0.08, 'lima')
txt('Blanca: them', 'them', 11.8, 12.4, 0.55, 0.705, 0.05, 'blanca')
// --- «We shoot the best social media content» (fotos en blanco y negro)
txt('Ligera: We', 'We', 12.3, 14.4, 0.4, 0.18, 0.055, 'ligera')
txt('Plata: shoot', 'shoot', 12.35, 14.4, 0.5, 0.215, 0.1, 'plata')
txt('Ligera: the best', 'the best', 12.4, 14.4, 0.5, 0.265, 0.055, 'ligera')
txt('Roja: social', 'social', 12.45, 14.4, 0.5, 0.31, 0.09, 'roja')
txt('Roja: media', 'media', 12.5, 14.4, 0.5, 0.67, 0.095, 'roja')
txt('Blanca: content', 'content', 12.55, 14.4, 0.5, 0.715, 0.06, 'blanca')
R.capa({ tipo: 'forma', nombre: 'Collage de fotos: Miami', forma: 'rect', ancho: 0.2, alto: 0.12, x: 0.38, y: 0.5, color: '#2a6a8a', color2: '#d8a850', relleno: 'degradado', angulo: 90, en: 12.5, hasta: 14.2, entrada: 'wipe|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3 })
R.capa({ tipo: 'forma', nombre: 'Collage de fotos: agua', forma: 'rect', ancho: 0.18, alto: 0.14, x: 0.75, y: 0.47, color: '#7ac0e0', color2: '#2a7aa0', relleno: 'degradado', angulo: 90, en: 12.6, hasta: 14.2, entrada: 'wipe|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3 })
// --- «in South Florida for realtors»
txt('Ligera: in South', 'in South', 14.5, 16.8, 0.5, 0.325, 0.05, 'blanca')
txt('Lima: Florida', 'Florida', 14.55, 16.8, 0.5, 0.375, 0.095, 'lima')
txt('Ligera: for', 'for', 14.6, 16.8, 0.35, 0.63, 0.05, 'ligera')
txt('Plata: realtors', 'realtors', 14.65, 16.8, 0.45, 0.665, 0.07, 'plata')
// --- «4 to 8 videos a month»
txt('Plata: 4', '4', 16.3, 17.9, 0.34, 0.215, 0.2, 'plata')
txt('Ligera: to', 'to', 16.35, 17.9, 0.56, 0.225, 0.04, 'ligera')
txt('Plata: 8', '8', 16.4, 17.9, 0.72, 0.215, 0.2, 'plata')
txt('Roja: videos', 'videos', 16.35, 17.9, 0.55, 0.3, 0.075, 'roja')
txt('Ligera: a', 'a', 16.4, 17.9, 0.5, 0.65, 0.05, 'ligera')
txt('Blanca: month', 'month', 16.45, 17.9, 0.5, 0.685, 0.075, 'blanca')
// --- «one shoot day and we handle everything»
txt('Ligera: one', 'one', 18.2, 20.0, 0.45, 0.18, 0.055, 'ligera')
txt('Lima: shoot', 'shoot', 18.25, 20.0, 0.5, 0.235, 0.1, 'lima')
txt('Ligera: day', 'day', 18.3, 20.0, 0.5, 0.285, 0.05, 'ligera')
txt('Ligera: and we', 'and we', 18.8, 20.0, 0.4, 0.62, 0.05, 'ligera')
txt('Lima: handle', 'handle', 18.85, 20.0, 0.5, 0.66, 0.09, 'lima')
txt('Ligera: everything', 'everything', 18.9, 20.0, 0.52, 0.7, 0.055, 'ligera')
// --- «and months later»
txt('Ligera: and', 'and', 20.0, 21.0, 0.3, 0.18, 0.06, 'ligera')
txt('Roja: months', 'months', 20.05, 21.0, 0.45, 0.21, 0.085, 'roja')
txt('Blanca: later', 'later', 20.1, 21.0, 0.7, 0.245, 0.07, 'blanca')
// --- «everybody will know» con la lista de seguidores del móvil
R.capa({ tipo: 'forma', nombre: 'Lista del móvil: pantalla', forma: 'rect', ancho: 0.3, alto: 0.34, esquinas: 0.03, x: 0.74, y: 0.16, giro: -6, color: '#f6f6f8', borde: '#d0d0d8', grosor: 0.002, en: 20.9, hasta: 22.4, entrada: 'wipe|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.3, propiedades: { sombra: { color: '#00000040', suavidad: 0.03, y: 0.015 } } })
for (let i = 0; i < 6; i++) R.capa({ tipo: 'forma', nombre: `Lista del móvil: fila ${i + 1}`, forma: 'rect', ancho: 0.22, alto: 0.014, esquinas: 0.5, x: 0.76, y: 0.075 + i * 0.045, giro: -6, color: '#c4c4cc', en: 21.0, hasta: 22.4, entrada: 'wipe|all|forward', salida: 'fade|all|forward', tiempoAnim: 0.2 })
txt('Lima: everybody', 'everybody', 21.0, 22.2, 0.5, 0.72, 0.065, 'lima')
txt('Blanca: will know', 'will know', 21.1, 22.2, 0.5, 0.765, 0.055, 'blanca')
// --- «credibility»
txt('Lima: credibility', 'credibility', 22.4, 25.0, 0.5, 0.605, 0.075, 'lima')
txt('Ligera: actually', 'actually', 23.8, 25.0, 0.55, 0.14, 0.06, 'ligera')
txt('Roja: sell', 'sell', 23.85, 25.0, 0.5, 0.19, 0.095, 'roja')
txt('Blanca: homes', 'homes', 23.9, 25.0, 0.5, 0.235, 0.06, 'blanca')
R.capa({ tipo: 'forma', nombre: 'Etiqueta de casa: marco', forma: 'rect', ancho: 0.1, alto: 0.05, x: 0.72, y: 0.255, vacia: true, borde: '#ffffff', grosor: 0.003, en: 24.1, hasta: 25.0, entrada: 'pop|all|forward', tiempoAnim: 0.2 })
// --- «So if you want that»
txt('Ligera: So if you', 'So if you', 25.0, 26.0, 0.52, 0.135, 0.05, 'ligera')
txt('Lima: want', 'want', 25.05, 26.0, 0.52, 0.18, 0.095, 'lima')
txt('Ligera: that', 'that', 25.1, 26.0, 0.58, 0.235, 0.05, 'ligera')
txt('Ligera: to', 'to', 25.3, 26.0, 0.55, 0.66, 0.06, 'ligera')
txt('Lima: reach', 'reach', 26.0, R.total, 0.62, 0.225, 0.085, 'lima')
txt('Roja: out', 'out', 26.05, R.total, 0.58, 0.265, 0.075, 'roja')

// --- Transiciones medidas a 10 cuadros por segundo
// Barrido con desenfoque de movimiento al cambiar de plano (4,3 a 4,9 s).
R.transicion('barrido con desenfoque', 4.6, { dur: 0.6, efectos: ['a-moved', 'a-zoomblur'], fuerza: 1 })
// Zoom hacia delante al acercarse a la cámara (9,2 a 9,6 s).
R.transicion('zoom hacia delante', 9.35, { dur: 0.5, efectos: ['a-dolly', 'a-zoomblur'], fuerza: 1 })
// Desenfoque total al pasar a la última escena (19,4 a 20,0 s).
R.transicion('desenfoque total', 19.7, { dur: 0.6, efectos: ['a-focus'], fuerza: 1, brillo: 0.15 })
// Fundido a blanco y negro con collage (12,2 a 12,6 s).
R.transicion('destello blanco con giro', 12.3, { dur: 0.4, efectos: ['a-spinblur'], brillo: 0.5, velo: 0.6 })

R.listo()
