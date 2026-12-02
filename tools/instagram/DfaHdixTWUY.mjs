/**
 * Reel DfaHdixTWUY (casas de lujo, 38 s, 9:16): palabras enormes con fusión «diferencia» (blancas sobre lo oscuro, negras
 * sobre lo claro), letra cursiva ligera, manuscrita lila con brillo, plateada con degradado, verde altísima estirada,
 * «2023» lavanda con textura, barridos y destellos como transiciones. Sin personas.
 */
import { BEBAS, MONTSERRAT, OUTFIT, PLAYFAIR, POPPINS, letra, reel } from './lib.mjs'

const SACRAMENTO = letra('sacramento', 400, 400, 'Sacramento')
const POPPINS_L = letra('poppins', 300, 700, 'Poppins')

const R = reel({
  codigo: 'DfaHdixTWUY',
  nombre: 'Casas de lujo con palabras enormes',
  nota: '9:16, 38 s: palabras gigantes con fusión diferencia, cursivas finas, manuscrita lila, plateado, verde altísimo y «2023» lavanda, con barridos y destellos, sin personas',
  poster: 2.3,
  tf: 1.5,
  estilos: {
    // Sans ligera blanca (las palabras que acompañan).
    ligera: { fuente: POPPINS_L, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.16, propiedades: { sombra: { color: '#00000035', suavidad: 0.012, y: 0.003 } } },
    // Ligera cursiva blanca (grande: «one», «available»).
    ligeraCursiva: { fuente: POPPINS_L, cursiva: true, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.18, propiedades: { sombra: { color: '#00000035', suavidad: 0.012, y: 0.003 } } },
    // Gigante con fusión «diferencia»: blanca sobre lo oscuro, negra sobre lo claro.
    gigante: { fuente: MONTSERRAT, negrita: true, cursiva: true, mayusculas: true, color: '#ffffff', fusion: 'difference', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    // Manuscrita lila («of living like»).
    manuscrita: { fuente: SACRAMENTO, color: '#cba8ff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.25, propiedades: { resplandor: { color: '#b987ff', suavidad: 0.012 } } },
    // Manuscrita rosa con brillo («long has this been going»).
    manuscritaRosa: { fuente: SACRAMENTO, color: '#f0a8f4', entrada: 'blur', salida: 'fade', tiempoAnim: 0.25, propiedades: { resplandor: { color: '#e070ff', suavidad: 0.014 } } },
    // «2023»: sans muy gruesa lavanda con degradado.
    lavanda: { fuente: MONTSERRAT, negrita: true, degradado: ['#d9ccf6', '#8f7ee0'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 },
    // Verde altísimo («BILLIONAIRE»): condensada estirada hacia arriba.
    verde: { fuente: BEBAS, color: '#1fd04e', mayusculas: true, degradado: ['#22d65a', '#0f9a3a'], valores: { escalaY: 2.6 }, entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 },
    // Negra grande («then», «say») con una orilla azul.
    negra: { fuente: OUTFIT, color: '#101010', entrada: 'blur', salida: 'fade', tiempoAnim: 0.16, propiedades: { sombra: { color: '#4a3cff55', suavidad: 0.004, x: 0.003 } } },
    // Didona cursiva plateada («PITCH», «NOBODY»).
    plata: { fuente: PLAYFAIR, negrita: true, cursiva: true, mayusculas: true, degradado: ['#9a96c8', '#e6e6f4'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 },
    // Didona cursiva morada con degradado («HOMES»).
    morada: { fuente: PLAYFAIR, negrita: true, mayusculas: true, degradado: ['#b06ad0', '#6a3a9a'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25, fusion: 'overlay' },
    cursivaFina: { fuente: POPPINS_L, cursiva: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
  },
})

R.escenasAutomaticas(0.2)
const { txt } = R

// --- «If you ever DREAMED of living like…»
txt('Ligera: if you ever', 'if you ever', 1.0, 2.9, 0.32, 0.275, 0.034, 'ligera')
txt('Gigante: DREAMED', 'DREAMED', 1.05, 2.9, 0.5, 0.335, 0.08, 'gigante')
txt('Manuscrita: of living like', 'of living like', 2.1, 2.9, 0.4, 0.41, 0.04, 'manuscrita')
txt('Ligera: this', 'this', 3.1, 3.9, 0.45, 0.36, 0.034, 'ligera')
txt('Ligera: this house is for', 'this\nhouse is for', 4.0, 4.7, 0.5, 0.375, 0.034, 'ligera', { entrelineado: 1.0 })
txt('Gigante: MY', 'MY', 4.7, 5.1, 0.45, 0.65, 0.13, 'gigante')
txt('Gigante: GOD', 'GOD', 5.0, 5.4, 0.5, 0.63, 0.13, 'gigante')
txt('Gigante: NO', 'NO', 5.4, 6.1, 0.6, 0.64, 0.13, 'gigante')
txt('Ligera: Nobody', 'Nobody', 6.2, 7.0, 0.5, 0.25, 0.045, 'ligera')
txt('Ligera: that', 'that', 7.0, 7.9, 0.5, 0.25, 0.045, 'ligera')
txt('Ligera: But that', 'But that', 8.0, 9.9, 0.5, 0.105, 0.028, 'ligera')
txt('Lavanda manuscrita: viral', 'viral', 8.9, 9.9, 0.68, 0.13, 0.07, { ...{ fuente: SACRAMENTO, degradado: ['#d9ccf6', '#8f7ee0'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 } })
// --- «In 2023»
txt('Ligera: In', 'In', 9.9, 11.4, 0.24, 0.245, 0.04, 'ligera')
txt('Lavanda: 2023', '2023', 10.0, 11.4, 0.58, 0.31, 0.11, 'lavanda')
txt('Ligera: people', 'people', 11.5, 12.3, 0.5, 0.435, 0.04, 'ligera')
txt('Ligera: before', 'before', 12.3, 13.1, 0.5, 0.435, 0.04, 'ligera')
txt('Ligera: word', 'word', 13.0, 13.4, 0.5, 0.435, 0.04, 'ligera')
// --- «BILLIONAIRE»
txt('Verde: BILLIONAIRE', 'BILLIONAIRE', 13.4, 14.2, 0.5, 0.42, 0.11, 'verde')
txt('Negra: then', 'then', 14.2, 15.1, 0.5, 0.28, 0.065, 'negra')
txt('Negra: say', 'say', 15.1, 16.0, 0.5, 0.28, 0.065, 'negra')
// --- «Don't PITCH it»
txt('Ligera: Don\'t', 'Don\'t', 16.0, 17.2, 0.3, 0.12, 0.036, 'ligeraCursiva')
txt('Plata: PITCH', 'PITCH', 16.05, 17.2, 0.5, 0.17, 0.1, 'plata')
txt('Ligera: it', 'it', 16.3, 17.2, 0.9, 0.265, 0.04, 'ligeraCursiva')
txt('Ligera: Tell me something that', 'Tell me\nsomething\nthat', 17.9, 19.2, 0.3, 0.31, 0.04, 'cursivaFina', { entrelineado: 1.0 })
txt('Plata: NOBODY', 'NOBODY', 18.1, 19.2, 0.7, 0.315, 0.05, 'plata')
txt('Ligera: would', 'would', 18.5, 19.2, 0.7, 0.35, 0.03, 'cursivaFina')
// --- «There are HOMES on…»
txt('Ligera: There are', 'There are', 21.0, 22.0, 0.45, 0.285, 0.035, 'cursivaFina')
txt('Morada: HOMES', 'HOMES', 21.1, 22.0, 0.55, 0.31, 0.075, 'morada')
txt('Manuscrita: five', 'five', 21.2, 22.0, 0.28, 0.35, 0.045, { ...{ fuente: SACRAMENTO, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.2 } })
txt('Ligera: on', 'on', 21.4, 22.0, 0.65, 0.38, 0.03, 'ligera')
txt('Ligera: one', 'one', 22.0, 22.8, 0.5, 0.45, 0.05, 'ligeraCursiva')
txt('Ligera: only', 'only', 22.8, 23.2, 0.5, 0.45, 0.05, 'ligeraCursiva')
txt('Ligera: available', 'available', 23.2, 24.0, 0.5, 0.46, 0.06, 'ligeraCursiva')
// --- «long has this been going»
txt('Manuscrita rosa: long has this', 'long has this', 24.0, 27.0, 0.5, 0.42, 0.065, 'manuscritaRosa')
txt('Manuscrita rosa: been going', 'been going', 26.0, 27.0, 0.5, 0.5, 0.065, 'manuscritaRosa')
R.capa({ tipo: 'forma', nombre: 'Guía: barra negra de arriba', forma: 'rect', ancho: 0.62, alto: 0.14, x: 0.5, y: 0.065, color: '#000000', en: 24.0, hasta: 27.0 })
R.capa({ tipo: 'forma', nombre: 'Guía: barra negra de abajo', forma: 'rect', ancho: 0.62, alto: 0.14, x: 0.5, y: 0.935, color: '#000000', en: 24.0, hasta: 27.0 })

// --- Transiciones medidas a 10 cuadros por segundo
R.transicion('barrido con desenfoque', 3.1, { dur: 0.5, efectos: ['a-zoomblur', 'a-moved'], fuerza: 1 })
R.transicion('destello blanco con giro', 20.05, { dur: 0.45, efectos: ['a-spinblur'], brillo: 0.8, velo: 0.9 })
R.transicion('desenfoque con zoom', 7.95, { dur: 0.45, efectos: ['a-dolly', 'a-zoomblur'], fuerza: 1 })
// El final se funde a negro.
R.capa({ tipo: 'forma', nombre: 'Transición fundido a negro: velo', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: '#000000', en: 36.8, hasta: R.total, claves: [{ en: 36.8, opacidad: 0 }, { en: 37.8, opacidad: 0.92 }] })

R.listo()
