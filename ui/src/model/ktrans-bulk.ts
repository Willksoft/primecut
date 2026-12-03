/**
 * Transiciones nuevas: tiras, mosaicos, caleidoscopios, espejos, túneles, ondas,
 * dibujos, luces, glitch y zooms. Van con los números de siempre, así que la vista
 * previa y la exportación las hacen igual. Las dos imágenes terminan en reposo.
 */
import type { Params } from './animfx.ts'
import type { Own } from './ktrans-more.ts'

type Sides = { a: Params; b: Params }
type Move = [group: string, id: string, name: string, at: (p: number) => Sides]

const own = (group: string, id: string, name: string, at: Own['at']): Own => ({ group, id: `k-${id}`, name, at })

const TURN = Math.PI * 2
const hump = (p: number) => Math.sin(p * Math.PI)
/** El que entra se ve a partir de un tercio del camino. */
const cross = (p: number) => Math.max(0, Math.min(1, (p - 0.3) / 0.4))

/** Los dos lados con la misma textura, que crece y vuelve sola. */
const both = (make: (k: number, p: number) => Params) => (p: number) => {
  const k = hump(p)
  return { a: make(k, p), b: { ...make(k, p), alpha: cross(p) } }
}
/** Texturas distintas para el que sale y el que entra. */
const split = (out: (k: number, p: number) => Params, into: (k: number, p: number) => Params) => (p: number) => {
  const k = hump(p)
  return { a: out(k, p), b: { ...into(k, p), alpha: cross(p) } }
}
const LIGHTS: [string, string, number, number, number][] = [
  ['red', 'roja', 1, 0.2, 0.15], ['orange', 'naranja', 1, 0.55, 0.12], ['gold', 'dorada', 1, 0.82, 0.32],
  ['green', 'verde', 0.3, 1, 0.45], ['cyan', 'cian', 0.2, 0.95, 1], ['blue', 'azul', 0.2, 0.4, 1],
  ['violet', 'violeta', 0.6, 0.25, 1], ['pink', 'rosa', 1, 0.32, 0.72],
]

const MOVES: Move[] = [
  // ── Tiras verticales ─────────────────────────────────────────────────────
  ...([4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 32, 48] as const).map((n, i): Move => [
    'Tiras',
    `b-vstrip${n}`,
    `Tiras verticales de ${n}`,
    both((k, p) => ({ vslice: (0.25 + (i % 3) * 0.12) * k, vbands: n, seed: Math.floor(p * (6 + i)) })),
  ]),

  // ── Mosaicos y bloques ───────────────────────────────────────────────────
  ...([0.2, 0.3, 0.4, 0.5, 0.65, 0.8] as const).map((size, i): Move => [
    'Mosaicos',
    `b-block${Math.round(size * 100)}`,
    `Mosaico de bloques ${Math.round(size * 100)}`,
    both((k, p) => ({ blocks: size * k, seed: Math.floor(p * (5 + i)), zoom: 1 + 0.12 * k })),
  ]),
  ...([2, 4, 6, 8, 12, 16] as const).map((n): Move => [
    'Mosaicos',
    `b-poster${n}`,
    `Mosaico en ${n} tonos`,
    both((k, p) => ({ blocks: 0.3 * k, poster: Math.min(1, k * 0.9), seed: Math.floor(p * n), pixel: 0.02 * k })),
  ]),

  // ── Caleidoscopios ───────────────────────────────────────────────────────
  ...([0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1] as const).map((amount, i): Move => [
    'Caleidoscopio',
    `b-kaleido${Math.round(amount * 100)}`,
    `Caleidoscopio ${Math.round(amount * 100)}`,
    both((k) => ({ kaleido: amount * k, zoom: 1 + 0.1 * k, angle: (i - 4) * 0.02 * k })),
  ]),
  ...([3, 5, 7] as const).map((n): Move => [
    'Caleidoscopio',
    `b-kaleidopolar${n}`,
    `Caleidoscopio polar ${n}`,
    both((k, p) => ({ kaleido: 0.6 * k, polar: 0.25 * k, hue: n * 0.15 * k, seed: Math.floor(p * n) })),
  ]),

  // ── Espejos y pliegues ───────────────────────────────────────────────────
  ['Espejos', 'b-mirrorx', 'Espejo horizontal', both((k) => ({ mirrorx: k }))],
  ['Espejos', 'b-mirrory', 'Espejo vertical', both((k) => ({ mirrory: k }))],
  ['Espejos', 'b-mirrorcross', 'Espejo en cruz', both((k) => ({ mirrorx: k, mirrory: k }))],
  ['Espejos', 'b-mirrorskew', 'Espejo inclinado', both((k) => ({ mirrorx: 0.7 * k, skew: 0.12 * k }))],
  ['Espejos', 'b-foldleft', 'Pliegue a la izquierda', both((k) => ({ mirrorx: k, dx: -0.08 * k }))],
  ['Espejos', 'b-foldup', 'Pliegue hacia arriba', both((k) => ({ mirrory: k, dy: -0.08 * k }))],
  ['Espejos', 'b-shearpush', 'Empujar inclinado', both((k) => ({ skew: 0.3 * k, dx: 0.2 * k, edge: 1 }))],
  ['Espejos', 'b-shearbeat', 'Cizalla al ritmo', split(
    (k, p) => ({ skew: 0.25 * k * Math.sin(p * 12) }),
    (k, p) => ({ skew: -0.25 * k * Math.sin(p * 12), mirrorx: 0.4 * k }),
  )],
  ['Espejos', 'b-foldzoom', 'Pliegue con zoom', both((k) => ({ mirrorx: k, zoom: 1 + 0.35 * k }))],

  // ── Túneles y polares ────────────────────────────────────────────────────
  ...([0.2, 0.3, 0.4, 0.5, 0.65, 0.8] as const).map((amount, i): Move => [
    'Túnel y polares',
    `b-tunnel${Math.round(amount * 100)}`,
    `Túnel ${Math.round(amount * 100)}`,
    both((k) => ({ tunnel: amount * k, zoom: 1 + 0.12 * k, angle: (i % 2 ? -1 : 1) * 0.03 * k })),
  ]),
  ...([0.2, 0.35, 0.5, 0.7, 0.85, 1] as const).map((amount, i): Move => [
    'Túnel y polares',
    `b-polar${Math.round(amount * 100)}`,
    `Polares ${Math.round(amount * 100)}`,
    both((k) => ({ polar: amount * k, hue: i * 0.12 * k, zoom: 1 + 0.08 * k })),
  ]),

  // ── Ondas y líquido ──────────────────────────────────────────────────────
  ...([2, 3, 4, 5, 6, 8, 10, 12] as const).map((waves, i): Move => [
    'Ondas',
    `b-wave${waves}`,
    `Ondas de ${waves}`,
    both((k, p) => ({ wave: (0.03 + (i % 3) * 0.01) * k, waves, phase: p * (6 + i) })),
  ]),
  ['Ondas', 'b-ripple', 'Ondulación radial', both((k, p) => ({ rip: 0.05 * k, ripf: 22, ripph: p * 14 }))],
  ['Ondas', 'b-rippletight', 'Ondulación fina', both((k, p) => ({ rip: 0.02 * k, ripf: 48, ripph: -p * 26 }))],
  ['Ondas', 'b-swirl', 'Remolino', both((k) => ({ swirl: 3.5 * k, zoom: 1 + 0.15 * k }))],
  ['Ondas', 'b-swirlback', 'Remolino inverso', both((k) => ({ swirl: -3.5 * k, zoom: 1 + 0.15 * k }))],
  ['Ondas', 'b-liquid', 'Líquido', both((k, p) => ({ wave: 0.08 * k, waves: 5, phase: p * 12, zoom: 1 + 0.18 * k, blur: 0.01 * k }))],
  ['Ondas', 'b-jelly', 'Gelatina', both((k, p) => ({ sx: 1 + 0.25 * k * Math.sin(p * 20), sy: 1 - 0.25 * k * Math.sin(p * 20) }))],
  ['Ondas', 'b-bend', 'Doblar', both((k) => ({ bendy: 0.45 * k, zoom: 1 + 0.1 * k }))],
  ['Ondas', 'b-bendup', 'Doblar al revés', both((k) => ({ bendy: -0.45 * k, zoom: 1 + 0.1 * k }))],

  // ── Dibujo y trama ───────────────────────────────────────────────────────
  ...([0.2, 0.35, 0.5, 0.65, 0.8, 1] as const).map((amount, i): Move => [
    'Dibujo',
    `b-halftone${Math.round(amount * 100)}`,
    `Semitono ${Math.round(amount * 100)}`,
    both((k) => ({ halftone: amount * k, angle: (i % 2 ? 1 : -1) * 0.04 * k })),
  ]),
  ...([0.2, 0.4, 0.6, 0.8, 1] as const).map((amount, i): Move => [
    'Dibujo',
    `b-poster${Math.round(amount * 100)}`,
    `Póster ${Math.round(amount * 100)}`,
    both((k) => ({ poster: amount * k, contrast: 1 + 0.15 * k * (i + 1) })),
  ]),
  ...([0.2, 0.4, 0.6, 0.8, 1] as const).map((amount): Move => [
    'Dibujo',
    `b-contour${Math.round(amount * 100)}`,
    `Contorno ${Math.round(amount * 100)}`,
    both((k) => ({ contour: amount * k, contrast: 1 + 0.2 * k })),
  ]),
  ['Dibujo', 'b-dithersoft', 'Trama suave', both((k) => ({ dither: 0.4 * k }))],
  ['Dibujo', 'b-ditherhard', 'Trama dura', both((k) => ({ dither: k, saturation: 1 - 0.5 * k }))],
  ['Dibujo', 'b-sketch', 'Dibujo a lápiz', both((k) => ({ contour: 0.8 * k, saturation: 1 - k }))],
  ['Dibujo', 'b-comic', 'Cómic', both((k) => ({ poster: 0.8 * k, contour: k, saturation: 1 + 0.5 * k }))],

  // ── Luces ────────────────────────────────────────────────────────────────
  ...LIGHTS.map(([id, name, r, g, b], i): Move => [
    'Luces',
    `b-ring${id}`,
    `Anillo de luz ${name}`,
    both((k, p) => ({
      leak: 0.8 * k, leakX: 0.5 + 0.45 * Math.cos(p * TURN + i * 0.4), leakY: 0.5 + 0.45 * Math.sin(p * TURN + i * 0.4),
      leakR: r, leakG: g, leakB: b, flash: 0.15 * k,
    })),
  ]),
  ...LIGHTS.slice(0, 6).map(([id, name, r, g, b]): Move => [
    'Luces',
    `b-beam${id}`,
    `Haz de luz ${name}`,
    both((k, p) => ({
      leak: k, leakX: 0.5 - 0.7 * Math.cos(p * Math.PI), leakY: 0.5, leakR: r, leakG: g, leakB: b,
      skew: 0.1 * k * Math.sin(p * Math.PI),
    })),
  ]),

  // ── Glitch ───────────────────────────────────────────────────────────────
  ...([4, 6, 8, 10, 12, 16] as const).map((n, i): Move => [
    'Glitch',
    `b-glitchstrip${n}`,
    `Cortes en ${n} tiras`,
    both((k, p) => ({ vslice: (0.25 + (i % 2) * 0.1) * k, vbands: n, seed: Math.floor(p * 16), split: 0.02 * k })),
  ]),
  ...([0.2, 0.35, 0.5, 0.65, 0.8, 1] as const).map((amount, i): Move => [
    'Glitch',
    `b-glitchblock${Math.round(amount * 100)}`,
    `Glitch de bloques ${Math.round(amount * 100)}`,
    both((k, p) => ({ blocks: amount * k, seed: Math.floor(p * (8 + i)), slice: 0.12 * k, bands: 10 })),
  ]),
  ['Glitch', 'b-glitchdither', 'Glitch tramado', both((k, p) => ({ dither: k, split: 0.03 * k, hue: 1.2 * k, seed: Math.floor(p * 12) }))],
  ['Glitch', 'b-glitchposter', 'Glitch de tonos', both((k, p) => ({ poster: 0.8 * k, blocks: 0.25 * k, seed: Math.floor(p * 10) }))],
  ['Glitch', 'b-glitchcontour', 'Glitch de bordes', both((k, p) => ({ contour: 0.9 * k, split: 0.02 * k, seed: Math.floor(p * 8) }))],
  ['Glitch', 'b-glitchkaleido', 'Glitch caleidoscópico', both((k, p) => ({ kaleido: 0.5 * k, slice: 0.15 * k, bands: 8, seed: Math.floor(p * 14) }))],

  // ── Zoom y giro ──────────────────────────────────────────────────────────
  ...([0.25, 0.5, 0.75, 1] as const).map((amount, i): Move => [
    'Zoom y giro',
    `b-zoomkaleido${Math.round(amount * 100)}`,
    `Zoom caleidoscópico ${Math.round(amount * 100)}`,
    both((k) => ({ zoom: 1 + amount * k, kaleido: 0.4 * k, angle: (i - 1.5) * 0.1 * k })),
  ]),
  ...([0.25, 0.5, 0.75, 1] as const).map((amount, i): Move => [
    'Zoom y giro',
    `b-zoomtunnel${Math.round(amount * 100)}`,
    `Zoom en túnel ${Math.round(amount * 100)}`,
    both((k) => ({ zoom: 1 + amount * k, tunnel: 0.5 * k, angle: (i - 1.5) * 0.08 * k })),
  ]),
  ...([0.25, 0.5, 0.75, 1] as const).map((amount, i): Move => [
    'Zoom y giro',
    `b-zoompolar${Math.round(amount * 100)}`,
    `Zoom polar ${Math.round(amount * 100)}`,
    both((k) => ({ zoom: 1 + amount * k, polar: 0.5 * k, hue: i * 0.2 * k })),
  ]),
  ...([0.25, 0.5, 0.75, 1] as const).map((amount): Move => [
    'Zoom y giro',
    `b-zoommirror${Math.round(amount * 100)}`,
    `Zoom espejado ${Math.round(amount * 100)}`,
    both((k) => ({ zoom: 1 + amount * k, mirrorx: k, mirrory: 0.5 * k })),
  ]),
  ['Zoom y giro', 'b-zoomspinnew', 'Zoom girando', both((k) => ({ zoom: 1 + 0.8 * k, angle: TURN * 0.5 * k, blur: 0.02 * k }))],
  ['Zoom y giro', 'b-zoomtwist', 'Zoom con cizalla', both((k) => ({ zoom: 1 + 0.6 * k, skew: 0.2 * k, angle: 0.2 * k }))],
  ['Zoom y giro', 'b-zoomblocks', 'Zoom en bloques', both((k, p) => ({ zoom: 1 + 0.7 * k, blocks: 0.3 * k, seed: Math.floor(p * 9) }))],
  ['Zoom y giro', 'b-zoomdither', 'Zoom tramado', both((k) => ({ zoom: 1 + 0.6 * k, dither: 0.6 * k }))],
  ['Zoom y giro', 'b-zoomcontour', 'Zoom de contorno', both((k) => ({ zoom: 1 + 0.5 * k, contour: 0.7 * k }))],
]

export const BULK_TRANSITIONS: Own[] = MOVES.map(([group, id, name, at]) => own(group, id, name, at))
