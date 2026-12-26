/** Los caminos del personaje cuando sale de la isla (components/Paseo.tsx): brincos de un sitio a otro y rebotes. */

export interface Punto {
  x: number
  y: number
}

/** Un brinco en arco, con `pasos` puntos intermedios: `t` va de 0 a 1 y `prisa` dice cuánto corre (0 en los extremos). */
export function brinco(de: Punto, a: Punto, pasos = 16): (Punto & { t: number; prisa: number })[] {
  const largo = Math.hypot(a.x - de.x, a.y - de.y)
  const alto = Math.min(170, 50 + largo * 0.2)
  return Array.from({ length: pasos + 1 }, (_, n) => {
    const t = n / pasos
    return { x: de.x + (a.x - de.x) * t, y: de.y + (a.y - de.y) * t - 4 * alto * t * (1 - t), t, prisa: Math.sin(Math.PI * t) * Math.min(1, largo / 420) }
  })
}

export interface Golpe extends Punto {
  /** La pared que toca: `x`, las de los lados; `y`, el techo o el suelo. */
  pared: 'x' | 'y'
  /** Lo que recorre hasta ahí. */
  largo: number
}

/** Sale disparado de `de` con ese ángulo y rebota `veces` por los bordes de la ventana, sin salirse de ella. */
export function rebotes(de: Punto, angulo: number, veces: number, ventana: { ancho: number; alto: number }, radio: number): Golpe[] {
  // Nunca del todo recto: iría y vendría por la misma línea.
  const firme = (v: number) => (Math.abs(v) < 0.25 ? (v < 0 ? -0.25 : 0.25) : v)
  let vx = firme(Math.cos(angulo))
  let vy = firme(Math.sin(angulo))
  const max = { x: Math.max(radio, ventana.ancho - radio), y: Math.max(radio, ventana.alto - radio) }
  let p: Punto = { x: Math.min(max.x, Math.max(radio, de.x)), y: Math.min(max.y, Math.max(radio, de.y)) }
  const golpes: Golpe[] = []
  for (let i = 0; i < veces; i++) {
    const tx = ((vx > 0 ? max.x : radio) - p.x) / vx
    const ty = ((vy > 0 ? max.y : radio) - p.y) / vy
    const t = Math.min(tx, ty)
    const pared = tx < ty ? 'x' : 'y'
    const q = { x: Math.min(max.x, Math.max(radio, p.x + vx * t)), y: Math.min(max.y, Math.max(radio, p.y + vy * t)) }
    golpes.push({ ...q, pared, largo: Math.hypot(q.x - p.x, q.y - p.y) })
    if (pared === 'x') vx = -vx
    else vy = -vy
    p = q
  }
  return golpes
}
