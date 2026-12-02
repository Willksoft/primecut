/** Las distribuciones de la ventana: dónde van los módulos, la biblioteca, el visor y el inspector. */

export const LAYOUTS = [
  { id: 'classic', name: 'Clásica', hint: 'Módulos arriba; biblioteca, visor e inspector en fila.' },
  { id: 'rail', name: 'Módulos a la izquierda', hint: 'Los módulos en una barra vertical a la izquierda.' },
  { id: 'railRight', name: 'Módulos a la derecha', hint: 'La barra vertical de módulos, a la derecha.' },
  { id: 'reels', name: 'Reels', hint: 'Visor vertical a todo lo alto a la izquierda, inspector en el centro y biblioteca a la derecha.' },
  { id: 'reelsRight', name: 'Reels a la derecha', hint: 'Lo mismo, con el visor vertical a todo lo alto a la derecha.' },
  { id: 'mirror', name: 'Espejo', hint: 'Inspector a la izquierda y biblioteca a la derecha.' },
  { id: 'focus', name: 'Visor grande', hint: 'Barra lateral y paneles estrechos: el visor, lo más grande posible.' },
] as const

export type LayoutId = (typeof LAYOUTS)[number]['id']
export type PanelKey = 'library' | 'viewer' | 'inspector'

export const DEFAULT_LAYOUT: LayoutId = 'classic'

export const isLayout = (value: unknown): value is LayoutId => LAYOUTS.some((l) => l.id === value)

/** Con barra vertical de módulos, y de qué lado. */
export const railOf = (layout: LayoutId): 'left' | 'right' | null =>
  layout === 'railRight' || layout === 'reelsRight' ? 'right' : layout === 'rail' || layout === 'reels' || layout === 'focus' ? 'left' : null

/** El orden de los paneles, de izquierda a derecha. */
export const ORDER: Record<LayoutId, PanelKey[]> = {
  classic: ['library', 'viewer', 'inspector'],
  rail: ['library', 'viewer', 'inspector'],
  railRight: ['library', 'viewer', 'inspector'],
  focus: ['library', 'viewer', 'inspector'],
  mirror: ['inspector', 'viewer', 'library'],
  reels: ['viewer', 'inspector', 'library'],
  reelsRight: ['library', 'inspector', 'viewer'],
}

export type Placed = { panel: PanelKey } | { splitter: PanelKey; after: boolean }

/**
 * Los paneles que se ven, con el borde que se arrastra entre cada pareja. Siempre hay uno que se estira (`flex`);
 * el borde cambia el tamaño del otro de la pareja, y `after` dice si ese otro queda a la derecha del borde.
 * En «Reels» el visor (`aside`) ocupa todo el alto de un lado (la derecha si `asideAfter`), con el ancho que se le dé, y el resto
 * —inspector y biblioteca, con el timeline debajo— se reparte lo que queda; si no hay nada más que enseñar, el visor es uno más.
 */
export function arrange(layout: LayoutId, visible: Record<PanelKey, boolean>): { flex: PanelKey; aside: PanelKey | null; asideAfter: boolean; items: Placed[] } {
  const rest = ORDER[layout].filter((p) => visible[p] && p !== 'viewer')
  const aside: PanelKey | null = (layout === 'reels' || layout === 'reelsRight') && rest.length > 0 ? 'viewer' : null
  const flex: PanelKey = aside ? (visible.inspector ? 'inspector' : 'library') : 'viewer'
  const shown = ORDER[layout].filter((p) => visible[p] && !(aside && p === 'viewer'))
  const items: Placed[] = []
  shown.forEach((panel, n) => {
    if (n > 0) {
      const before = shown[n - 1]
      const sized = before === flex ? panel : before
      items.push({ splitter: sized, after: sized === panel })
    }
    items.push({ panel })
  })
  return { flex, aside, asideAfter: layout === 'reelsRight', items }
}
