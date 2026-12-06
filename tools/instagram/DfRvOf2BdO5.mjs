/**
 * «Que el trabajo fluya»: el anuncio de los agentes de monday.com (reel DfRvOf2BdO5, 16:9 a 60 cuadros) recreado en
 * capas editables. Lo medido sale del video cuadro a cuadro (el seguidor de la aplicación y hojas a 10 y 20 cuadros por
 * segundo) a 1280×720: las coordenadas del mundo de cada escena son las de la pantalla en su instante de referencia.
 *
 *   node tools/instagram/DfRvOf2BdO5.mjs
 */
import { readFileSync } from 'node:fs'
import { reel } from './lib.mjs'
import { interfaz, camara, paralaje } from './ui.mjs'
import { X, Y, A, F, r4, aparece, escribe } from './monday/comun.mjs'
import { escena3 } from './monday/escena3.mjs'
import { escena4 } from './monday/escena4.mjs'
import { escena5 } from './monday/escena5.mjs'
import { escena6, T6 } from './monday/escena6.mjs'
import { escena7 } from './monday/escena7.mjs'
import { escena8 } from './monday/escena8.mjs'
import { escena9 } from './monday/escena9.mjs'

const R = reel({
  codigo: 'DfRvOf2BdO5',
  nombre: 'Que el trabajo fluya',
  nota: 'Anuncio de interfaz: tarjetas que vuelan con la cámara, mensajes que se escriben, agentes que se asignan y cierre con el logo.',
  poster: 13,
  formato: '16:9',
  fps: 60,
  original: 'Que el trabajo fluya',
})
const ui = interfaz(R, { estela: false })

/**
 * Un fondo ajustado al video con agent/utilidades/ajustar-fondo.py (monday/<archivo>.capas.json): un color de base y
 * una rejilla de luces quietas, cada una con su color en cada clave (cada 2 cuadros). Dura de `en` a `hasta`.
 */
function fondoAjustado(archivo, en, hasta) {
  const capas = JSON.parse(readFileSync(new URL(`./monday/${archivo}.capas.json`, import.meta.url), 'utf8'))
  // Van juntas en un clip compuesto: así las 37 capas no se comen las pistas del proyecto.
  R.compuesto(capas[0].nombre.split(':')[0], () => capas.forEach((c) => R.capa({ ...c, en, hasta })))
}
const TINTA = '#2e2d32'
const LAVANDA = '#7f73ee'

/** Una etiqueta blanca en forma de píldora con su texto (las de las tarjetas: «Status sync», «Team sync»…). */
function etiqueta(g, parte, texto, cx, cy, ancho, { alto = 30, letra = 13.5, color = '#ffffff', tinta = TINTA, peso = 500, ...extra } = {}) {
  g.forma(`${parte} fondo`, { x: X(cx), y: Y(cy), ancho: A(ancho), alto: A(alto), esquinas: 1, color, ...extra })
  g.texto(parte, texto, { x: X(cx), y: Y(cy), letra: A(letra), color: tinta, fuente: F, peso, ...extra })
}

// ─────────────────────────── Escena 1 (0 → 2,233): el collage de reuniones ───────────────────────────
// Mundo = la pantalla en el segundo 1. La cámara se desliza a la derecha y acelera hasta el corte; «Status sync» va
// más cerca (se mueve 1,24 veces más) y «Daily stand-up» algo más lejos (0,91).
const T1 = 2.233
const cam1 = camara([
  [0, 0.44, 0.5, 1, 'lineal'],
  [0.367, 0.463, 0.5, 1, 'lineal'],
  [0.733, 0.4796, 0.5, 1, 'lineal'],
  [1.0, 0.5, 0.5, 1, 'lineal'],
  [1.4, 0.5542, 0.5, 1, 'lineal'],
  [1.6, 0.5958, 0.5, 1, 'lineal'],
  [1.833, 0.6646, 0.5, 1, 'lineal'],
  [1.933, 0.7042, 0.5, 1, 'lineal'],
  [2.067, 0.775, 0.5, 1, 'lineal'],
  [2.133, 0.8229, 0.5, 1, 'lineal'],
  [2.2, 0.8937, 0.5, 1, 'lineal'],
  [T1, 0.935, 0.5, 1],
])
const cerca = paralaje(cam1, 1.24)
const lejos = paralaje(cam1, 0.91)

// El fondo claro: una base y una rejilla de luces con su color en cada clave (ajustado al video, ver fondoAjustado).
fondoAjustado('fondo1', 0, T1)

// Al fondo, desenfocadas: una tarjeta azul arriba y una rosa a la derecha.
const lejanas = ui.grupo('Tarjetas lejanas', { en: 0, hasta: T1, cam: cam1 })
lejanas.forma('azul', { x: X(1039), y: Y(45), ancho: A(138), alto: A(140), esquinas: 0.12, color: '#e3edfb', propiedades: { desenfoque: 0.012 } })
lejanas.forma('rosa', { x: X(1499), y: Y(210), ancho: A(158), alto: A(200), esquinas: 0.1, color: '#fbd9e8', propiedades: { desenfoque: 0.012 } })

// «Daily stand-up»: la tarjeta empieza enorme y se encoge hasta su sitio; el reloj avanza un minuto cada 0,2 s.
const dailyFondo = ui.grupo('Daily stand-up', { en: 0, hasta: T1, cam: lejos, ancla: [X(387.5), Y(410)], mov: [[0, { dx: -0.0199, dy: 0.0514 }], [0.33, { dx: -0.0199, dy: 0.0514 }, 'frena'], [0.6, { dx: 0, dy: 0 }]] })
dailyFondo.forma('tarjeta', {
  x: X(387.5), y: Y(410), ancho: A(253), alto: A(356), esquinas: 0.08, color: '#fcfcfc',
  animar: { ancho: [[0, A(625)], [0.33, A(600), [0.16, 1, 0.3, 1]], [0.6, A(253)]], alto: [[0, A(705)], [0.33, A(690), [0.16, 1, 0.3, 1]], [0.6, A(356)]] },
})
const daily = ui.grupo('Daily stand-up', { en: 0, hasta: T1, cam: lejos, ancla: [X(387.5), Y(410)], mov: [[0, { dx: -0.0298, dy: 0.1703, escala: 0.72 }, 'suave'], [0.33, { dx: 0, dy: 0.008, escala: 0.8 }, 'frena'], [0.6, { dx: 0, dy: 0, escala: 1 }]] })
daily.texto('título', 'Daily stand-up', { izquierda: X(295), y: Y(270), letra: A(17), color: TINTA, fuente: F, peso: 500 })
for (let m = 11; m <= 21; m++) {
  const en = (m - 11) * 0.2
  daily.texto(`hora 10:${m}`, `10:${m}`, { x: X(387), y: Y(430), letra: A(88), color: LAVANDA, fuente: F, peso: 300, en, hasta: m === 21 ? T1 : en + 0.2 })
}

// «Status sync»: baja un poco y aparece; su «Join» morado.
const sync = ui.grupo('Status sync', { en: 0.3, hasta: T1, cam: cerca, ancla: [X(569.5), Y(122.5)], mov: [[0.3, { dy: Y(22), opacidad: 0 }, 'frena'], [0.45, { dy: 0, opacidad: 1 }]] })
sync.forma('tarjeta', { x: X(569.5), y: Y(122.5), ancho: A(213), alto: A(215), esquinas: 0.07, color: '#eeedfb', color2: '#b3c2f4', relleno: 'degradado', angulo: 90 })
sync.forma('botón', { x: X(569), y: Y(140), ancho: A(108), alto: A(50), esquinas: 1, color: '#7368f7' })
sync.texto('Join', 'Join', { x: X(569), y: Y(140), letra: A(20), color: '#ffffff', fuente: F, peso: 500 })
const syncEtiqueta = ui.grupo('Status sync', { en: 0.5, hasta: T1, cam: cerca, ancla: [X(523.5), Y(44.5)], mov: [[0.5, { opacidad: 0, escala: 0.9 }, 'frena'], [0.62, { opacidad: 1, escala: 1 }]] })
etiqueta(syncEtiqueta, 'etiqueta', 'Status sync', 523.5, 44.5, 95, { alto: 27, letra: 13 })

// «Status meeting»: sube desde abajo, el título se escribe y entran las cuatro caras una a una.
const meet = ui.grupo('Status meeting', { en: 0.33, hasta: T1, cam: cam1, ancla: [X(796.5), Y(407)], mov: [[0.33, { dx: X(14), dy: Y(125), opacidad: 0 }, 'frena'], [0.43, { dx: X(12), dy: Y(100), opacidad: 1 }, 'frena'], [0.75, { dx: 0, dy: 0 }]] })
meet.forma('tarjeta', { x: X(796.5), y: Y(407), ancho: A(325), alto: A(360), esquinas: 0.06, color: '#d9d3fb', color2: '#cbc1f8', relleno: 'degradado', angulo: 120 })
meet.forma('pastilla', { x: X(772.5), y: Y(262), ancho: A(147), alto: A(34), esquinas: 1, color: '#fdfdfd' })
meet.texto('título', 'Status meeting', { izquierda: X(719), y: Y(262), letra: A(15), color: TINTA, fuente: F, peso: 500, entrada: 'step|char|forward', tiempoAnim: 0.8, en: 0.42 })
meet.forma('botón', { x: X(921), y: Y(262), ancho: A(34), alto: A(34), esquinas: 0.35, color: '#5d53f7', en: 0.5 })
meet.icono('icono', 'icon-video', { x: X(921), y: Y(262), lado: A(17), color: '#ffffff', en: 0.5 })
const caras = [['cara:c11', 729, 370], ['cara:c12', 862.5, 370], ['cara:c02', 729, 503.5], ['cara:c04', 862.5, 503.5]]
caras.forEach(([foto, cx, cy], i) => {
  const en = 0.52 + i * 0.06
  const g = ui.grupo('Status meeting', { en, hasta: T1, cam: cam1, ancla: [X(cx), Y(cy)], mov: [[0.33, { dx: X(14), dy: Y(125) }, 'frena'], [0.43, { dx: X(12), dy: Y(100) }, 'frena'], [0.75, { dx: 0, dy: 0 }]] })
  g.forma(`cara ${i + 1}`, { x: X(cx), y: Y(cy), ancho: A(122), alto: A(122), esquinas: 0.13, color: '#ffffff', foto, entrada: 'fade|all|forward', tiempoAnim: 0.12 })
})

// «Weekly check-in»: la píldora de abajo crece hasta su sitio y luego aparece lo de dentro.
const weekly = ui.grupo('Weekly check-in', { en: 0, hasta: T1, cam: cam1, ancla: [X(654), Y(648.5)], mov: [[0, { dx: X(-15), dy: Y(13), escala: 0.74 }, 'frena'], [0.27, { dx: 0, dy: 0, escala: 1 }]] })
weekly.forma('píldora', { x: X(654), y: Y(648.5), ancho: A(312), alto: A(73), esquinas: 0.22, color: '#fdfdfd' })
const weeklyDentro = ui.grupo('Weekly check-in', { en: 0.15, hasta: T1, cam: cam1, ancla: [X(654), Y(648.5)], mov: [[0.15, { opacidad: 0 }, 'suave'], [0.32, { opacidad: 1 }]] })
weeklyDentro.forma('círculo', { forma: 'circle', x: X(532), y: Y(648), ancho: A(40), alto: A(40), color: '#eeeef2' })
weeklyDentro.icono('icono', 'icon-video', { x: X(532), y: Y(648), lado: A(17), color: '#8c84d6' })
etiqueta(weeklyDentro, 'hora', '2:00 PM', 590, 636, 48, { alto: 16, letra: 8.5, color: '#ecebfa', tinta: '#7a74b0' })
weeklyDentro.texto('título', 'Weekly check-in', { izquierda: X(566), y: Y(660), letra: A(18.5), color: '#9dbde2', fuente: F, peso: 400 })
weeklyDentro.foto('cara', 'cara:c10', { x: X(776), y: Y(648), d: A(38) })

// Las que entran por la derecha mientras la cámara avanza (medidas en el segundo 2,1, ya en el mundo).
const entra = (nombre, en, cx, cy, desde = { dx: X(60), opacidad: 0 }) => ui.grupo(nombre, { en, hasta: T1, cam: cam1, ancla: [X(cx), Y(cy)], mov: [[en, { ...desde, escala: 0.9 }, 'frena'], [en + 0.3, { dx: 0, dy: 0, opacidad: 1, escala: 1 }]] })
const proyecto = entra('Project update', 1.05, 1367.5, 550)
proyecto.forma('foto', { x: X(1367.5), y: Y(550), ancho: A(273), alto: A(272), esquinas: 0.05, color: '#f5d806', foto: 'cara:c06' })
etiqueta(proyecto, 'etiqueta', 'Project update', 1316, 447, 128, { alto: 32, letra: 14 })
const team = entra('Team sync', 1.15, 1106.5, 426)
team.forma('tarjeta', { x: X(1106.5), y: Y(426), ancho: A(221), alto: A(254), esquinas: 0.06, color: '#fadfd6' })
etiqueta(team, 'etiqueta', 'Team sync', 1057.5, 329, 99, { alto: 32, letra: 14 })
team.texto('hora', '1:00', { x: X(1106), y: Y(441), letra: A(64), color: '#2a2a2e', fuente: F, peso: 300 })
const checkin = entra('Check-in', 1.3, 1161.5, 135, { dy: Y(40), opacidad: 0 })
checkin.forma('foto', { x: X(1161.5), y: Y(135), ancho: A(171), alto: A(222), esquinas: 0.06, color: '#8fc2ec', foto: 'cara:c13' })
etiqueta(checkin, 'etiqueta', 'Check-in', 1121.5, 49, 65, { alto: 26, letra: 12 })
const update = entra('Status update', 1.45, 1453.5, 26, { dy: Y(-30), opacidad: 0 })
update.forma('tarjeta', { x: X(1453.5), y: Y(26), ancho: A(393), alto: A(92), esquinas: 0.12, color: '#fdfdfd' })
update.forma('círculo', { forma: 'circle', x: X(1304), y: Y(22), ancho: A(46), alto: A(46), color: '#f1f1f4' })
update.icono('icono', 'icon-message-circle', { x: X(1304), y: Y(22), lado: A(20), color: '#3a3a40' })
etiqueta(update, 'etiqueta', 'Status update', 1401, 7, 102, { alto: 22, letra: 12, color: '#ecebfa', tinta: '#7a6fd8' })
update.texto('mensaje', 'Same as last week', { izquierda: X(1349), y: Y(38), letra: A(24), color: '#2b2a2f', fuente: F, peso: 400 })
const recap = entra('Weekly recap', 1.85, 1573, 376)
recap.forma('tarjeta', { x: X(1573), y: Y(376), ancho: A(214), alto: A(228), esquinas: 0.06, color: '#dde9fd' })
etiqueta(recap, 'etiqueta', 'Weekly recap', 1535, 286, 110, { alto: 28, letra: 12.5, color: '#eef3fd', tinta: '#9aa3b3' })
recap.texto('hora', '4:30', { x: X(1568), y: Y(388), letra: A(64), color: '#3a3a40', fuente: F, peso: 300 })

// El cursor: entra enorme desde abajo a la izquierda, girado hacia la derecha, y se va enderezando.
ui.cursor(
  'Cursor',
  [[0.3, X(150), Y(660)], [0.4, X(293), Y(547)], [0.45, X(360), Y(512)], [0.5, X(400), Y(485)], [0.55, X(440), Y(440)], [0.6, X(470), Y(415)], [0.65, X(493), Y(398)], [0.7, X(512), Y(390)], [0.75, X(523), Y(388)], [1.0, X(578), Y(362), 'suave'], [1.3, X(653), Y(330)], [1.5, X(662), Y(328), 'suave'], [1.65, X(707), Y(322)], [1.8, X(787), Y(328)], [1.9, X(840), Y(322)], [2.0, X(912), Y(318)], [2.1, X(965), Y(315)], [T1, X(1010), Y(312)]],
  { en: 0.3, hasta: T1, alto: A(70), escalas: [[0.3, 7], [0.4, 6.2], [0.45, 5], [0.5, 3.8], [0.55, 2.9], [0.6, 2.2], [0.65, 1.5], [0.7, 1.2], [0.75, 1.08], [0.9, 1]], giros: [[0.3, 62], [1.0, 62, 'suave'], [1.4, 42, 'suave'], [2.1, 25]], clics: [1.42] },
)

// ─────────────────────────── Escena 2 (2,233 → 5,8): los mensajes del equipo ───────────────────────────
// Mundo = la pantalla en el segundo 4,3 (los cuatro mensajes apilados). La cámara llega muy cerca del mensaje de Ava,
// que entra girado en 3D y se escribe letra a letra; luego se aleja de golpe, llegan los otros tres y la píldora de
// «escribiendo», y todo se apaga y se desenfoca bajo el «Nobody doing.».
const T2 = 5.8
const cam2 = camara([
  [T1, 0.19, 0.5, 2.1, 'lineal'],
  [2.3, 0.2224, 0.5, 1.9, 'lineal'],
  [2.4, 0.2749, 0.5, 1.75, 'lineal'],
  [2.5, 0.3187, 0.5, 1.6, 'lineal'],
  [2.6, 0.3553, 0.5, 1.52, 'lineal'],
  [2.7, 0.3872, 0.5, 1.5, 'lineal'],
  [2.867, 0.4177, 0.5, 1.48, 'lineal'],
  [3.133, 0.4624, 0.5, 1.44, 'lineal'],
  [3.333, 0.4843, 0.5, 1.41, 'lineal'],
  [3.5, 0.4927, 0.5, 1.384, 'lineal'],
  [3.55, 0.4971, 0.5, 1.361, 'lineal'],
  [3.6, 0.4982, 0.5, 1.338, 'lineal'],
  [3.65, 0.4987, 0.5, 1.198, 'lineal'],
  [3.7, 0.4994, 0.5, 1.13, 'lineal'],
  [3.75, 0.5, 0.5, 1.1, 'lineal'],
  [3.8, 0.5, 0.5, 1.083, 'lineal'],
  [3.85, 0.5, 0.5, 1.066, 'lineal'],
  [3.9, 0.5, 0.5, 1.05, 'lineal'],
  [4.0, 0.5, 0.5, 1.04, 'lineal'],
  [4.3, 0.5, 0.5, 1, 'lineal'],
  [4.4, 0.5, 0.5, 0.995, 'lineal'],
  [4.6, 0.5, 0.5, 0.95, 'lineal'],
  [4.8, 0.5, 0.5, 0.88, 'lineal'],
  [5.1, 0.5, 0.5, 0.85, 'lineal'],
  [5.4, 0.5, 0.5, 0.83, 'lineal'],
  [T2, 0.5, 0.5, 0.8],
])

// La nube violeta que se mueve detrás de los mensajes, ajustada al video igual que el fondo claro.
fondoAjustado('fondo2', T1, T2)

const CRISTAL = { esquinas: 0.8, color: '#ffffff47', borde: '#ffffffb0', grosor: 0.002 }
const TARJETA = { esquinas: 0.75, color: '#f3f3f7' }
const NOMBRE = { letra: A(20), color: '#25242b', fuente: F, peso: 600 }
const HORA = { letra: A(16.5), color: '#8e8e98', fuente: F, peso: 400 }
const MENSAJE = { letra: A(27), color: '#25242b', fuente: F, peso: 400 }
/** Dónde empieza la hora: después del nombre y un hueco. */
const trasNombre = (nombre) => X(385 + ui.anchoTexto(nombre, A(20), 'poppins-600') * 720 + 8)

// Ava: el mensaje llega girado en 3D (la punta izquierda cerca, el resto hacia el fondo) mientras el cristal se encoge
// sobre la tarjeta; la foto nace de un punto lila, el contenido resbala a su sitio y el texto se escribe letra a letra
// (cada letra aparece lila y se oscurece).
const gira3D = [[T1, { giro3D: -40 }, [0.5, 0, 0.9, 0.6]], [2.5, { giro3D: 0 }]]
const PIVOTE_AVA = [X(291), Y(360)]
const avaFondo = ui.grupo('Mensaje de Ava', { en: T1, hasta: T2, cam: cam2, ancla: [X(291), Y(360)], mov: gira3D })
avaFondo.forma('cristal', {
  x: X(640), y: Y(360), ancho: A(714), alto: A(120), ...CRISTAL,
  animar: { ancho: [[T1, A(918)], [2.4, A(828)], [2.433, A(716)], [2.467, A(714)]], alto: [[T1, A(190)], [2.3, A(162)], [2.4, A(148)], [2.433, A(128)], [2.467, A(120)]] },
})
avaFondo.forma('tarjeta', { x: X(640), y: Y(360), ancho: A(698), alto: A(104), ...TARJETA })
const resbala = [[T1, { dx: X(93) }, 'lineal'], [2.3, { dx: X(33) }, 'lineal'], [2.4, { dx: X(23) }, 'lineal'], [2.5, { dx: X(19) }, 'lineal'], [2.6, { dx: X(14) }, 'lineal'], [2.8, { dx: X(8) }, 'lineal'], [3.2, { dx: X(2) }, 'lineal'], [3.5, { dx: 0 }]]
const avaFoto = ui.grupo('Mensaje de Ava', {
  en: T1, hasta: T2, cam: cam2, ancla: [X(338), Y(360)], pivote: PIVOTE_AVA,
  mov: [...gira3D, ...resbala, [T1, { escala: 0.25 }, 'lineal'], [2.3, { escala: 0.2 }, 'lineal'], [2.333, { escala: 0.5 }, 'lineal'], [2.4, { escala: 0.53 }, 'lineal'], [2.5, { escala: 0.71 }, 'lineal'], [2.567, { escala: 0.83 }, 'frena'], [2.8, { escala: 1 }]],
})
avaFoto.forma('punto', { forma: 'circle', x: X(338), y: Y(360), ancho: A(56), alto: A(56), color: '#6f5ff0', hasta: 2.333 })
avaFoto.foto('foto', 'cara:c10', { x: X(338), y: Y(360), d: A(56), en: 2.32 })
const avaTexto = ui.grupo('Mensaje de Ava', { en: T1, hasta: 4.9, cam: cam2, ancla: [X(291), Y(360)], pivote: PIVOTE_AVA, mov: [...gira3D, ...resbala, [4.76, { opacidad: 1 }, 'lineal'], [4.86, { opacidad: 0 }]] })
avaTexto.texto('nombre', 'Ava', { izquierda: X(385), y: Y(340), ...NOMBRE, ...aparece(2.38, 0.14) })
avaTexto.texto('hora', '· 9:00 AM', { izquierda: trasNombre('Ava'), y: Y(341), ...HORA, ...aparece(2.45, 0.12) })
avaTexto.texto('mensaje lila', 'Same as last week.', { izquierda: X(385), y: Y(374), ...MENSAJE, color: '#8f84f2', ...escribe('char', 15, 2.3, 0.0814, 0.1) })
avaTexto.texto('mensaje', 'Same as last week.', { izquierda: X(385), y: Y(374), ...MENSAJE, ...escribe('char', 15, 2.37, 0.0814, 0.1) })

/**
 * Los otros mensajes: la tarjeta con su cristal (que llega torcido y se endereza), la foto que crece y los textos.
 * `llegada` son las claves del grupo; `cristal`, las de la inclinación del cristal mientras llega.
 */
function otro({ nombre, cy, foto, quien, hora, texto, llegada, cristal, fotoEn, fotoDura = 0.2, fotoDesde, nombreEn, horaEn, escrito }) {
  const g = ui.grupo(nombre, { en: llegada[0][0], hasta: T2, cam: cam2, ancla: [X(640), Y(cy)], mov: llegada })
  g.forma('cristal', { x: X(640), y: Y(cy), ancho: A(714), alto: A(120), ...CRISTAL, ...(cristal ? { animar: { inclinacion: cristal } } : {}) })
  g.forma('tarjeta', { x: X(640), y: Y(cy), ancho: A(698), alto: A(104), ...TARJETA })
  // La foto nace de un punto y crece hasta su tamaño (se anima su círculo, que va con la tarjeta).
  const tam = [[fotoEn, A(8.4), [0.16, 1, 0.3, 1]], [fotoEn + fotoDura, A(56)]]
  g.foto('foto', foto, { x: X(338), y: Y(cy), d: A(56), animar: { ancho: tam, alto: tam }, ...(fotoDesde ? { en: fotoDesde } : {}) })
  g.texto('nombre', quien, { izquierda: X(385), y: Y(cy - 20), ...NOMBRE, ...aparece(nombreEn) })
  g.texto('hora', hora, { izquierda: trasNombre(quien), y: Y(cy - 19), ...HORA, ...aparece(horaEn) })
  g.texto('mensaje', texto, { izquierda: X(385), y: Y(cy + 14), ...MENSAJE, ...(escrito ?? {}) })
}

// Zoe aparece a la izquierda, se queda y luego resbala a su sitio; se escribe palabra a palabra.
otro({
  nombre: 'Mensaje de Zoe', cy: 229, foto: 'cara:c13', quien: 'Zoe', hora: '· 9:05 AM', texto: 'No blockers. Still in progress.',
  llegada: [[3.6, { dx: X(-155), dy: Y(-20), opacidad: 0, escala: 1 }, 'frena'], [3.64, { dy: 0, opacidad: 1 }, 'lineal'], [3.75, { escala: 0.95 }, 'lineal'], [3.8, { dx: X(-155), escala: 0.94 }, 'lineal'], [3.85, { dx: X(-86), escala: 0.96 }, 'lineal'], [3.9, { dx: X(-32), escala: 1 }, 'lineal'], [3.95, { dx: X(-8) }, 'lineal'], [4.0, { dx: X(-1) }, 'lineal'], [4.05, { dx: 0 }]],
  cristal: [[3.6, 20], [3.8, 20], [3.92, 0]],
  fotoEn: 3.9, nombreEn: 3.78, horaEn: 3.93, escrito: escribe('word', 5, 3.62, 0.075, 0.06),
})
// Maya llega por la derecha, más pequeña, y resbala hacia la izquierda.
otro({
  nombre: 'Mensaje de Maya', cy: 98, foto: 'cara:c11', quien: 'Maya', hora: '9:02 AM', texto: 'Almost there.',
  llegada: [[3.67, { dx: X(175), opacidad: 0, escala: 0.92 }, 'lineal'], [3.7, { dx: X(155), opacidad: 1, escala: 0.925 }, 'lineal'], [3.75, { dx: X(115), escala: 0.93 }, 'lineal'], [3.8, { dx: X(100), escala: 0.94 }, 'lineal'], [3.85, { dx: X(75), escala: 0.99 }, 'lineal'], [3.9, { dx: X(32), escala: 1 }, 'lineal'], [3.95, { dx: X(10) }, 'lineal'], [4.0, { dx: X(3) }, 'lineal'], [4.05, { dx: 0 }]],
  cristal: [[3.67, 18], [3.8, 16], [3.95, 0]],
  fotoEn: 4.05, fotoDura: 0.5, fotoDesde: 4.03, nombreEn: 4.1, horaEn: 4.12, escrito: escribe('word', 2, 3.82, 0.05, 0.05),
})
// Ben aparece ya escrito, un poco pequeño, y crece hasta su tamaño.
otro({
  nombre: 'Mensaje de Ben', cy: 491, foto: 'cara:c12', quien: 'Ben', hora: '9:04 AM', texto: 'Waiting on review.',
  llegada: [[3.66, { dy: Y(12), opacidad: 0, escala: 0.88 }, 'frena'], [3.7, { dy: 0, opacidad: 1, escala: 0.9 }, 'suave'], [4.25, { escala: 1 }]],
  fotoEn: 3.95, nombreEn: 3.73, horaEn: 3.84,
})

// «Escribiendo»: la píldora llega ancha y se ciñe a la foto y los puntos; la foto empieza como un círculo morado.
const pildora = ui.grupo('Escribiendo', { en: 3.62, hasta: T2, cam: cam2, ancla: [X(645), Y(632.5)], mov: [[3.62, { dy: Y(20), opacidad: 0 }, 'frena'], [3.66, { dy: 0, opacidad: 1 }]] })
const anchoPildora = [[3.62, 343], [3.75, 357], [3.8, 322], [3.85, 294], [3.9, 232], [3.95, 215], [4.0, 207], [4.05, 198]]
pildora.forma('cristal', { x: X(645), y: Y(632.5), ancho: A(214), alto: A(115), esquinas: 1, color: '#ffffff47', borde: '#ffffffb0', grosor: 0.002, animar: { ancho: anchoPildora.map(([t, w]) => [t, A(w + 16)]), alto: anchoPildora.map(([t, w]) => [t, A(99 * (w / 198) + 16)]) } })
pildora.forma('tarjeta', { x: X(645), y: Y(632.5), ancho: A(198), alto: A(99), esquinas: 1, color: '#f3f3f7', animar: { ancho: anchoPildora.map(([t, w]) => [t, A(w)]), alto: anchoPildora.map(([t, w]) => [t, A(99 * (w / 198))]) } })
const escribeFoto = ui.grupo('Escribiendo', {
  en: 3.62, hasta: T2, cam: cam2, ancla: [X(588), Y(632)],
  mov: [[3.62, { dy: Y(20), opacidad: 0, escala: 1.4 }, 'frena'], [3.66, { dy: 0, opacidad: 1 }, 'lineal'], [3.7, { escala: 1.38 }, 'lineal'], [3.75, { escala: 1.31 }, 'lineal'], [3.8, { escala: 1.27 }, 'lineal'], [3.85, { escala: 1.17 }, 'lineal'], [3.9, { escala: 1.12 }, 'lineal'], [3.95, { escala: 1.11 }, 'lineal'], [4.0, { escala: 1.05 }, 'lineal'], [4.05, { escala: 1 }]],
})
escribeFoto.forma('morado', { forma: 'circle', x: X(588), y: Y(632), ancho: A(64), alto: A(64), color: '#9b2cf0', hasta: 3.76 })
escribeFoto.foto('foto', 'cara:c06', { x: X(588), y: Y(632), d: A(64), ...aparece(3.67, 0.07) })
// Los tres puntos se encienden uno tras otro.
;[[648, '#6f5ff0'], [672, '#9d93f2'], [697, '#c9c3f6']].forEach(([cx, color], i) => {
  const mov = [[3.62, { dy: Y(20), opacidad: 0 }, 'frena'], [3.66, { dy: 0, opacidad: 1 }]]
  for (let t = 3.95 + i * 0.15; t < 5.6; t += 0.6) mov.push([t, { escala: 1.25 }, 'suave'], [t + 0.2, { escala: 1 }, 'suave'])
  ui.grupo('Escribiendo', { en: 3.62, hasta: T2, cam: cam2, ancla: [X(cx), Y(632)], mov }).forma(`punto ${i + 1}`, { forma: 'circle', x: X(cx), y: Y(632), ancho: A(13), alto: A(13), color })
})

// «Nobody doing.»: los mensajes se oscurecen y desenfocan, y las dos palabras (quietas en la pantalla) se juntan sobre
// el mensaje de Ava; el punto llega al final.
R.capa({ tipo: 'forma', nombre: 'Nobody doing: sombra', forma: 'rect', ancho: 1.96, alto: 1.1, x: 0.5, y: 0.5, color: '#2a2090', en: 4.55, hasta: T2, claves: [{ en: 4.55, opacidad: 0 }, { en: 4.85, opacidad: 0.48 }], curva: 'suave', desenfoqueDeClaves: false })
R.capa({ tipo: 'ajuste', nombre: 'Nobody doing: desenfoque', en: 4.6, hasta: T2, propiedades: { desenfoque: 0 }, propiedadClaves: { desenfoque: [[4.6, 0], [4.82, 0.005]] } })
const LETRA_NOBODY = A(58)
const NOBODY = { letra: LETRA_NOBODY, color: '#f6f5fd', fuente: F, peso: 400 }
/** Una palabra que llega a `fin` (su borde izquierdo, en píxeles) por los puntos [segundo, píxel, opacidad]. */
const juntas = (parte, texto, fin, puntos, extra = {}) => {
  const mov = puntos.map(([t, px, op]) => [t, { dx: X(px - fin), ...(op !== undefined ? { opacidad: op } : {}) }, 'lineal'])
  const g = ui.grupo('Nobody doing', { en: 4.74, hasta: T2, ancla: [X(640), Y(355)], mov: [...mov, [5.2, { escala: 1 }, 'lineal'], [5.65, { escala: 1.04 }]] })
  g.texto(parte, texto, { izquierda: X(fin), y: Y(355), ...NOBODY, ...extra })
}
const pxNobody = 434
const pxDoing = r4(pxNobody + ui.anchoTexto('Nobody ', LETRA_NOBODY, 'poppins-400') * 720)
const pxPunto = r4(pxNobody + ui.anchoTexto('Nobody doing', LETRA_NOBODY, 'poppins-400') * 720)
juntas('Nobody', 'Nobody', pxNobody, [[4.74, 464, 0], [4.79, 456, 1], [4.9, 444], [5.0, pxNobody]])
juntas('doing', 'doing', pxDoing, [[4.74, 850, 0], [4.79, 810, 1], [4.9, 724], [5.0, 704], [5.1, pxDoing]])
juntas('punto', '.', pxPunto, [[4.74, pxPunto]], aparece(5.28, 0.1))

// El cursor de esta escena: sube despacio junto al mensaje de Ava y se va por arriba, girándose.
ui.cursor(
  'Cursor',
  [[T1, X(-10), Y(360)], [2.3, X(173), Y(459)], [2.4, X(267), Y(507)], [2.5, X(352), Y(541)], [2.6, X(419), Y(560)], [2.7, X(480), Y(573)], [2.8, X(533), Y(581)], [2.9, X(587), Y(581)], [3.0, X(632), Y(573)], [3.1, X(667), Y(555)], [3.2, X(707), Y(539)], [3.3, X(733), Y(512)], [3.4, X(760), Y(488)], [3.53, X(768), Y(452)], [3.6, X(787), Y(421)], [3.7, X(795), Y(387)], [3.8, X(808), Y(333)], [3.9, X(813), Y(280)], [4.0, X(813), Y(213)], [4.1, X(787), Y(139)], [4.2, X(720), Y(67)], [4.3, X(650), Y(32)], [4.4, X(480), Y(8)], [4.5, X(205), Y(2)], [4.56, X(60), Y(-60)]],
  { en: T1, hasta: 4.56, alto: A(70), giros: [[T1, 0], [4.0, 0, 'suave'], [4.3, -28]] },
)

// ─────────────────────────── Escena 3 (5,8 → 10,967): el pedido y los agentes ───────────────────────────
escena3(R, ui, T2)

// ─────────────────────────── Escena 4 (10,967 → 15,167): el círculo y sus tres píldoras ───────────────────────────
escena4(R, ui)

// ─────────────────────────── Escena 5 (15,167 → 17,8): el cristal acanalado y las tendencias ───────────────────────────
escena5(R, ui, T6)

// ─────────────────────────── Escena 6 (17,39 → 19,758): el carrusel de proveedores ───────────────────────────
escena6(R, ui)

// ─────────────────────────── Escena 7 (19,767 → 23,408): los agentes alrededor de Greenfold ───────────────────────────
escena7(R, ui)

// ─────────────────────────── Escena 8 (23,408 → 25,008): la llamada que se cuelga ───────────────────────────
escena8(R)

// ─────────────────────────── Escena 9 (25,008 → 30,658): el cierre con el logo ───────────────────────────
escena9(R)

R.listo()
