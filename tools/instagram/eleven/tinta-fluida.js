// Tinta fluida: manchas de color estiradas que se mueven despacio sobre un fondo claro, como tinta en agua (los fondos de
// los anuncios de ElevenLabs). Colores: el fondo, la tinta oscura, la intermedia y un brillo. Con «Caja» se dibuja solo
// dentro de un rectángulo redondeado en el centro (una tarjeta o una ventana con la tinta dentro).
const fondo = ajusteColor('Fondo', '#d9dee8')
const tinta = ajusteColor('Tinta', '#1f2f63')
const media = ajusteColor('Tinta media', '#7f8fbf')
const luz = ajusteColor('Brillo', '#f4f2f5')
const angulo = ajuste('Ángulo de las vetas', -35, -180, 180, 1)
const estirado = ajuste('Estirado', 2.6, 1, 6, 0.1)
const velocidad = ajuste('Velocidad', 0.05, 0, 0.5, 0.01)
const deriva = ajuste('Deriva', 0.08, 0, 0.5, 0.01)
const centro = ajustePunto('Centro de la tinta', 0.3, 0.55)
const fuerza = ajuste('Cantidad de tinta', 1, 0, 2, 0.05)
const suavidad = ajuste('Suavidad', 40, 0, 120, 1)
const cajaAncho = ajuste('Caja: ancho (0 = todo el cuadro)', 0, 0, 1.8, 0.001)
const cajaAlto = ajuste('Caja: alto', 0.5, 0.01, 1.2, 0.001)
const radio = ajuste('Caja: esquinas', 0.012, 0, 0.6, 0.001)

// La zona donde va la tinta: el cuadro entero o la caja del centro.
const enCaja = cajaAncho > 0
const bw = enCaja ? cajaAncho * H : W
const bh = enCaja ? cajaAlto * H : H
const bx = enCaja ? (W - bw) / 2 : 0
const by = enCaja ? (H - bh) / 2 : 0
if (enCaja) {
  g.save()
  g.beginPath()
  g.roundRect(bx, by, bw, bh, radio * H)
  g.clip()
}

g.fillStyle = fondo
g.fillRect(bx, by, bw, bh)

const a = (angulo * Math.PI) / 180
const ux = Math.cos(a)
const uy = Math.sin(a)
const L = Math.max(bw, bh)
const v = t * velocidad
desenfoque(suavidad * (L / Math.max(W, H)))
// Vetas: elipses estiradas a lo largo del ángulo, unas oscuras y otras medias, que se deslizan y respiran.
const vetas = [
  [0, 0, 0.55, tinta, 0.95],
  [-0.18, 0.1, 0.42, media, 0.8],
  [0.2, -0.12, 0.38, tinta, 0.7],
  [0.32, 0.22, 0.5, media, 0.65],
  [-0.35, -0.2, 0.34, media, 0.6],
  [0.05, 0.3, 0.28, tinta, 0.55],
  [0.45, -0.3, 0.45, luz, 0.85],
  [-0.4, 0.38, 0.4, luz, 0.75],
]
for (let i = 0; i < vetas.length; i++) {
  const [ox, oy, r, c, alfa] = vetas[i]
  const fx = Math.sin(v * 6.283 + i * 1.7) * deriva
  const fy = Math.cos(v * 5.1 + i * 2.3) * deriva
  const cx = bx + (centro.x + ox * 0.9 + fx + ux * Math.sin(v * 3 + i) * deriva) * bw
  const cy = by + (centro.y + oy * 0.9 + fy + uy * Math.sin(v * 3 + i) * deriva) * bh
  const rr = r * L * (0.9 + 0.12 * Math.sin(v * 4 + i * 0.9))
  g.save()
  g.translate(cx, cy)
  g.rotate(a + Math.sin(v * 2 + i) * 0.12)
  g.scale(estirado, 1)
  const k = c === luz ? alfa : Math.min(1, alfa * fuerza)
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, rr / estirado)
  grad.addColorStop(0, rgba(c, k))
  grad.addColorStop(0.55, rgba(c, k * 0.45))
  grad.addColorStop(1, rgba(c, 0))
  g.fillStyle = grad
  g.beginPath()
  g.arc(0, 0, rr / estirado, 0, Math.PI * 2)
  g.fill()
  g.restore()
}
desenfoque(0)
if (enCaja) g.restore()
