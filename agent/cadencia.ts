/**
 * La cadencia de un video: qué cuadros traen una imagen nueva y cuántos cuadros dura cada una. Muchos videos de 60
 * cuadros por segundo están animados a 12, 16 o 24 imágenes por segundo (cada imagen se repite 2, 3, 4 o 5 cuadros) y
 * cada escena puede llevar su ritmo. Saberlo cambia cómo se recrea: se mide cada imagen una vez (no cada segundo), las
 * claves van al empezar cada imagen y se quedan quietas hasta la siguiente, y en las transiciones se mira cada cuadro.
 * Sin dependencias: píxeles en gris con FFmpeg.
 */
import { spawnSync } from 'node:child_process'
import { UsageError } from './core.ts'
import { cropFilter, seekArgs, tool, videoInfo } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

/** Ancho al que se miran los cuadros: basta para ver un elemento que se mueve un píxel en 720. */
const ANCHO = 320
/** Lo que tiene que cambiar un píxel (de 0 a 255) para contar: el ruido de la compresión de un cuadro repetido no llega. */
const NIVEL = 6
/**
 * Parte de los píxeles que tiene que cambiar para que el cuadro sea una imagen nueva. Medido en un anuncio a 60 cuadros
 * por segundo animado a 16 y a 24: los cuadros repetidos dan 0 y las imágenes nuevas, desde 0,0024 (una esfera que
 * sube un píxel), así que 0,001 los separa con margen.
 */
const UMBRAL = 0.001
/**
 * Diferencia media (de 0 a 255) a partir de la cual un cuadro es un corte. Medido: los cortes dan 80 o más y un zum
 * rápido o un barrido, de 7 a 25 (la parte de píxeles que cambian no sirve: en un zum cambia más de la mitad). Un corte
 * entre dos planos muy parecidos puede no llegar; se ve en la hoja de cuadros.
 */
const CORTE = 35
/**
 * Lo que cuesta abrir un tramo de ritmo (en cuadros al cuadrado): separa 24 imágenes por segundo (3-2) de 16 (4-4-4-3)
 * o de 60, pero no parte el vaivén normal de 2 y 3. Una pausa larga queda como tramo propio.
 */
const TRAMO = 6
/** Cuadros que se leen de una vez (unos 20 MB en gris a 320 de ancho). */
const TANDA = 360
/** Desde cuántas imágenes seguidas de un cuadro se escriben juntas («120+1×30»). */
const RACHA = 3

export interface Imagen {
  /** Cuadro en que empieza (contando desde 0, como el número de cuadro del video). */
  cuadro: number
  segundo: number
  /** Cuántos cuadros dura. */
  cuadros: number
  /** Parte de los píxeles que cambiaron al llegar (0 a 1). */
  cambio: number
  /** Diferencia media con el cuadro anterior (0 a 255). */
  media: number
}

export interface Ritmo {
  desde: number
  hasta: number
  /** Imágenes distintas por segundo en ese tramo (lo que se anima de verdad). */
  imagenesPorSegundo: number
  /** Cuántos cuadros dura cada imagen, los primeros, p. ej. «4-4-4-3». */
  patron: string
}

export interface Cadencia {
  cuadrosPorSegundo: number
  desde: number
  hasta: number
  /** Cada imagen nueva como «cuadro+cuadros que dura», en una línea: «604+4 608+4 612+3…»; las seguidas de un cuadro, juntas: «615+1×30». */
  imagenes: string
  ritmo: Ritmo[]
  /** Cortes o cambios casi enteros (segundo y cuadro). */
  cortes: { segundo: number; cuadro: number }[]
  /** Tramos de medio segundo o más en los que no cambia nada. */
  quietos: { desde: number; hasta: number }[]
  nota: string
}

/** Lee en gris los cuadros de un tramo (del más cercano a `from` al más cercano a `to`), cada uno con su segundo exacto. */
function grayFrames(file: string, from: number, to: number, fps: number, crop: string | undefined, width: number, height: number): { times: number[]; frames: Buffer[] } {
  const size = width * height
  // Medio cuadro antes y medio después: así entran justo el cuadro más cercano a cada extremo (ver seekArgs).
  const [, seek] = seekArgs(from, fps)
  const span = to - Number(seek) + 0.5 / fps
  const out = spawnSync(
    tool('ffmpeg'),
    ['-hide_banner', '-nostdin', '-ss', seek, '-t', String(span), '-i', file, '-an', '-vf', [...cropFilter(crop), 'showinfo', `scale=${width}:${height}:flags=area`, 'format=gray'].join(','), '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'],
    { maxBuffer: 1024 * 1024 * 1024 },
  )
  if (out.error) fail('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  if (out.status !== 0) fail(`No pude leer los cuadros de ${file}: ${out.stderr.toString().trim().split('\n').slice(-2).join(' ')}`)
  // Los segundos que cuenta showinfo empiezan donde se buscó.
  const times = [...out.stderr.toString().matchAll(/pts_time:\s*(-?[\d.]+)/g)].map((m) => Number(seek) + Number(m[1]))
  const count = Math.floor(out.stdout.length / size)
  const frames = Array.from({ length: count }, (_, i) => out.stdout.subarray(i * size, (i + 1) * size))
  // showinfo puede contar algún cuadro que luego no sale: se quedan los que tienen imagen.
  return { times: times.slice(0, count), frames }
}

/** Cuánto cambia un cuadro: la parte de los píxeles que cambian más de NIVEL y la diferencia media (0 a 255). */
function changed(a: Buffer, b: Buffer): { share: number; mean: number } {
  let n = 0
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i])
    sum += d
    if (d > NIVEL) n++
  }
  return { share: n / a.length, mean: sum / a.length }
}

/**
 * Parte una lista de duraciones en tramos de ritmo parecido: el reparto que menos se aparta de la media de cada tramo,
 * pagando TRAMO por cada uno (programación dinámica, con sumas acumuladas). Devuelve [desde, hasta) de cada tramo.
 */
export function rhythmSegments(lengths: number[], penalty = TRAMO): [number, number][] {
  const n = lengths.length
  const sum = [0]
  const squares = [0]
  lengths.forEach((d, i) => {
    sum.push(sum[i] + d)
    squares.push(squares[i] + d * d)
  })
  const cost = (i: number, j: number) => squares[j] - squares[i] - (sum[j] - sum[i]) ** 2 / (j - i)
  const best = [0]
  const start = [0]
  for (let j = 1; j <= n; j++) {
    best[j] = Infinity
    for (let i = 0; i < j; i++) {
      const total = best[i] + cost(i, j) + penalty
      if (total < best[j]) {
        best[j] = total
        start[j] = i
      }
    }
  }
  const out: [number, number][] = []
  for (let j = n; j > 0; j = start[j]) out.unshift([start[j], j])
  return out
}

/**
 * Las imágenes en una línea, «cuadro+cuadros». Las que duran un cuadro y vienen seguidas (movimiento a ritmo completo)
 * van juntas, «cuadro+1×cuántas»: en un video filmado serían miles de «+1» que no dicen nada más y llenan el contexto.
 */
function imageLine(images: Imagen[]): string {
  const out: string[] = []
  for (let i = 0; i < images.length; ) {
    let end = i
    while (end < images.length && images[end].cuadros === 1) end++
    if (end - i >= RACHA) {
      out.push(`${images[i].cuadro}+1×${end - i}`)
      i = end
    } else {
      out.push(`${images[i].cuadro}+${images[i].cuadros}`)
      i++
    }
  }
  return out.join(' ')
}

/** «4-4-4-3»: lo que duran las primeras imágenes de un tramo, sin pasar de 12. */
const pattern = (lengths: number[]) => lengths.slice(0, 12).join('-') + (lengths.length > 12 ? '…' : '')

const round = (v: number, d = 3) => Math.round(v * 10 ** d) / 10 ** d

/**
 * Qué cuadros traen una imagen nueva entre `desde` y `hasta` (segundos; todo el video si no se dicen). `recorte` mira
 * solo una zona («x,y,ancho,alto» de 0 a 1), p. ej. la de un elemento que se anima a su ritmo. `umbral` es la parte de
 * los píxeles que tiene que cambiar (0,001 por defecto).
 */
export function cadence(path: string, how: { desde?: number; hasta?: number; recorte?: string; umbral?: number } = {}): Cadencia {
  const info = videoInfo(path)
  const fps = info.fotogramasPorSegundo || 30
  const last = Math.max(0, info.segundosDeImagen - 0.5 / fps)
  const from = Math.max(0, Math.min(last, how.desde ?? 0))
  const to = Math.max(from, Math.min(last, how.hasta ?? last))
  if ((to - from) * fps > 7200) fail('Como mucho 7.200 cuadros de una vez (dos minutos a 60 por segundo): pide un tramo más corto.')
  const threshold = how.umbral ?? UMBRAL
  if (!(threshold > 0 && threshold < 1)) fail('«umbral» es la parte de los píxeles que cambian, entre 0 y 1 (0,001 por defecto).')
  const parts = how.recorte?.split(',').map(Number)
  const [cw, ch] = parts?.length === 4 && parts.every(Number.isFinite) ? [parts[2], parts[3]] : [1, 1]
  const aspect = (info.ancho * cw) / Math.max(1, info.alto * ch)
  const width = Math.max(32, Math.min(ANCHO, Math.round(info.ancho * cw)))
  const height = Math.max(2, Math.round(width / aspect / 2) * 2)

  // Por tandas, para que la memoria no crezca con lo largo del tramo; cada tanda empieza en el último cuadro de la anterior.
  const times: number[] = []
  const changes: { share: number; mean: number }[] = []
  let previous: Buffer | undefined
  for (let start = from; start <= to + 1e-9; ) {
    const end = Math.min(to, start + TANDA / fps)
    const read = grayFrames(info.archivo, start, end, fps, how.recorte, width, height)
    read.frames.forEach((frame, i) => {
      const at = read.times[i] ?? start + i / fps
      if (times.length && at <= times.at(-1)! + 0.25 / fps) return
      times.push(at)
      changes.push(previous ? changed(previous, frame) : { share: 1, mean: 0 })
      previous = frame
    })
    if (end >= to) break
    start = end + 1 / fps
  }
  if (!times.length) fail('No hay cuadros en ese tramo.')

  const frameOf = (at: number) => Math.round(at * fps)
  const images: Imagen[] = []
  changes.forEach((change, i) => {
    if (i === 0 || change.share > threshold) images.push({ cuadro: frameOf(times[i]), segundo: round(times[i]), cuadros: 1, cambio: round(change.share, 4), media: round(change.mean, 1) })
    else images[images.length - 1].cuadros++
  })
  const isCut = (im: Imagen) => im !== images[0] && im.media >= CORTE

  // Escenas de corte a corte y, dentro de cada una, tramos de ritmo parecido.
  const scenes: Imagen[][] = []
  for (const image of images) {
    if (!scenes.length || isCut(image)) scenes.push([])
    scenes.at(-1)!.push(image)
  }
  const ritmo: Ritmo[] = []
  for (const scene of scenes) {
    for (const [a, b] of rhythmSegments(scene.map((im) => im.cuadros))) {
      const group = scene.slice(a, b)
      // La primera y la última imagen de lo pedido pueden estar cortadas por los extremos: no cuentan si hay otras.
      let counted = group
      if (counted.length > 2 && counted[0] === images[0]) counted = counted.slice(1)
      if (counted.length > 2 && counted.at(-1) === images.at(-1)) counted = counted.slice(0, -1)
      const frames = counted.reduce((total, im) => total + im.cuadros, 0)
      const lastImage = group.at(-1)!
      ritmo.push({
        desde: group[0].segundo,
        hasta: round((lastImage.cuadro + lastImage.cuadros) / fps),
        imagenesPorSegundo: round((counted.length / Math.max(1, frames)) * fps, 1),
        patron: pattern(group.map((im) => im.cuadros)),
      })
    }
  }

  const cortes = images.filter(isCut).map((im) => ({ segundo: im.segundo, cuadro: im.cuadro }))
  const quietos = images.filter((im) => im.cuadros / fps >= 0.5).map((im) => ({ desde: im.segundo, hasta: round((im.cuadro + im.cuadros) / fps) }))
  return {
    cuadrosPorSegundo: fps,
    desde: round(times[0]),
    hasta: round(times.at(-1)! + 1 / fps),
    imagenes: imageLine(images),
    ritmo,
    cortes,
    quietos,
    nota:
      'Cada imagen es «cuadro+cuadros que dura»; «120+1×30» son 30 imágenes seguidas de un cuadro cada una desde el cuadro 120 (ahí cambia cada cuadro). Mide cada imagen una vez (primecut_cuadros_video con «cuadros») y pon sus claves al empezarla, ' +
      'medio cuadro antes, en (cuadro − 0,5) / cuadrosPorSegundo, con la curva «mantener» (quieta hasta la siguiente; «constante» es lineal y repartiría el cambio): así cada cuadro entero cae dentro de su imagen, como en el original. ' +
      'Donde cada imagen dura 1 cuadro (transiciones, movimiento a ritmo completo), mira cada cuadro.',
  }
}
