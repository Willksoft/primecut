/** Lo que se hace sobre el propio visor con un texto elegido: escribirlo allí mismo y el menú del clic derecho. */
import { create } from 'zustand'
import type { MenuAt } from './components/TimelineMenu'

interface ViewerUi {
  /** El texto que se está escribiendo sobre el visor. */
  editing: number | null
  /** El menú de opciones abierto sobre el visor. */
  menu: MenuAt | null
  edit: (id: number | null) => void
  openMenu: (menu: MenuAt | null) => void
}

export const useViewerUi = create<ViewerUi>((set) => ({
  editing: null,
  menu: null,
  edit: (editing) => set({ editing, menu: null }),
  openMenu: (menu) => set({ menu }),
}))
