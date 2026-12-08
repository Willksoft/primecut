// Esfera de puntos: puntos repartidos por igual sobre una esfera que gira despacio, vista de frente; los de detrás se
// ven más pequeños y más claros. «Abrir en el tiempo» (segundo:valor) los separa hacia fuera hasta llenar el cuadro, y
// «Opacidad en el tiempo» los funde.
const fondo = ajusteColor('Fondo', '#00000000')
const color = ajusteColor('Puntos', '#8d8b88')
const cuantos = ajuste('Cuántos puntos', 520, 40, 1500, 10)
const radio = ajuste('Radio', 0.5, 0.05, 2, 0.01)
const tam = ajuste('Tamaño del punto', 1.6, 0.3, 10, 0.1)
const giro = ajuste('Giro por segundo', 0.12, -3, 3, 0.01)
const inclinacion = ajuste('Inclinación', 0.35, -1.5, 1.5, 0.01)
const abrir = enTiempo(ajusteTexto('Abrir en el tiempo', '0:1'), t, 1, 1, 'suave')
const opacidad = enTiempo(ajusteTexto('Opacidad en el tiempo', '0:1'), t, 1, 1, 'suave')
const centro = ajustePunto('Centro', 0.5, 0.5)

g.fillStyle = fondo
g.fillRect(0, 0, W, H)

const cx = centro.x * W
const cy = centro.y * H
const r = radio * H * abrir
const n = Math.round(cuantos)
const oro = Math.PI * (3 - Math.sqrt(5))
const a = t * giro
const ci = Math.cos(inclinacion)
const si = Math.sin(inclinacion)
for (let i = 0; i < n; i++) {
  // Reparto de Fibonacci: cada punto a la misma distancia de sus vecinos.
  const y = 1 - (2 * (i + 0.5)) / n
  const anillo = Math.sqrt(1 - y * y)
  const ang = i * oro + a
  const x = Math.cos(ang) * anillo
  const z = Math.sin(ang) * anillo
  // Inclinada hacia quien mira.
  const y2 = y * ci - z * si
  const z2 = y * si + z * ci
  const cerca = (z2 + 1) / 2
  g.fillStyle = rgba(color, opacidad * (0.25 + 0.75 * cerca))
  const d = tam * (0.55 + 0.45 * cerca) * (H / 540)
  g.fillRect(cx + x * r - d / 2, cy + y2 * r - d / 2, d, d)
}
