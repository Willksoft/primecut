/**
 * Dónde cae en el visor un punto de una pieza propia. Sigue los mismos pasos con que se dibuja:
 * posición y tamaño de la pieza, su entrada o salida, y cómo va colocada la capa (con sus claves,
 * su giro y su estirado).
 */
import type { Geometry } from './compose.ts'
import type { Pose } from './poses.ts'

export interface Colocacion {
  /** Centro de la pieza, en fracciones del cuadro (0,5 no desplaza). */
  x: number
  y: number
  /** Escala de la pieza (1 = como viene). */
  escala: number
  /** La entrada o la salida en ese instante; null si está en su sitio. */
  pose: Pose | null
  /** La capa en el cuadro, en ese instante. */
  geometry: Geometry
  /** Medidas del cuadro en la unidad en que se quiere la respuesta (píxeles de pantalla). */
  ancho: number
  alto: number
}

export interface Punto {
  x: number
  y: number
}

/** Un punto de la pieza (0 a 1 en su cuadro) llevado al visor. */
export function puntoEnVisor(p: Punto, c: Colocacion): Punto {
  // 1. Dentro del dibujo de la capa.
  let x = (c.x + (p.x - 0.5) * c.escala) * c.ancho
  let y = (c.y + (p.y - 0.5) * c.escala) * c.alto
  // 2. La entrada o la salida, alrededor del centro de la pieza: escalar, sesgar, girar y desplazar.
  if (c.pose) {
    const [ax, ay] = [c.x * c.ancho, c.y * c.alto]
    const sy = (y - ay) * c.pose.sy
    const sx = (x - ax) * c.pose.sx + c.pose.skew * sy
    const [cos, sin] = [Math.cos(c.pose.angle), Math.sin(c.pose.angle)]
    x = ax + sx * cos - sy * sin + c.pose.dx * c.ancho
    y = ay + sx * sin + sy * cos + c.pose.dy * c.alto
  }
  // 3. La capa en el cuadro: recorte, tamaño, giro y centro.
  const g = c.geometry
  const [left, top, right, bottom] = g.crop
  const u = (x / c.ancho - left) / (1 - left - right || 1)
  const v = (y / c.alto - top) / (1 - top - bottom || 1)
  const lx = (u - 0.5) * g.width * c.ancho
  const ly = (v - 0.5) * g.height * c.alto
  const angle = (g.rotate * Math.PI) / 180
  return {
    x: g.x * c.ancho + lx * Math.cos(angle) - ly * Math.sin(angle),
    y: g.y * c.alto + lx * Math.sin(angle) + ly * Math.cos(angle),
  }
}

/** Cuánto se mueve un punto de la pieza cuando el puntero se mueve (dx, dy) en el visor. */
export function arrastreEnPieza(dx: number, dy: number, c: Colocacion): Punto {
  // Todos los pasos son rectos: basta ver adónde van los dos ejes de la pieza y deshacerlo.
  const origin = puntoEnVisor({ x: 0, y: 0 }, c)
  const across = puntoEnVisor({ x: 1, y: 0 }, c)
  const down = puntoEnVisor({ x: 0, y: 1 }, c)
  const [ax, ay, bx, by] = [across.x - origin.x, across.y - origin.y, down.x - origin.x, down.y - origin.y]
  const area = ax * by - bx * ay
  // Una capa aplastada a nada (a mitad de una entrada) no se puede arrastrar.
  if (Math.abs(area) < 1) return { x: 0, y: 0 }
  return { x: (dx * by - bx * dy) / area, y: (ax * dy - dx * ay) / area }
}
