/**
 * Reel DgEM1_9pbi1 (inmobiliaria en Lima, 64 s, 9:16): textos que mezclan una sans geométrica fina o negrita con una didona,
 * fusión sobre la imagen, entradas con desenfoque y tres transiciones (destello con desenfoque, exposición lenta y destello
 * con aberración). Sin personas: solo los textos, las escenas de fondo con los colores de cada plano y las transiciones.
 */
import { MONTSERRAT, OUTFIT, PLAYFAIR, reel } from './lib.mjs'

const R = reel({
  codigo: 'DgEM1_9pbi1',
  nombre: 'Lima, dúplex frente al golf',
  nota: '9:16, 64 s: textos finos y en negrita con didona, fusión sobre la imagen, entradas con desenfoque y transiciones de destello, sin personas',
  poster: 14.4,
  // La letra del video mide ~1,5 veces lo que pide «letra» (medido comparando anchos con el original).
  tf: 1.5,
  estilos: {
    // Sans fina oscura (los textos de arriba sobre cielo claro).
    finoOscuro: { fuente: OUTFIT, color: '#2e3a3a', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 },
    // Sans fina blanca: las palabras que acompañan.
    fino: { fuente: OUTFIT, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000030', suavidad: 0.012, y: 0.003 } } },
    // Sans negrita blanca con sombra suave.
    negrita: { fuente: OUTFIT, negrita: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000040', suavidad: 0.012, y: 0.004 } } },
    // «solo»: negrita verde azulado, muy grande.
    verdeAzulado: { fuente: OUTFIT, negrita: true, color: '#0f7f6e', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.22 },
    // «con»: fina del mismo verde.
    verdeFino: { fuente: OUTFIT, color: '#0f7f6e', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.22 },
    // Didona blanca en negrita (precios y metros).
    didonaBlanca: { fuente: PLAYFAIR, negrita: true, color: '#ffffff', espaciado: 0.02, entrada: 'blur', salida: 'fade', tiempoAnim: 0.25, propiedades: { sombra: { color: '#00000035', suavidad: 0.014, y: 0.004 } } },
    // Didona ligera gris.
    didonaLigera: { fuente: PLAYFAIR, color: '#d9d9de', entrada: 'blur', salida: 'fade', tiempoAnim: 0.2 },
    // Lavanda en negrita («Isidro»).
    lavanda: { fuente: OUTFIT, negrita: true, color: '#d9cdff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2 },
    // Casi negro en negrita («3 DORM.»).
    negro: { fuente: OUTFIT, negrita: true, color: '#15151a', mayusculas: true, entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.18 },
    // Didona granate en negrita («San Isidro»).
    granate: { fuente: PLAYFAIR, negrita: true, color: '#8a1c2b', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.3 },
    // Didona magenta a granate con degradado («LO MEJOR»).
    magenta: { fuente: PLAYFAIR, negrita: true, mayusculas: true, degradado: ['#e0245e', '#8f1465'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.28 },
    // Didona gris oscura en mayúsculas («EL GOLF»).
    grisSerif: { fuente: PLAYFAIR, negrita: true, mayusculas: true, degradado: ['#8a8a92', '#4a4a52'], entrada: 'blur', salida: 'fade', tiempoAnim: 0.3 },
    // Cursiva fina de la didona, blanca.
    cursiva: { fuente: PLAYFAIR, cursiva: true, color: '#fdf1e6', entrada: 'blur', salida: 'fade', tiempoAnim: 0.25 },
    // Verde en negrita («Country Club Lima»).
    verde: { fuente: OUTFIT, negrita: true, color: '#14902f', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.22 },
    // Azul marino en mayúsculas («UN ESTILO DE VIDA»).
    marino: { fuente: OUTFIT, negrita: true, mayusculas: true, color: '#193a5f', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.22 },
    // Mayúsculas pequeñas negras.
    pequena: { fuente: OUTFIT, negrita: true, mayusculas: true, color: '#101010', espaciado: 0.02, entrada: 'blur', salida: 'fade', tiempoAnim: 0.2 },
    // Didona cursiva con degradado lila a magenta («Escríbeme»).
    lila: { fuente: PLAYFAIR, negrita: true, cursiva: true, degradado: ['#d153c4', '#8a4fd8'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.3 },
    // Cierre: sans negra muy pesada.
    marca: { fuente: MONTSERRAT, negrita: true, mayusculas: true, color: '#141414', entrada: 'blur', salida: 'fade', tiempoAnim: 0.3, propiedades: { sombra: { color: '#00000066', suavidad: 0.02, y: 0.012 } } },
    dorado: { fuente: PLAYFAIR, color: '#b08a58', mayusculas: true, espaciado: 0.04, entrada: 'blur', salida: 'fade', tiempoAnim: 0.25 },
    cierreFino: { fuente: OUTFIT, color: '#2a2a30', entrada: 'blur', salida: 'fade', tiempoAnim: 0.25 },
  },
})

R.escenasAutomaticas(0.3)

const { txt } = R
// --- Entrada: «En bienes raíces», «la ubicación», «lo es todo»
txt('Título fino: En', 'En', 1.0, 1.95, 0.37, 0.165, 0.034, 'finoOscuro')
txt('Título fino: bienes', 'bienes', 1.05, 1.95, 0.5, 0.198, 0.036, 'finoOscuro')
txt('Título fino: raíces', 'raíces', 1.1, 1.95, 0.57, 0.228, 0.036, 'finoOscuro')
txt('Palabra fina: la ubicación', 'la ubicación', 1.3, 2.0, 0.5, 0.605, 0.03, 'fino')
txt('Palabra fina: lo es', 'lo es', 2.05, 3.2, 0.49, 0.555, 0.032, 'fino')
txt('Didona fusión: todo', 'todo', 2.1, 3.2, 0.5, 0.605, 0.085, { ...{ fuente: PLAYFAIR, negrita: true, cursiva: true, degradado: ['#b02a5c', '#e58aa6'], entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.3 }, fusion: 'overlay' })
txt('Palabra pequeña: duplex', 'duplex', 3.2, 4.4, 0.5, 0.945, 0.02, { ...{ fuente: OUTFIT, negrita: true, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.18 } })
txt('Negrita: lo tiene', 'lo tiene', 4.65, 5.25, 0.39, 0.517, 0.04, 'negrita')
txt('Fina: todo', 'todo', 4.75, 5.25, 0.68, 0.52, 0.04, 'fino')
// --- Precio: «con solo US$1,1 M»
txt('Verde fino: con', 'con', 9.6, 11.8, 0.3, 0.235, 0.052, 'verdeFino')
txt('Verde azulado: solo', 'solo', 9.65, 11.8, 0.5, 0.3, 0.167, 'verdeAzulado')
txt('Didona blanca: precio', 'US$1,1 M', 10.0, 11.8, 0.5, 0.59, 0.092, 'didonaBlanca')
txt('Palabra pequeña: Tu', 'Tu', 11.3, 12.2, 0.5, 0.535, 0.02, { fuente: OUTFIT, negrita: true, color: '#ffffff', entrada: 'blur', salida: 'fade', tiempoAnim: 0.18 })
// --- «al golf de Isidro»
txt('Fino: al golf de', 'al golf de', 12.5, 14.0, 0.5, 0.205, 0.04, 'fino')
txt('Lavanda: Isidro', 'Isidro', 13.1, 14.0, 0.64, 0.27, 0.075, 'lavanda')
// --- «vista al Lima Golf Club»
txt('Fino: vista al', 'vista al', 14.0, 15.9, 0.32, 0.435, 0.032, 'fino')
txt('Negrita: Lima Golf Club', 'Lima Golf Club', 14.05, 15.9, 0.55, 0.47, 0.05, 'negrita')
// --- Baños
txt('Negro: 3 DORM.', '3 DORM.', 15.9, 18.0, 0.5, 0.38, 0.062, 'negro')
txt('Didona ligera: 3.5 baños', '3.5 baños', 16.1, 18.0, 0.62, 0.43, 0.04, 'didonaLigera')
// --- Metros
txt('Fino: en dos niveles', 'en dos niveles', 28.9, 31.3, 0.5, 0.47, 0.03, 'fino')
txt('Didona blanca: metros', '228.67 M²', 29.0, 31.3, 0.5, 0.525, 0.055, 'didonaBlanca')
// --- «lo mejor de San Isidro»
txt('Granate pequeño: lo mejor de', 'lo mejor de', 43.8, 46.0, 0.36, 0.137, 0.03, { fuente: OUTFIT, color: '#8a1c2b', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 })
txt('Granate: San Isidro', 'San Isidro', 43.85, 46.0, 0.5, 0.18, 0.068, 'granate')
txt('Granate pequeño: alrededor', 'alrededor', 44.2, 46.0, 0.56, 0.212, 0.026, { fuente: OUTFIT, color: '#8a1c2b', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.25 })
// --- «EL GOLF frente a tu casa»
txt('Didona gris: EL GOLF', 'EL GOLF', 46.1, 47.8, 0.4, 0.21, 0.075, 'grisSerif')
txt('Cursiva: frente a tu casa', 'frente\na tu casa', 46.3, 47.8, 0.5, 0.275, 0.052, 'cursiva', { entrelineado: 1.0 })
// --- «LO MEJOR de San Isidro, alrededor»
txt('Magenta: LO MEJOR', 'LO MEJOR', 47.8, 50.5, 0.5, 0.215, 0.06, 'magenta')
txt('Cursiva: de San Isidro', 'de San Isidro,\nalrededor', 48.0, 50.5, 0.5, 0.262, 0.045, 'cursiva', { entrelineado: 1.0 })
// --- «Country Club Lima a minutos»
txt('Verde: Country Club Lima', 'Country Club Lima', 50.6, 52.9, 0.5, 0.21, 0.058, 'verde')
txt('Fino: a minutos', 'a minutos', 50.8, 52.9, 0.5, 0.248, 0.034, 'fino')
// --- «UN ESTILO DE VIDA»
txt('Marino: UN ESTILO DE VIDA', 'UN ESTILO DE VIDA', 52.9, 55.2, 0.5, 0.2, 0.049, 'marino')
txt('Pequeña: QUE EN LIMA', 'QUE EN LIMA PUEDES TENER', 53.1, 55.2, 0.5, 0.232, 0.027, 'pequena')
// --- «pocas personas pueden vivir frente al golf»
txt('Fino: pocas', 'pocas', 55.2, 57.0, 0.45, 0.43, 0.03, 'fino')
txt('Didona blanca: personas', 'personas', 55.3, 57.0, 0.5, 0.465, 0.085, 'didonaBlanca')
txt('Fino: pueden', 'pueden', 55.6, 57.0, 0.62, 0.5, 0.034, 'fino')
txt('Negrita: vivir', 'vivir', 56.0, 57.0, 0.5, 0.52, 0.07, 'negrita')
txt('Fino: al', 'al', 57.0, 57.9, 0.4, 0.69, 0.04, 'fino')
txt('Negrita: GOLF', 'GOLF', 57.05, 57.9, 0.5, 0.72, 0.085, { ...{ fuente: OUTFIT, negrita: true, mayusculas: true, color: '#ffffff', entrada: 'blur-left', salida: 'fade', tiempoAnim: 0.2, propiedades: { sombra: { color: '#00000050', suavidad: 0.014, y: 0.005 } } } })
txt('Pequeña blanca: SI ERES UNA', 'SI ERES UNA', 58.0, 60.0, 0.5, 0.7, 0.025, { fuente: OUTFIT, negrita: true, mayusculas: true, color: '#ffffff', espaciado: 0.04, entrada: 'blur', salida: 'fade', tiempoAnim: 0.2 })
// --- «Escríbeme»
txt('Lila: Escríbeme', 'Escríbeme', 60.0, 61.2, 0.5, 0.655, 0.075, 'lila')
R.capa({
  tipo: 'forma',
  nombre: 'Tarjeta de cristal: Información',
  forma: 'rect',
  ancho: 0.4,
  alto: 0.07,
  esquinas: 0.5,
  x: 0.5,
  y: 0.78,
  color: '#ffffff30',
  material: { tipo: 'liquido', color: '#ffffff' },
  en: 60.5,
  hasta: 61.2,
  entrada: 'blur|all|forward',
  salida: 'fade|all|forward',
  tiempoAnim: 0.3,
})
txt('Fino: Información, Duplex', 'Información, Duplex\nSan Isidro', 60.6, 61.2, 0.5, 0.78, 0.022, 'fino', { entrelineado: 1.0 })
// --- Cierre de marca
R.capa({ tipo: 'forma', nombre: 'Guía: cierre claro', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: '#f4f4f4', color2: '#e3e3e6', relleno: 'degradado', angulo: 90, en: 60.9, hasta: R.total })
txt('Marca 3D: BROKER HOLDING', 'BROKER\nHOLDING', 61.0, R.total, 0.5, 0.47, 0.072, 'marca', { entrelineado: 0.95 })
txt('Cierre fino: DÚPLEX', 'DÚPLEX 1404 · US$ 1,120,000', 61.4, R.total, 0.5, 0.64, 0.02, 'cierreFino')
txt('Cierre dorado: VISITA PRIVADA', 'Visita privada', 61.6, R.total, 0.5, 0.7, 0.045, 'dorado')
txt('Cierre fino: teléfono', '+51 995 309 653', 61.8, R.total, 0.5, 0.78, 0.02, 'cierreFino')

// --- Transiciones medidas a 10 cuadros por segundo
// El plano se quema hacia el blanco con desenfoque y entra el siguiente (5,3 s).
R.transicion('destello con desenfoque', 5.3, { dur: 0.45, efectos: ['a-dolly', 'a-zoomblur'], brillo: 0.5, velo: 0.55 })
// La exposición sube sola hasta el blanco antes del corte (34,0 s).
R.transicion('exposición lenta', 34.05, { dur: 0.6, efectos: [], brillo: 0.9, velo: 0.9 })
// Destello blanco con rastros de color en los bordes (43,5 s).
R.transicion('destello con aberración', 43.55, { dur: 0.45, efectos: ['a-aberration', 'a-moved'], brillo: 0.6, velo: 1 })

R.listo()
