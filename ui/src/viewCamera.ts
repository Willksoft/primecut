/**
 * Desde dónde se mira el visor (ver model/viewcam.ts). No se guarda en el proyecto ni se recuerda
 * entre sesiones: al abrir, siempre se ve lo que ve la cámara activa.
 */
import { create } from 'zustand'
import { clampOrbit, START_ORBIT, type Orbit, type ViewId } from './model/viewcam'

export const useViewCamera = create<{ view: ViewId; orbit: Orbit }>()(() => ({ view: 'active', orbit: START_ORBIT }))

export function setView(view: ViewId): void {
  useViewCamera.setState({ view })
}

/** Gira la vista personalizada (grados) y se queda en ella. */
export function turnView(dYaw: number, dPitch: number): void {
  const { orbit } = useViewCamera.getState()
  useViewCamera.setState({ view: 'custom', orbit: clampOrbit({ yaw: orbit.yaw + dYaw, pitch: orbit.pitch + dPitch }) })
}
