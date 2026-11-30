/**
 * Plantillas: un montaje ya hecho que se rellena con los videos y fotos del usuario.
 * Sale como clips y capas normales del timeline, así todo se puede retocar después.
 */
import { cellLook } from './compose.ts'
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import { gap } from './gaps.ts'
import { newClip, speedOf, type Clip } from './timeline.ts'
import { styled, TITLE, type Title } from './title.ts'

export interface Material {
  id: string
  duration: number
  width: number
  height: number
  image: boolean
}

export interface Postcards {
  /** Videos y fotos: el primero abre; los demás van en las columnas y en el montaje. */
  shots: Material[]
  /** Una persona u objeto ya recortado (PNG con huecos), para ponerlo delante de las columnas. */
  cutout?: Material
  music?: Material
  left: string
  right: string
  title: string
  color: string
}

/** Todo va en cuadros de 30 por segundo. */
const f = (frames: number) => frames / 30
const OPENING = 107
const APPEAR = [6, 11, 17, 21, 27, 32]
const MONTAGE = 176
const END = 407
/** Dónde se corta el montaje: un plano cada 0,125 s, más o menos. */
const CUTS = [
  176, 182, 186, 189, 193, 197, 201, 204, 208, 212, 216, 219, 223, 227, 231, 234, 238, 242, 246, 249, 253, 257, 261, 265, 268, 272,
  276, 280, 283, 287, 291, 295, 298, 302, 306, 310, 313, 317, 321, 325, 328, 332, 336, 340, 343, 347, 351, 355, 358, 362, 366, 370,
  373, 377, 381, 385, 388, 392, 396, 400, 403, 407,
]
export const POSTCARDS_SECONDS = f(END)
/** Un clip de video no va más despacio que esto. */
const SLOWEST = 0.1

/** Un trozo que dura `seconds`; si el video es más corto, va más despacio para llenarlos. */
function take(material: Material, seconds: number, offset = 0): Clip {
  const clip = { ...newClip(material.id, 3600), muted: true }
  if (material.image) return { ...clip, from: 0, to: seconds }
  // Con un margen: que un decimal de menos no lo ponga a 0,9999×.
  if (material.duration >= seconds - 0.002) {
    const room = material.duration - seconds
    const from = room > 0.001 ? offset % room : 0
    return { ...clip, from, to: Math.min(material.duration, from + seconds) }
  }
  return { ...clip, from: 0, to: material.duration, speed: Math.max(SLOWEST, material.duration / seconds) }
}

/** Lo que de verdad ocupa: un video cortísimo no llega aunque vaya al mínimo. */
const lasts = (clip: Clip) => (clip.to - clip.from) / speedOf(clip)

/**
 * «Postales»: una toma de apertura, seis columnas que entran de una en una, barras que
 * se cierran en tres golpes, el título que se descifra y una franja que se abre sobre
 * un montaje al ritmo.
 */
export function postcards(input: Postcards): { clips: Clip[]; items: Item[] } {
  const [opening, ...others] = input.shots
  const rest = others.length ? others : [opening]
  const sound = input.music !== undefined
  const filled = (clip: Clip): Clip => ({ ...clip, look: { fill: true } })
  const on = (clip: Clip, at: number, lane: number): Item => ({ ...clip, at, lane })

  // ---- pista principal ----
  const first = filled(take(opening, f(OPENING)))
  const clips: Clip[] = [{ ...first, muted: sound }]
  const short = f(OPENING) - lasts(first)
  clips.push(gap(f(MONTAGE - OPENING) + Math.max(0, short)))
  for (let k = 0; k + 1 < CUTS.length; k++) {
    const material = rest[k % rest.length]
    const seconds = f(CUTS[k + 1] - CUTS[k])
    // Cada vez que le toca otra vez, un trozo más adelante.
    const shot = filled(take(material, seconds, Math.floor(k / rest.length) * 0.9))
    clips.push(shot)
    if (seconds - lasts(shot) > 0.002) clips.push(gap(seconds - lasts(shot)))
  }

  // ---- columnas ----
  const items: Item[] = APPEAR.map((frame, i) => {
    const material = rest[i % rest.length]
    const clip = take(material, f(OPENING - frame))
    return on({ ...clip, look: cellLook(material, { width: 1920, height: 1080 }, i, APPEAR.length, 'columns') }, f(frame), i + 1)
  })

  // ---- el recorte delante, que se va en blanco ----
  if (input.cutout)
    items.push(
      on(
        {
          ...take(input.cutout, f(46 - 21)),
          motion: { out: { id: 'white', amount: 1, duration: f(4), ease: 'brake' } },
        },
        f(21),
        7,
      ),
    )

  const layer = (from: number, to: number, lane: number, motion: Clip['motion']) =>
    on({ ...newClip(ADJUSTMENT, 3600), from: 0, to: f(to - from), muted: true, motion }, f(from), lane)
  // Tres golpes de 14 cuadros y medio; el tercero acaba cuando terminan las columnas.
  items.push(layer(71, 114.5, 8, { out: { id: 'band', amount: 1, duration: f(43.5), ease: 'steps' } }))
  // La franja se abre a velocidad constante y casi llena el cuadro al final del montaje.
  items.push(layer(MONTAGE, END, 1, { in: { id: 'band', amount: 1, duration: f(END - MONTAGE), ease: 'linear' } }))

  // ---- textos ----
  const text = (style: string, content: string, from: number, lane: number, extra: Partial<Title>) => {
    if (!content.trim()) return
    const title = { ...styled(style, content.trim()), ...extra }
    items.push(on({ ...newClip(TITLE, 3600), from: 0, to: f(END - from), muted: true, title }, f(from), lane))
  }
  const small = { size: 0.055, y: 0.438, color: '#cccccc' }
  text('antetitulo', input.left, 123, 2, { ...small, x: 0.363 })
  text('antetitulo', input.right, 123, 3, { ...small, x: 0.731 })
  // Un título largo se encoge para caber en una línea.
  const size = Math.min(0.179, (0.179 * 12) / Math.max(1, input.title.trim().length))
  text('destino', input.title, 135, 4, { size, x: 0.5, y: 0.582, color: input.color, animIn: 'scramble|char|edges', animTime: 0.9 })

  if (input.music) {
    const length = Math.min(input.music.duration, f(END))
    items.push(on({ ...newClip(input.music.id, 3600), from: 0, to: length }, 0, -1))
  }
  return { clips, items }
}
