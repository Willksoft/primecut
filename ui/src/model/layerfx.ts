/**
 * Propiedades que se le añaden a una capa dibujada (texto, forma o pieza): resplandor, sombra,
 * desenfoque y ajustes de luz y color. Las medidas van en fracción del alto de la capa, así se ven
 * igual en la vista previa y al exportar con cualquier tamaño.
 */
export interface LayerFx {
  /** Luz alrededor: color, hasta dónde llega y cuántas veces se suma. */
  glow?: { color: string; size: number; strength: number }
  shadow?: { color: string; size: number; x: number; y: number }
  blur?: number
  /** De -1 a 1; 0 es como está. */
  brightness?: number
  contrast?: number
  saturation?: number
  /** Giro del tono, en grados. */
  hue?: number
}

export type FxId = keyof LayerFx

export const LAYER_FX: [id: FxId, name: string][] = [
  ['glow', 'Resplandor'],
  ['shadow', 'Sombra'],
  ['blur', 'Desenfoque'],
  ['brightness', 'Brillo'],
  ['contrast', 'Contraste'],
  ['saturation', 'Saturación'],
  ['hue', 'Tono'],
]

/** Con lo que se pone cada una al añadirla: que se note. */
export const FX_START: Required<LayerFx> = {
  glow: { color: '#ff7a18', size: 0.025, strength: 2 },
  shadow: { color: '#000000', size: 0.02, x: 0, y: 0.012 },
  blur: 0.004,
  brightness: 0.25,
  contrast: 0.25,
  saturation: 0.3,
  hue: 60,
}

export const hasLayerFx = (fx: LayerFx | undefined): boolean => Boolean(fx && Object.values(fx).some((v) => v !== undefined && v !== 0))

const px = (v: number) => `${Math.round(v * 100) / 100}px`
const amount = (v: number) => Math.round(Math.max(0, 1 + v) * 1000) / 1000

/** El filtro de lienzo que las dibuja, para una capa de `height` píxeles de alto. */
export function filterOf(fx: LayerFx, height: number): string {
  const parts: string[] = []
  if (fx.brightness) parts.push(`brightness(${amount(fx.brightness)})`)
  if (fx.contrast) parts.push(`contrast(${amount(fx.contrast)})`)
  if (fx.saturation) parts.push(`saturate(${amount(fx.saturation)})`)
  if (fx.hue) parts.push(`hue-rotate(${Math.round(fx.hue)}deg)`)
  if (fx.blur) parts.push(`blur(${px(fx.blur * height)})`)
  // La sombra va antes que la luz: la luz rodea también a la sombra.
  if (fx.shadow) parts.push(`drop-shadow(${px(fx.shadow.x * height)} ${px(fx.shadow.y * height)} ${px(fx.shadow.size * height)} ${fx.shadow.color})`)
  if (fx.glow)
    for (let i = 0; i < Math.max(1, Math.min(4, Math.round(fx.glow.strength))); i++) parts.push(`drop-shadow(0px 0px ${px(fx.glow.size * height)} ${fx.glow.color})`)
  return parts.join(' ') || 'none'
}
