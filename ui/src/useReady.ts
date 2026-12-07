import { useEffect, useSyncExternalStore } from 'react'
import { loadReady, onReadyChange, readyVersion } from './model/ready'

/**
 * Pide las recreaciones (llegan aparte) y vuelve a pintar cuando están. Lo usa todo lo que enseña
 * los proyectos listos o cosas sacadas de ellos: si no, ese panel se quedaría sin ellas.
 */
export function useReady(): number {
  useEffect(() => {
    // Si el archivo no llega, se queda lo de siempre; el panel no se rompe.
    void loadReady().catch(() => undefined)
  }, [])
  return useSyncExternalStore(onReadyChange, readyVersion)
}
