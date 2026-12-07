/**
 * Letras propias que trae la aplicación: las variantes que usan los proyectos listos y que el catálogo no tiene
 * (Inter Display fina, una «l» con cola…). Su archivo está en `public/letras/<id>.woff2` y se añaden con
 * `node tools/letras/incluir-letra.mjs`. Una capa las nombra como cualquier letra propia (`own:<id>:<peso>:<nombre>`):
 * si la persona no la tiene en su biblioteca, se carga la incluida, y al guardar el proyecto viaja dentro.
 */
import data from './letras-incluidas.json' with { type: 'json' }
import type { OwnFont } from './title.ts'

export interface BundledFont extends OwnFont {
  /** De qué letra sale, con qué ejes y rasgos, su licencia y qué proyecto la usa. */
  origen: string
}

export const BUNDLED_FONTS: readonly BundledFont[] = data

export const bundledFont = (id: string): BundledFont | null => BUNDLED_FONTS.find((f) => f.id === id) ?? null

/** Dónde la sirve la aplicación (relativo a la página). */
export const bundledFontUrl = (id: string): string => `letras/${id}.woff2`
