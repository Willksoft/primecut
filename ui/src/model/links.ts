/**
 * Capas enlazadas, como en After Effects: una capa puede **seguir** a otra (se mueve, crece y gira
 * con ella) y puede usarla como **recorte** (solo se ve donde está la otra, o donde no está).
 * Se enlazan por `link`, que se guarda con el proyecto.
 */
import { fullPose, isPlaced } from './channels.ts'
import type { Item } from './connected.ts'
import { length, sourceAt, type Clip } from './timeline.ts'

export interface Follow {
  /** `link` de la capa a la que sigue. */
  link: number
  /** Cómo estaba esa capa al enlazar: desde ahí se miden sus movimientos. */
  x: number
  y: number
  zoom: number
  rotate: number
}

export interface Matte {
  /** `link` de la capa que hace de recorte; deja de verse ella sola. */
  link: number
  /** Se ve donde ella no está. */
  invert?: boolean
  /**
   * Como «Unir trazados» de After Effects: «unir» suma su silueta (con el color de esta capa) y «excluir» deja solo lo
   * que no coincide. Sin poner, recorta (dentro o, con `invert`, fuera).
   */
  mode?: MatteMode
  /** Recorta por la luminosidad de la otra (lo claro se ve, lo oscuro no), no por su silueta. */
  luma?: boolean
}

export type MatteMode = 'unir' | 'excluir'
export const MATTE_MODES: MatteMode[] = ['unir', 'excluir']

/** Un recorte leído de fuera, con solo lo que vale. */
export const tidyMatte = (m: Matte): Matte => ({
  link: m.link,
  ...(m.invert ? { invert: true } : {}),
  ...(m.mode && MATTE_MODES.includes(m.mode) ? { mode: m.mode } : {}),
  ...(m.luma ? { luma: true } : {}),
})

/** Dónde está una capa: su centro (0 a 1 del cuadro), cuánto está ampliada y girada, y su opacidad propia. */
export interface Placement {
  x: number
  y: number
  zoom: number
  rotate: number
  opacity: number
}

export interface FrameSize {
  width: number
  height: number
}

/** Lo que dicen la propia capa y sus claves en el segundo `time` del video, sin contar a quién sigue. */
export function ownPlacement(clip: Clip, start: number, time: number): Placement {
  const local = Math.max(0, Math.min(length(clip), time - start))
  const pose = isPlaced(clip) ? fullPose(clip, sourceAt(clip, local)) : null
  const base = clip.title ? { x: clip.title.x, y: clip.title.y } : { x: 0.5, y: 0.5 }
  if (pose) return { x: base.x + pose.x, y: base.y + pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity }
  const look = clip.look
  return { x: base.x + (look?.x ?? 0), y: base.y + (look?.y ?? 0), zoom: look?.zoom ?? 1, rotate: look?.rotate ?? 0, opacity: 1 }
}

/** Lo que la capa seguida le hace a quien la sigue. */
export function carried(own: Placement, parent: Placement, follow: Follow, frame: FrameSize): Placement {
  const scale = parent.zoom / (follow.zoom || 1)
  const turn = parent.rotate - follow.rotate
  const angle = (turn * Math.PI) / 180
  // En píxeles: si no, un giro deformaría en un cuadro que no es cuadrado.
  const dx = (own.x - follow.x) * frame.width * scale
  const dy = (own.y - follow.y) * frame.height * scale
  return {
    x: parent.x + (dx * Math.cos(angle) - dy * Math.sin(angle)) / frame.width,
    y: parent.y + (dx * Math.sin(angle) + dy * Math.cos(angle)) / frame.height,
    zoom: own.zoom * scale,
    rotate: own.rotate + turn,
    opacity: own.opacity,
  }
}

/**
 * Un número de enlace que no use nadie. Los guardados en un proyecto se conservan, así que no
 * basta con el contador de la sesión.
 */
export const freshLink = (items: Item[]): number =>
  1 + items.reduce((most, i) => Math.max(most, i.link ?? 0, i.sfxOf ?? 0, i.follow?.link ?? 0, i.matte?.link ?? 0), 0)

export const byLink = (items: Item[]): Map<number, Item> => new Map(items.filter((i) => i.link !== undefined).map((i) => [i.link!, i]))

/** Dónde acaba estando, contando toda la cadena de capas seguidas (sin dar vueltas). */
export function placementAt(clip: Clip, start: number, time: number, links: Map<number, Item>, frame: FrameSize, depth = 0): Placement {
  const own = ownPlacement(clip, start, time)
  const parent = clip.follow && depth < 8 ? links.get(clip.follow.link) : undefined
  if (!parent || parent === clip) return own
  return carried(own, placementAt(parent, parent.at, time, links, frame, depth + 1), clip.follow!, frame)
}

/** ¿Seguir a `target` desde `item` cerraría un círculo? */
export function wouldLoop(item: Item, target: Item, links: Map<number, Item>): boolean {
  let current: Item | undefined = target
  for (let i = 0; current && i < 16; i++) {
    if (current.id === item.id) return true
    current = current.follow ? links.get(current.follow.link) : undefined
  }
  return false
}
