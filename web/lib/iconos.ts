/** El icono de cada función, en un solo sitio. */
import { Bot, Captions, Palette, Scissors, Share2, Sparkles, type LucideIcon } from 'lucide-react'

export const iconoFuncion: Record<string, LucideIcon> = {
  'editor-de-video': Scissors,
  'motion-graphics': Sparkles,
  'subtitulos-automaticos': Captions,
  'color-y-efectos': Palette,
  'agentes-de-ia': Bot,
  'exportar-video': Share2,
}
