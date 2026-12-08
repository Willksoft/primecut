// Rejilla de cuadros redondeados: celdas con las esquinas muy redondas y un hueco fino entre ellas, más pequeñas en el
// centro y más grandes hacia los bordes con «Lente» mayor que 1 (al revés por debajo de 1), sobre un fondo claro. Con\n// «Hueco» 0 las celdas comparten las líneas y quedan las esquinas redondeadas en los cruces. Se acerca con «Zoom».
const fondo = ajusteColor('Fondo', '#f2f0ed')
const trazo = ajusteColor('Línea', '#d3d0cb')
const grosor = ajuste('Grosor', 1.6, 0.5, 6, 0.1)
const celda = ajuste('Celda', 0.16, 0.04, 0.6, 0.005)
const lente = ajuste('Lente', 1.25, 0.3, 2.5, 0.01)
const hueco = ajuste('Hueco', 0.07, 0, 0.4, 0.005)
const esquinas = ajuste('Esquinas', 0.32, 0, 0.5, 0.01)
const zoom = enTiempo(ajusteTexto('Zoom en el tiempo', '0:1'), t, 1, 1, 'suave')
const centro = ajustePunto('Centro', 0.5, 0.5)
const opacidadLineas = ajuste('Opacidad de las líneas', 1, 0, 1, 0.01)

g.fillStyle = fondo
g.fillRect(0, 0, W, H)

const cx = centro.x * W
const cy = centro.y * H
const paso = celda * H * zoom
// De la coordenada de la rejilla (en celdas, 0 en el centro) a píxeles: las de fuera se separan más.
const lejos = (s) => Math.sign(s) * Math.pow(Math.abs(s), lente) * paso
const n = Math.ceil(Math.max(W, H) / Math.max(4, paso)) + 2
g.strokeStyle = rgba(trazo, opacidadLineas)
g.lineWidth = grosor
for (let i = -n; i <= n; i++) {
  const x0 = cx + lejos(i - 0.5 + hueco / 2)
  const x1 = cx + lejos(i + 0.5 - hueco / 2)
  if (x1 < -20 || x0 > W + 20) continue
  for (let j = -n; j <= n; j++) {
    const y0 = cy + lejos(j - 0.5 + hueco / 2)
    const y1 = cy + lejos(j + 0.5 - hueco / 2)
    if (y1 < -20 || y0 > H + 20) continue
    const w = x1 - x0
    const h = y1 - y0
    const r = Math.min(w, h) * esquinas
    g.beginPath()
    g.roundRect(x0, y0, w, h, r)
    g.stroke()
  }
}
