import { Circle, Heart, MessageSquare, Shapes, Square, Type, type Icon, type IconProps } from '@/components/glifos'
import type { Capa } from '@/lib/demo'

const ICONOS: Record<string, Icon> = { rect: Square, circle: Circle, ring: Circle, heart: Heart, bubble: MessageSquare, triangle: Shapes }

/** El icono de cada capa, como en el timeline de la aplicación: texto o la figura que dibuja. */
export function IconoCapa({ capa, ...props }: IconProps & { capa: Capa }) {
  if (capa.t) return <Type {...props} />
  const Figura = ICONOS[capa.f ?? ''] ?? Shapes
  return <Figura {...props} />
}
