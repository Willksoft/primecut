/** El icono de cada función, en un solo sitio. */
import { Agent, Blend, Captions, Scissors, Sparkles, Upload, Wand2, type Icon } from '@/components/glifos'

export const iconoFuncion: Record<string, Icon> = {
  'editor-de-video': Scissors,
  'motion-graphics': Sparkles,
  'subtitulos-automaticos': Captions,
  'color-y-efectos': Blend,
  'quitar-fondo': Wand2,
  'agentes-de-ia': Agent,
  'exportar-video': Upload,
}
