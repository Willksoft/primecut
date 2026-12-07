// Interrogación de cristal: un «?» hinchado como un tubo de cristal (la silueta medida en «Having an idea»: un gancho
// en elipse con el remate cortado en horizontal, un tallo que acaba recto y un punto redondo), con el canto rosado, el
// centro más teñido y una franja de color que lo cruza en el tiempo. Se borra de abajo arriba con un borde suave.
// Las listas en el tiempo son «segundo:valor» separados por espacios (segundos desde que empieza la capa); entre dos, en
// línea recta. «Barrido»: dónde está la franja, en altos del signo desde lo más bajo en su dirección (0 = el pie del
// punto, 1 = lo más alto). «Borrado»: 0 nada, 1 todo.
// A medias (2026-12-07, recreaciones paradas): la silueta casi igual a la del original y los colores a pocos niveles;
// quedó sin montar en la escena 4 de «Having an idea».
const centro = ajustePunto('Centro', 0.5, 0.5)
const alto = ajuste('Alto', 0.3335, 0.05, 1, 0.0005)
const grosor = ajuste('Grosor', 1, 0.3, 2, 0.01)
const contraste = ajuste('Contraste del trazo', 0.785, 0.3, 1, 0.005)
const conPunto = ajusteSiNo('Punto', true)
const palido = ajusteColor('Cristal', '#f4f0e5')
const hondo = ajusteColor('Color del barrido', '#7083fe')
const canto = ajusteColor('Canto (derecha)', '#f2a6cf')
const cantoIzquierda = ajusteColor('Canto (izquierda)', '#b994d6')
const anchoCanto = ajuste('Ancho del canto', 0.45, 0, 0.9, 0.005)
const direccion = ajuste('Dirección del barrido', -49, -180, 180, 1)
const anchoBarrido = ajuste('Ancho del barrido', 0.19, 0.02, 1, 0.005)
const fuerza = ajuste('Fuerza del barrido', 0.685, 0, 2, 0.005)
const derecha = ajuste('Más color a la derecha', 1.5, 0, 6, 0.01)
const haciaElCentro = ajuste('Color hacia el centro', 0.25, 0, 1, 0.01)
const barrido = ajusteTexto('Barrido en el tiempo', '0:-0.3 2:1.3')
const borrado = ajusteTexto('Borrado desde abajo en el tiempo', '0:0')
const blando = ajuste('Borde del borrado', 0.15, 0.01, 1, 0.005)
// En milésimas del alto del cuadro: el borde blando del cristal, no un desenfoque de todo.
const suavidad = ajuste('Suavidad del borde', 1.2, 0, 20, 0.05)

// La forma, en altos del signo y respecto al centro del gancho (medida en el cuadro 190 del original).
const RX = 0.23564
const RY = 0.28457
const T0 = 200.38
const T1 = 343.38
const EXT = 0.09422
const L1 = 0.16196
const L2 = 0.26557
const SX = -0.02789
const SY = 0.34974
const WV = 0.16905
const CORTE = -0.06494
const LIMITE = -0.13237
const PUNTO = [-0.01971, 0.54671, 0.10384]
const ARRIBA = -0.35094
const ABAJO = 0.65055

function lista(texto) {
  return texto.split(' ').filter((p) => p.indexOf(':') > 0).map((p) => p.split(':').map((v) => Number(v))).filter((c) => c[0] - c[0] === 0 && c[1] - c[1] === 0)
}
function enTiempo(claves, s, defecto) {
  if (!claves.length) return defecto
  if (s <= claves[0][0]) return claves[0][1]
  for (let i = 1; i < claves.length; i++) {
    if (s <= claves[i][0]) {
      const a = claves[i - 1]
      const b = claves[i]
      return a[1] + ((b[1] - a[1]) * (s - a[0])) / Math.max(b[0] - a[0], 1e-6)
    }
  }
  return claves[claves.length - 1][1]
}

const G = alto * H
const cx = centro.x * W
const cy = centro.y * H
const pos = enTiempo(lista(barrido), t, -0.3)
const quita = enTiempo(lista(borrado), t, 0)

// El eje del gancho y el tallo, en altos del signo.
function eje() {
  const pts = []
  const a0 = (T0 * Math.PI) / 180
  const a1 = (T1 * Math.PI) / 180
  const tangente = (a) => {
    const tx = -RX * Math.sin(a)
    const ty = RY * Math.cos(a)
    const n = Math.max(1e-6, Math.sqrt(tx * tx + ty * ty))
    return [tx / n, ty / n]
  }
  const t0 = tangente(a0)
  const p0 = [RX * Math.cos(a0), RY * Math.sin(a0)]
  for (let k = 0; k < 6; k++) pts.push([p0[0] - t0[0] * EXT * (1 - k / 6), p0[1] - t0[1] * EXT * (1 - k / 6)])
  for (let i = 0; i < 80; i++) {
    const a = a0 + ((a1 - a0) * i) / 79
    pts.push([RX * Math.cos(a), RY * Math.sin(a)])
  }
  const q0 = pts[pts.length - 1]
  const t1 = tangente(a1)
  const q1 = [q0[0] + t1[0] * L1, q0[1] + t1[1] * L1]
  const q2 = [SX, SY - L2]
  for (let i = 1; i < 60; i++) {
    const s = i / 59
    const u = 1 - s
    const k0 = u * u * u
    const k1 = 3 * u * u * s
    const k2 = 3 * u * s * s
    const k3 = s * s * s
    pts.push([k0 * q0[0] + k1 * q1[0] + k2 * q2[0] + k3 * SX, k0 * q0[1] + k1 * q1[1] + k2 * q2[1] + k3 * SY])
  }
  return pts
}

const PTS = eje()
// Dirección y medio grueso de cada punto: grueso en lo vertical y fino en lo horizontal, como en una letra.
const LADOS = PTS.map((p, i) => {
  const a = PTS[Math.max(0, i - 1)]
  const b = PTS[Math.min(PTS.length - 1, i + 1)]
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const n = Math.max(1e-9, Math.sqrt(dx * dx + dy * dy))
  const w = (WV * contraste + (WV - WV * contraste) * Math.abs(dy / n)) * grosor
  return [-dy / n, dx / n, w / 2]
})

// El color de dentro según por dónde pasa la franja: un degradado en la dirección del barrido. `u` se mide desde lo
// más bajo del signo en esa dirección (el pie del punto).
const ang = (direccion * Math.PI) / 180
const dir = [Math.sin(ang), -Math.cos(ang)]
const desde = PUNTO[0] * dir[0] + PUNTO[1] * dir[1] - PUNTO[2]
const franja = (u) => Math.exp(-0.5 * Math.pow((u - pos) / anchoBarrido, 2))
const cantoMedio = mezclarColor(cantoIzquierda, canto, 0.5)
function relleno(k, canto01) {
  // El filo de fuera: violeta a la izquierda y rosa a la derecha.
  if (canto01 >= 0.999) {
    const gr = g.createLinearGradient(cx - 0.25 * G, 0, cx + 0.25 * G, 0)
    gr.addColorStop(0, cantoIzquierda)
    gr.addColorStop(1, canto)
    return gr
  }
  const a = [cx + dir[0] * G * desde, cy + dir[1] * G * desde]
  const b = [cx + dir[0] * G * (desde + 1.2), cy + dir[1] * G * (desde + 1.2)]
  const gr = g.createLinearGradient(a[0], a[1], b[0], b[1])
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 1.2
    const nucleo = mezclarColor(palido, hondo, Math.min(1.2, fuerza * franja(u)) * k)
    gr.addColorStop(i / 16, mezclarColor(nucleo, cantoMedio, canto01))
  }
  return gr
}
// A la derecha el cristal se tiñe más (es donde el tubo es más hondo): encima, el color del barrido de izquierda a
// derecha con la fuerza de la franja donde está ese lado (a media altura del gancho).
const uDerecha = 0.215 * dir[0] - 0.01 * dir[1] - desde
function masALaDerecha(k) {
  // Lo que falta para llegar a (fuerza + derecha · x) de color, sobre lo que ya puso la banda.
  const b = franja(uDerecha)
  const ya = Math.min(0.95, Math.min(1.2, fuerza * b) * k)
  const gr = g.createLinearGradient(cx, 0, cx + 0.3 * G, 0)
  for (let i = 0; i <= 4; i++) {
    const x = (i / 4) * 0.3
    gr.addColorStop(i / 4, rgba(hondo, Math.min(0.97, (derecha * x * b * k) / (1 - ya))))
  }
  return gr
}

function banda(f, dx, dy) {
  g.beginPath()
  for (let i = 0; i < PTS.length; i++) {
    const p = PTS[i]
    const l = LADOS[i]
    const x = cx + (p[0] + l[0] * l[2] * f) * G + dx
    const y = cy + (p[1] + l[1] * l[2] * f) * G + dy
    if (i === 0) g.moveTo(x, y)
    else g.lineTo(x, y)
  }
  for (let i = PTS.length - 1; i >= 0; i--) {
    const p = PTS[i]
    const l = LADOS[i]
    g.lineTo(cx + (p[0] - l[0] * l[2] * f) * G + dx, cy + (p[1] - l[1] * l[2] * f) * G + dy)
  }
  g.closePath()
}

if (G > 1 && quita < 1) {
  const N = 9
  g.save()
  // El remate del gancho se corta en horizontal: nada por debajo del corte a la izquierda del tallo.
  g.beginPath()
  g.rect(0, 0, cx + LIMITE * G, cy + CORTE * G)
  g.rect(cx + LIMITE * G, 0, W, H)
  g.clip()
  for (let k = 0; k < N; k++) {
    const f = 1 - k / N
    const dentro = 1 - f
    const conCanto = 1 - Math.min(1, dentro / Math.max(1e-3, anchoCanto))
    const tinte = (1 - haciaElCentro) + haciaElCentro * Math.min(1, dentro / 0.6)
    g.fillStyle = relleno(tinte, conCanto)
    desenfoque(k === 0 ? suavidad : Math.max(suavidad, (WV * G * 0.5) / N))
    banda(f, 0, 0)
    g.fill()
    if (k > 0 && derecha > 0) {
      g.fillStyle = masALaDerecha(tinte * (1 - conCanto))
      g.fill()
    }
  }
  g.restore()
  if (conPunto) {
    const px = cx + PUNTO[0] * G
    const py = cy + PUNTO[1] * G
    for (let k = 0; k < N; k++) {
      const f = 1 - k / N
      const dentro = 1 - f
      const conCanto = 1 - Math.min(1, dentro / Math.max(1e-3, anchoCanto))
      const tinte = (1 - haciaElCentro) + haciaElCentro * Math.min(1, dentro / 0.6)
      g.fillStyle = relleno(tinte, conCanto)
      desenfoque(k === 0 ? suavidad : Math.max(suavidad, (PUNTO[2] * G) / N))
      g.beginPath()
      g.arc(px, py, PUNTO[2] * G * f * grosor, 0, Math.PI * 2)
      g.fill()
    }
  }
  if (quita > 0) {
    // Se borra de abajo arriba: por debajo del frente no queda nada y encima, un borde suave.
    desenfoque(0)
    const pie = cy + ABAJO * G
    const cima = cy + ARRIBA * G
    const frente = pie + blando * G - (pie - cima + 2 * blando * G) * quita
    g.globalCompositeOperation = 'destination-out'
    const gr = g.createLinearGradient(0, frente - blando * G, 0, frente)
    gr.addColorStop(0, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(0,0,0,1)')
    g.fillStyle = gr
    g.fillRect(0, frente - blando * G, W, H - frente + blando * G)
    g.globalCompositeOperation = 'source-over'
  }
}
