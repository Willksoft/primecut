/**
 * Modos de fusión de una capa con lo que tiene debajo. Se calculan igual en la vista
 * previa (media/gl.ts) y al exportar (el filtro `blend` de FFmpeg, del que salen los nombres).
 */

export interface Blend {
  id: string
  name: string
  group: string
  /** Quién es la primera entrada de `blend`: lo de debajo o la propia capa. */
  first: 'under' | 'over'
}

const mode = (group: string, id: string, name: string, first: Blend['first'] = 'under'): Blend => ({ group, id, name, first })

export const BLENDS: Blend[] = [
  mode('Oscurecer', 'darken', 'Oscurecer'),
  mode('Oscurecer', 'multiply', 'Multiplicar'),
  mode('Oscurecer', 'burn', 'Subexponer color', 'over'),
  mode('Aclarar', 'lighten', 'Aclarar'),
  mode('Aclarar', 'screen', 'Pantalla'),
  mode('Aclarar', 'dodge', 'Sobreexponer color', 'over'),
  mode('Aclarar', 'addition', 'Añadir (suma)'),
  mode('Contraste', 'overlay', 'Superponer'),
  mode('Contraste', 'softlight', 'Luz suave'),
  mode('Contraste', 'hardlight', 'Luz fuerte'),
  mode('Contraste', 'vividlight', 'Luz intensa', 'over'),
  mode('Contraste', 'linearlight', 'Luz lineal', 'over'),
  mode('Contraste', 'pinlight', 'Luz focal'),
  mode('Contraste', 'hardmix', 'Mezcla definida'),
  mode('Comparar', 'difference', 'Diferencia'),
  mode('Comparar', 'exclusion', 'Exclusión'),
  mode('Comparar', 'subtract', 'Restar'),
  mode('Comparar', 'divide', 'Dividir'),
  mode('Especiales', 'average', 'Promedio'),
  mode('Especiales', 'negation', 'Negación'),
  mode('Especiales', 'phoenix', 'Fénix'),
  mode('Especiales', 'reflect', 'Reflejar'),
  mode('Especiales', 'glow', 'Resplandecer'),
  mode('Especiales', 'grainextract', 'Extraer grano'),
  mode('Especiales', 'grainmerge', 'Fusionar grano'),
]

export const blendOf = (id: string | undefined) => BLENDS.find((b) => b.id === id)

/** Cambia cómo se mezcla con lo de debajo: no puede taparlo sin mirarlo. */
export const mixes = (clip: { blend?: string; opacity?: number }) => Boolean(blendOf(clip.blend)) || (clip.opacity ?? 1) < 0.999

/** Los modos de fusión que el lienzo del navegador también sabe hacer (para las fichas de muestra). */
export const CANVAS_BLEND: Record<string, GlobalCompositeOperation> = {
  multiply: "multiply",
  screen: "screen",
  overlay: "overlay",
  softlight: "soft-light",
  hardlight: "hard-light",
  lighten: "lighten",
  darken: "darken",
  difference: "difference",
  exclusion: "exclusion",
  dodge: "color-dodge",
  burn: "color-burn",
}
