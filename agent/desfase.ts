/**
 * Cuánto está corrido lo tuyo frente al original en una zona, como el «seguimiento» de After Effects pero de una vez:
 * correlación de los gradientes de las dos imágenes (los bordes de letras y formas; el fondo liso no cuenta). Devuelve
 * lo que hay que mover lo tuyo para que caiga encima del original, a subpíxel, y el parecido en el mejor sitio (1 = el
 * mismo dibujo solo corrido; cerca de 0 = no se parecen y el número no vale).
 *
 * Se probó antes la correlación de fase pura: en una palabra pequeña del video el ruido de la compresión pesaba tanto
 * como las letras y el pico se quedaba en 0,03. Con gradientes no se blanquea el espectro y el ruido no manda.
 */

/** Transformada de Fourier compleja en su sitio (radix 2). `n` es potencia de dos; `inversa` divide por n. */
function fft(re: Float64Array, im: Float64Array, inversa: boolean): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let largo = 2; largo <= n; largo <<= 1) {
    const angulo = ((inversa ? 2 : -2) * Math.PI) / largo
    const wr = Math.cos(angulo)
    const wi = Math.sin(angulo)
    for (let i = 0; i < n; i += largo) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < largo / 2; k++) {
        const a = i + k
        const b = a + largo / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        ;[cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]
      }
    }
  }
  if (!inversa) return
  for (let i = 0; i < n; i++) {
    re[i] /= n
    im[i] /= n
  }
}

/** La de dos dimensiones de una imagen n×n guardada por filas: primero cada fila y luego cada columna. */
function fft2(re: Float64Array, im: Float64Array, n: number, inversa: boolean): void {
  const fr = new Float64Array(n)
  const fi = new Float64Array(n)
  for (let pasada = 0; pasada < 2; pasada++) {
    for (let k = 0; k < n; k++) {
      // En la primera pasada, la fila k; en la segunda, la columna k.
      const at = (i: number) => (pasada === 0 ? k * n + i : i * n + k)
      for (let i = 0; i < n; i++) {
        fr[i] = re[at(i)]
        fi[i] = im[at(i)]
      }
      fft(fr, fi, inversa)
      for (let i = 0; i < n; i++) {
        re[at(i)] = fr[i]
        im[at(i)] = fi[i]
      }
    }
  }
}

export interface Desfase {
  /** Lo que hay que sumar a lo tuyo, en píxeles de las imágenes dadas (x a la derecha, y hacia abajo). */
  dx: number
  dy: number
  /** Parecido de los bordes en el mejor sitio, de 0 a 1. */
  pico: number
}

/**
 * Lo que hay que mover `mia` para que caiga encima de `original` (las dos de `ancho`×`alto` en gris, por filas), sin
 * pasar de un cuarto de la zona. Sin dibujo (casi lisa) no hay nada que medir y devuelve undefined.
 */
export function desfase(original: ArrayLike<number>, mia: ArrayLike<number>, ancho: number, alto = ancho): Desfase | undefined {
  if (ancho < 8 || alto < 8 || original.length < ancho * alto || mia.length < ancho * alto) throw new Error('desfase: hacen falta dos imágenes de al menos 8×8.')
  // Lado de la transformada: potencia de dos con sitio para correr un cuarto sin dar la vuelta.
  let n = 8
  while (n < Math.max(ancho, alto) * 1.25) n <<= 1
  const hann = (largo: number) => new Float64Array(largo).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / largo))
  const vx = hann(ancho)
  const vy = hann(alto)
  // Gradiente como número complejo (horizontal + i·vertical), con ventana para que el borde de la zona no cuente.
  const preparar = (img: ArrayLike<number>) => {
    const re = new Float64Array(n * n)
    const im = new Float64Array(n * n)
    let energia = 0
    for (let y = 1; y < alto - 1; y++)
      for (let x = 1; x < ancho - 1; x++) {
        const v = vx[x] * vy[y]
        const gx = (img[y * ancho + x + 1] - img[y * ancho + x - 1]) * v
        const gy = (img[(y + 1) * ancho + x] - img[(y - 1) * ancho + x]) * v
        re[y * n + x] = gx
        im[y * n + x] = gy
        energia += gx * gx + gy * gy
      }
    return { re, im, energia }
  }
  const a = preparar(original)
  const b = preparar(mia)
  // Menos de un nivel de gris de borde medio: no hay dibujo.
  const minimo = (ancho - 2) * (alto - 2) * 0.25
  if (a.energia < minimo || b.energia < minimo) return undefined
  fft2(a.re, a.im, n, false)
  fft2(b.re, b.im, n, false)
  // Correlación: A · conj(B). La parte real, vuelta al espacio, suma la de los dos gradientes.
  for (let i = 0; i < n * n; i++) {
    const r = a.re[i] * b.re[i] + a.im[i] * b.im[i]
    const m = a.im[i] * b.re[i] - a.re[i] * b.im[i]
    a.re[i] = r
    a.im[i] = m
  }
  fft2(a.re, a.im, n, true)
  const norma = Math.sqrt(a.energia * b.energia) || 1
  const c = (x: number, y: number) => a.re[((y + n) % n) * n + ((x + n) % n)] / norma
  const rx = Math.floor(ancho / 4)
  const ry = Math.floor(alto / 4)
  let mejor = { x: 0, y: 0, v: -Infinity }
  for (let y = -ry; y <= ry; y++)
    for (let x = -rx; x <= rx; x++) {
      const v = c(x, y)
      if (v > mejor.v) mejor = { x, y, v }
    }
  // Subpíxel: la parábola por el pico y sus dos vecinos en cada eje.
  const fino = (antes: number, pico: number, despues: number) => {
    const d = antes - 2 * pico + despues
    return d < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (antes - despues)) / d)) : 0
  }
  const { x, y, v } = mejor
  return {
    dx: x + fino(c(x - 1, y), v, c(x + 1, y)),
    dy: y + fino(c(x, y - 1), v, c(x, y + 1)),
    pico: Math.max(0, Math.min(1, v)),
  }
}
