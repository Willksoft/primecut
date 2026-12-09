/**
 * Las transiciones agrupadas por familia: una ficha por diseño y, en sus ajustes, la
 * dirección, el tamaño o el color que antes eran fichas distintas. Todos los identificadores
 * de siempre siguen valiendo: esto solo cambia lo que se enseña.
 */
import { isOwn, OWN } from './ktrans'
import { TRANSITIONS } from './fx'
import { MIL_FAMILIES, milId, milParts } from './ktrans-mil'
import { GRIDS, GRID_ORDERS } from './gridwipe'
import { PIXEL_DIRECTIONS } from './pixelwipe'

/** Las propias y las de siempre, sin depender de en qué orden se hayan registrado. */
const ALL = [...OWN.map(({ id, name, group }) => ({ id, name, group })), ...TRANSITIONS.filter((t) => !isOwn(t.id))]

export interface Variant {
  id: string
  name: string
  /** En las de «Mil», el movimiento que hay dentro del identificador. */
  moveId?: string
}

export interface Family {
  id: string
  name: string
  group: string
  mil: boolean
  variants: Variant[]
}

const mil = (): Family[] =>
  MIL_FAMILIES.map((family) => ({
    id: milId(family.variants[0].moveId, 'limpio'),
    name: family.name,
    group: `Mil · ${family.name}`,
    mil: true,
    variants: family.variants.map((variant) => ({ id: milId(variant.moveId, 'limpio'), name: variant.name, moveId: variant.moveId })),
  }))

const directions = (name: string, group: string, ids: [string, string][]): Family => ({
  id: ids[0][0],
  name,
  group,
  mil: false,
  variants: ids.map(([id, label]) => ({ id, name: label })),
})

const CAMERA_WAYS: [string, string][] = [
  ['k-camleft', '←'],
  ['k-camright', '→'],
  ['k-camup', '↑'],
  ['k-camdown', '↓'],
]
const WHIP_WAYS: [string, string][] = [
  ['k-whipleft', '←'],
  ['k-whipright', '→'],
  ['k-whipup', '↑'],
  ['k-whipdown', '↓'],
  ['k-whipul', '↖'],
  ['k-whipur', '↗'],
  ['k-whipdl', '↙'],
  ['k-whipdr', '↘'],
]
const BOUNCE_WAYS: [string, string][] = [
  ['k-bouncel', '←'],
  ['k-bouncer', '→'],
  ['k-bounceu', '↑'],
  ['k-bounced', '↓'],
  ['k-bounceul', '↖'],
  ['k-bounceur', '↗'],
  ['k-bouncedl', '↙'],
  ['k-bouncedr', '↘'],
]
const ELASTIC_WAYS: [string, string][] = [
  ['k-elasticl', '←'],
  ['k-elasticr', '→'],
  ['k-elasticu', '↑'],
  ['k-elasticd', '↓'],
  ['k-elasticul', '↖'],
  ['k-elasticur', '↗'],
  ['k-elasticdl', '↙'],
  ['k-elasticdr', '↘'],
]
const DRIFT_WAYS: [string, string][] = [
  ['k-driftl', '←'],
  ['k-driftr', '→'],
  ['k-driftu', '↑'],
  ['k-driftd', '↓'],
]
const UNFOLD_WAYS: [string, string][] = [
  ['k-unfoldl', '←'],
  ['k-unfoldr', '→'],
  ['k-unfoldu', '↑'],
  ['k-unfoldd', '↓'],
]
const SWEEP_WAYS: [string, string][] = [
  ['k-lightsweepl', '←'],
  ['k-lightsweepr', '→'],
  ['k-lightsweepu', '↑'],
  ['k-lightsweepd', '↓'],
]
const CORNER_WAYS: [string, string][] = [
  ['k-cornerintl', '↖'],
  ['k-cornerintr', '↗'],
  ['k-cornerinbl', '↙'],
  ['k-cornerinbr', '↘'],
]
const GROW_WAYS: [string, string][] = [
  ['k-growtl', '↖'],
  ['k-growtr', '↗'],
  ['k-growbl', '↙'],
  ['k-growbr', '↘'],
]
const HINGE_WAYS: [string, string][] = [
  ['k-hingetl', '↖'],
  ['k-hingetr', '↗'],
  ['k-hingebl', '↙'],
  ['k-hingebr', '↘'],
]
const PUSH_ZOOM_WAYS: [string, string][] = [
  ['k-pushzooml', '←'],
  ['k-pushzoomr', '→'],
  ['k-pushzoomu', '↑'],
  ['k-pushzoomd', '↓'],
]
const PUSH_SPIN_WAYS: [string, string][] = [
  ['k-pushspinl', '←'],
  ['k-pushspinr', '→'],
  ['k-pushspinu', '↑'],
  ['k-pushspind', '↓'],
]
const GOLPE_WAYS: [string, string][] = [
  ['k-golpeIzq', 'izquierda'],
  ['k-golpeDer', 'derecha'],
  ['k-golpeAlto', 'arriba'],
  ['k-golpeBajo', 'abajo'],
]
const LIGHT_COLORS: [string, string][] = [
  ['k-lightred', 'roja'],
  ['k-lightorange', 'naranja'],
  ['k-lightgold', 'dorada'],
  ['k-lightgreen', 'verde'],
  ['k-lightcyan', 'cian'],
  ['k-lightblue', 'azul'],
  ['k-lightviolet', 'violeta'],
  ['k-lightpink', 'rosa'],
]

/** El barrido de píxeles: una ficha con sus seis direcciones (ver pixelwipe.ts). */
const PIXEL_WAYS: [string, string][] = PIXEL_DIRECTIONS.map((d) => [`k-pw-${d.id}`, d.arrow])

/** La cuadrícula: una ficha por tamaño, con sus diez órdenes (ver gridwipe.ts). */
const GRID_FAMILIES: Family[] = GRIDS.map((grid) =>
  directions(`Cuadrícula ${grid.cols}×${grid.rows}`, 'Cuadrícula', GRID_ORDERS.map((order) => [`k-gw-${grid.id}-${order.id}`, order.name])),
)

/** Una ficha por familia; el resto de transiciones, cada una con su diseño, se quedan como están. */
export const TRANSITION_FAMILIES: Family[] = [
  ...GRID_FAMILIES,
  directions('Barrido de píxeles', 'Barrido de píxeles', PIXEL_WAYS),
  ...mil(),
  directions('Latigazo', 'Latigazo', WHIP_WAYS),
  directions('Rebote', 'Deslizar con rebote', BOUNCE_WAYS),
  directions('Elástico', 'Elástico', ELASTIC_WAYS),
  directions('Barrido borroso', 'Desenfoque', DRIFT_WAYS),
  directions('Desplegar', 'Desplegar', UNFOLD_WAYS),
  directions('Giro de cámara', 'Cámara', CAMERA_WAYS),
  directions('Zoom a la esquina', 'Esquinas', CORNER_WAYS),
  directions('Crece desde una esquina', 'Esquinas', GROW_WAYS),
  directions('Bisagra', 'Esquinas', HINGE_WAYS),
  directions('Barrido de luz', 'Luces', SWEEP_WAYS),
  directions('Empujar y alejar', 'Empujar', PUSH_ZOOM_WAYS),
  directions('Empujar girando', 'Empujar', PUSH_SPIN_WAYS),
  directions('Golpe', 'Choques', GOLPE_WAYS),
  directions('Luz de color', 'Luces', LIGHT_COLORS),
]

const byVariant = new Map<string, Family>()
for (const family of TRANSITION_FAMILIES) for (const variant of family.variants) byVariant.set(variant.id, family)

const SPECIFIC_BASES = new Set(TRANSITION_FAMILIES.map((family) => family.id))
const SPECIFIC_ONLY = new Set(
  TRANSITION_FAMILIES.flatMap((family) => family.variants.map((variant) => variant.id)).filter((id) => !SPECIFIC_BASES.has(id)),
)
/** Los grupos con muchos diseños distintos: una ficha con un desplegable para elegirlos. */
const FOLD_GROUPS = ['Zoom', 'Giros', 'Cine', 'Luces', 'Máscaras', 'Texturas', 'Cámara', 'Novedades', 'Fluidos', 'Barridos', 'Movimiento', 'Formas', 'Fundidos']

export const GROUP_FAMILIES: Family[] = FOLD_GROUPS.flatMap((group) => {
  const seen = new Set<string>()
  const variants = ALL.filter((t) => t.group === group && !SPECIFIC_ONLY.has(t.id.split('~')[0]) && !t.id.startsWith('k-m-'))
    .map((t) => ({ id: t.id.split('~')[0], name: t.name }))
    .filter((variant) => (seen.has(variant.id) ? false : (seen.add(variant.id), true)))
  return variants.length > 1 ? [{ id: variants[0].id, name: group, group, mil: false, variants }] : []
})

const byGroupVariant = new Map<string, Family>()
for (const family of GROUP_FAMILIES) for (const variant of family.variants) byGroupVariant.set(variant.id, family)

/** La ficha de grupo (Zoom, Giros…), si la transición es una de sus variantes. */
export function groupFamilyOf(id: string): Family | undefined {
  const direct = byGroupVariant.get(id.split('~')[0])
  if (direct) return direct
  // Una dirección (por ejemplo, «Giro de cámara →») cuenta como su diseño base dentro del grupo.
  const specific = familyOf(id)
  return specific ? byGroupVariant.get(specific.id) : undefined
}

/** La familia de una transición, esté puesta con el acabado que esté. */
export function familyOf(id: string): Family | undefined {
  const clean = id.split('~')[0]
  const direct = byVariant.get(clean)
  if (direct) return direct
  const parts = milParts(clean)
  if (!parts) return undefined
  return TRANSITION_FAMILIES.find((family) => family.mil && family.variants.some((variant) => variant.moveId === parts.moveId))
}

/** La variante que está puesta dentro de su familia. */
export function variantOf(family: Family, id: string): Variant {
  const clean = id.split('~')[0]
  if (family.mil) {
    const parts = milParts(clean)
    return family.variants.find((variant) => variant.moveId === parts?.moveId) ?? family.variants[0]
  }
  return family.variants.find((variant) => variant.id === clean) ?? family.variants[0]
}

/** El identificador de otra variante, conservando el acabado y el ritmo que ya tenía. */
export function withVariant(family: Family, variant: Variant, current: string): string {
  const [clean, rhythm] = current.split('~')
  const id = family.mil ? milId(variant.moveId!, milParts(clean)?.accent ?? 'limpio') : variant.id
  return rhythm ? `${id}~${rhythm}` : id
}

export const FAMILY_BASES = new Set([...SPECIFIC_BASES, ...GROUP_FAMILIES.map((family) => family.id)])
const GROUP_ONLY = new Set(GROUP_FAMILIES.flatMap((family) => family.variants.map((variant) => variant.id)).filter((id) => !FAMILY_BASES.has(id)))

/** Las que solo son una variante de otra ficha: no salen sueltas en la lista. */
export function isVariantOnly(id: string): boolean {
  const clean = id.split('~')[0]
  if (SPECIFIC_ONLY.has(clean) || GROUP_ONLY.has(clean)) return true
  // Las de «Mil» con otro acabado se cambian con el desplegable de la transición puesta.
  return clean.startsWith('k-m-') && !FAMILY_BASES.has(clean)
}
