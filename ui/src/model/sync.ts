/**
 * Alinea dos grabaciones por su sonido (dos cámaras, o cámara y micrófono)
 * comparando sus formas de onda con una correlación cruzada.
 */

/** Transformada rápida de Fourier en el sitio; el tamaño es potencia de dos. */
function fft(real: Float64Array, imag: Float64Array, inverse: boolean): void {
  const n = real.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[real[i], real[j]] = [real[j], real[i]]
      ;[imag[i], imag[j]] = [imag[j], imag[i]]
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / size
    const stepR = Math.cos(angle)
    const stepI = Math.sin(angle)
    for (let start = 0; start < n; start += size) {
      let wr = 1
      let wi = 0
      for (let k = 0; k < size / 2; k++) {
        const a = start + k
        const b = a + size / 2
        const tr = real[b] * wr - imag[b] * wi
        const ti = real[b] * wi + imag[b] * wr
        real[b] = real[a] - tr
        imag[b] = imag[a] - ti
        real[a] += tr
        imag[a] += ti
        const next = wr * stepR - wi * stepI
        wi = wr * stepI + wi * stepR
        wr = next
      }
    }
  }
}

export interface Alignment {
  /** El segundo 0 del otro archivo suena en este segundo de la referencia. */
  offset: number
  /** Parecido de 0 a 1; por debajo de 0,3 no es de fiar. */
  score: number
}

/** `peaks`: 100 valores por segundo. */
export function align(reference: Uint8Array, other: Uint8Array): Alignment {
  let size = 1
  while (size < reference.length + other.length) size <<= 1
  const prepare = (peaks: Uint8Array) => {
    const real = new Float64Array(size)
    const mean = peaks.reduce((sum, v) => sum + v, 0) / (peaks.length || 1)
    let energy = 0
    for (let i = 0; i < peaks.length; i++) {
      real[i] = peaks[i] - mean
      energy += real[i] * real[i]
    }
    return { real, imag: new Float64Array(size), energy }
  }
  const a = prepare(reference)
  const b = prepare(other)
  fft(a.real, a.imag, false)
  fft(b.real, b.imag, false)
  // Correlación = A · conjugado(B).
  for (let i = 0; i < size; i++) {
    const r = a.real[i] * b.real[i] + a.imag[i] * b.imag[i]
    const m = a.imag[i] * b.real[i] - a.real[i] * b.imag[i]
    a.real[i] = r
    a.imag[i] = m
  }
  fft(a.real, a.imag, true)

  let best = 0
  for (let i = 1; i < size; i++) if (a.real[i] > a.real[best]) best = i
  // Los índices del final son desplazamientos negativos.
  const lag = best < reference.length ? best : best - size
  const norm = Math.sqrt(a.energy * b.energy)
  return { offset: lag / 100, score: norm ? Math.max(0, Math.min(1, a.real[best] / size / norm)) : 0 }
}
