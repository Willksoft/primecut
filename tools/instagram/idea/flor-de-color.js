// Flor de color: la flor de pétalos redondos (la misma silueta medida que la «flor de luz») rellena de un degradado
// lineal de cinco colores, con una estrella de cuatro puntas en el centro que puede ser un hueco (se ve lo de detrás),
// de un color o no estar. Sirve de logotipo o de icono entre palabras.
// «Radios en el tiempo»: «segundo:radio» separados por espacios (radio de las puntas en altos del cuadro, segundos desde
// que empieza la capa); entre dos, en línea recta. Un tercer número («segundo:radio:desenfoque») desenfoca, en radios.
const petalos = ajuste('Pétalos', 8, 3, 16, 1)
const muesca = ajuste('Muesca', 0.7415, 0.3, 1, 0.005)
const centro = ajustePunto('Centro', 0.5, 0.5)
const radios = ajusteTexto('Radios en el tiempo', '0:0.0726')
const giro = ajuste('Giro', 0, -180, 180, 0.5)
// El degradado va a lo largo del ángulo (0 = hacia arriba, como el reloj): el color 1 en el lado contrario, el 3 en el
// centro y el 5 hacia donde apunta; el 2 y el 4, a medio radio. Medido en el original: violeta, rosa y coral a 43°.
const colores = [
  ajusteColor('Color 1 (lado contrario)', '#7d73ec'),
  ajusteColor('Color 2', '#a958c7'),
  ajusteColor('Color 3 (centro)', '#f1509d'),
  ajusteColor('Color 4', '#f55679'),
  ajusteColor('Color 5 (hacia el ángulo)', '#f86a70'),
]
const anguloDegradado = ajuste('Ángulo del degradado', 43, 0, 360, 1)
const estrella = ajusteOpcion('Estrella', 'Hueca', ['Hueca', 'De color', 'Sin estrella'])
const colorEstrella = ajusteColor('Color de la estrella', '#ffffff')
const tamEstrella = ajuste('Tamaño de la estrella', 0.297, 0, 0.9, 0.001)
// En milésimas del alto del cuadro (1 = un píxel en 1000 de alto): el borde blando del video, no un desenfoque.
const suavidad = ajuste('Suavidad del borde', 0, 0, 20, 0.05)

const PERFIL = [1, 1, 1, 1, 0.9998, 0.9997, 0.9995, 0.9992, 0.9988, 0.9984, 0.9976, 0.9968, 0.9956, 0.9944, 0.993, 0.9914,
  0.9896, 0.9878, 0.986, 0.984, 0.9813, 0.9785, 0.9753, 0.9721, 0.9677, 0.9635, 0.959, 0.9541, 0.9486, 0.9425, 0.9355,
  0.9285, 0.92, 0.9118, 0.9019, 0.8917, 0.8804, 0.8666, 0.8537, 0.84, 0.8205, 0.8048, 0.7847, 0.7666, 0.751, 0.7415]
// La estrella de esta flor (más gruesa que la de la flor de luz): radio cada 5° desde una punta hasta la diagonal.
const ESTRELLA = [1, 0.838, 0.702, 0.603, 0.545, 0.506, 0.477, 0.454, 0.443, 0.437]

const claves = radios.split(' ').filter((p) => p.indexOf(':') > 0).map((p) => p.split(':').map((v) => Number(v)))
function enTiempo(s, k, defecto) {
  // (En las piezas no hay Number.isFinite: un número finito menos sí mismo da 0.)
  const usa = claves.filter((c) => c.length > k && c[k] - c[k] === 0)
  if (!usa.length) return defecto
  if (s <= usa[0][0]) return usa[0][k]
  for (let i = 1; i < usa.length; i++) {
    if (s <= usa[i][0]) {
      const a = usa[i - 1]
      const b = usa[i]
      return a[k] + ((b[k] - a[k]) * (s - a[0])) / Math.max(b[0] - a[0], 1e-6)
    }
  }
  return usa[usa.length - 1][k]
}

const cx = centro.x * W
const cy = centro.y * H
const R = enTiempo(t, 1, 0.0726) * H
const borroso = Math.sqrt(Math.pow(enTiempo(t, 2, 0) * R, 2) + suavidad * suavidad)

function contorno() {
  const S = 24
  const N = petalos * 2 * S
  const hondo = 1 - PERFIL[PERFIL.length - 1]
  g.beginPath()
  for (let j = 0; j < N; j++) {
    const u = Math.abs((j % (2 * S)) - S) / S
    const a = u * (PERFIL.length - 1)
    const i = Math.min(Math.floor(a), PERFIL.length - 2)
    const p = PERFIL[i] + (PERFIL[i + 1] - PERFIL[i]) * (a - i)
    const r = (1 - ((1 - p) / hondo) * (1 - muesca)) * R
    const ang = (j / N) * Math.PI * 2 + (giro * Math.PI) / 180
    if (j === 0) g.moveTo(cx + Math.sin(ang) * r, cy - Math.cos(ang) * r)
    else g.lineTo(cx + Math.sin(ang) * r, cy - Math.cos(ang) * r)
  }
  g.closePath()
}

function estrellaCamino(Rs) {
  g.beginPath()
  for (let k = 0; k < 72; k++) {
    const grados = k * 5
    const d = grados % 90
    const r = ESTRELLA[Math.min(d, 90 - d) / 5] * Rs
    const a = ((grados + giro) * Math.PI) / 180
    if (k === 0) g.moveTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r)
    else g.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r)
  }
  g.closePath()
}

if (R > 0.5) {
  g.save()
  if (borroso > 0) desenfoque(borroso)
  const a = (anguloDegradado * Math.PI) / 180
  const dx = Math.sin(a) * R
  const dy = -Math.cos(a) * R
  const relleno = g.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy)
  for (let i = 0; i < colores.length; i++) relleno.addColorStop(i / (colores.length - 1), colores[i])
  g.fillStyle = relleno
  contorno()
  g.fill()
  const Rs = R * tamEstrella
  if (estrella !== 'Sin estrella' && Rs > 0.3) {
    // Hueca: se borra lo pintado (la pieza se dibuja en su propio lienzo, así que se ve lo de detrás).
    if (estrella === 'Hueca') g.globalCompositeOperation = 'destination-out'
    g.fillStyle = estrella === 'Hueca' ? '#000000' : colorEstrella
    estrellaCamino(Rs)
    g.fill()
    g.globalCompositeOperation = 'source-over'
  }
  g.restore()
}
