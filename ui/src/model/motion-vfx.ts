/**
 * «VFX de recorte»: entradas (y sus salidas, al revés) pensadas para una persona u objeto recortado con «Quitar fondo»
 * que salta encima del plano, como los paquetes de presets de Premiere y After Effects («You did the roto. Now make it
 * hit»): warp que estira y desenfoca, deslizar con estela, tirones, tornado, persianas, partículas, líquido, pegatina con
 * destello, viaje en el tiempo, glitch, fantasma y brillo. Solo combinan los números de animfx.ts, así la vista previa y
 * la exportación los pintan igual. En `k=0` la capa queda en su sitio y sin cambios.
 */
import type { MoveKind } from './motion.ts'

const GROUP = 'VFX de recorte'
const TURN = Math.PI * 2
/** Lo que aparece moviéndose se ve entero enseguida. */
const show = (k: number) => Math.max(0, Math.min(1, (1 - k) * 2.5))
const clamp = (k: number) => Math.max(0, Math.min(1, k))
/** Número «al azar» y repetible, entre 0 y 1. */
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}
/** Tirones: cambia de golpe unas `rate` veces a lo largo de la entrada. */
const jolt = (k: number, rate: number, salt = 0) => hash(Math.floor(k * rate) + salt) - 0.5

const vfx = (id: string, name: string, at: MoveKind['at']): MoveKind => ({ group: GROUP, id: `vfx-${id}`, name, at })

/** Warp: llega estirado en la dirección del gesto, con estela y (si `bright`) quemado hacia el blanco. */
const warp = (dx: number, dy: number, bright: number) => (k: number, a: number) => {
  const side = Math.abs(dx) > 0
  return {
    dx: dx * (0.35 + 0.65 * a) * k,
    dy: dy * (0.35 + 0.65 * a) * k,
    sx: side ? 1 + 1.6 * a * k : Math.max(0.2, 1 - 0.35 * a * k),
    sy: side ? Math.max(0.2, 1 - 0.3 * a * k) : 1 + 1.6 * a * k,
    dblur: 0.45 * a * k,
    dangle: side ? 0 : Math.PI / 2,
    flash: bright * Math.min(1, 1.6 * k),
    zblur: 0.1 * a * k,
    edge: 1,
    alpha: show(k),
  }
}

export const VFX_ENTRANCES: MoveKind[] = [
  vfx('warpup', 'Warp desde abajo', warp(0, 1, 0)),
  vfx('warpbright', 'Warp brillante', warp(0, 1, 0.85)),
  vfx('warpdown', 'Warp desde arriba', warp(0, -1, 0)),
  vfx('warpleft', 'Warp lateral ←', warp(1, 0, 0.55)),
  vfx('warpright', 'Warp lateral →', warp(-1, 0, 0.55)),
  vfx('warpzoom', 'Warp de frente', (k, a) => ({ zoom: 1 + 1.6 * a * k, zblur: 0.55 * a * k, flash: 0.5 * Math.min(1, 1.6 * k), chroma: 0.04 * a * k, edge: 1, alpha: show(k) })),
  // Tirones: salta a sitios al azar, con los colores separados, y se queda quieto de golpe.
  vfx('twitch', 'Tirones', (k, a) => {
    const on = k > 0.02 ? 1 : 0
    return {
      dx: 0.22 * a * jolt(k, 9) * k * on,
      dy: 0.12 * a * jolt(k, 9, 5) * k * on,
      zoom: 1 + 0.35 * a * Math.abs(jolt(k, 9, 9)) * k * on,
      split: 0.05 * a * k,
      slice: 0.18 * a * k * on,
      bands: 10,
      seed: Math.floor(k * 9),
      edge: 1,
      alpha: show(k),
    }
  }),
  vfx('tornado', 'Tornado', (k, a) => ({
    angle: -TURN * a * k,
    swirl: 2.2 * a * k,
    spin: 0.45 * a * k,
    zoom: Math.max(0.05, 1 - 0.85 * a * k),
    edge: 1,
    alpha: show(k),
  })),
  // Persianas: tiras que llegan descolocadas y se ordenan.
  vfx('shutter', 'Persianas verticales', (k, a) => ({ vslice: 1.2 * a * k, vbands: 7, seed: 3, edge: 1, alpha: show(k) })),
  vfx('shutterh', 'Persianas horizontales', (k, a) => ({ slice: 0.9 * a * k, bands: 11, seed: 5, dblur: 0.12 * a * k, edge: 1, alpha: show(k) })),
  // Partículas: se arma desde polvo de bloques que sube y se junta.
  vfx('particles', 'Partículas', (k, a) => ({
    slice: 0.35 * a * k,
    bands: 70,
    seed: Math.floor(k * 30),
    pixel: 0.035 * a * k * k,
    dy: -0.12 * a * k,
    dblur: 0.25 * a * k,
    dangle: Math.PI / 2,
    edge: 1,
    alpha: clamp((1 - k) * 1.6),
  })),
  // Líquido: crece desde un punto ondulando como una gota.
  vfx('growliquid', 'Crece líquido', (k, a) => ({ zoom: Math.max(0.05, 1 - 0.92 * k), rip: 0.07 * a * k, ripf: 18, ripph: k * 14, bulge: 0.45 * a * k, edge: 1, alpha: show(k) })),
  vfx('growliquid2', 'Crece líquido de lado', (k, a) => ({ sx: Math.max(0.05, 1 - 0.92 * k), sy: 1 + 0.4 * a * k, wave: 0.06 * a * k, waves: 5, phase: k * 18, edge: 1, alpha: show(k) })),
  vfx('bubble', 'Burbuja líquida', (k, a) => ({ bulge: 1.1 * a * k, swirl: 0.6 * a * k, zoom: Math.max(0.05, 1 - 0.5 * a * k), rip: 0.03 * a * k, ripf: 14, ripph: k * 10, edge: 1, alpha: show(k) })),
  vfx('lsd', 'Burbuja psicodélica', (k, a) => ({
    bulge: 1.1 * a * k,
    swirl: 0.9 * a * k,
    hue: 5 * a * k,
    saturation: 1 + 0.8 * a * k,
    chroma: 0.04 * a * k,
    zoom: Math.max(0.05, 1 - 0.5 * a * k),
    edge: 1,
    alpha: show(k),
  })),
  vfx('liquidpath', 'Camino líquido', (k, a) => ({ dx: -(0.3 + 0.7 * a) * k, wave: 0.07 * a * k, waves: 6, phase: k * 22, dblur: 0.2 * a * k, edge: 1, alpha: show(k) })),
  // Pegatina: salta inclinada, se pasa un poco y se asienta.
  vfx('sticker', 'Pegatina', (k, a) => ({
    zoom: Math.max(0.05, 1 - k + 0.22 * a * Math.sin(clamp(k) * Math.PI)),
    angle: -0.35 * a * k,
    dy: 0.1 * a * k,
    edge: 1,
    alpha: clamp((1 - k) * 4),
  })),
  // Pegatina con destello: sube y, al llegar, la silueta parpadea en blanco dos veces (medido en el reel: un cuadro
  // blanco, uno normal, otro blanco).
  vfx('stickerflash', 'Pegatina con destello', (k, a) => {
    const flicker = k > 0 && k < 0.45 ? (Math.floor(k * 13) % 2 === 0 ? 1 : 0) : 0
    return { dy: 0.6 * a * clamp(k * 1.6 - 0.6), blur: 0.03 * a * clamp(k * 1.6 - 0.6), flash: k >= 0.45 ? Math.min(1, k) * 0.6 : flicker, edge: 1, alpha: show(k) }
  }),
  vfx('timetravel', 'Viaje en el tiempo', (k, a) => ({
    zoom: 1 + 1.1 * a * k,
    zblur: 0.6 * a * k,
    swirl: 0.8 * a * k,
    hue: 3.5 * a * k,
    chroma: 0.06 * a * k,
    flash: 0.35 * Math.min(1, 2 * k),
    edge: 1,
    alpha: show(k),
  })),
  // Glitch de datos: el cuadro se rompe en bloques y franjas antes de quedar limpio.
  vfx('datamosh', 'Glitch de datos', (k, a) => {
    const on = k > 0.02 ? 1 : 0
    return {
      blocks: 0.6 * a * k * on,
      slice: 0.4 * a * k,
      bands: 36,
      seed: Math.floor(k * 12),
      split: 0.04 * a * k,
      contrast: 1 + 0.5 * a * k,
      saturation: 1 + 0.6 * a * k,
      invert: hash(Math.floor(k * 12) + 2) > 0.8 ? a * on : 0,
      dx: 0.06 * a * jolt(k, 12, 3) * on,
      edge: 1,
      alpha: show(k),
    }
  }),
  // Fantasma: llega doble, con los colores separados y transparente, y se junta.
  vfx('ghost', 'Fantasma', (k, a) => ({ split: 0.08 * a * k, chroma: 0.05 * a * k, blur: 0.012 * a * k, flash: 0.3 * k, dx: 0.12 * a * k, edge: 1, alpha: clamp(1 - 0.7 * k) })),
  // Clones: la imagen repetida en espejo a los lados que se recogen hacia el centro.
  vfx('clone', 'Clones', (k, a) => ({ mirrorx: 0.6 * a * k, zoom: Math.max(0.05, 1 - 0.45 * a * k), split: 0.02 * a * k, edge: 1, alpha: show(k) })),
  vfx('glow', 'Brillo que se apaga', (k, a) => ({
    flash: 0.85 * Math.min(1, 1.3 * k),
    leak: a * k,
    leakX: 0.5,
    leakY: 0.45,
    leakR: 1,
    leakG: 0.93,
    leakB: 0.8,
    zoom: 1 + 0.25 * a * k,
    blur: 0.02 * a * k,
    edge: 1,
    alpha: show(k),
  })),
  vfx('stretchsnap', 'Estirón y golpe', (k, a) => ({ sy: 1 + 2.2 * a * k, sx: Math.max(0.2, 1 - 0.5 * a * k), cy: 1, dblur: 0.3 * a * k, dangle: Math.PI / 2, edge: 1, alpha: show(k) })),
]
