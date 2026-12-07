// Brillos en las esquinas: una luz suave y elíptica pegada a cada esquina del cuadro, como el aura de un fondo claro.
// Cada esquina tiene su color. «Fuerza» es la opacidad en la esquina misma; «Ancho» y «Alto», hasta dónde entra (en
// altos del cuadro, donde baja a un 37 %). Medido en el original: manchas gaussianas de 330 × 230 px en 1080 × 1920.
// «Vaivén» la hace respirar (0 = quieta), cada esquina un poco desfasada.
const colores = [
  ajusteColor('Arriba a la izquierda', '#e88fc6'),
  ajusteColor('Arriba a la derecha', '#e092d8'),
  ajusteColor('Abajo a la izquierda', '#e88cd2'),
  ajusteColor('Abajo a la derecha', '#d49ad2'),
]
const fuerza = ajuste('Fuerza', 0.35, 0, 1, 0.01)
const ancho = ajuste('Ancho', 0.172, 0.01, 1, 0.001)
const alto = ajuste('Alto', 0.12, 0.01, 1, 0.001)
const vaiven = ajuste('Vaivén', 0, 0, 1, 0.01)
const ritmo = ajuste('Ritmo (veces por segundo)', 0.25, 0, 3, 0.01)

const esquinas = [[0, 0], [W, 0], [0, H], [W, H]]
// Hasta 2,2 veces el ancho la luz ya no se ve (queda un 0,8 %).
const LEJOS = 2.2
for (let i = 0; i < 4; i++) {
  const a = fuerza * (1 - vaiven * 0.5 + vaiven * 0.5 * Math.sin((t * ritmo + i * 0.25) * Math.PI * 2))
  if (a <= 0) continue
  g.save()
  g.translate(esquinas[i][0], esquinas[i][1])
  g.scale(ancho * H, alto * H)
  const luz = g.createRadialGradient(0, 0, 0, 0, 0, LEJOS)
  for (let k = 0; k <= 10; k++) luz.addColorStop(k / 10, rgba(colores[i], a * Math.exp(-Math.pow((LEJOS * k) / 10, 2))))
  g.fillStyle = luz
  g.fillRect(-LEJOS, -LEJOS, 2 * LEJOS, 2 * LEJOS)
  g.restore()
}
