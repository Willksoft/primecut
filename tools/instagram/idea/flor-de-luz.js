// Flor de luz: una flor de pétalos redondos vista como la boca de un túnel iluminado. La pared de dentro se enciende
// del lado de la luz y se apaga del otro; el borde brilla en cada pétalo y se apaga hacia las muescas; del lado de la
// luz hay una banda cálida un poco hacia dentro; en el centro, una estrella oscura de cuatro puntas con un halo de
// colores pegado a su contorno. Detrás, si se pide, flores más grandes y desenfocadas (el túnel).
// Con «Estilo» «Plana» es la misma silueta de un solo color (para la flor negra que crece o un halo liso).
// «Radios en el tiempo»: «segundo:radio» separados por espacios (radio de las puntas en altos del cuadro, segundos
// desde que empieza la capa); entre dos, en línea recta. Con uno solo, la flor no cambia de tamaño. Un tercer número
// («segundo:radio:desenfoque») cambia también el desenfoque con el tiempo.
// La forma del pétalo está medida en un video (de la punta a la muesca); «Muesca» dice cuánto entra la muesca.
const petalos = ajuste('Pétalos', 8, 3, 16, 1)
const muesca = ajuste('Muesca', 0.7415, 0.3, 1, 0.005)
const centro = ajustePunto('Centro', 0.5, 0.5)
const radios = ajusteTexto('Radios en el tiempo', '0:0.24')
const giro = ajuste('Giro', 0, -180, 180, 0.5)
const estilo = ajusteOpcion('Estilo', 'Luz', ['Luz', 'Plana'])
const plano = ajusteColor('Color plano', '#000000')
const paredOscura = ajusteColor('Pared (lado oscuro)', '#030205')
const paredMedia = ajusteColor('Pared (tono medio)', '#3a4a7c')
const paredLuz = ajusteColor('Pared (lado de la luz)', '#7e70e6')
const anguloLuz = ajuste('Ángulo de la luz', 97, 0, 360, 1)
const apertura = ajuste('Apertura de la luz', 80, 20, 180, 1)
const sombraCentro = ajuste('Sombra hacia el centro', 0.25, 0, 1, 0.01)
const bordeOscuro = ajusteColor('Borde (lado oscuro)', '#50509a')
const bordeMedio = ajusteColor('Borde (tono medio)', '#6a63bc')
const bordeLuz = ajusteColor('Borde (lado de la luz)', '#a858b8')
const grosor = ajuste('Grosor del borde', 0.04, 0, 0.2, 0.001)
const suavidad = ajuste('Suavidad del borde', 0.025, 0, 0.2, 0.001)
const brillo = ajuste('Brillo del borde hacia dentro', 0.16, 0, 0.4, 0.005)
const calida = ajusteColor('Banda cálida', '#e0785a')
const calidaLados = ajusteColor('Banda cálida (a los lados)', '#d0508f')
const fuerzaCalida = ajuste('Fuerza de la banda cálida', 0.9, 0, 1, 0.01)
const anguloCalida = ajuste('Ángulo de la banda cálida', 92, 0, 360, 1)
const anchoCalida = ajuste('Ancho de la banda cálida', 50, 10, 180, 1)
const anguloNaranja = ajuste('Ángulo del naranja', 112, 0, 360, 1)
const estrella = ajusteColor('Estrella', '#1b0f18')
const tamEstrella = ajuste('Tamaño de la estrella', 0.342, 0, 1, 0.002)
const haloCerca = ajusteColor('Halo cercano', '#d8706a')
const haloMedio = ajusteColor('Halo medio', '#c45e8c')
const haloLejos = ajusteColor('Halo lejano', '#855ec9')
const haloFondo = ajusteColor('Halo de fondo', '#5a66c4')
const alcanceHalo = ajuste('Alcance del halo', 1, 0, 3, 0.01)
const borrosa = ajuste('Desenfoque', 0, 0, 0.3, 0.002)
const detras = ajuste('Flores detrás', 1, 0, 3, 1)
const paso = ajuste('Paso entre flores', 1.51, 1.05, 3, 0.01)
const desenfoqueDetras = ajuste('Desenfoque de las de detrás', 0.19, 0, 1, 0.005)
const luzDetras = ajuste('Luz de las de detrás', 0.6, 0, 1, 0.01)

// Radio del borde (en radios de punta) desde la punta (0) hasta la muesca (1), cada 1/45: medido.
const PERFIL = [1, 1, 1, 1, 0.9998, 0.9997, 0.9995, 0.9992, 0.9988, 0.9984, 0.9976, 0.9968, 0.9956, 0.9944, 0.993, 0.9914,
  0.9896, 0.9878, 0.986, 0.984, 0.9813, 0.9785, 0.9753, 0.9721, 0.9677, 0.9635, 0.959, 0.9541, 0.9486, 0.9425, 0.9355,
  0.9285, 0.92, 0.9118, 0.9019, 0.8917, 0.8804, 0.8666, 0.8537, 0.84, 0.8205, 0.8048, 0.7847, 0.7666, 0.751, 0.7415]
// La estrella: radio cada 5° desde una punta (1) hasta la diagonal, también medido.
const ESTRELLA = [1, 0.73, 0.614, 0.535, 0.48, 0.44, 0.415, 0.4, 0.39, 0.383]

// Cada clave es «segundo:radio» o «segundo:radio:desenfoque» (el desenfoque, en radios, manda sobre «Desenfoque»
// donde se diga: basta con ponerlo en unas pocas claves).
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
const radioEn = (s) => enTiempo(s, 1, 0.24)

const cx = centro.x * W
const cy = centro.y * H
// El contorno de radio 1, una vez por cuadro: S puntos por medio pétalo; el punto 0 es la muesca de arriba.
const S = 24
const N = petalos * 2 * S
const hondo = 1 - PERFIL[PERFIL.length - 1]
const ux = []
const uy = []
for (let j = 0; j < N; j++) {
  const u = Math.abs((j % (2 * S)) - S) / S
  const a = u * (PERFIL.length - 1)
  const i = Math.min(Math.floor(a), PERFIL.length - 2)
  const p = PERFIL[i] + (PERFIL[i + 1] - PERFIL[i]) * (a - i)
  const r = 1 - ((1 - p) / hondo) * (1 - muesca)
  const ang = (j / N) * Math.PI * 2 + (giro * Math.PI) / 180
  ux.push(Math.sin(ang) * r)
  uy.push(-Math.cos(ang) * r)
}

function contorno(R) {
  g.beginPath()
  g.moveTo(cx + ux[0] * R, cy + uy[0] * R)
  for (let j = 1; j < N; j++) g.lineTo(cx + ux[j] * R, cy + uy[j] * R)
  g.closePath()
}

// Solo el arco de cada pétalo alrededor de su punta, «m» puntos a cada lado (con S llega a las muescas).
function lobulos(R, m) {
  g.beginPath()
  for (let p = 0; p < petalos; p++) {
    const punta = p * 2 * S + S
    for (let k = -m; k <= m; k++) {
      const j = (punta + k + N) % N
      if (k === -m) g.moveTo(cx + ux[j] * R, cy + uy[j] * R)
      else g.lineTo(cx + ux[j] * R, cy + uy[j] * R)
    }
  }
}

// Cuánta luz recibe un ángulo (grados desde arriba, como el reloj): 1 de frente a la luz y casi 0 de espaldas.
function luzEn(th, hacia, ancho) {
  const d = ((((th - hacia) % 360) + 540) % 360) - 180
  return Math.exp(-(d / ancho) * (d / ancho))
}
function tres(a, b, c, k, corte) {
  return k < corte ? mezclarColor(a, b, k / corte) : mezclarColor(b, c, (k - corte) / (1 - corte))
}
function conica(color) {
  const c = g.createConicGradient(-Math.PI / 2, cx, cy)
  for (let i = 0; i <= 24; i++) c.addColorStop(i / 24, color(i * 15))
  return c
}
const colorPared = (th) => tres(paredOscura, paredMedia, paredLuz, luzEn(th, anguloLuz, apertura), 0.5)
const colorBorde = (th) => tres(bordeOscuro, bordeMedio, bordeLuz, luzEn(th, anguloLuz, apertura * 1.4), 0.6)
// Del lado de la luz el borde se abre hacia dentro en un brillo ancho; del lado oscuro queda fino.
const brilloBorde = (th) => rgba(colorBorde(th), Math.max(0, (luzEn(th, anguloLuz, apertura * 1.4) - 0.3) / 0.7))
// La banda cálida: naranja hacia «Ángulo del naranja», magenta hacia los lados y nada lejos (medido en el original).
function colorCalido(th) {
  const k = Math.max(0, (luzEn(th, anguloCalida, anchoCalida) - 0.25) / 0.75)
  return rgba(mezclarColor(calidaLados, calida, luzEn(th, anguloNaranja, 25)), fuerzaCalida * k)
}

// Un trazo que sigue los pétalos y se apaga hacia las muescas: varias pasadas cada vez más cortas.
function trazoPetalos(R, color, ancho, borroso, base, tramos, alfa) {
  g.save()
  if (borroso > 0) desenfoque(borroso)
  g.strokeStyle = conica(color)
  g.lineWidth = ancho
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.globalAlpha = base * alfa
  for (let i = 0; i < tramos.length; i++) {
    lobulos(R, Math.round(tramos[i] * S))
    g.stroke()
  }
  g.restore()
}

function estrellaCamino(Rs) {
  g.beginPath()
  for (let k = 0; k < 72; k++) {
    const grados = k * 5
    const d = grados % 90
    const r = ESTRELLA[Math.min(d, 90 - d) / 5] * Rs
    const a = (grados * Math.PI) / 180
    if (k === 0) g.moveTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r)
    else g.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r)
  }
  g.closePath()
}

// La luz del centro: redonda (medida: el color depende de la distancia al centro, no de la estrella), naranja junto a
// la estrella, rosa, violeta y azul hacia fuera; un poco corrida hacia la luz. Encima, la estrella oscura.
function centroDeLuz(R) {
  const Rs = R * tamEstrella
  if (alcanceHalo > 0) {
    const a = R * alcanceHalo
    const ox = cx + Math.sin((anguloLuz * Math.PI) / 180) * 0.015 * R
    const oy = cy - Math.cos((anguloLuz * Math.PI) / 180) * 0.015 * R
    // Paradas medidas en rayos del original (rayos_vs): naranja hasta 0,14 R, rosa a 0,18, violeta a 0,22 y una cola
    // azul que se apaga hasta 0,45 R (sin ella queda un anillo oscuro alrededor del halo).
    const halo = g.createRadialGradient(ox, oy, 0, ox, oy, a * 0.45)
    const paradas = [[0, haloCerca, 1], [0.311, haloCerca, 1], [0.389, haloMedio, 1], [0.438, mezclarColor(haloMedio, haloLejos, 0.45), 1],
      [0.487, haloLejos, 0.95], [0.533, mezclarColor(haloLejos, haloFondo, 0.7), 0.85], [0.68, haloFondo, 0.35],
      [0.778, haloFondo, 0.18], [0.876, haloFondo, 0.08], [1, haloFondo, 0]]
    for (let i = 0; i < paradas.length; i++) halo.addColorStop(paradas[i][0], rgba(paradas[i][1], paradas[i][2]))
    g.fillStyle = halo
    g.fillRect(ox - a * 0.45, oy - a * 0.45, a * 0.9, a * 0.9)
  }
  if (Rs <= 0.5) return
  g.fillStyle = estrella
  estrellaCamino(Rs)
  g.fill()
}

function flor(R, base, borroso, conCentro) {
  if (R <= 0.5) return
  g.save()
  g.globalAlpha = base
  if (borroso > 0) desenfoque(borroso)
  if (estilo === 'Plana') {
    g.fillStyle = plano
    contorno(R)
    g.fill()
    g.restore()
    return
  }
  // La nítida se recorta con su contorno; la desenfocada se pinta entera, borrosa.
  if (borroso <= 0) {
    contorno(R)
    g.clip()
  }
  // La pared: oscura de un lado, encendida del lado de la luz; y más oscura hacia el fondo del túnel.
  g.fillStyle = conica(colorPared)
  contorno(R)
  g.fill()
  if (sombraCentro > 0) {
    const s = g.createRadialGradient(cx, cy, 0, cx, cy, R)
    s.addColorStop(0, rgba(paredOscura, sombraCentro))
    s.addColorStop(0.35, rgba(paredOscura, sombraCentro))
    s.addColorStop(0.62, rgba(paredOscura, sombraCentro * 0.45))
    s.addColorStop(0.86, rgba(paredOscura, 0))
    g.fillStyle = s
    contorno(R)
    g.fill()
  }
  // El borde de cada pétalo y, del lado de la luz, la banda cálida un poco más adentro.
  const blandoBorde = Math.sqrt(borroso * borroso + Math.pow(suavidad * R, 2))
  trazoPetalos(R, colorBorde, 2 * grosor * R, blandoBorde, base, [0.96, 0.84, 0.72, 0.6], 0.45)
  if (brillo > 0) trazoPetalos(R, brilloBorde, brillo * R, Math.sqrt(borroso * borroso + Math.pow(0.05 * R, 2)), base, [0.9, 0.75, 0.6], 0.45)
  if (fuerzaCalida > 0) {
    const blandoCalida = Math.sqrt(borroso * borroso + Math.pow(0.02 * R, 2))
    trazoPetalos(R * 0.9, colorCalido, 0.09 * R, blandoCalida, base, [0.83, 0.71, 0.58], 0.55)
  }
  if (conCentro) centroDeLuz(R)
  g.restore()
}

const R = radioEn(t) * H
const borrosaAhora = enTiempo(t, 2, borrosa)
// Primero las de detrás (más grandes, desenfocadas y apagadas), luego la principal. «Desenfoque» desenfoca la
// principal (en radios): así una capa sola hace de flor de detrás con su propio tamaño y su opacidad en claves.
if (estilo !== 'Plana') {
  for (let i = detras; i >= 1; i--) {
    const Ri = R * Math.pow(paso, i)
    flor(Ri, Math.pow(luzDetras, i), desenfoqueDetras * (Ri - R) + borrosaAhora * Ri, false)
  }
}
flor(R, 1, borrosaAhora * R, true)
