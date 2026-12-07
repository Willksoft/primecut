/** El icono de cada función, en un solo sitio. */
import { Agent, Blend, Camera, Captions, Scissors, Sparkles, Templates, Upload, Wand2, type Icon } from '@/components/glifos'

export const iconoFuncion: Record<string, Icon> = {
  'editor-de-video': Scissors,
  'motion-graphics': Sparkles,
  plantillas: Templates,
  'animacion-3d': Camera,
  'subtitulos-automaticos': Captions,
  'color-y-efectos': Blend,
  'quitar-fondo': Wand2,
  'agentes-de-ia': Agent,
  'exportar-video': Upload,
}
