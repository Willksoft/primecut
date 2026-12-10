/**
 * Ecualizador, compresor y cambio de voz. Se aplican a una copia del archivo (como la
 * reducción de ruido): lo que se oye en el visor es lo mismo que se exporta.
 */

export type Voice = 'normal' | 'grave' | 'aguda' | 'ardilla' | 'monstruo' | 'robot' | 'telefono' | 'radio' | 'eco' | 'sala' | 'sinvoz' | 'solovoz'

export interface SoundFx {
  voice: Voice
  /** Graves, medios y agudos, en dB. */
  bass: number
  mid: number
  treble: number
  /** Compresor, de 0 (nada) a 100. */
  compress: number
  /** Compuerta de ruido, de 0 (nada) a 100: calla lo que suena por debajo de un nivel, como el soplido entre frases. */
  gate: number
  /** Quitar siseos, de 0 (nada) a 100: baja las eses y los chasquidos agudos de una voz. */
  deess: number
  /** Cortar el retumbo, de 0 (nada) a 100: quita los graves más bajos (viento, golpes de mesa, aire acondicionado). */
  lowcut: number
  /** Más volumen sin saturar, de 0 (nada) a 100: sube hasta 12 dB y un limitador frena los picos. */
  loud: number
}

export const FLAT_SOUND: SoundFx = { voice: 'normal', bass: 0, mid: 0, treble: 0, compress: 0, gate: 0, deess: 0, lowcut: 0, loud: 0 }

export const VOICES: { id: Voice; label: string }[] = [
  { id: 'normal', label: 'La suya' },
  { id: 'grave', label: 'Más grave' },
  { id: 'aguda', label: 'Más aguda' },
  { id: 'ardilla', label: 'Ardilla' },
  { id: 'monstruo', label: 'Monstruo' },
  { id: 'robot', label: 'Robot' },
  { id: 'telefono', label: 'Teléfono' },
  { id: 'radio', label: 'Radio' },
  { id: 'eco', label: 'Eco' },
  { id: 'sala', label: 'Sala grande' },
  // Aproximaciones por el canal central; no separan de verdad la voz de la mÃºsica.
  { id: 'sinvoz', label: 'Quitar la voz (aprox.)' },
  { id: 'solovoz', label: 'Realzar la voz (aprox.)' },
]

export const EQ_PRESETS: { label: string; values: Pick<SoundFx, 'bass' | 'mid' | 'treble' | 'compress'> }[] = [
  { label: 'Voz clara', values: { bass: -3, mid: 3, treble: 3, compress: 40 } },
  { label: 'Voz de locutor', values: { bass: 4, mid: -1, treble: 2, compress: 60 } },
  { label: 'Más graves', values: { bass: 6, mid: 0, treble: 0, compress: 0 } },
  { label: 'Más brillo', values: { bass: 0, mid: 0, treble: 6, compress: 0 } },
]

export function isFlat(fx: SoundFx): boolean {
  return fx.voice === 'normal' && !fx.bass && !fx.mid && !fx.treble && !fx.compress && !fx.gate && !fx.deess && !fx.lowcut && !fx.loud
}

export function tidySound(fx: Partial<SoundFx> | undefined): SoundFx {
  const within = (v: unknown, least: number, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(least, Math.min(most, Math.round(v))) : 0)
  return {
    voice: VOICES.some((v) => v.id === fx?.voice) ? fx!.voice! : 'normal',
    bass: within(fx?.bass, -12, 12),
    mid: within(fx?.mid, -12, 12),
    treble: within(fx?.treble, -12, 12),
    compress: within(fx?.compress, 0, 100),
    gate: within(fx?.gate, 0, 100),
    deess: within(fx?.deess, 0, 100),
    lowcut: within(fx?.lowcut, 0, 100),
    loud: within(fx?.loud, 0, 100),
  }
}
