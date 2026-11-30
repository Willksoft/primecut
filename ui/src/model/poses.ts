/**
 * Entradas y salidas de cualquier pieza gráfica. Cada una dice dónde está la pieza cuando
 * le falta `k` para llegar (1 = fuera del todo, 0 = en su sitio); el ritmo es lo que hace
 * que no se vea plana: casi todo el camino en un instante y luego frena, o con rebote.
 */
import { easeOf } from './motion.ts'

export interface Pose {
  /** Desplazamiento, en fracciones del cuadro. */
  dx: number
  dy: number
  sx: number
  sy: number
  /** Radianes. */
  angle: number
  /** Inclinación horizontal (la estela de lo que va rápido). */
  skew: number
  alpha: number
  /** Desenfoque, en milésimas de la altura. */
  blur: number
}

export const REST: Pose = { dx: 0, dy: 0, sx: 1, sy: 1, angle: 0, skew: 0, alpha: 1, blur: 0 }

interface Kind {
  id: string
  name: string
  /** Ritmo al entrar; al salir se usa «arranca lento y sale disparado». */
  ease: string
  at: (k: number) => Partial<Pose>
}

const seen = (k: number) => Math.max(0, Math.min(1, (1 - k) * 2.2))

export const POSES: Kind[] = [
  { id: 'golpe', name: 'Golpe de zoom', ease: 'snap', at: (k) => ({ sx: 1 - 0.55 * k, sy: 1 - 0.55 * k, alpha: seen(k), blur: 10 * Math.max(0, k) }) },
  { id: 'zoom', name: 'Zoom desde cerca', ease: 'expoout', at: (k) => ({ sx: 1 + 1.6 * k, sy: 1 + 1.6 * k, alpha: seen(k), blur: 26 * Math.max(0, k) }) },
  { id: 'alejar', name: 'Se aleja al fondo', ease: 'expoout', at: (k) => ({ sx: 1 - 0.7 * k, sy: 1 - 0.7 * k, alpha: seen(k), blur: 18 * Math.max(0, k) }) },
  { id: 'izquierda', name: 'Latigazo desde la izquierda', ease: 'expoout', at: (k) => ({ dx: -1.05 * k, skew: -0.35 * k, alpha: seen(k) }) },
  { id: 'derecha', name: 'Latigazo desde la derecha', ease: 'expoout', at: (k) => ({ dx: 1.05 * k, skew: 0.35 * k, alpha: seen(k) }) },
  { id: 'abajo', name: 'Sube disparado', ease: 'expoout', at: (k) => ({ dy: 0.95 * k, sx: 1 - 0.12 * k, sy: 1 + 0.25 * k, alpha: seen(k) }) },
  { id: 'arriba', name: 'Cae y rebota', ease: 'bounce', at: (k) => ({ dy: -0.95 * k, alpha: seen(k) }) },
  { id: 'elastico', name: 'Elástico', ease: 'elastic', at: (k) => ({ sx: Math.max(0.01, 1 - k), sy: Math.max(0.01, 1 - k), alpha: seen(k) }) },
  { id: 'estirar', name: 'Se estira desde una línea', ease: 'back', at: (k) => ({ sx: 1 + 0.5 * k, sy: Math.max(0.01, 1 - k), alpha: seen(k) }) },
  { id: 'girar', name: 'Entra girando', ease: 'expoout', at: (k) => ({ angle: -2.2 * k, sx: Math.max(0.01, 1 - 0.85 * k), sy: Math.max(0.01, 1 - 0.85 * k), alpha: seen(k), blur: 8 * Math.max(0, k) }) },
  { id: 'voltear', name: 'Voltea', ease: 'back', at: (k) => ({ sx: Math.max(0.01, Math.cos(Math.max(0, Math.min(1, k)) * (Math.PI / 2))), alpha: seen(k) }) },
  { id: 'enfocar', name: 'Aparece enfocando', ease: 'brake', at: (k) => ({ sx: 1 + 0.14 * k, sy: 1 + 0.14 * k, alpha: seen(k), blur: 34 * Math.max(0, k) }) },
  { id: 'columpio', name: 'Cuelga y se columpia', ease: 'elastic', at: (k) => ({ angle: 0.7 * k, dy: -0.35 * k, alpha: seen(k) }) },
  { id: 'parpadeo', name: 'Aparece parpadeando', ease: 'brake', at: (k) => ({ alpha: k <= 0.001 ? 1 : seen(k) * (Math.sin(k * 46) > 0 ? 1 : 0.1) }) },
  { id: 'revelar', name: 'Se revela y rebota', ease: 'bounce', at: (k) => ({ sy: Math.max(0.01, 1 - k), dy: 0.09 * k, alpha: seen(k) }) },
]

export const poseName = (id: string) => POSES.find((p) => p.id === id)?.name ?? 'Ninguna'

export const ENTER_TIME = 0.7
export const LEAVE_TIME = 0.45

export interface Posing {
  enter?: string
  leave?: string
  enterTime?: number
  leaveTime?: number
}

const whole = (pose: Partial<Pose>): Pose => ({ ...REST, ...pose })

/**
 * Dónde está la pieza a los `time` segundos de una capa que dura `length`. `null` si está en
 * su sitio: entonces no hay que mover nada.
 */
export function poseAt(posing: Posing, time: number, length: number): Pose | null {
  const into = POSES.find((p) => p.id === posing.enter)
  if (into) {
    const span = Math.min(posing.enterTime ?? ENTER_TIME, length > 0 ? length : Infinity)
    if (time < span) return whole(into.at(1 - easeOf(into.ease)(Math.max(0, time / span))))
  }
  const away = POSES.find((p) => p.id === posing.leave)
  if (away && length > 0) {
    const span = Math.min(posing.leaveTime ?? LEAVE_TIME, length)
    if (time > length - span) return whole(away.at(easeOf('expoin')(Math.min(1, (time - (length - span)) / span))))
  }
  return null
}

/** Si en ese instante la pieza está entrando o saliendo. */
export const posing = (graphic: Posing, time: number, length: number) =>
  Boolean(
    (graphic.enter && time < (graphic.enterTime ?? ENTER_TIME) + 0.05) ||
      (graphic.leave && length > 0 && time > length - (graphic.leaveTime ?? LEAVE_TIME) - 0.05),
  )

type Surface = Pick<CanvasRenderingContext2D, 'translate' | 'rotate' | 'transform' | 'scale'>

/** Coloca lo que se dibuje después donde diga la pose, alrededor del punto de la pieza. */
export function applyPose(g: Surface, at: { x: number; y: number }, size: { width: number; height: number }, pose: Pose): void {
  const x = at.x * size.width
  const y = at.y * size.height
  g.translate(x + pose.dx * size.width, y + pose.dy * size.height)
  g.rotate(pose.angle)
  g.transform(1, 0, pose.skew, 1, 0, 0)
  g.scale(pose.sx, pose.sy)
  g.translate(-x, -y)
}
