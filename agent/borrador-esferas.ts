/**
 * Una esfera que llena el cuadro casi no contrasta con el fondo difuminado que lleva detrás, pero su
 * borde sí se ve: desde donde se empezó a medir se la sigue hacia atrás, cuadro a cuadro, por el círculo.
 */
import type { Figura } from './borrador-figuras.ts'
import { frameBytes, type Cuadros, type Punto } from './rastreo.ts'

/** Cuánto hacia atrás se busca, en segundos. */
const REACH = 1.5
/** A partir de esta parte del borde a la vista, es el mismo círculo. */
const SEEN = 0.72
const TURNS = 72

interface Circulo {
  x: number
  y: number
  radius: number
  score: number
}

/** Qué parte de una circunferencia (en píxeles) tiene borde: un salto de luz de dentro a fuera o una línea clara encima. */
function rimScore(data: Buffer, width: number, height: number, cx: number, cy: number, radius: number): number {
  const light = (r: number, cos: number, sin: number) => {
    const x = Math.round(cx + cos * r)
    const y = Math.round(cy + sin * r)
    if (x < 0 || y < 0 || x >= width || y >= height) return undefined
    const at = (y * width + x) * 3
    return 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]
  }
  let [inside, edged] = [0, 0]
  for (let k = 0; k < TURNS; k++) {
    const angle = (k / TURNS) * Math.PI * 2
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const [within, on, beyond] = [light(radius - 2, cos, sin), light(radius, cos, sin), light(radius + 2, cos, sin)]
    if (within === undefined || on === undefined || beyond === undefined) continue
    inside++
    if (Math.abs(beyond - within) > 7 || on - Math.max(within, beyond) > 6) edged++
  }
  return inside < TURNS * 0.6 ? 0 : edged / inside
}

/** El círculo con más borde cerca del de antes, entre `from` y `to` veces su radio y a `wander` píxeles. */
function circleNear(c: Cuadros, index: number, before: Circulo, from: number, to: number, wander = 3): Circulo {
  const data = frameBytes(c, index)
  let best: Circulo = { ...before, score: 0 }
  for (let radius = Math.floor(before.radius * from); radius <= Math.ceil(before.radius * to); radius++) {
    for (let dy = -wander; dy <= wander; dy += 1.5) {
      for (let dx = -wander; dx <= wander; dx += 1.5) {
        const score = rimScore(data, c.width, c.height, before.x + dx, before.y + dy, radius)
        // Con el mismo borde, el que menos cambia de un cuadro a otro.
        const gap = Math.abs(radius - before.radius) - Math.abs(best.radius - before.radius)
        if (score > best.score + 0.001 || (score > best.score - 0.001 && gap < 0)) best = { x: before.x + dx, y: before.y + dy, radius, score }
      }
    }
  }
  return best
}

/** La esfera con sus primeros momentos recuperados, si antes de medirla ya se veía su borde. */
export function reachBack(c: Cuadros, figure: Figura): Figura {
  if (figure.clase !== 'esfera') return figure
  const first = figure.puntos[0]
  const start = Math.round(first.en * c.fps)
  const radius = (first.alto * c.height) / 2
  // La primera medida de una esfera que entra puede salir corrida: se prueba también donde suele estar.
  const seeds = [first, figure].map((at) => circleNear(c, start, { x: at.x * c.width, y: at.y * c.height, radius, score: 0 }, 0.85, 1.25))
  let last = seeds[1].score > seeds[0].score ? seeds[1] : seeds[0]
  // En su primer cuadro medido, el borde tiene que verse: si no, no hay círculo que seguir.
  if (last.score < SEEN) return figure
  const measured = (circle: Circulo, en: number): Punto => ({ ...first, en, x: circle.x / c.width, y: circle.y / c.height, ancho: (circle.radius * 2) / c.height, alto: (circle.radius * 2) / c.height })
  const seen = measured(last, first.en)
  const found: Punto[] = []
  for (let index = start - 1; index >= 0 && (start - index) / c.fps <= REACH; index--) {
    // Una esfera que se aleja puede encoger un tercio de un cuadro medido al siguiente.
    const next = circleNear(c, index, last, 0.94, 1.45)
    if (next.score < SEEN) break
    last = next
    found.unshift(measured(next, index / c.fps))
  }
  if (!found.length) return figure
  return { ...figure, desde: Math.max(0, found[0].en - 0.5 / c.fps), puntos: [...found, seen, ...figure.puntos.slice(1)] }
}
