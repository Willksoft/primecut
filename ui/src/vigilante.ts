/**
 * El enganche entre el editor y los proyectos compartidos. Lo rellena compartido.ts; vacío, el editor va como siempre.
 * Está aparte para que el almacén no tenga que cargar nada de Google Drive.
 */
import type { State } from './store'

export const vigilante = {
  /** Un cambio en el montaje. Verdadero si no toca editar (lo hace otra persona) y ya se ha deshecho. */
  frena: (_ahora: State, _antes: State): boolean => false,
  /** El proyecto se acaba de guardar en este equipo. */
  guardado: (_id: string): void => {},
  /** Cuánto va del archivo que sube o baja (0 a 1). */
  progreso: (_valor: number): void => {},
  /** Se deja el proyecto: lo que falte se sube y se suelta el turno. */
  salir: (): Promise<void> => Promise.resolve(),
}
