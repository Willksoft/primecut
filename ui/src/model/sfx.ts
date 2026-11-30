/**
 * Efectos de sonido generados por la propia aplicación: nada que descargar ni licencias
 * de nadie. Cada uno es una cuenta que da las muestras, siempre las mismas.
 */
export const RATE = 48000

/** Ruido repetible, de -1 a 1. */
function noiser(seed = 1) {
  let state = seed * 2654435761
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) | 0
    return ((state >>> 0) / 4294967295) * 2 - 1
  }
}

const TAU = Math.PI * 2
/** Sube en `attack` segundos y luego cae. */
const hit = (t: number, attack: number, fall: number) => (t < 0 ? 0 : t < attack ? t / attack : Math.exp(-(t - attack) / fall))
/** Sube y baja suave a lo largo de la duración. */
const swell = (t: number, length: number, peak = 0.5) =>
  t < length * peak ? (t / (length * peak)) ** 2 : Math.max(0, 1 - (t - length * peak) / (length * (1 - peak))) ** 1.6

type Make = (t: number, dt: number) => number

/** Ruido pasado por un filtro de paso de banda cuya frecuencia cambia. */
function swept(frequency: (t: number) => number, q = 2, seed = 7): Make {
  const noise = noiser(seed)
  let low = 0
  let band = 0
  return (t, dt) => {
    const f = 2 * Math.sin(Math.PI * Math.min(frequency(t), 11000) * dt)
    low += f * band
    const high = noise() - low - band / q
    band += f * high
    return band
  }
}

/** Un tono cuya frecuencia puede cambiar sin saltos. */
function tone(frequency: (t: number) => number): Make {
  let phase = 0
  return (t, dt) => {
    phase += TAU * frequency(t) * dt
    return Math.sin(phase)
  }
}

function render(seconds: number, make: Make, gain = 0.8): Float32Array {
  const samples = new Float32Array(Math.round(seconds * RATE))
  for (let i = 0; i < samples.length; i++) samples[i] = make(i / RATE, 1 / RATE)
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  const edge = Math.min(samples.length / 2, RATE * 0.004)
  for (let i = 0; i < samples.length; i++) {
    // Sin chasquidos al empezar ni al acabar.
    const soft = Math.min(1, i / edge, (samples.length - 1 - i) / edge)
    samples[i] = peak ? (samples[i] / peak) * gain * soft : 0
  }
  return samples
}

const noteAt = (t: number, notes: [start: number, hz: number][], fall: number) =>
  notes.reduce((sum, [start, hz]) => sum + (t < start ? 0 : (Math.sin(TAU * hz * (t - start)) + 0.25 * Math.sin(TAU * hz * 2.01 * (t - start))) * hit(t - start, 0.004, fall)), 0)

/** Golpes de teclado repartidos con ritmo irregular. */
function typing(seconds: number): Make {
  const noise = noiser(11)
  const pace = noiser(23)
  const keys: [number, number][] = []
  for (let t = 0.02; t < seconds - 0.08; t += 0.07 + Math.abs(pace()) * 0.07) keys.push([t, 0.6 + Math.abs(pace()) * 0.4])
  return (t) => keys.reduce((sum, [start, level]) => (t < start || t > start + 0.05 ? sum : sum + (noise() * 0.7 + Math.sin(TAU * 2300 * (t - start)) * 0.3) * hit(t - start, 0.001, 0.008) * level), 0)
}

export interface Sound {
  id: string
  name: string
  group: string
  samples: () => Float32Array
}

const sound = (group: string, id: string, name: string, seconds: number, make: () => Make, gain = 0.8): Sound => ({
  id,
  name,
  group,
  samples: () => render(seconds, make(), gain),
})

export const SOUNDS: Sound[] = [
  sound('Movimiento', 'whoosh', 'Whoosh', 0.7, () => {
    const air = swept((t) => 300 + 4200 * swell(t, 0.7, 0.55), 1.6)
    return (t, dt) => air(t, dt) * swell(t, 0.7, 0.55)
  }),
  sound('Movimiento', 'swish', 'Swish rápido', 0.28, () => {
    const air = swept((t) => 1500 + 6000 * swell(t, 0.28), 2.4, 3)
    return (t, dt) => air(t, dt) * swell(t, 0.28)
  }, 0.6),
  sound('Movimiento', 'whooshdeep', 'Whoosh grave', 1.1, () => {
    const air = swept((t) => 90 + 900 * swell(t, 1.1, 0.6), 1.2, 5)
    return (t, dt) => air(t, dt) * swell(t, 1.1, 0.6)
  }),
  sound('Movimiento', 'riser', 'Subida de tensión', 2, () => {
    const air = swept((t) => 200 + 5000 * (t / 2) ** 2, 3, 9)
    const hum = tone((t) => 110 + 600 * (t / 2) ** 2)
    return (t, dt) => (air(t, dt) * 0.8 + hum(t, dt) * 0.35) * (t / 2) ** 2
  }),
  sound('Movimiento', 'drop', 'Caída', 1.2, () => {
    const hum = tone((t) => 40 + 700 * Math.exp(-t * 5))
    return (t, dt) => hum(t, dt) * hit(t, 0.01, 0.4)
  }),

  sound('Golpes', 'impact', 'Impacto', 1.4, () => {
    const boom = tone((t) => 38 + 110 * Math.exp(-t * 18))
    const noise = noiser(4)
    return (t, dt) => boom(t, dt) * hit(t, 0.002, 0.42) + noise() * hit(t, 0.001, 0.03) * 0.5
  }, 0.95),
  sound('Golpes', 'thud', 'Golpe seco', 0.35, () => {
    const body = tone((t) => 60 + 90 * Math.exp(-t * 30))
    return (t, dt) => body(t, dt) * hit(t, 0.002, 0.07)
  }),
  sound('Golpes', 'snap', 'Chasquido', 0.18, () => {
    const air = swept(() => 2600, 3, 8)
    return (t, dt) => air(t, dt) * hit(t, 0.001, 0.018)
  }),

  sound('Interfaz', 'pop', 'Pop', 0.16, () => {
    const blip = tone((t) => 320 + 520 * Math.min(1, t / 0.05))
    return (t, dt) => blip(t, dt) * hit(t, 0.005, 0.035)
  }, 0.7),
  sound('Interfaz', 'bubble', 'Burbuja', 0.22, () => {
    const blip = tone((t) => 240 + 1400 * (t / 0.22) ** 2)
    return (t, dt) => blip(t, dt) * swell(t, 0.22, 0.25)
  }, 0.6),
  sound('Interfaz', 'click', 'Clic de ratón', 0.09, () => {
    const noise = noiser(2)
    return (t) => (noise() * 0.5 + Math.sin(TAU * 1700 * t)) * (hit(t, 0.001, 0.004) + 0.6 * hit(t - 0.045, 0.001, 0.004))
  }, 0.7),
  sound('Interfaz', 'tick', 'Tic', 0.05, () => (t) => Math.sin(TAU * 3200 * t) * hit(t, 0.001, 0.008), 0.5),
  sound('Interfaz', 'key', 'Una tecla', 0.07, () => {
    const noise = noiser(6)
    return (t) => (noise() * 0.7 + Math.sin(TAU * 2300 * t) * 0.3) * hit(t, 0.001, 0.008)
  }, 0.6),
  sound('Interfaz', 'typing', 'Escribiendo', 2, () => typing(2), 0.6),
  sound('Interfaz', 'toggle', 'Interruptor', 0.14, () => (t) => Math.sin(TAU * 900 * t) * hit(t, 0.001, 0.012) + Math.sin(TAU * 1500 * t) * hit(t - 0.06, 0.001, 0.014), 0.6),

  sound('Avisos', 'ding', 'Campanita', 1.2, () => (t) => noteAt(t, [[0, 1568]], 0.32), 0.6),
  sound('Avisos', 'notify', 'Notificación', 0.7, () => (t) => noteAt(t, [[0, 880], [0.11, 1318]], 0.14), 0.6),
  sound('Avisos', 'success', 'Logrado', 1.1, () => (t) => noteAt(t, [[0, 784], [0.09, 988], [0.18, 1175], [0.27, 1568]], 0.22), 0.65),
  sound('Avisos', 'error', 'Error', 0.45, () => (t) => (Math.sign(Math.sin(TAU * 196 * t)) * 0.5 + Math.sin(TAU * 185 * t)) * (hit(t, 0.004, 0.07) + hit(t - 0.18, 0.004, 0.09)), 0.55),

  sound('Cine', 'glitch', 'Glitch', 0.5, () => {
    const noise = noiser(13)
    let held = 0
    let step = -1
    return (t) => {
      const now = Math.floor(t * 55)
      if (now !== step) {
        step = now
        held = noise()
      }
      return (held > 0.1 ? Math.sign(Math.sin(TAU * (200 + held * 1800) * t)) : noise() * 0.4) * (held > -0.5 ? 1 : 0)
    }
  }, 0.5),
  sound('Cine', 'shutter', 'Obturador', 0.3, () => {
    const noise = noiser(17)
    return (t) => noise() * (hit(t, 0.001, 0.012) + 0.7 * hit(t - 0.11, 0.001, 0.02))
  }, 0.7),
  sound('Cine', 'heartbeat', 'Latido', 1, () => {
    const low = tone(() => 58)
    return (t, dt) => low(t, dt) * (hit(t, 0.008, 0.05) + 0.7 * hit(t - 0.24, 0.008, 0.06))
  }),
]

/** WAV de 16 bits, mono. */
export function wav(samples: Float32Array): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const text = (at: number, value: string) => Array.from(value, (c, i) => (bytes[at + i] = c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true))
  return bytes
}
