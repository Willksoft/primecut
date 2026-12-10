# Creating your own piece: examples

## Example 1 · particles with depth

```js
// Each particle has its own depth: the ones in front are bigger and faster.
const cuantas = ajuste('Partículas', 120, 20, 220, 1)
const tamano = ajuste('Tamaño de las partículas', 5, 1, 16, 0.5)
const velocidad = ajuste('Velocidad del giro', 0.7, 0, 2, 0.05)
const tinte = ajusteColor('Color de las partículas', color)
const halo = ajusteSiNo('Halo alrededor', true)
for (let i = 0; i < cuantas; i++) {
  const hondo = azar(i + 3)
  const giro = t * (0.2 + hondo * velocidad) + i
  const radio = 60 + hondo * 520
  const x = W * 0.5 + Math.cos(giro) * radio
  const y = H * 0.5 + Math.sin(giro) * radio * 0.55
  const grande = 1 + hondo * tamano
  if (halo) brillo(x, y, grande * 8, tinte, 0.12 + hondo * 0.4)
  circulo(x, y, grande, tinte, rgba('#ffffff', 0.35 + hondo * 0.4))
}
```

## Example 2 · gradient flowing inside a sphere

```js
const centro = ajustePunto('Centro', 0.5, 0.5)
const cx = W * centro.x
const cy = H * centro.y
const tamano = ajuste('Tamaño de la esfera', 190, 60, 340, 1)
const latido = ajuste('Latido', 10, 0, 40, 1)
const tinte = ajusteColor('Color de la esfera', color)
const r = tamano + latido * Math.sin(t * 1.6)
// The light inside goes around: the gradient looks like it flows.
const hx = cx + Math.cos(t * 1.2) * r * 0.35
const hy = cy + Math.sin(t * 1.2) * r * 0.35
const gradiente = g.createRadialGradient(hx, hy, 0, cx, cy, r)
gradiente.addColorStop(0, mezclarColor(colores[1] || '#ffffff', tinte, 0.25))
gradiente.addColorStop(0.45, tinte)
gradiente.addColorStop(1, mezclarColor(tinte, colores[2] || '#111312', 0.8))
g.fillStyle = gradiente
g.beginPath()
g.arc(cx, cy, r, 0, Math.PI * 2)
g.fill()
// A halo that breathes on the outside.
brillo(cx, cy, r * 1.7, tinte, 0.16 + 0.06 * Math.sin(t * 2))
```

## Example 3 · interface card with typewriter text

```js
const anchoMax = ajuste('Ancho máximo', 760, 320, 1000, 10)
const ancho = Math.min(W * 0.8, anchoMax)
const alto = ajuste('Alto de la tarjeta', 210, 120, 340, 5)
const x = (W - ancho) / 2
const y = (H - alto) / 2
const radio = ajuste('Esquinas', 34, 0, 80, 1)
const letraBase = ajuste('Tamaño de letra', 34, 14, 60, 1)
const velocidad = ajuste('Velocidad de escritura', 2.4, 0.5, 8, 0.1)
const fondo = ajusteColor('Fondo de la tarjeta', '#14161c')
const acento = ajusteColor('Color del icono', color)
const entra = suave(fase(t, 0.1, 0.5))
g.globalAlpha = entra
sombra('#000000', 40, 0, 16)
caja(x, y, ancho, alto, radio, fondo)
sombra('#000000', 0, 0, 0)
caja(x + 28, y + 28, 54, 54, 16, acento)
const visibles = Math.floor(texto.length * suave(fase(t, 0.45, 1.3)))
const escrito = texto.slice(0, visibles) + (Math.floor(t * velocidad) % 2 === 0 ? '|' : '')
// escribir centers the text on x: it is centered in the gap the icon leaves.
// The font shrinks if the whole sentence does not fit (in 9:16 the card is narrow).
const hueco = ancho - 132
const letra = Math.min(letraBase, letraBase * hueco / Math.max(1, medirTexto(texto + '|', letraBase, 700)))
escribir(escrito, x + 104 + hueco / 2, y + 60, letra, '#ffffff', 700)
escribir(segundo, x + ancho / 2, y + 150, 22, '#a9b0c0', 500)
```

If this is not enough (for example, warping the video underneath or generating sound), say so and note `FALTA: …` in the `LEEME` (the README); do not paste cutouts of the video.
