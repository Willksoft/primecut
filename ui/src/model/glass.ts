/**
 * Cristal de verdad en lo que no es una pieza: una forma o la caja de un texto pueden desenfocar
 * lo que tienen detrás, en el visor y al exportar.
 */
import { LIQUID_BLUR, OLD_LIQUID_BLUR } from './material.ts'
import type { Title } from './title.ts'

/** Lo que desenfoca de fábrica una forma pintada como «Cristal», en fracción del alto del cuadro. */
export const GLASS_BLUR = 0.025

/** Cuánto desenfoca lo de detrás (fracción del alto del cuadro); 0 = nada. Las piezas y los materiales llevan lo suyo. */
export function backdropOf(title: Title): number {
  if (title.graphic || title.material) return 0
  return Math.max(0, Math.min(0.1, title.backdrop ?? (title.shape?.paint === 'cristal' ? GLASS_BLUR : 0)))
}

/**
 * Proyectos guardados antes de que existiera: las capas que se hicieron para parecer cristal
 * (una forma translúcida que lo dice en su nombre, o la caja blanca translúcida de los rótulos)
 * pasan a desenfocar.
 */
export function madeGlass(title: Title, name: string | undefined): Title {
  // El cristal líquido guardado con el desenfoque de antes (casi ninguno) toma el de ahora.
  if (title.material?.kind === 'liquid' && (title.material.frost === undefined || title.material.frost <= OLD_LIQUID_BLUR))
    return { ...title, material: { ...title.material, frost: LIQUID_BLUR } }
  if (title.graphic || title.material || title.backdrop !== undefined) return title
  const translucent = /^#[0-9a-f]{6}[0-9a-f]{2}$/i.test(title.color) && parseInt(title.color.slice(7), 16) < 160
  if (title.shape && translucent && /cristal|vidrio|glass|liquid/i.test(name ?? '')) return { ...title, backdrop: GLASS_BLUR }
  const frostedBox = title.box && title.boxColor?.toLowerCase() === '#ffffff' && title.boxOpacity !== undefined && title.boxOpacity <= 0.3
  return frostedBox ? { ...title, backdrop: GLASS_BLUR } : title
}
