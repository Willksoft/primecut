/**
 * La forma «inflada» de una silueta, para que un material envuelva cada letra y cada figura en vez de
 * pintarse sobre el rectángulo que las rodea. Se resuelve una membrana (como un globo sobre el contorno):
 * en un círculo sale exactamente una esfera; en el trazo de una letra, un tubo.
 */

/** Ancho de la rejilla donde se calcula: basta para las letras y tarda poco. */
const GRID = 256

/**
 * Para cada punto, hacia dónde «mira» la superficie (rojo y verde, de -1 a 1 puestos en 0..255; el
 * centro de cada pieza es 128, 128 y su borde llega a los extremos) y su altura (azul).
 * `alpha`: la silueta, `width` × `height`.
 */
export function inflate(alpha: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray<ArrayBuffer> {
  const size = width * height
  const inside = new Uint8Array(size)
  for (let i = 0; i < size; i++) inside[i] = alpha[i] > 110 ? 1 : 0

  // Cada letra o figura suelta es una pieza aparte, con su propia altura.
  const piece = new Int32Array(size)
  const stack = new Int32Array(size)
  let pieces = 0
  for (let start = 0; start < size; start++) {
    if (!inside[start] || piece[start]) continue
    pieces++
    let top = 0
    stack[top++] = start
    piece[start] = pieces
    while (top) {
      const at = stack[--top]
      const x = at % width
      for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (next < 0 || next >= size || !inside[next] || piece[next]) continue
        piece[next] = pieces
        stack[top++] = next
      }
    }
  }

  // La membrana: cada punto de dentro es la media de sus vecinos más un empuje; fuera vale cero.
  const heights = new Float32Array(size)
  const cells: number[] = []
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) if (inside[y * width + x]) cells.push(y * width + x)
  // Un primer valor aproximado desde la distancia al borde: así converge en pocas vueltas.
  const far = new Float32Array(size)
  for (const i of cells) far[i] = Math.min(far[i - 1], far[i - width]) + 1
  for (let n = cells.length - 1; n >= 0; n--) {
    const i = cells[n]
    far[i] = Math.min(far[i], far[i + 1] + 1, far[i + width] + 1)
  }
  for (const i of cells) heights[i] = far[i] * far[i] * 0.5
  const push = 1.86
  for (let round = 0; round < 90; round++)
    for (const i of cells) {
      const next = (heights[i - 1] + heights[i + 1] + heights[i - width] + heights[i + width] + 1) / 4
      heights[i] += (next - heights[i]) * push
    }

  const peak = new Float32Array(pieces + 1)
  for (const i of cells) if (heights[i] > peak[piece[i]]) peak[piece[i]] = heights[i]

  const out = new Uint8ClampedArray(size * 4)
  for (let i = 0; i < size; i++) out.set([128, 128, 0, 255], i * 4)
  const filled = new Uint8Array(size)
  for (const i of cells) {
    const root = Math.sqrt(Math.max(1e-6, peak[piece[i]]))
    // La pendiente de la membrana, hacia fuera; en un círculo es justo el radio entre el radio total.
    const gx = (heights[i - 1] - heights[i + 1]) / 2 / root
    const gy = (heights[i - width] - heights[i + width]) / 2 / root
    out[i * 4] = 128 + gx * 127
    out[i * 4 + 1] = 128 + gy * 127
    out[i * 4 + 2] = Math.sqrt(Math.max(0, heights[i]) / Math.max(1e-6, peak[piece[i]])) * 255
    filled[i] = 1
  }
  // Se suaviza entre vecinos de dentro: sin esto, junto a los huecos de las letras salen puntos.
  for (let pass = 0; pass < 3; pass++) {
    const before = out.slice()
    for (const i of cells)
      for (let c = 0; c < 2; c++) {
        let [sum, count] = [before[i * 4 + c] * 2, 2]
        for (const n of [i - 1, i + 1, i - width, i + width])
          if (filled[n]) {
            sum += before[n * 4 + c]
            count++
          }
        out[i * 4 + c] = sum / count
      }
  }
  // El borde suavizado queda justo fuera: toma el valor de al lado para no dejar un hilo.
  for (let pass = 0; pass < 2; pass++) {
    const add: [number, number][] = []
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x
        if (filled[i]) continue
        const from = [i - 1, i + 1, i - width, i + width].find((n) => filled[n])
        if (from !== undefined) add.push([i, from])
      }
    for (const [to, from] of add) {
      out.copyWithin(to * 4, from * 4, from * 4 + 3)
      filled[to] = 1
    }
  }
  return out
}

let last: { key: string; made: ImageData } | undefined

/** La forma inflada de un lienzo con la silueta, a la medida de la rejilla. Se recuerda la última. */
export function fieldOf(mask: OffscreenCanvas): ImageData {
  const width = Math.min(GRID, mask.width)
  const height = Math.max(4, Math.round((mask.height * width) / mask.width))
  const small = new OffscreenCanvas(width, height)
  const g = small.getContext('2d', { willReadFrequently: true })!
  g.drawImage(mask, 0, 0, width, height)
  const data = g.getImageData(0, 0, width, height).data
  const alpha = new Uint8ClampedArray(width * height)
  let hash = 2166136261
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = data[i * 4 + 3]
    hash = Math.imul(hash ^ (alpha[i] >> 5), 16777619)
  }
  const key = `${width}x${height}:${hash}`
  if (last?.key !== key) last = { key, made: new ImageData(inflate(alpha, width, height), width, height) }
  return last.made
}
