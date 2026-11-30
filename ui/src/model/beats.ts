/**
 * El ritmo de una música a partir de su forma de onda (100 valores por segundo): dónde
 * suben los golpes, cada cuánto se repiten y desde dónde empiezan.
 */
const RATE = 100

/** Cuánto sube el volumen en cada centésima: los golpes son los saltos hacia arriba. */
function onsets(peaks: ArrayLike<number>, from: number, to: number): number[] {
  const first = Math.max(0, Math.round(from * RATE))
  const last = Math.min(peaks.length, Math.round(to * RATE))
  const rise: number[] = []
  for (let i = first; i < last; i++) rise.push(Math.max(0, peaks[i] - (i > 1 ? Math.max(peaks[i - 1], peaks[i - 2]) : peaks[i])))
  return rise
}

/**
 * Los instantes (en segundos del archivo) de los golpes entre `from` y `to`. Vacío si no hay
 * un pulso que seguir.
 */
export function detectBeats(peaks: ArrayLike<number>, from: number, to: number): number[] {
  const rise = onsets(peaks, from, to)
  if (rise.length < 3 * RATE || !rise.some((v) => v > 0)) return []
  // Cada cuánto se repite: entre 60 y 200 golpes por minuto, mejor cerca de 120.
  const strength = (lag: number) => {
    let sum = 0
    for (let i = lag; i < rise.length; i++) sum += rise[i] * Math.max(rise[i - lag], rise[i - lag - 1] ?? 0, rise[i - lag + 1] ?? 0)
    return sum / (rise.length - lag)
  }
  let period = 0
  let best = 0
  for (let lag = 30; lag <= 100; lag++) {
    const weight = Math.exp(-0.5 * (Math.log2(lag / 50) / 0.9) ** 2)
    const score = strength(lag) * weight
    if (score > best) [best, period] = [score, lag]
  }
  if (!period) return []
  // El periodo exacto casi nunca cae en centésimas enteras: se afina para que no se desfase.
  const fit = (step: number) => {
    let top = { offset: 0, sum: 0 }
    for (let offset = 0; offset < step; offset++) {
      let sum = 0
      for (let at = offset; at < rise.length; at += step) {
        const i = Math.round(at)
        sum += Math.max(rise[i] ?? 0, rise[i - 1] ?? 0, rise[i + 1] ?? 0)
      }
      // Entre pasos parecidos gana el que acierta más por golpe.
      if (sum / (rise.length / step) > top.sum) top = { offset, sum: sum / (rise.length / step) }
    }
    return top
  }
  let step = period
  let chosen = fit(step)
  for (let s = period - 1; s <= period + 1; s += 0.05) {
    const found = fit(s)
    if (found.sum > chosen.sum) [step, chosen] = [s, found]
  }
  const beats: number[] = []
  const start = Math.max(0, Math.round(from * RATE))
  for (let at = chosen.offset; at < rise.length; at += step) {
    // Se pega al golpe de verdad que tenga más cerca.
    const i = Math.round(at)
    let near = i
    for (let j = i - 5; j <= i + 5; j++) if ((rise[j] ?? 0) > (rise[near] ?? 0)) near = j
    beats.push(Math.round(start + near) / RATE)
  }
  return beats
}

/**
 * Los puntos altos de cualquier audio (voz, efectos o música): donde el sonido sube de golpe
 * más de lo normal, con al menos `apart` segundos entre uno y otro. No hace falta que haya ritmo.
 */
export function detectPeaks(peaks: ArrayLike<number>, from: number, to: number, apart = 1.2): number[] {
  const first = Math.max(0, Math.round(from * RATE))
  const last = Math.min(peaks.length, Math.round(to * RATE))
  const jumps: { at: number; much: number }[] = []
  let before = 0
  for (let i = first; i < last; i++) {
    // Cuánto más fuerte es esto que el cuarto de segundo anterior.
    const back = Math.max(first, i - 25)
    if (i === first) before = peaks[i]
    else {
      before = 0
      for (let j = back; j < i; j++) before += peaks[j]
      before /= i - back
    }
    const much = peaks[i] - before
    if (much > 0) jumps.push({ at: i, much })
  }
  if (!jumps.length) return []
  const sorted = [...jumps].sort((a, b) => b.much - a.much)
  // Cuentan los saltos parecidos a los más grandes: los pequeños son ruido.
  const floor = Math.max(8, sorted[Math.floor(sorted.length * 0.02)].much * 0.6)
  const chosen: number[] = []
  for (const jump of sorted) {
    if (jump.much < floor) break
    if (chosen.every((at) => Math.abs(at - jump.at) >= apart * RATE)) chosen.push(jump.at)
  }
  return chosen.sort((a, b) => a - b).map((at) => at / RATE)
}

