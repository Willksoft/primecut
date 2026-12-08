/** Los clips de las plantillas de la aplicación, grabados por tools/tutoriales/plantillas.mjs. */
import datos from '../contenido/plantillas.json'

export interface PlantillaClip {
  /** Su lugar en el panel «Plantillas» de la aplicación. */
  orden: number
  slug: string
  /** El nombre que lleva en la aplicación. */
  nombre: string
  formato: string
  piezas: number
  duracion: string
  /** Tamaño del video, para reservarle su sitio antes de que cargue. */
  ancho: number
  alto: number
}

export const plantillas = datos as PlantillaClip[]

/** El nombre sin «Plantilla: » delante ni «(en capas)» detrás, con la primera letra en mayúscula. */
export function titulo(p: PlantillaClip): string {
  const limpio = p.nombre.replace(/^Plantilla:\s*/, '').replace(/\s*\(en capas\)\s*$/, '')
  return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

export const clip = (p: PlantillaClip) => `/media/plantillas/${p.slug}.mp4`
export const portada = (p: PlantillaClip) => `/media/plantillas/${p.slug}.jpg`
