/**
 * Efectos en 3D: el cuadro como un plano que gira con perspectiva, enrollado en un cilindro o sobre
 * una esfera. Usan los mismos números que los demás, así que valen en cualquier capa (en una de
 * ajuste, mueven toda la escena como una cámara que da la vuelta).
 */
import type { Params } from './animfx.ts'

type Row = [group: string, id: string, name: string, at: (t: number, a: number) => Params]

const GROUP = '3D y volumen'
const SPIN = Math.PI * 2

/** Fuera del plano o del cuerpo no hay imagen: se queda transparente. */
const solid = (id: string, name: string, at: (t: number, a: number) => Params): Row => [GROUP, id, name, (t, a) => ({ edge: 1, persp: 3, ...at(t, a) })]

/** Con poca fuerza el radio es enorme y se ve plano; sin fuerza, no hay cuerpo. */
const radius = (a: number, near: number) => (a < 0.02 ? 0 : near + (1 - a) * 4)

export const SOLID_EFFECTS: Row[] = [
  solid('rot3d', 'Girar en 3D', (_, a) => ({ ry: 0.75 * a })),
  solid('tilt3d', 'Inclinar hacia atrás', (_, a) => ({ rx: -0.65 * a })),
  solid('turn3d', 'Giro 3D continuo', (t, a) => ({ ry: t * 1.1 * a })),
  solid('swing3d', 'Balanceo en 3D', (t, a) => ({ ry: 0.5 * a * Math.sin(t * 2), rx: 0.16 * a * Math.sin(t * 1.3) })),
  solid('flip3d', 'Voltear como carta', (t, a) => ({ ry: a * Math.PI * (0.5 - 0.5 * Math.cos((t % 3) / 3 * SPIN)) })),
  solid('cylinder', 'Cilindro', (t, a) => ({ cyl: radius(a, 0.42), cylturn: t * 0.8 })),
  solid('cylinderstill', 'Cilindro quieto', (_, a) => ({ cyl: radius(a, 0.42) })),
  solid('ripple', 'Ondulación radial', (t, a) => ({ rip: 0.035 * a, ripf: 34, ripph: -t * 7 })),
  solid('bend', 'Doblar', (_, a) => ({ bendy: 0.55 * a })),
  solid('flag', 'Bandera ondeando', (t, a) => ({ bendy: 0.18 * a * Math.sin(t * 3), rip: 0.0 })),
  solid('sphere', 'Esfera', (t, a) => ({ sph: radius(a, 0.42), sphturn: t * 0.7 })),
  solid('spherestill', 'Esfera quieta', (_, a) => ({ sph: radius(a, 0.42) })),
]
