/**
 * Estilo de capa de un video o una foto: sombra, resplandor y contorno por fuera de su silueta (la persona sin fondo, un
 * PNG, lo que deja ver la máscara o el propio rectángulo). Los tamaños son fracciones del alto del cuadro.
 */
export interface LayerStyle {
  shadow?: { color: string; strength: number; blur: number; x: number; y: number }
  glow?: { color: string; strength: number; size: number }
  stroke?: { color: string; size: number }
}

export type StylePart = keyof LayerStyle

/** Con qué empieza cada uno al encenderlo. */
export const STYLE_START: Required<LayerStyle> = {
  shadow: { color: '#000000', strength: 0.6, blur: 0.03, x: 0, y: 0.015 },
  glow: { color: '#ffffff', strength: 1.5, size: 0.04 },
  stroke: { color: '#ffffff', size: 0.008 },
}

const LIMITS = {
  shadow: { strength: [0, 1], blur: [0, 0.2], x: [-0.3, 0.3], y: [-0.3, 0.3] },
  glow: { strength: [0, 3], size: [0, 0.25] },
  stroke: { size: [0, 0.06] },
} as const

const record = (value: unknown): Record<string, unknown> | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null)

/** Una parte dentro de sus límites; lo que falte, como empieza. */
function tidyPart(part: StylePart, given: unknown): Record<string, unknown> | null {
  const from = record(given)
  if (!from) return null
  const start: Record<string, unknown> = { ...STYLE_START[part] }
  if (typeof from.color === 'string' && /^#[0-9a-f]{6}$/i.test(from.color)) start.color = from.color
  for (const [key, [low, high]] of Object.entries(LIMITS[part]) as [string, readonly [number, number]][]) {
    const value = from[key]
    if (typeof value === 'number' && Number.isFinite(value)) start[key] = Math.max(low, Math.min(high, value))
  }
  return start
}

/** El estilo en orden, o nada si no lleva ninguna parte. */
export function tidyStyle(value: unknown): LayerStyle | undefined {
  const from = record(value)
  if (!from) return undefined
  const parts = (Object.keys(STYLE_START) as StylePart[]).flatMap((part) => {
    const tidy = tidyPart(part, from[part])
    return tidy ? [[part, tidy]] : []
  })
  return parts.length ? (Object.fromEntries(parts) as LayerStyle) : undefined
}

/** Cambia una parte del estilo; sin nada, la quita. */
export const withPart = <P extends StylePart>(style: LayerStyle | undefined, part: P, change: Partial<Required<LayerStyle>[P]> | null): LayerStyle | undefined =>
  tidyStyle({ ...style, [part]: change && { ...STYLE_START[part], ...style?.[part], ...change } })
