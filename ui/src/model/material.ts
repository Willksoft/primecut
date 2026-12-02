/**
 * Materiales de un texto o una forma: metal, cristal, cristal líquido e iridiscente. Se calculan a
 * partir de la silueta de la capa (relieve, reflejos y luz de borde), así valen para cualquier letra o
 * figura y siguen su animación.
 */
export type MaterialKind = 'metal' | 'glass' | 'liquid' | 'iridescent' | 'frost' | 'edge' | 'aura' | 'gradient' | 'orb'

/** Lo que se puede animar de un material. */
export type MaterialNumber = 'depth' | 'shine' | 'angle' | 'speed' | 'grain' | 'brush' | 'inside' | 'frost' | 'refraction' | 'adapt'
export type MaterialColor = 'tint' | 'tint2' | 'tint3'

export interface Material {
  kind: MaterialKind
  /** Colores: el principal y, en cristal e iridiscente, los que se mezclan con él. */
  tint?: string
  tint2?: string
  tint3?: string
  /** Ancho del canto redondeado, en fracción del alto del cuadro. */
  depth?: number
  /** Fuerza de los reflejos, de 0 a 2. */
  shine?: number
  /** De dónde viene la luz, en grados (-90 = arriba). */
  angle?: number
  /** Cuánto se mueven los reflejos; 0 = quietos. */
  speed?: number
  /** Textura: grano fino y metal cepillado, de 0 a 1. */
  grain?: number
  brush?: number
  /** Iridiscente: cuánto color lleva por dentro (0 = oscuro con el canto encendido). En el metal, el contraste del reflejo. */
  inside?: number
  /** Degradado: cuál de los diseños (ver gradients.ts). */
  design?: string
  /** De 0 a 1: cuánto envuelve cada letra y cada figura. Sin él, lo decide la forma (ver adaptFor). */
  adapt?: number
  /** Cristales: cuánto se desenfoca lo de debajo (fracción del alto) y cuánto lo tuerce el canto. */
  frost?: number
  refraction?: number
}

export const MATERIAL_KINDS: [id: MaterialKind, name: string][] = [
  ['metal', 'Metal'],
  ['glass', 'Cristal'],
  ['liquid', 'Cristal líquido'],
  ['iridescent', 'Iridiscente'],
  ['frost', 'Desenfocado (sin borde)'],
  ['edge', 'Borde de luz'],
  ['aura', 'Manchas de color'],
  ['gradient', 'Degradado de luz'],
  ['orb', 'Orbe'],
]

/** Los metales, como colores para elegir. */
export const METALS: [id: string, name: string, tint: string][] = [
  ['cromo', 'Cromo', '#dde6f2'],
  ['plata', 'Plata', '#c3c8d0'],
  ['oro', 'Oro', '#ffcb5c'],
  ['oro-rosa', 'Oro rosa', '#e9a99a'],
  ['cobre', 'Cobre', '#d98455'],
  ['grafito', 'Grafito', '#7a808c'],
]

/** Lo que desenfoca de fábrica el cristal líquido lo de debajo (fracción del alto). Con menos casi no se nota. */
export const LIQUID_BLUR = 0.018
/** Lo que desenfocaba antes de que se subiera: los proyectos guardados con ese valor pasan al nuevo. */
export const OLD_LIQUID_BLUR = 0.004

const BASE: Record<MaterialKind, Material> = {
  metal: { kind: 'metal', tint: '#dde6f2', depth: 0.012, shine: 1, angle: -70, speed: 0, grain: 0, brush: 0, inside: 0.35 },
  glass: { kind: 'glass', tint: '#b9b4ff', tint2: '#ff9ec4', depth: 0.016, shine: 1, angle: -70, speed: 0, grain: 0, frost: 0.012 },
  liquid: { kind: 'liquid', tint: '#ffffff', tint2: '#cfe4ff', depth: 0.026, shine: 1, angle: -60, speed: 0, grain: 0, frost: LIQUID_BLUR, refraction: 0.035 },
  iridescent: { kind: 'iridescent', tint: '#6f8cff', tint2: '#ff5fb0', tint3: '#ffae5c', depth: 0.012, shine: 1, angle: -70, speed: 0.4, grain: 0 },
  // El velo: `inside` es cuánto tiñe.
  frost: { kind: 'frost', tint: '#ffffff', inside: 0.18, depth: 0.012, speed: 0, grain: 0.04, frost: 0.035 },
  // Fondo oscuro, color hacia el lado de la luz y un filo fino encendido.
  edge: { kind: 'edge', tint: '#35d3e8', tint2: '#aef6ff', tint3: '#0b0c10', depth: 0.01, shine: 1, angle: 0, speed: 0, grain: 0, inside: 0.6 },
  // Los degradados de las referencias; `shine` es el brillo del canto y `brush` la trama de puntos.
  gradient: { kind: 'gradient', design: 'brasa', tint: '#f5240c', tint2: '#ff8a3c', tint3: '#140410', depth: 0.026, shine: 1, speed: 0.5, grain: 0.05, brush: 0 },
  // Las esferas de los proyectos; van mejor sobre un círculo.
  orb: { kind: 'orb', design: 'orbe-plata', tint: '#e9e9e9', tint2: '#7d7d7d', tint3: '#2c2c2c', depth: 0.02, shine: 1, speed: 1, grain: 0 },
  // Manchas de luz que se mueven sobre un color base.
  aura: { kind: 'aura', tint: '#8ec9ff', tint2: '#1f7bff', tint3: '#f2e3d5', depth: 0.008, shine: 1, speed: 0.5, grain: 0, inside: 1 },
}

export const materialOf = (kind: MaterialKind): Material => ({ ...BASE[kind] })

/** Con lo que falte puesto. */
export const filled = (material: Material): Material => ({ ...BASE[material.kind], ...material })

/** Los que dejan ver (y desenfocan o tuercen) lo que hay debajo. */
/**
 * Cuánto sigue la forma un material si no se ha dicho. En rectángulos y círculos la caja ya es la
 * forma: ahí se pintan como en las muestras. En letras y figuras con recovecos, la envuelven.
 */
export function adaptFor(material: Material, shape: string | undefined): number {
  if (material.adapt !== undefined) return material.adapt
  if (shape === 'rect' || shape === 'circle') return 0
  return material.kind === 'orb' ? 1 : material.kind === 'gradient' ? 0.75 : 0
}

export const seeThrough = (material: Material | undefined): boolean => material?.kind === 'glass' || material?.kind === 'liquid' || material?.kind === 'frost'
