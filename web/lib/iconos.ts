/** El icono de cada función, en un solo sitio. */
import { Agent, Blend, Captions, Scissors, Sparkles, Upload, type Icon } from '@/components/glifos'

export const iconoFuncion: Record<string, Icon> = {
  'editor-de-video': Scissors,
  'motion-graphics': Sparkles,
  'subtitulos-automaticos': Captions,
  'color-y-efectos': Blend,
  'agentes-de-ia': Agent,
  'exportar-video': Upload,
}
