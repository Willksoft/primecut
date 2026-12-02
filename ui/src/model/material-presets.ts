/**
 * Todos los materiales listos para poner: cada acabado una vez; colores, relieve y reflejos se
 * cambian después en «Estilo». Los usan el módulo «Materiales» y los agentes.
 */
import { GLASS_BLUR } from './glass.ts'
import { GRADIENTS, ORBS } from './gradients.ts'
import { materialOf, METALS, type Material, type MaterialKind } from './material.ts'
import { shaped } from './shapes.ts'
import type { Title } from './title.ts'

export interface MaterialPreset {
  id: string
  name: string
  group: string
  /** Sin material, lo que se pone es el cristal que solo desenfoca. */
  material?: Material
  backdrop?: number
  /** Un acabado sacado de un proyecto: colores en degradado, relleno de la forma y resplandor. */
  finish?: { colors: string[]; paint?: string; glow?: { color: string; size: number; strength: number } }
}

const made = (group: string, id: string, name: string, kind: MaterialKind, change: Partial<Material> = {}): MaterialPreset => ({
  group,
  id,
  name,
  material: { ...materialOf(kind), ...change },
})

export const MATERIAL_PRESETS: MaterialPreset[] = [
  ...ORBS.map((x) => made('Orbes', x.id, x.name, 'orb', { design: x.id, tint: x.colors[0], tint2: x.colors[1], tint3: x.colors[2] })),
  ...GRADIENTS.map((x) => made('Degradados', `degradado-${x.id}`, x.name, 'gradient', { design: x.id, tint: x.colors[0], tint2: x.colors[1], tint3: x.colors[2] })),

  // El cromo y el grafito lucen con más contraste; el resto, suaves.
  ...METALS.map(([id, name, tint]) => made('Metal', `metal-${id}`, name, 'metal', { tint, inside: id === 'cromo' || id === 'grafito' ? 0.8 : id.startsWith('oro') ? 0.08 : 0.25 })),
  made('Metal', 'metal-cepillado', 'Acero cepillado', 'metal', { tint: '#c3c8d0', brush: 0.7, grain: 0.15 }),
  made('Metal', 'metal-oro-viejo', 'Oro envejecido', 'metal', { tint: '#d9ac52', grain: 0.4, shine: 0.7, inside: 0.2 }),

  made('Cristal', 'cristal-lila', 'Cristal lila', 'glass'),
  made('Cristal', 'cristal-claro', 'Cristal claro', 'glass', { tint: '#ffffff', tint2: '#d7e8ff' }),
  made('Cristal', 'cristal-azul', 'Cristal azul', 'glass', { tint: '#6fb6ff', tint2: '#8affe8' }),
  made('Cristal', 'cristal-ambar', 'Cristal ámbar', 'glass', { tint: '#ffbd55', tint2: '#ff7a59' }),
  made('Cristal', 'cristal-humo', 'Cristal ahumado', 'glass', { tint: '#3b3f4a', tint2: '#14161c' }),

  made('Liquid glass', 'liquido', 'Liquid glass', 'liquid'),
  made('Liquid glass', 'liquido-profundo', 'Liquid glass grueso', 'liquid', { depth: 0.045, refraction: 0.07 }),
  made('Liquid glass', 'liquido-rosa', 'Liquid glass rosa', 'liquid', { tint: '#ffd0e4', tint2: '#ffffff' }),
  made('Liquid glass', 'liquido-oscuro', 'Liquid glass oscuro', 'liquid', { tint: '#1a1d26', tint2: '#3a4258' }),

  made('Desenfocado', 'velo-blanco', 'Velo blanco', 'frost'),
  made('Desenfocado', 'velo-negro', 'Velo negro', 'frost', { tint: '#05070d', inside: 0.4 }),
  { group: 'Desenfocado', id: 'solo-desenfoque', name: 'Solo desenfocar', backdrop: GLASS_BLUR },

  made('Luz', 'iridiscente', 'Iridiscente', 'iridescent'),
  made('Luz', 'iridiscente-lleno', 'Iridiscente lleno', 'iridescent', { inside: 0.8 }),
  made('Luz', 'iridiscente-menta', 'Iridiscente menta', 'iridescent', { tint: '#37e8de', tint2: '#8b5cf6', tint3: '#c6f432' }),
  made('Luz', 'borde-cian', 'Borde cian', 'edge'),
  made('Luz', 'borde-naranja', 'Borde naranja', 'edge', { tint: '#ff7a1a', tint2: '#ffd9a8' }),
  made('Luz', 'borde-violeta', 'Borde violeta', 'edge', { tint: '#8b5cf6', tint2: '#d9c8ff' }),

  // Neón: el filo encendido del color sobre un fondo casi negro del mismo tono.
  made('Neón', 'neon-blanco', 'Neón blanco', 'edge', { tint: '#ffffff', tint2: '#d6ecff', tint3: '#0b1018', inside: 0.35 }),
  made('Neón', 'neon-cian', 'Neón cian', 'edge', { tint: '#26e6d6', tint2: '#b9fff7', tint3: '#031311', inside: 0.35 }),
  made('Neón', 'neon-azul', 'Neón azul', 'edge', { tint: '#2a8bff', tint2: '#b8d8ff', tint3: '#030a1c', inside: 0.35 }),
  made('Neón', 'neon-violeta', 'Neón violeta', 'edge', { tint: '#9a66ff', tint2: '#e0d2ff', tint3: '#0a0518', inside: 0.35 }),
  made('Neón', 'neon-rosa', 'Neón rosa', 'edge', { tint: '#ff3fa8', tint2: '#ffc4e4', tint3: '#18030f', inside: 0.35 }),
  made('Neón', 'neon-rojo', 'Neón rojo', 'edge', { tint: '#ff2a2a', tint2: '#ffc0b8', tint3: '#180303', inside: 0.35 }),
  made('Neón', 'neon-naranja', 'Neón naranja', 'edge', { tint: '#ff8a1f', tint2: '#ffe0b8', tint3: '#180a03', inside: 0.35 }),
  made('Neón', 'neon-verde', 'Neón verde', 'edge', { tint: '#3dff8a', tint2: '#c4ffdc', tint3: '#03120a', inside: 0.35 }),

  made('Manchas', 'manchas-cielo', 'Manchas cielo', 'aura'),
  made('Manchas', 'manchas-atardecer', 'Manchas atardecer', 'aura', { tint: '#ffb07a', tint2: '#ff3d7f', tint3: '#ffe9a8' }),
  made('Manchas', 'manchas-noche', 'Manchas de noche', 'aura', { tint: '#14162a', tint2: '#5b3df5', tint3: '#10c4ee' }),
]

/** La capa nueva que se crea con un material: un círculo para los orbes y una tarjeta para lo demás. */
export function materialLayer(preset: MaterialPreset): Title {
  const round = preset.material?.kind === 'orb'
  const shape = round ? { kind: 'circle', width: 0.4, height: 0.4 } : { kind: 'rect', width: 0.5, height: 0.3, corner: 0.5 }
  return dressed({ ...shaped(shape.kind), color: '#ffffff', shape }, preset)
}

/** La capa con ese material (o ese cristal) y sin lo que sobraba del anterior. */
export function dressed(title: Title, preset: MaterialPreset): Title {
  const { material: _, materialKeys: __, materialColors: ___, backdrop: ____, ...rest } = title
  if (preset.finish) {
    const { colors, paint, glow } = preset.finish
    const out: Title = { ...rest, color: colors[0], ...(glow ? { fx: { ...rest.fx, glow } } : {}) }
    if (out.shape) return { ...out, shape: { ...out.shape, color2: colors[1], color3: colors[2], paint } as Title['shape'] }
    return { ...out, gradient: colors.length > 1 ? colors : undefined }
  }
  return preset.material ? { ...rest, material: { ...preset.material } } : { ...rest, backdrop: preset.backdrop }
}

/** Sin ningún material. */
export function undressed(title: Title): Title {
  const { material: _, materialKeys: __, materialColors: ___, ...rest } = title
  return { ...rest, backdrop: title.shape?.paint === 'cristal' ? 0 : undefined }
}
