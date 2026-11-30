/**
 * «Postales de Suiza» (piezas «sz-» de model/kit-swiss.ts), en 1280×720. Los tiempos van en
 * cuadros de 30 por segundo, como se midieron en el video de referencia. Sin fotos propias se
 * ven las de ejemplo.
 */
import { wide } from './architect'
import type { Space } from './agents'
import { clamp, DRAW, hash } from './elements'
import { sample, picture } from './samples'
import { rows } from './stage'
import { pictures } from './pictures'

const W = 1280
const H = 720

const OPENING = 'mujer-parque'
const SCENES = ['lago-montana', 'calle-cafeterias', 'sendero-bosque', 'carretera-otono']

/** La foto número `i`: de las propias (la primera es la de apertura) o de las de ejemplo. */
function shot(p: Space, i: number): ImageBitmap | undefined {
  const own = p.b.title.graphic?.images ?? []
  if (own.length) {
    const rest = own.length > 1 ? own.slice(1) : own
    return picture(i < 0 ? own[0] : rest[i % rest.length])
  }
  return sample(`muestra:${i < 0 ? OPENING : SCENES[i % SCENES.length]}`)
}

/** La foto llenando el cuadro entero, acercada y corrida; el recorte lo pone quien llama. */
function full(p: Space, image: ImageBitmap | undefined, zoom: number, dx = 0, dy = 0): void {
  const { g } = p
  if (!image) {
    g.fillStyle = '#23272b'
    g.fillRect(-W / 2, -H / 2, W, H)
    return
  }
  const k = Math.max(W / image.width, H / image.height) * zoom
  const w = image.width * k
  const h = image.height * k
  g.drawImage(image, -w / 2 + dx * (w - W), -h / 2 + dy * (h - H), w, h)
}

// ---------- 1. Apertura, seis columnas y tres golpes de barras ----------

const APPEAR = [6, 11, 17, 21, 27, 32]
/** [cuadro, alto visible] medido en el video: tres golpes. */
const CLOSE: [number, number][] = [
  [71, 1], [72, 0.983], [73, 0.939], [74, 0.878], [75, 0.811], [76, 0.744], [77, 0.694], [78, 0.667], [85, 0.667], [86, 0.661], [87, 0.633], [88, 0.578],
  [89, 0.511], [90, 0.444], [91, 0.383], [92, 0.344], [93, 0.333], [100, 0.333], [101, 0.317], [102, 0.272], [103, 0.211], [104, 0.144], [105, 0.078], [106, 0],
]

function visible(frame: number): number {
  let i = 0
  while (i < CLOSE.length - 1 && frame >= CLOSE[i + 1][0]) i++
  const [at, value] = CLOSE[i]
  const next = CLOSE[i + 1]
  if (!next || frame <= at) return value
  return value + ((next[1] - value) * (frame - at)) / (next[0] - at)
}

DRAW['sz-columns'] = wide((p) => {
  const { g, t } = p
  const frame = t * 30
  const high = visible(frame) * H
  if (high <= 0.5) return
  g.save()
  g.beginPath()
  g.rect(-W / 2, -high / 2, W, high)
  g.clip()
  full(p, shot(p, -1), 1.04 + t * 0.02)
  const wide_ = W / APPEAR.length
  APPEAR.forEach((from, i) => {
    if (frame < from) return
    const x = -W / 2 + i * wide_
    g.save()
    g.beginPath()
    g.rect(x, -H / 2, wide_ + 1, H)
    g.clip()
    // Cada columna es su propia toma: se mueve a su aire.
    full(p, shot(p, i), 1.12 + (t - from / 30) * 0.03, (i - 2.5) * 0.12, (i % 2 ? 1 : -1) * (t - 1.5) * 0.04)
    g.restore()
  })
  g.restore()
})

// ---------- 2. Antetítulo y título que se descifra ----------

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
/** El título empieza 12 cuadros después que las frases y tarda 27 en quedar quieto. */
const FROM = 0.4
const TAKES = 0.9

DRAW['sz-title'] = wide((p) => {
  const { g, t, b } = p
  const [accent, soft] = b.title.graphic?.colors ?? ['#f0000c', '#cccccc']
  const [left = '', right = ''] = rows(b.second)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = soft
  g.font = '400 39px "DM Sans Variable", "DM Sans", system-ui'
  g.fillText(left, (0.363 - 0.5) * W, (0.438 - 0.5) * H)
  g.fillText(right, (0.731 - 0.5) * W, (0.438 - 0.5) * H)
  if (t < FROM) return
  const title = [...b.title.text.toUpperCase()]
  const n = title.length
  const half = Math.ceil(n / 2)
  // Cada letra cambia diez veces por segundo hasta que le toca: de los extremos al centro.
  const step = Math.floor(t * 10)
  const text = title
    .map((letter, i) => {
      const order = Math.min(i, n - 1 - i)
      if (letter === ' ' || t >= FROM + (TAKES * (order + 1)) / (half + 0.4)) return letter
      return LETTERS[Math.floor(hash(step * 31 + i * 7 + 3) * LETTERS.length) % LETTERS.length]
    })
    .join('')
  // Un título largo se encoge para caber en una línea.
  const size = Math.min(129, (129 * 12) / Math.max(1, n))
  g.font = `700 condensed ${size}px "Bahnschrift", "Arial Narrow", sans-serif`
  g.fillStyle = accent
  g.fillText(text, 0, (0.582 - 0.5) * H)
})

// ---------- 3. La franja que se abre sobre el montaje ----------

/** Cuadros (contados desde el principio del video) donde cambia el plano. */
const CUTS = [
  176, 182, 186, 189, 193, 197, 201, 204, 208, 212, 216, 219, 223, 227, 231, 234, 238, 242, 246, 249, 253, 257, 261, 265, 268, 272,
  276, 280, 283, 287, 291, 295, 298, 302, 306, 310, 313, 317, 321, 325, 328, 332, 336, 340, 343, 347, 351, 355, 358, 362, 366, 370,
  373, 377, 381, 385, 388, 392, 396, 400, 403,
]

DRAW['sz-strip'] = wide((p) => {
  const { g, t } = p
  const frame = CUTS[0] + t * 30
  // Se abre a velocidad constante y casi llena el cuadro al final.
  const high = clamp((frame - CUTS[0]) * 0.0042) * H
  if (high < 1) return
  let k = 0
  while (k < CUTS.length - 1 && frame + 0.01 >= CUTS[k + 1]) k++
  // Cada vez que una foto vuelve a salir, con otro encuadre.
  const turn = Math.floor(k / SCENES.length)
  const into = (frame - CUTS[k]) / 30
  g.save()
  g.beginPath()
  g.rect(-W / 2, -high / 2, W, high)
  g.clip()
  full(p, shot(p, k), 1.06 + (turn % 4) * 0.14 + into * 0.25, ((turn % 3) - 1) * 0.35, (((turn + k) % 3) - 1) * 0.25)
  g.restore()
})
