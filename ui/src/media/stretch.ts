/**
 * Alarga o acorta el sonido sin cambiar su tono (WSOLA): se toman trozos solapados del
 * original a otro ritmo, moviendo cada uno unos milisegundos para que encaje la onda.
 * Funciona por partes, según llega el audio decodificado.
 */

const FRAME = 2048
const HOP = FRAME / 2
/** Cuánto se puede mover un trozo para que encaje (unos 10 ms a 48 kHz). */
const SEARCH = 512

const WINDOW = Float32Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FRAME))

export class Stretcher {
  private input: Float32Array[]
  /** Posición absoluta de la primera muestra guardada. */
  private base = 0
  private tail: Float32Array[]
  private step = 0
  /** Dónde seguiría el trozo anterior: con eso se compara. */
  private follows = 0
  private received = 0
  private emitted = 0

  private channels: number
  private speed: number

  /** @param speed 2 = el doble de rápido. */
  constructor(channels: number, speed: number) {
    this.channels = channels
    this.speed = speed
    this.input = Array.from({ length: channels }, () => new Float32Array(0))
    this.tail = Array.from({ length: channels }, () => new Float32Array(HOP))
  }

  /** Añade audio y devuelve lo que ya se puede oír (un vector por canal). */
  push(chunk: Float32Array[]): Float32Array[] {
    this.input = this.input.map((kept, c) => {
      const joined = new Float32Array(kept.length + chunk[c].length)
      joined.set(kept)
      joined.set(chunk[c], kept.length)
      return joined
    })
    this.received += chunk[0].length
    return this.run(this.received)
  }

  /** Lo que queda cuando ya no llega más. */
  flush(): Float32Array[] {
    const wanted = Math.round(this.received / this.speed) - this.emitted
    const silence = Array.from({ length: this.channels }, () => new Float32Array(Math.ceil(this.speed * HOP) + FRAME + SEARCH * 2))
    const received = this.received
    const out = this.push(silence)
    this.received = received
    return out.map((channel) => channel.subarray(0, Math.max(0, Math.min(channel.length, wanted))))
  }

  /** Cuánto se parecen los trozos que empiezan en `a` y en `b`. */
  private likeness(a: number, b: number): number {
    let dot = 0
    let energy = 1e-9
    for (const channel of this.input)
      for (let i = 0; i < HOP; i += 4) {
        const x = channel[a - this.base + i]
        dot += x * channel[b - this.base + i]
        energy += x * x
      }
    return dot / Math.sqrt(energy)
  }

  private run(available: number): Float32Array[] {
    const pieces: Float32Array[][] = []
    const end = this.base + this.input[0].length
    for (;;) {
      const nominal = Math.round(this.step * HOP * this.speed)
      if (nominal >= available || Math.max(nominal + SEARCH + FRAME, this.follows + HOP) > end) break

      let at = nominal
      if (this.step > 0) {
        let best = -Infinity
        for (let move = -SEARCH; move <= SEARCH; move += 2) {
          const candidate = nominal + move
          if (candidate < this.base) continue
          const score = this.likeness(candidate, this.follows)
          if (score > best) {
            best = score
            at = candidate
          }
        }
      }

      const piece = this.input.map((channel, c) => {
        const from = at - this.base
        const out = new Float32Array(HOP)
        const tail = this.tail[c]
        for (let i = 0; i < HOP; i++) {
          // El primer trozo entra entero: no hay con qué fundirlo.
          out[i] = this.step === 0 ? channel[from + i] : tail[i] + channel[from + i] * WINDOW[i]
          tail[i] = channel[from + HOP + i] * WINDOW[HOP + i]
        }
        return out
      })
      pieces.push(piece)
      this.emitted += HOP
      this.follows = at + HOP
      this.step++

      // Lo que ya no se va a mirar se suelta.
      const keep = Math.min(this.follows, Math.round(this.step * HOP * this.speed) - SEARCH)
      if (keep - this.base > FRAME * 4) {
        this.input = this.input.map((channel) => channel.slice(keep - this.base))
        this.base = keep
        return this.join(pieces, this.run(available))
      }
    }
    return this.join(pieces)
  }

  private join(pieces: Float32Array[][], rest?: Float32Array[]): Float32Array[] {
    return Array.from({ length: this.channels }, (_, c) => {
      const out = new Float32Array(pieces.length * HOP + (rest?.[c].length ?? 0))
      pieces.forEach((piece, i) => out.set(piece[c], i * HOP))
      if (rest) out.set(rest[c], pieces.length * HOP)
      return out
    })
  }
}
