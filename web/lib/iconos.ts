/** El icono de cada función, en un solo sitio. */
import { Agent, AudioLines, Blend, Camera, Captions, EyeOff, Film, FolderOpen, MessageSquare, Motion, Shapes, Smartphone, Sparkles, Templates, Transition, Type, Upload, Wand2, type Icon } from '@/components/glifos'

export const iconoFuncion: Record<string, Icon> = {
  'editor-de-video': Film,
  'motion-graphics': Sparkles,
  plantillas: Templates,
  'alternativa-a-after-effects': Motion,
  'animacion-3d': Camera,
  'tipografia-cinetica': Type,
  'intros-y-logos-animados': Shapes,
  'anuncios-para-redes': Smartphone,
  'transiciones-y-plugins': Transition,
  'subtitulos-automaticos': Captions,
  'editar-por-el-texto': MessageSquare,
  'color-y-efectos': Blend,
  'quitar-fondo': Wand2,
  'tapar-y-seguir': EyeOff,
  'agentes-de-ia': Agent,
  'exportar-video': Upload,
  'clips-cortos': AudioLines,
  espacios: FolderOpen,
}
