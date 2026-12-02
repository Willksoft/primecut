/**
 * Las vistas del visor, como en After Effects: además de lo que ve la cámara activa, se puede mirar la
 * escena desde delante, detrás, la izquierda, la derecha, arriba, abajo o desde donde se arrastre.
 * Solo cambia cómo lo miras: el proyecto y la exportación siguen con la cámara de verdad.
 */
import { DISTANCE, orient, type Camera } from './solid3d.ts'

export type ViewId = 'active' | 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'custom'

export const VIEWS: { id: ViewId; name: string; about: string }[] = [
  { id: 'active', name: 'Cámara activa', about: 'Lo que ve la cámara encendida del proyecto (sin ninguna, la de siempre)' },
  { id: 'front', name: 'Frontal', about: 'De frente, sin mover nada: la cámara de siempre' },
  { id: 'back', name: 'Atrás', about: 'Desde detrás de la escena' },
  { id: 'left', name: 'Izquierda', about: 'Desde el lado izquierdo: se ve a qué profundidad está cada capa' },
  { id: 'right', name: 'Derecha', about: 'Desde el lado derecho' },
  { id: 'top', name: 'Arriba', about: 'Desde arriba' },
  { id: 'bottom', name: 'Abajo', about: 'Desde abajo' },
  { id: 'custom', name: 'Personalizada', about: 'Arrastra sobre el visor para girar alrededor de la escena' },
]

export const viewName = (id: ViewId) => VIEWS.find((v) => v.id === id)?.name ?? id

/** Desde dónde se mira en la vista personalizada: vuelta y altura en grados. */
export interface Orbit {
  yaw: number
  pitch: number
}

/** Desde los lados, arriba y abajo se mira de más lejos para que quepa toda la escena (lo del centro se ve a 1/2,6 de su tamaño). */
export const OVERVIEW = 2.6

export const START_ORBIT: Orbit = { yaw: -35, pitch: -20 }

/** No se da la vuelta por arriba ni por abajo del todo. */
export const clampOrbit = (o: Orbit): Orbit => ({ yaw: ((((o.yaw + 180) % 360) + 360) % 360) - 180, pitch: Math.max(-89, Math.min(89, o.pitch)) })

/** La cámara de esa vista: null = la del proyecto. Siempre a la distancia normal del centro de la escena. */
export function viewCamera(view: ViewId, orbit: Orbit, aspect: number): Camera | null {
  if (view === 'active') return null
  const [pitch, yaw] =
    view === 'front' ? [0, 0] : view === 'back' ? [0, 180] : view === 'left' ? [0, 90] : view === 'right' ? [0, -90] : view === 'top' ? [-90, 0] : view === 'bottom' ? [90, 0] : [orbit.pitch, orbit.yaw]
  if (view === 'front') return { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, focus: DISTANCE, aperture: 0, lens: 50 }
  // El ojo está lejos del centro, mirando hacia él: ojo = −distancia × hacia dónde mira.
  const m = orient(pitch, yaw)
  const far = DISTANCE * OVERVIEW
  const eye = [-far * m[2], -far * m[5], -far * m[8]]
  return { x: eye[0] / aspect, y: eye[1], z: eye[2] + DISTANCE, rotX: pitch, rotY: yaw, focus: DISTANCE, aperture: 0, lens: 50 }
}
