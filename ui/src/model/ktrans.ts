/**
 * Transiciones propias: cada lado se transforma con los números de siempre (ver
 * animfx.ts) y el que entra va encima del que sale. `p` va de 0 a 1.
 */
import { pack, type Params } from './animfx.ts'
import { TRANSITIONS } from './fx.ts'
import { MORE, type Own } from './ktrans-more.ts'
import { THOUSAND } from './ktrans-mil.ts'
import { BULK_TRANSITIONS } from './ktrans-bulk.ts'
import { easeOf } from './motion.ts'
import { GRIDS, GRID_ORDERS, gridWipe } from './gridwipe.ts'
import { PIXEL_DIRECTIONS, pixelWipe } from './pixelwipe.ts'

const own = (group: string, id: string, name: string, at: Own['at']): Own => ({ group, id: `k-${id}`, name, at })

const TURN = Math.PI * 2
const ease = (p: number) => p * p * (3 - 2 * p)
/** Sube de 0 a 1 y vuelve: máximo justo en medio. */
const hump = (p: number) => Math.sin(p * Math.PI)
/** Solo se ve el de después a partir de la mitad. */
const late = (p: number) => (p < 0.5 ? 0 : 1)
const half = (p: number) => ({ out: Math.min(1, p * 2), into: Math.max(0, p * 2 - 1) })
/** Cruce suave alrededor de la mitad. */
const cross = (p: number) => Math.max(0, Math.min(1, (p - 0.35) / 0.3))

const whip = (dx: number, dy: number) => (p: number) => {
  const k = ease(p)
  const blur = 0.045 * hump(p)
  return { a: { dx: dx * k, dy: dy * k, blur, edge: 1 }, b: { dx: dx * (k - 1), dy: dy * (k - 1), blur, edge: 1 } }
}

/** El barrido de píxeles: el de después aparece encima por bloques (lo último que se hizo, va primero). */
const PIXEL_TRANSITIONS: Own[] = PIXEL_DIRECTIONS.map((d) =>
  own('Barrido de píxeles', `pw-${d.id}`, `Barrido de píxeles ${d.arrow}`, (p) => ({ a: {}, b: pixelWipe(1 - ease(p), d.angle, { tint: 0.2 }) })),
)

/** La cuadrícula: el de después va encima, baldosa a baldosa, en el orden elegido (ver gridwipe.ts). */
const GRID_TRANSITIONS: Own[] = GRIDS.flatMap((grid) =>
  GRID_ORDERS.map((order, index) =>
    own(`Cuadrícula ${grid.cols}×${grid.rows}`, `gw-${grid.id}-${order.id}`, `Cuadrícula ${grid.cols}×${grid.rows} · ${order.name}`, (p) => ({ a: {}, b: gridWipe(1 - p, grid, index) })),
  ),
)

export const OWN: Own[] = [
  ...GRID_TRANSITIONS,
  ...PIXEL_TRANSITIONS,
  own('Zoom', 'zoomin', 'Zoom adentro', (p) => ({ a: { zoom: 1 + 1.6 * ease(p) }, b: { zoom: 0.5 + 0.5 * ease(p), alpha: cross(p) } })),
  own('Zoom', 'zoomout', 'Zoom afuera', (p) => ({ a: { zoom: 1 - 0.4 * ease(p) }, b: { zoom: 2.6 - 1.6 * ease(p), alpha: cross(p) } })),
  own('Zoom', 'zoomblur', 'Zoom desenfocado', (p) => ({ a: { zoom: 1 + 1.8 * ease(p), blur: 0.05 * hump(p) }, b: { zoom: 1 + 1.8 * (1 - ease(p)), blur: 0.05 * hump(p), alpha: cross(p) } })),
  own('Zoom', 'zoompunch', 'Golpe de zoom', (p) => ({ a: { zoom: 1 + 2.4 * p * p, split: 0.02 * p }, b: { zoom: 1 + 1.2 * (1 - p) ** 3, split: 0.02 * (1 - p), alpha: late(p), flash: p < 0.5 ? 0 : 0.8 * (1 - half(p).into) ** 3 } })),
  own('Zoom', 'zoomelastic', 'Zoom elástico', (p) => ({ a: {}, b: { zoom: Math.max(0.01, p >= 1 ? 1 : 2 ** (-8 * p) * Math.sin((p * 8 - 0.75) * (TURN / 3)) + 1), edge: 1, alpha: Math.min(1, p * 4) } })),
  own('Zoom', 'zoomspin', 'Zoom girando ↻', (p) => ({ a: { zoom: 1 + 2 * ease(p), angle: Math.PI * ease(p), blur: 0.02 * hump(p) }, b: { zoom: 1 + 2 * (1 - ease(p)), angle: -Math.PI * (1 - ease(p)), blur: 0.02 * hump(p), alpha: cross(p) } })),
  own('Zoom', 'zoomspinback', 'Zoom girando ↺', (p) => ({ a: { zoom: 1 + 2 * ease(p), angle: -Math.PI * ease(p) }, b: { zoom: 1 + 2 * (1 - ease(p)), angle: Math.PI * (1 - ease(p)), alpha: cross(p) } })),
  own('Zoom', 'zoomsmall', 'Se encoge y aparece', (p) => ({ a: { zoom: Math.max(0.01, 1 - ease(half(p).out)), edge: 1 }, b: { zoom: Math.max(0.01, ease(half(p).into)), edge: 1, alpha: late(p) } })),
  own('Zoom', 'zoomover', 'Crece encima', (p) => ({ a: {}, b: { zoom: 0.05 + 0.95 * ease(p), edge: 1 } })),
  own('Zoom', 'zoomaway', 'Se va al fondo', (p) => ({ a: { zoom: 1 - 0.55 * ease(p), edge: 1, dark: 0.6 * p }, b: { dx: 1 - ease(p), edge: 1 } })),

  own('Latigazo', 'whipleft', 'Latigazo ←', whip(-1, 0)),
  own('Latigazo', 'whipright', 'Latigazo →', whip(1, 0)),
  own('Latigazo', 'whipup', 'Latigazo ↑', whip(0, -1)),
  own('Latigazo', 'whipdown', 'Latigazo ↓', whip(0, 1)),

  own('Giros', 'spin', 'Remolino', (p) => ({ a: { angle: TURN * ease(p), zoom: Math.max(0.01, 1 - ease(p)), edge: 1 }, b: { angle: -TURN * (1 - ease(p)), zoom: Math.max(0.01, ease(p)), edge: 1 } })),
  own('Giros', 'flipx', 'Voltear de lado', (p) => ({ a: { sx: Math.max(0.002, Math.cos(half(p).out * (Math.PI / 2))), edge: 1 }, b: { sx: Math.max(0.002, Math.sin(half(p).into * (Math.PI / 2))), edge: 1, alpha: late(p) } })),
  own('Giros', 'flipy', 'Voltear de arriba', (p) => ({ a: { sy: Math.max(0.002, Math.cos(half(p).out * (Math.PI / 2))), edge: 1 }, b: { sy: Math.max(0.002, Math.sin(half(p).into * (Math.PI / 2))), edge: 1, alpha: late(p) } })),
  own('Giros', 'door', 'Cae como puerta', (p) => ({ a: {}, b: { angle: -1.6 * (1 - ease(p)), cx: 0, cy: 0, edge: 1 } })),
  own('Giros', 'drop', 'Cae y rebota', (p) => ({ a: {}, b: { dy: -Math.abs(Math.cos(p * 7)) * (1 - p) ** 2 - (p < 0.25 ? 1 - p * 4 : 0) * 0.5, edge: 1 } })),

  own('Impacto', 'flashwhite', 'Destello blanco', (p) => ({ a: { flash: Math.min(1, p * 2) ** 2 }, b: { flash: Math.min(1, (1 - p) * 2) ** 2, alpha: late(p) } })),
  own('Impacto', 'flashblack', 'Corte a negro', (p) => ({ a: { dark: Math.min(1, p * 2) }, b: { dark: Math.min(1, (1 - p) * 2), alpha: late(p) } })),
  own('Impacto', 'shake', 'Sacudida', (p) => {
    const jolt = { dx: 0.08 * Math.sin(p * 40) * hump(p), dy: 0.06 * Math.cos(p * 33) * hump(p), zoom: 1 + 0.2 * hump(p) }
    return { a: jolt, b: { ...jolt, alpha: late(p) } }
  }),
  own('Impacto', 'glitch', 'Glitch', (p) => {
    const noise = { slice: 0.28 * hump(p), bands: 18, seed: Math.floor(p * 16 + 1e-4), split: 0.045 * hump(p) }
    return { a: noise, b: { ...noise, alpha: late(p) } }
  }),
  own('Impacto', 'rgb', 'Colores que se separan', (p) => ({ a: { split: 0.12 * p, zoom: 1 + 0.2 * p }, b: { split: 0.12 * (1 - p), zoom: 1 + 0.2 * (1 - p), alpha: cross(p) } })),
  own('Impacto', 'pixel', 'Bloques', (p) => ({ a: { pixel: 0.14 * hump(p) }, b: { pixel: 0.14 * hump(p), alpha: late(p) } })),
  own('Impacto', 'blur', 'Desenfoque', (p) => ({ a: { blur: 0.08 * hump(p) }, b: { blur: 0.08 * hump(p), alpha: cross(p) } })),
  own('Impacto', 'waves', 'Ondas', (p) => ({ a: { wave: 0.09 * hump(p), waves: 6, phase: p * 14 }, b: { wave: 0.09 * hump(p), waves: 6, phase: p * 14, alpha: cross(p) } })),
  own('Impacto', 'burn', 'Quemado', (p) => ({ a: { flash: 0.9 * p, saturation: 1 + p, contrast: 1 + p }, b: { alpha: cross(p), flash: 0.9 * (1 - p), contrast: 1 + (1 - p) } })),

  own('Forma', 'squeezex', 'Aplastar de lado', (p) => ({ a: { sx: Math.max(0.002, 1 - ease(p)), cx: 0, edge: 1 }, b: { sx: Math.max(0.002, ease(p)), cx: 1, edge: 1 } })),
  own('Forma', 'squeezey', 'Aplastar de arriba', (p) => ({ a: { sy: Math.max(0.002, 1 - ease(p)), cy: 0, edge: 1 }, b: { sy: Math.max(0.002, ease(p)), cy: 1, edge: 1 } })),
  own('Forma', 'stretch', 'Estirón', (p) => ({ a: { sx: 1 + 5 * ease(p), blur: 0.03 * p }, b: { sx: 1 + 5 * (1 - ease(p)), blur: 0.03 * (1 - p), alpha: cross(p) } })),
]

OWN.push(...MORE)

/** Las de los anuncios: casi todo el movimiento ocurre en un instante. */
const expo = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2)
const overshoot = (p: number) => (p <= 0 ? 0 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2)

OWN.push(
  own('Del anuncio', 'through', 'Atravesar', (p) => ({ a: { zoom: 1 + 5 * expo(p), blur: 0.05 * hump(p), alpha: 1 - Math.max(0, Math.min(1, (p - 0.4) / 0.2)) }, b: { zoom: 0.35 + 0.65 * expo(p), alpha: cross(p) } })),
  own('Del anuncio', 'whipblur', 'Barrido borroso', (p) => ({ a: { dx: -expo(p), blur: 0.1 * hump(p), edge: 1 }, b: { dx: 1 - expo(p), blur: 0.1 * hump(p), edge: 1 } })),
  own('Del anuncio', 'whipblurup', 'Barrido borroso ↑', (p) => ({ a: { dy: -expo(p), blur: 0.1 * hump(p), edge: 1 }, b: { dy: 1 - expo(p), blur: 0.1 * hump(p), edge: 1 } })),
  own('Del anuncio', 'pushbounce', 'Empujón con rebote', (p) => ({ a: { dx: -overshoot(p), edge: 1 }, b: { dx: 1 - overshoot(p), edge: 1 } })),
  own('Del anuncio', 'bloom', 'Fogonazo suave', (p) => ({ a: { flash: 0.85 * ease(Math.min(1, p * 2)), blur: 0.04 * hump(p), zoom: 1 + 0.12 * p }, b: { flash: 0.85 * ease(Math.min(1, (1 - p) * 2)), blur: 0.04 * hump(p), zoom: 1.12 - 0.12 * p, alpha: late(p) } })),
  own('Del anuncio', 'snapzoom', 'Zoom seco', (p) => ({ a: { zoom: 1 + 0.9 * expo(p), blur: 0.03 * hump(p) }, b: { zoom: 1.9 - 0.9 * expo(p), blur: 0.03 * hump(p), alpha: late(p) } })),
  own('Del anuncio', 'rise', 'Sube y enfoca', (p) => ({ a: { dy: -0.18 * expo(p), blur: 0.04 * p }, b: { dy: 0.25 * (1 - expo(p)), blur: 0.06 * (1 - expo(p)), alpha: cross(p), edge: 1 } })),
  own('Del anuncio', 'pullback', 'Se aleja la cámara', (p) => ({ a: { zoom: 1 - 0.7 * expo(p), alpha: 1 - cross(p), edge: 1 }, b: { zoom: 2.4 - 1.4 * expo(p), blur: 0.05 * hump(p), alpha: cross(p) } })),
)

/** De lado a lado con el cuadro corrido en la dirección en que va, como al girar la cámara. */
const pan = (x: number, y: number) => (p: number) => {
  const k = expo(p)
  const drag = { dblur: 0.45 * hump(p), dangle: y ? Math.PI / 2 : 0, edge: 1 }
  return { a: { dx: x * k, dy: y * k, ...drag }, b: { dx: x * (k - 1), dy: y * (k - 1), ...drag } }
}
/** Un barrido suave: lo nuevo aparece donde la zona aún no lo desvanece. */
const reveal = (mkind: number, from: number, to: number, mangle = 0) => (p: number) => ({
  a: {},
  b: { mkind, mfade: p < 1 ? 1 : 0, mblur: 0.04 * (1 - p), mx: 0.5, my: 0.5, mangle, msize: from + (to - from) * ease(p), msoft: 0.4 },
})

OWN.push(
  own('Cámara', 'camleft', 'Giro de cámara ←', pan(-1, 0)),
  own('Cámara', 'camright', 'Giro de cámara →', pan(1, 0)),
  own('Cámara', 'camup', 'Giro de cámara ↑', pan(0, -1)),
  own('Cámara', 'camdown', 'Giro de cámara ↓', pan(0, 1)),
  own('Cámara', 'camzoom', 'Zoom borroso', (p) => ({ a: { zoom: 1 + 0.5 * expo(p), zblur: 0.45 * hump(p) }, b: { zoom: 1.5 - 0.5 * expo(p), zblur: 0.45 * hump(p), alpha: cross(p) } })),
  own('Cámara', 'camspin', 'Giro borroso', (p) => ({ a: { angle: 0.9 * expo(p), zoom: 1 + 0.35 * hump(p), spin: 0.8 * hump(p) }, b: { angle: -0.9 * (1 - expo(p)), zoom: 1 + 0.35 * hump(p), spin: 0.8 * hump(p), alpha: cross(p) } })),
  own('Cámara', 'camfish', 'Ojo de pez', (p) => ({ a: { fish: 0.85 * ease(p), chroma: 0.03 * p, zoom: 1 + 0.3 * ease(p) }, b: { fish: 0.85 * (1 - ease(p)), chroma: 0.03 * (1 - p), zoom: 1.3 - 0.3 * ease(p), alpha: cross(p) } })),
  // Los cambios de plano de «Agente inmobiliaria» (RealtorVideo): con desenfoque de movimiento y sin corte seco.
  own('Cámara', 'camflashzoom', 'Zoom atrás con destello', (p) => ({
    a: { zoom: 1 - 0.18 * ease(p), zblur: 0.3 * hump(p), flash: 0.55 * hump(p) ** 2, edge: 1 },
    b: { zoom: 0.82 + 0.18 * ease(p), zblur: 0.3 * hump(p), flash: 0.55 * hump(p) ** 2, edge: 1, alpha: cross(p) },
  })),
  own('Cámara', 'camslices', 'Barrido en franjas', (p) => ({
    a: { dx: -0.9 * ease(p), dblur: 0.14 * hump(p), slice: 0.07 * hump(p), bands: 9, seed: 3, edge: 1 },
    b: { dx: 0.9 * (1 - ease(p)), dblur: 0.14 * hump(p), slice: 0.07 * hump(p), bands: 9, seed: 5, edge: 1, alpha: cross(p) },
  })),
  own('Cámara', 'camripple', 'Zoom con ondulación', (p) => ({
    a: { zoom: 1 + 0.6 * expo(p), zblur: 0.4 * hump(p), rip: 0.05 * hump(p), ripf: 14, ripph: p * 6 },
    b: { zoom: 1.6 - 0.6 * expo(p), zblur: 0.4 * hump(p), rip: 0.05 * hump(p), ripf: 14, ripph: p * 6, alpha: cross(p) },
  })),
  own('Cámara', 'camswirl', 'Remolino de lente', (p) => ({ a: { swirl: 5 * ease(p) }, b: { swirl: -5 * (1 - ease(p)), alpha: cross(p) } })),
  own('Cámara', 'cambulge', 'Abombado', (p) => ({ a: { bulge: 0.9 * hump(p), zblur: 0.15 * hump(p) }, b: { bulge: 0.9 * hump(p), zblur: 0.15 * hump(p), alpha: cross(p) } })),
  own('Cámara', 'camfocus', 'Desenfoque de las orillas al centro', (p) => {
    const focus = { mkind: 2, mblur: 0.08 * hump(p), mx: 0.5, my: 0.5, msize: 1.1 * (1 - hump(p)), msoft: 0.4 }
    return { a: focus, b: { ...focus, alpha: cross(p) } }
  }),
  own('Cámara', 'camiris', 'Se abre suave desde el centro', reveal(2, -0.25, 1.35)),
  own('Cámara', 'camsoft', 'Barrido suave →', reveal(1, -1.15, 1.15)),
  own('Cámara', 'camsoftdown', 'Barrido suave ↓', reveal(1, -0.75, 0.75, Math.PI / 2)),
)

OWN.push(...THOUSAND)
OWN.push(...BULK_TRANSITIONS)

const byId = new Map(OWN.map((t) => [t.id, t]))
/** `k-algo~ritmo`: la transición y cómo reparte el tiempo. */
export const baseOf = (id: string) => id.split('~')[0]
export const rhythmOf = (id: string) => id.split('~')[1] ?? ''
export const isOwn = (id: string) => byId.has(baseOf(id))

/** Los números del que sale y del que entra cuando la transición va por `p`. */
export function sidesAt(id: string, p: number): { a: number[]; b: number[] } {
  const rhythm = rhythmOf(id)
  const linear = Math.max(0, Math.min(1, p))
  const at = rhythm ? Math.max(0, Math.min(1, easeOf(rhythm)(linear))) : linear
  const own = byId.get(baseOf(id))!
  const sides = own.at(at)
  return { a: pack({ ...smeared(own, 'a', sides.a, at), time: at }), b: pack({ ...smeared(own, 'b', sides.b, at), time: at }) }
}

/** Desenfoque de movimiento: más cuanto más deprisa va ese lado en ese instante. */
function smeared(own: Own, side: 'a' | 'b', now: Params, p: number): Params {
  const hump = Math.sin(p * Math.PI)
  if (hump < 0.01) return now
  const before = own.at(Math.max(0, p - 0.012))[side]
  const after = own.at(Math.min(1, p + 0.012))[side]
  const change = (key: 'dx' | 'dy' | 'zoom' | 'angle', rest: number) => Math.abs((after[key] ?? rest) - (before[key] ?? rest)) / 0.024
  const speed = Math.hypot(change('dx', 0), change('dy', 0)) + 0.5 * change('zoom', 1) + 0.25 * change('angle', 0)
  const blur = Math.min(0.045, 0.012 * speed) * Math.min(1, hump * 2)
  return blur > 0.003 ? { ...now, blur: (now.blur ?? 0) + blur } : now
}

// Van junto a las de FFmpeg en el mismo catálogo.
TRANSITIONS.unshift(...OWN.map(({ id, name, group }) => ({ id, name, group })))
