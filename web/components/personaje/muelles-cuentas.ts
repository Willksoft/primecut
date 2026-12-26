// Copia de ui/src hecha por web/scripts/personaje.mjs: se cambia allí, no aquí.
/**
 * Las piezas que flotan junto a la mascota (orejas, alas, cola, gorro…) cuelgan cada una de su propio muelle: se quedan
 * atrás cuando ella se mueve, se apartan del ratón y brincan con un clic. Aquí, solo las cuentas; muelles.ts las aplica.
 *
 * Todo va en «lados» (lo que mide la mascota) y en grados: así da igual su tamaño.
 */
export interface Punto {
  x: number
  y: number
}

export interface Pieza extends Punto {
  giro: number
  vx: number
  vy: number
  vgiro: number
  /** Hacia dónde sale del cuerpo (de largo 1, o 0 si lo rodea). */
  sale: Punto
  /** Dónde queda, contado desde el centro del cuerpo. */
  sitio: Punto
  /** Lo tenso que es su muelle: con uno distinto cada una, nunca van a la vez. */
  tension: number
}

/** Hasta dónde se puede ir una pieza y cuánto puede girar. */
const TOPE = 0.26
const TOPE_GIRO = 42
/** Cuánto frena el muelle: con poco, se balancea varias veces antes de pararse. */
const FRENO = 0.2
/** Lo que gira por cada lado que se queda atrás. */
const PALANCA = 150
/** Más que esto en un cuadro no es moverse: la han cambiado de sitio. */
const SALTO = 2
/** A qué distancia nota el ratón. */
const CERCA = 0.5

const entre = (n: number, tope: number) => Math.max(-tope, Math.min(tope, n))
/** Cuánto empuja a girar, a algo que sale hacia `r`, un tirón hacia `v`. */
const torcer = (r: Punto, v: Punto) => r.x * v.y - r.y * v.x

/** Una pieza en su sitio. `orden` la hace distinta de las demás. */
export function pieza(sitio: Punto, orden: number): Pieza {
  const largo = Math.hypot(sitio.x, sitio.y)
  const sale = largo < 0.08 ? { x: 0, y: 0 } : { x: sitio.x / largo, y: sitio.y / largo }
  return { x: 0, y: 0, giro: 0, vx: 0, vy: 0, vgiro: 0, sale, sitio, tension: 15 + ((orden * 5) % 7) }
}

/** El cuerpo se ha movido: la pieza se queda donde estaba, y luego lo alcanza. */
export function arrastrar(p: Pieza, dx: number, dy: number): void {
  if (Math.hypot(dx, dy) > SALTO) return
  p.x = entre(p.x - dx * 0.6, TOPE)
  p.y = entre(p.y - dy * 0.6, TOPE)
  p.giro = entre(p.giro + torcer(p.sale, { x: -dx, y: -dy }) * PALANCA, TOPE_GIRO)
}

/** El ratón pasa por `punto` a esa velocidad (lados por segundo): cuanto más cerca, más la aparta. */
export function rozar(p: Pieza, punto: Punto, v: Punto): void {
  const cerca = 1 - Math.hypot(p.sitio.x + p.x - punto.x, p.sitio.y + p.y - punto.y) / CERCA
  if (cerca <= 0) return
  p.vx += entre(v.x, 8) * cerca * 0.42
  p.vy += entre(v.y, 8) * cerca * 0.42
  p.vgiro += torcer(p.sale, { x: entre(v.x, 8), y: entre(v.y, 8) }) * cerca * 110
}

/** Un clic en `punto`: salen todas despedidas hacia fuera, y lo que lleva encima, además, hacia arriba. */
export function brincar(p: Pieza, punto: Punto, azar: () => number = Math.random): void {
  const dx = p.sitio.x - punto.x
  const dy = p.sitio.y - punto.y
  const lejos = Math.hypot(dx, dy) || 1
  const golpe = 3.4 / (0.7 + lejos * 0.5)
  p.vx += (dx / lejos) * golpe
  p.vy += (dy / lejos) * golpe + p.sale.y * 1.4
  p.vgiro += (azar() < 0.5 ? -1 : 1) * (320 + azar() * 260)
}

/** Pasa el tiempo. Devuelve si sigue moviéndose. */
export function avanzar(p: Pieza, segundos: number): boolean {
  // A pasos cortos: con uno largo (un tirón del equipo), un muelle tenso se dispararía.
  const pasos = Math.max(1, Math.ceil(Math.min(segundos, 0.1) / 0.008))
  const dt = Math.min(segundos, 0.1) / pasos
  const k = p.tension * p.tension
  const roce = 2 * FRENO * p.tension
  for (let i = 0; i < pasos; i++) {
    p.vx -= (p.x * k + p.vx * roce) * dt
    p.vy -= (p.y * k + p.vy * roce) * dt
    p.vgiro -= (p.giro * k * 0.6 + p.vgiro * roce) * dt
    p.x = entre(p.x + p.vx * dt, TOPE)
    p.y = entre(p.y + p.vy * dt, TOPE)
    p.giro = entre(p.giro + p.vgiro * dt, TOPE_GIRO)
  }
  if (Math.abs(p.x) + Math.abs(p.y) > 0.002 || Math.abs(p.vx) + Math.abs(p.vy) > 0.03 || Math.abs(p.giro) > 0.2 || Math.abs(p.vgiro) > 3) return true
  p.x = p.y = p.giro = p.vx = p.vy = p.vgiro = 0
  return false
}
