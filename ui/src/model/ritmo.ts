/**
 * Un montaje al ritmo de la música: dónde cambia de plano (en los golpes, más deprisa cuando la canción sube) y qué
 * trozo de cada video o foto va en cada hueco.
 */
export type Ritmo = 'tranquilo' | 'normal' | 'rapido'

/** Cada cuántos golpes se cambia: en lo suave y en lo fuerte. */
const PASO: Record<Ritmo, { suave: number; fuerte: number }> = {
  tranquilo: { suave: 8, fuerte: 4 },
  normal: { suave: 4, fuerte: 2 },
  rapido: { suave: 2, fuerte: 1 },
}
/** Menos que esto no se llega a ver. */
const MINIMO = 0.25
const POR_SEGUNDO = 100

/** La fuerza media del sonido en ese tramo, de 0 a 1 (la onda trae 100 valores por segundo, de 0 a 255). */
export function fuerza(peaks: ArrayLike<number>, from: number, to: number): number {
  const a = Math.max(0, Math.round(from * POR_SEGUNDO))
  const b = Math.min(peaks.length, Math.round(to * POR_SEGUNDO))
  let suma = 0
  for (let i = a; i < b; i++) suma += peaks[i]
  return b > a ? suma / (b - a) / 255 : 0
}

/** Desde qué golpe suena la mejor parte de la canción, si solo se quiere un trozo. */
export function mejorParte(peaks: ArrayLike<number>, golpes: number[], segundos: number, desde: number, hasta: number): number {
  let mejor = desde
  let tope = -1
  for (const golpe of [desde, ...golpes]) {
    if (golpe + segundos > hasta + 0.01) break
    // Media canción antes de lo fuerte no: cuenta también que arranque con fuerza.
    const vale = fuerza(peaks, golpe, golpe + segundos) + fuerza(peaks, golpe, golpe + Math.min(4, segundos)) * 0.25
    if (vale > tope + 0.005) [mejor, tope] = [golpe, vale]
  }
  return mejor
}

/** Los segundos en los que cambia el plano, desde `desde` hasta `hasta` (incluidos), en segundos de la canción. */
export function cortes(peaks: ArrayLike<number>, golpes: number[], ritmo: Ritmo, desde: number, hasta: number): number[] {
  const dentro = golpes.filter((g) => g > desde + MINIMO && g < hasta - MINIMO)
  const media = fuerza(peaks, desde, hasta)
  const { suave, fuerte } = PASO[ritmo]
  const hechos = [desde]
  // El primer golpe manda: hasta él dura la entrada.
  for (let i = 0; i < dentro.length; ) {
    if (dentro[i] - hechos.at(-1)! >= MINIMO) hechos.push(dentro[i])
    i += fuerza(peaks, dentro[i], dentro[Math.min(dentro.length - 1, i + 4)] + 0.01) >= media ? fuerte : suave
  }
  return [...hechos, hasta]
}

export interface Plano {
  id: string
  /** Segundos del archivo; Infinity si es una foto. */
  dura: number
}

export interface Hueco {
  id: string
  from: number
  to: number
  /** Más lento si el video no llega a llenar el hueco. */
  speed?: number
}

/** Reparte los videos y las fotos por los huecos, en orden y por turnos; de cada video salen trozos distintos. */
export function repartir(marcas: number[], planos: Plano[]): Hueco[] {
  if (!planos.length) return []
  const largos = marcas.slice(1).map((m, i) => m - marcas[i])
  const veces = planos.map((_, p) => largos.filter((_, i) => i % planos.length === p).length)
  return largos.map((largo, i) => {
    const p = i % planos.length
    const { id, dura } = planos[p]
    if (!Number.isFinite(dura)) return { id, from: 0, to: largo }
    if (dura <= largo) return { id, from: 0, to: dura, speed: Math.max(0.1, dura / largo) }
    const turno = Math.floor(i / planos.length)
    const from = (dura - largo) * ((turno + 0.5) / veces[p])
    return { id, from, to: from + largo }
  })
}
