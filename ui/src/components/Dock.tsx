/** Las acciones principales de un módulo, flotando abajo de la biblioteca. */
import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** El sitio reservado al pie de la biblioteca. */
export const DockPlace = createContext<HTMLElement | null>(null)

/** Pinta sus botones al pie de la biblioteca; fuera de ella (en una prueba, por ejemplo) salen donde estén. */
export function Dock({ children }: { children: ReactNode }) {
  const place = useContext(DockPlace)
  const bar = <div className="module-dock">{children}</div>
  return place ? createPortal(bar, place) : bar
}
